import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { createImporter } from "../cutoff-import.ts";
import { createMigration } from "../cutoff-migration.ts";
import {
	archiveUrl,
	classify,
	columns,
	isReportUrl,
	tracks,
	type Track,
	type WbjeeRow,
} from "./data.ts";
import { fetchHtml, readArchive, readReport } from "./scrape.ts";

const root = ".crux/source/wbjee";

function importer(
	track: Track,
	source?: string,
	groups?: Map<number, WbjeeRow[]>,
) {
	return createImporter({
		root: join(root, track),
		label: `WBJEE (${track})`,
		filename: (year, round) => `WBJEE-${year}-${track}-${round}.sql`,
		urls: isReportUrl,
		columns,
		sourceFile: (type, year, round) => {
			if (type !== "WBJEE")
				throw new Error(`Unexpected WBJEE CSV group: ${type}`);
			return join(String(year), String(round), "cutoffs.csv");
		},
		scrape: async (_, round) => {
			const rows = groups?.get(round);
			if (!source || !rows) throw new Error(`Missing WBJEE round ${round}`);
			return { source, groups: new Map([["WBJEE", rows]]) };
		},
		createMigration: (year, round, url, revision, rows) =>
			createMigration(year, round, url, revision, rows, "wbjee", track),
	});
}

async function list(path: string) {
	try {
		return await readdir(path);
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
		throw error;
	}
}

export async function run(
	year: number | undefined,
	stage: "all" | "scrape" | "migration",
) {
	if (stage === "migration") {
		let found = false;
		for (const track of tracks) {
			const manifests = join(root, track, "manifests");
			const runRound = importer(track);
			for (const entry of await list(manifests)) {
				if (
					!/^[1-9]\d{3}$/.test(entry) ||
					(year !== undefined && Number(entry) !== year)
				)
					continue;
				for (const file of await list(join(manifests, entry))) {
					if (!/^[1-9]\d{0,3}\.json$/.test(file)) continue;
					await runRound(Number(entry), Number.parseInt(file, 10), stage);
					found = true;
				}
			}
		}
		if (!found)
			throw new Error(
				`No saved WBJEE cutoff CSVs found${year ? ` for ${year}` : ""}`,
			);
		return;
	}

	const reports = readArchive(await fetchHtml(archiveUrl)).filter(
		(report) => year === undefined || report.year === year,
	);
	if (!reports.length) throw new Error(`No WBJEE report listed for ${year}`);

	const errors = [];
	for (const report of reports) {
		try {
			console.log(
				`Fetching official WBJEE ${report.year} ${report.track} cutoff report`,
			);
			const groups = readReport(await fetchHtml(report.source), report);
			for (const rows of groups.values()) {
				for (const row of rows) classify(row, report.year, report.track);
			}
			const runRound = importer(report.track, report.source, groups);
			for (const round of groups.keys())
				await runRound(report.year, round, stage);
		} catch (cause) {
			errors.push(
				new Error(`WBJEE ${report.year} ${report.track} report failed`, {
					cause,
				}),
			);
		}
	}
	if (errors.length)
		throw new AggregateError(
			errors,
			"Some WBJEE reports could not be imported",
		);
}
