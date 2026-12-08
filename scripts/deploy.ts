import { spawnSync } from "node:child_process";
import { publishEventPath } from "../src/features/observability/events.ts";

type Stage = "build_failed" | "deploy_failed" | "published";

async function report(stage: Stage) {
	const origin = process.env.CRUX_PUBLISH_ORIGIN;
	const token = process.env.CRUX_PUBLISH_TOKEN;
	if (!origin && !token) return;
	try {
		if (!origin || !token) throw new Error();
		const target = new URL(publishEventPath, origin);
		if (target.protocol !== "https:") throw new Error();
		const response = await fetch(target, {
			method: "POST",
			headers: { Authorization: `Bearer ${token}` },
			body: stage,
			redirect: "error",
			signal: AbortSignal.timeout(8_000),
		});
		if (!response.ok) throw new Error();
	} catch {
		console.warn(`Could not report ${stage} to Crux publish analytics.`);
	}
}

function run(program: string, args: string[]) {
	return spawnSync(program, args, { stdio: "inherit" }).status ?? 1;
}

const build = run("bun", ["run", "build"]);
if (build !== 0) {
	await report("build_failed");
	process.exit(build);
}
const deploy = run("bun", ["x", "--no-install", "wrangler", "deploy", ...process.argv.slice(2)]);
await report(deploy === 0 ? "published" : "deploy_failed");
process.exit(deploy);
