import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { createImporter } from "../cutoff-import.ts";
import { createMigration } from "../cutoff-migration.ts";
import { columns, reportUrl, type Year, years } from "./data.ts";
import { fetchReport } from "./scrape.ts";

const root = ".crux/source/neet-ug";

async function savedRounds(year: Year) {
	const files = await readdir(join(root, "manifests", String(year))).catch(
		(error) => {
			if (error.code === "ENOENT") return [];
			throw error;
		},
	);
	return files
		.filter((file) => /^[1-9]\d{0,3}\.json$/.test(file))
		.map((file) => Number.parseInt(file, 10));
}

export async function run(
	year: Year | undefined,
	stage: "all" | "scrape" | "migration",
) {
	let found = false;
	for (const selectedYear of year === undefined ? years : [year]) {
		const source = reportUrl(selectedYear);
		if (stage !== "migration")
			console.log(`Fetching official MCC UG ${selectedYear} cutoff report`);
		const groups =
			stage === "migration" ? undefined : await fetchReport(selectedYear);
		const importRound = createImporter({
			root,
			label: "NEET UG (MCC)",
			filename: (year, round) => `NEET-UG-${year}-${round}.sql`,
			urls: [source],
			columns,
			sourceFile: (type, year, round) => {
				if (type !== "MCC")
					throw new Error(`Unexpected MCC CSV group: ${type}`);
				return join(String(year), String(round), "cutoffs.csv");
			},
			scrape: async (_, round) => {
				const rows = groups?.get(round);
				if (!rows) throw new Error(`Missing MCC UG round ${round}`);
				return { source, groups: new Map([["MCC", rows]]) };
			},
			createMigration: (year, round, url, revision, rows) =>
				createMigration(year, round, url, revision, rows, "mcc-ug"),
		});

		const rounds = groups
			? [...groups.keys()]
			: await savedRounds(selectedYear);
		for (const round of rounds.sort((a, b) => a - b)) {
			await importRound(selectedYear, round, stage);
			found = true;
		}
	}
	if (!found) {
		throw new Error(
			`No saved MCC UG cutoff CSVs found${year ? ` for ${year}` : ""}`,
		);
	}
}
