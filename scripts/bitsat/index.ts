import { createImporter } from "../cutoff-import.ts";
import { createMigration } from "../cutoff-migration.ts";
import { columns, finalRound, sourceUrl, years } from "./data.ts";
import { fetchCutoffs, readCutoffs } from "./scrape.ts";

export async function run(
	year: number | undefined,
	stage: "all" | "scrape" | "migration",
) {
	let page: Promise<string> | undefined;
	const importYear = createImporter({
		root: ".crux/source/bitsat",
		label: "BITSAT",
		filename: (year) => `BITSAT-${year}-final.sql`,
		urls: years.map(sourceUrl),
		columns,
		scrape: async (year) => {
			page ??= fetchCutoffs();
			return {
				source: sourceUrl(year),
				groups: new Map([["BITS", readCutoffs(await page, year)]]),
			};
		},
		createMigration: (year, round, source, revision, rows) =>
			createMigration(year, round, source, revision, rows, "bitsat"),
	});
	for (const selectedYear of years) {
		if (year === undefined || selectedYear === year) {
			await importYear(selectedYear, finalRound, stage);
		}
	}
}
