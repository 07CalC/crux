import { parseArgs } from "node:util";
import { years as bitsatYears } from "./bitsat/data.ts";
import { run as runBitsat } from "./bitsat/index.ts";
import { run as runCsab } from "./csab/index.ts";
import { describeError } from "./errors.ts";
import { run as runJosaa } from "./josaa/index.ts";
import { years as neetUgYears } from "./neet-ug/data.ts";
import { run as runNeetUg } from "./neet-ug/index.ts";
import { run as runWbjee } from "./wbjee/index.ts";

const importers = new Map([
	["jossa", runJosaa],
	["josaa", runJosaa],
	["csab", runCsab],
]);
const usage = `Usage: bun scripts/scrape.ts <josaa|csab> <year> <round> [--stage all|scrape|migration]
       bun scripts/scrape.ts bitsat [year] [--stage all|scrape|migration]
       bun scripts/scrape.ts wbjee [year] [--stage all|scrape|migration]
       bun scripts/scrape.ts neet-ug [year] [--stage all|scrape|migration]

  BITSAT accepts 2022–2026 and defaults to all five years of final cutoffs.
  WBJEE defaults to all listed years and includes separate pharmacy reports.
  NEET UG accepts 2021–2025 and defaults to all published MCC rank reports.

  all        Fetch official CSVs and generate the SQL migration (default).
  scrape     Fetch official data and write CSVs only.
  migration  Generate SQL from the saved CSVs without network access.`;

try {
	const { positionals, values } = parseArgs({
		allowPositionals: true,
		options: {
			stage: { type: "string", default: "all" },
			help: { type: "boolean", short: "h" },
		},
	});
	const [counselling, year, round] = positionals;
	const key = counselling?.toLowerCase();
	const stage = values.stage;
	if (values.help) {
		console.log(usage);
	} else if (stage !== "all" && stage !== "scrape" && stage !== "migration") {
		throw new Error(usage);
	} else if (key === "bitsat") {
		const selectedYear = bitsatYears.find(
			(candidate) => String(candidate) === year,
		);
		if (
			positionals.length > 2 ||
			(year !== undefined && selectedYear === undefined)
		)
			throw new Error(usage);
		await runBitsat(selectedYear, stage);
	} else if (key === "neet-ug") {
		const selectedYear = neetUgYears.find(
			(candidate) => String(candidate) === year,
		);
		if (
			positionals.length > 2 ||
			(year !== undefined && selectedYear === undefined)
		)
			throw new Error(usage);
		await runNeetUg(selectedYear, stage);
	} else if (key === "wbjee") {
		if (
			positionals.length > 2 ||
			(year !== undefined && !/^[1-9]\d{3}$/.test(year))
		)
			throw new Error(usage);
		await runWbjee(year === undefined ? undefined : Number(year), stage);
	} else {
		const run = importers.get(key);
		if (
			positionals.length !== 3 ||
			!run ||
			!/^\d{4}$/.test(year) ||
			Number(year) < 1000 ||
			!/^[1-9]\d{0,3}$/.test(round)
		) {
			throw new Error(usage);
		}
		await run(Number(year), Number(round), stage);
	}
} catch (error) {
	console.error(describeError(error));
	process.exitCode = 1;
}
