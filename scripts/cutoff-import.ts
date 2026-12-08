import { readFile } from "node:fs/promises";
import { join } from "node:path";
import {
	institutionType,
	institutionTypes,
	type ScopedSourceRow,
} from "./cutoff-data.ts";
import { checksum, decodeCsv, encodeCsv, writeAtomic } from "./source-files.ts";

type Options<Row extends ScopedSourceRow> = {
	root: string;
	label: string;
	filename: (year: number, round: number, revision: string) => string;
	urls: readonly string[] | ((source: string) => boolean);
	sourceFile?: (type: string, year: number, round: number) => string;
	columns: readonly (keyof Row & string)[];
	scrape: (
		year: number,
		round: number,
	) => Promise<{
		source: string;
		groups: Map<string, Row[]>;
	}>;
	createMigration: (
		year: number,
		round: number,
		source: string,
		revision: string,
		rows: Row[],
	) => string;
};

export function createImporter<Row extends ScopedSourceRow>({
	root,
	label,
	filename,
	urls,
	sourceFile,
	columns,
	scrape,
	createMigration,
}: Options<Row>) {
	function csvPath(type: string, year: number, round: number) {
		if (sourceFile) return join(root, sourceFile(type, year, round));
		const { exam, slug } = institutionTypes[institutionType(type)];
		return join(root, exam, String(year), String(round), `${slug}.csv`);
	}

	async function saveSource(year: number, round: number, manifestPath: string) {
		const { source, groups } = await scrape(year, round);
		const files = [];
		for (const [type, rows] of groups) {
			const content = encodeCsv([
				[...columns],
				...rows.map((row) => columns.map((key) => String(row[key]))),
			]);
			const path = csvPath(type, year, round);
			await writeAtomic(path, content);
			files.push({ type, rows: rows.length, sha256: checksum(content) });
			console.log(`${path} (${rows.length} rows)`);
		}
		await writeAtomic(
			manifestPath,
			`${JSON.stringify({ source, files }, null, 2)}\n`,
		);
	}

	async function saveMigration(
		year: number,
		round: number,
		manifestPath: string,
	) {
		let manifest: {
			source: string;
			files: { type: string; rows: number; sha256: string }[];
		};
		try {
			manifest = JSON.parse(await readFile(manifestPath, "utf8"));
		} catch (cause) {
			throw new Error(`Could not read source manifest ${manifestPath}`, {
				cause,
			});
		}
		if (
			!manifest ||
			typeof manifest.source !== "string" ||
			!(typeof urls === "function"
				? urls(manifest.source)
				: urls.includes(manifest.source)) ||
			!Array.isArray(manifest.files) ||
			manifest.files.length === 0 ||
			new Set(manifest.files.map((file) => file.type)).size !==
				manifest.files.length
		) {
			throw new Error(`Invalid ${label} source manifest: ${manifestPath}`);
		}
		const rows: Row[] = [];
		for (const file of manifest.files) {
			const path = csvPath(file.type, year, round);
			const content = await readFile(path, "utf8");
			if (checksum(content) !== file.sha256)
				throw new Error(`CSV checksum mismatch: ${path}`);
			let csv: string[][];
			try {
				csv = decodeCsv(content);
			} catch (cause) {
				throw new Error(`Could not parse CSV ${path}`, { cause });
			}
			const [header, ...records] = csv;
			if (JSON.stringify(header) !== JSON.stringify(columns))
				throw new Error(`Unexpected CSV header in ${path}`);
			if (records.length !== file.rows)
				throw new Error(
					`Expected ${file.rows} rows in ${path}, found ${records.length}`,
				);
			for (const [index, record] of records.entries()) {
				if (
					record.length !== columns.length ||
					record[0] !== String(year) ||
					record[1] !== String(round) ||
					record[2] !== file.type
				) {
					throw new Error(
						`Record ${index + 1} in ${path} has ${record.length} columns and scope ${JSON.stringify(record.slice(0, 3))}. Expected ${columns.length} columns and scope ${JSON.stringify([String(year), String(round), file.type])}`,
					);
				}
				rows.push(
					Object.fromEntries(
						columns.map((key, index) => [key, record[index]]),
					) as Row,
				);
			}
		}
		if (rows.length === 0)
			throw new Error(
				`${label} ${year} round ${round} has no published cutoff rows`,
			);
		const revision = checksum(
			manifest.files
				.map((file) => `${file.type}:${file.sha256}`)
				.sort()
				.join("\n"),
		);
		const path = join(".crux/migrations", filename(year, round, revision));
		await writeAtomic(
			path,
			createMigration(year, round, manifest.source, revision, rows),
		);
		console.log(`${path} (${rows.length} cutoff rows)`);
	}

	return async function run(
		year: number,
		round: number,
		stage: "all" | "scrape" | "migration",
	) {
		const manifestPath = join(root, "manifests", String(year), `${round}.json`);
		if (stage !== "migration") {
			try {
				await saveSource(year, round, manifestPath);
			} catch (cause) {
				throw new Error(`${label} ${year} round ${round} scrape failed`, {
					cause,
				});
			}
		}
		if (stage !== "scrape") {
			try {
				await saveMigration(year, round, manifestPath);
			} catch (cause) {
				throw new Error(
					`${label} ${year} round ${round} SQL generation failed`,
					{
						cause,
					},
				);
			}
		}
	};
}
