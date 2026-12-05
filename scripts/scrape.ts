import { parseArgs } from "node:util";
import { run as runCsab } from "./csab/index.ts";
import { describeError } from "./errors.ts";
import { run as runJosaa } from "./josaa/index.ts";

const importers = new Map([
	["jossa", runJosaa],
	["josaa", runJosaa],
	["csab", runCsab],
]);
const usage = `Usage: bun scripts/scrape.ts <josaa|csab> <year> <round> [--stage all|scrape|migration]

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
	const run = importers.get(counselling?.toLowerCase());
	const stage = values.stage;
	if (values.help) {
		console.log(usage);
	} else {
		if (
			positionals.length !== 3 ||
			!run ||
			!/^\d{4}$/.test(year) ||
			Number(year) < 1000 ||
			!/^[1-9]\d{0,3}$/.test(round) ||
			(stage !== "all" && stage !== "scrape" && stage !== "migration")
		) {
			throw new Error(usage);
		}
		await run(Number(year), Number(round), stage);
	}
} catch (error) {
	console.error(describeError(error));
	process.exitCode = 1;
}
