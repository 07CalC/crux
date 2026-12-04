import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { performance } from "node:perf_hooks";
import { Client } from "pg";

const MIGRATIONS_DIR = path.resolve("migrations");
const SEED_DIR = path.resolve(".crux", "migrations");

const MIGRATION_LOCK_ID = 742019;

const MIGRATION_TABLE_QUERY = `
  CREATE TABLE IF NOT EXISTS migrations (
    name TEXT NOT NULL PRIMARY KEY,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
`;

interface Migration {
  name: string;
  path: string;
  source: "migration" | "seed";
}

const logger = {
  info: (message: string) =>
    console.log(`\x1b[34m[INFO]\x1b[0m ${message}`),

  success: (message: string) =>
    console.log(`\x1b[32m[ OK ]\x1b[0m ${message}`),

  skip: (message: string) =>
    console.log(`\x1b[90m[SKIP]\x1b[0m ${message}`),

  warn: (message: string) =>
    console.warn(`\x1b[33m[WARN]\x1b[0m ${message}`),

  error: (message: string) =>
    console.error(`\x1b[31m[FAIL]\x1b[0m ${message}`),
};

async function discoverMigrations(
  directory: string,
  source: Migration["source"],
  optional = false,
): Promise<Migration[]> {
  logger.info(`Scanning ${directory}`);

  try {
    const entries = await readdir(directory, {
      withFileTypes: true,
    });

    const migrations = entries
      .filter((entry) => entry.isFile() && entry.name.endsWith(".sql"))
      .map((entry) => ({
        name: entry.name,
        path: path.join(directory, entry.name),
        source,
      }));

    logger.success(
      `Discovered ${migrations.length} ${source} file(s)`,
    );

    return migrations;
  } catch (error) {
    if (
      optional &&
      (error as NodeJS.ErrnoException).code === "ENOENT"
    ) {
      logger.warn(`Directory not found: ${directory}`);
      return [];
    }

    throw new Error(`Failed to scan directory: ${directory}`, {
      cause: error,
    });
  }
}

async function getMigrationFiles(): Promise<Migration[]> {
  const migrations = await discoverMigrations(
    MIGRATIONS_DIR,
    "migration",
  );

  const seeds = await discoverMigrations(
    SEED_DIR,
    "seed",
    true,
  );

  const files = [...migrations, ...seeds];
  const names = new Set<string>();

  for (const file of files) {
    if (names.has(file.name)) {
      throw new Error(
        `Duplicate migration filename: ${file.name}`,
      );
    }

    names.add(file.name);
  }

  return files.sort((a, b) => a.name.localeCompare(b.name));
}

async function createMigrationTable(db: Client): Promise<void> {
  logger.info("Initializing migration table");

  await db.query(MIGRATION_TABLE_QUERY);

  logger.success("Migration table ready");
}

async function getAppliedMigrations(
  db: Client,
): Promise<Set<string>> {
  const result = await db.query<{ name: string }>(
    "SELECT name FROM migrations",
  );

  return new Set(result.rows.map((row) => row.name));
}

async function applyMigration(
  db: Client,
  migration: Migration,
): Promise<void> {
  const start = performance.now();

  logger.info(`Applying ${migration.source}: ${migration.name}`);

  let transactionStarted = false;

  try {
    const sql = await readFile(migration.path, "utf8");

    if (!sql.trim()) {
      throw new Error("Migration file is empty");
    }

    await db.query("BEGIN");
    transactionStarted = true;

    await db.query(sql);

    await db.query(
      "INSERT INTO migrations (name) VALUES ($1)",
      [migration.name],
    );

    await db.query("COMMIT");
    transactionStarted = false;

    const elapsed = (performance.now() - start).toFixed(2);

    logger.success(`${migration.name} (${elapsed}ms)`);
  } catch (error) {
    logger.error(`Failed to apply ${migration.name}`);

    if (transactionStarted) {
      try {
        await db.query("ROLLBACK");

        logger.warn(`Rolled back ${migration.name}`);
      } catch (rollbackError) {
        throw new AggregateError(
          [error, rollbackError],
          `Migration and rollback failed: ${migration.name}`,
        );
      }
    }

    throw new Error(
      `Migration failed: ${migration.path}`,
      { cause: error },
    );
  }
}

async function migrate(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error("DATABASE_URL is not set");
  }

  const start = performance.now();

  const db = new Client({
    connectionString: databaseUrl,
    connectionTimeoutMillis: 10_000,
  });

  let connected = false;
  let applied = 0;
  let skipped = 0;
  let failed = false;

  try {
    const files = await getMigrationFiles();

    logger.info("Connecting to database");

    await db.connect();
    connected = true;

    logger.success("Connected to database");

    logger.info("Acquiring migration lock");

    await db.query(
      "SELECT pg_advisory_lock($1::bigint)",
      [MIGRATION_LOCK_ID],
    );

    logger.success("Migration lock acquired");

    await createMigrationTable(db);

    const appliedMigrations = await getAppliedMigrations(db);

    console.log();

    for (const migration of files) {
      if (appliedMigrations.has(migration.name)) {
        logger.skip(`${migration.name} (already applied)`);
        skipped++;
        continue;
      }

      await applyMigration(db, migration);

      appliedMigrations.add(migration.name);
      applied++;
    }
  } catch (error) {
    failed = true;
    throw error;
  } finally {
    if (connected) {
      try {
        await db.end();

        logger.info("Database connection closed");
      } catch (error) {
        if (!failed) {
          throw new Error("Failed to close database connection", {
            cause: error,
          });
        }

        logger.error("Failed to close database connection");
        console.error(error);
      }
    }
  }

  const elapsed = (performance.now() - start).toFixed(2);

  console.log();
  logger.success(`Migrations completed in ${elapsed}ms`);

  console.log(`  Applied: ${applied}`);
  console.log(`  Skipped: ${skipped}`);
  console.log(`  Total:   ${applied + skipped}`);
}

migrate().catch((error) => {
  console.log();
  logger.error("Migration process aborted");

  console.error(error);

  process.exitCode = 1;
});
