import { columns } from "../cutoff-data.ts";
import { createImporter } from "../cutoff-import.ts";
import { archiveUrl, currentUrl } from "./data.ts";
import { createMigration } from "./migration.ts";
import { scrape } from "./scrape.ts";

export const run = createImporter({
	root: ".crux/source/jossa",
	label: "JoSAA",
	filename: (year, round) => `JoSSA-${year}-${round}.sql`,
	urls: [archiveUrl, currentUrl],
	columns,
	scrape,
	createMigration,
});
