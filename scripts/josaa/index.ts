import { createImporter } from "../cutoff-import.ts";
import { archiveUrl, currentUrl } from "./data.ts";
import { createMigration } from "./migration.ts";
import { scrape } from "./scrape.ts";

export const run = createImporter({
	root: ".crux/source/jossa",
	label: "JoSAA",
	filename: "JoSSA",
	urls: [archiveUrl, currentUrl],
	scrape,
	createMigration,
});
