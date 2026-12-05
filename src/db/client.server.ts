import "@tanstack/react-start/server-only";
import { env } from "cloudflare:workers";
import { Client } from "pg";

export function createReadClient() {
	return new Client({
		connectionString: env.HYPERDRIVE.connectionString,
		connectionTimeoutMillis: 5_000,
		query_timeout: 10_000,
	});
}
