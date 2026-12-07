import { columns } from "../cutoff-data.ts";
import { createImporter } from "../cutoff-import.ts";
import { createMigration } from "../cutoff-migration.ts";
import { archiveUrl, currentUrl } from "./data.ts";
import { scrape } from "./scrape.ts";

export const run = createImporter({
	root: ".crux/source/csab",
	label: "CSAB",
	filename: (year, round) => `CSAB-${year}-${round}.sql`,
	urls: [archiveUrl, currentUrl],
	columns,
	scrape,
	createMigration: (year, round, source, revision, rows) =>
		createMigration(year, round, source, revision, rows, "csab"),
});
