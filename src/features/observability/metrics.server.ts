import "@tanstack/react-start/server-only";
import { env } from "cloudflare:workers";
import type { AnalyticsRoute, BrowserEvent } from "./events";

type Event = {
	name:
		| "request"
		| "explorer_query"
		| "checker_query"
		| "programme_query"
		| BrowserEvent
		| "publish";
	route?: AnalyticsRoute;
	outcome?: string;
	context?: string;
	dataset?: string;
	duration?: number;
	status?: number;
	value?: number;
	year?: number;
};

export function recordEvent(
	{
		name,
		route,
		outcome = "",
		context = "",
		dataset = "",
		duration = 0,
		status = 0,
		value = 0,
		year = 0,
	}: Event,
	analytics = (env as typeof env & { CRUX_ANALYTICS?: AnalyticsEngineDataset })
		.CRUX_ANALYTICS,
) {
	try {
		analytics?.writeDataPoint({
			indexes: [name],
			blobs: [name, route ?? "", outcome, context, dataset],
			doubles: [duration, status, value, year],
		});
	} catch {
		// Telemetry delivery should not affect cutoff requests.
	}
}

interface QueryResult {
	outcome: "empty" | "matches" | "invalid" | "unavailable";
	count?: number;
}

export async function measureQuery<T>(
	tags: Pick<Event, "route" | "context" | "dataset"> & {
		name: "explorer_query" | "checker_query";
	},
	query: () => Promise<T>,
	summarize: (data: T) => QueryResult,
): Promise<T> {
	const start = performance.now();
	const threshold = tags.name === "explorer_query" ? 1_000 : 2_000;
	let outcome: QueryResult["outcome"] | "error" = "error";
	let bucket = "";
	try {
		const data = await query();
		const result = summarize(data);
		outcome = result.outcome;
		const count = result.count;
		if (count !== undefined) {
			bucket =
				count === 0
					? "0"
					: count <= 10
						? "1–10"
						: count <= 100
							? "11–100"
							: "101+";
		}
		return data;
	} catch {
		throw new Error(
			tags.name === "explorer_query"
				? "Cutoffs could not be loaded."
				: "Cutoff matches could not be loaded.",
		);
	} finally {
		const duration = performance.now() - start;
		recordEvent({
			...tags,
			outcome: bucket ? `${outcome}:${bucket}` : outcome,
			duration,
		});
		if (outcome === "error" || duration >= threshold) {
			console[outcome === "error" ? "error" : "warn"]({
				event: tags.name,
				...tags,
				outcome,
				duration_ms: Math.round(duration),
			});
		}
	}
}
