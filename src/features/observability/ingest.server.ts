import "@tanstack/react-start/server-only";
import { timingSafeEqual } from "node:crypto";
import {
	type AnalyticsRoute,
	analyticsRoutes,
	type BrowserEvent,
	browserEvents,
	coveragePath,
	type PublishedCoverage,
} from "./events";
import { recordEvent } from "./metrics.server";

export interface ObservabilityBindings {
	ASSETS?: Fetcher;
	CRUX_ANALYTICS?: AnalyticsEngineDataset;
	CRUX_PUBLISH_TOKEN?: string;
}

async function readLabel(request: Request) {
	const reader = request.body?.getReader();
	if (!reader) return "";
	let size = 0;
	let label = "";
	const decoder = new TextDecoder();
	try {
		while (true) {
			const { done, value } = await reader.read();
			if (done) return label + decoder.decode();
			size += value.byteLength;
			if (size > 32) {
				void reader.cancel().catch(() => {});
				return "";
			}
			label += decoder.decode(value, { stream: true });
		}
	} finally {
		reader.releaseLock();
	}
}

export async function ingestBrowserEvent(
	request: Request,
	url: URL,
	bindings: ObservabilityBindings,
) {
	if (request.method !== "POST") return new Response(null, { status: 405 });
	if (request.headers.get("origin") !== url.origin)
		return new Response(null, { status: 403 });
	const [name, route, extra] = (await readLabel(request)).split(":");
	if (
		extra !== undefined ||
		!browserEvents.includes(name as BrowserEvent) ||
		!analyticsRoutes.includes(route as AnalyticsRoute)
	) {
		return new Response(null, { status: 400 });
	}
	recordEvent(
		{ name: name as BrowserEvent, route: route as AnalyticsRoute },
		bindings.CRUX_ANALYTICS,
	);
	return new Response(null, { status: 204 });
}

export async function ingestPublish(
	request: Request,
	url: URL,
	bindings: ObservabilityBindings,
) {
	if (request.method !== "POST") return new Response(null, { status: 405 });
	const secret = bindings.CRUX_PUBLISH_TOKEN;
	if (!secret) return new Response(null, { status: 404 });
	const expected = Buffer.from(`Bearer ${secret}`);
	const header = request.headers.get("authorization") ?? "";
	if (!equalToken(header, expected)) {
		return new Response(null, { status: 403 });
	}

	const stage = await readLabel(request);
	if (stage === "build_failed" || stage === "deploy_failed") {
		recordEvent({ name: "publish", outcome: stage }, bindings.CRUX_ANALYTICS);
		console.error({ event: "publish", outcome: stage });
	} else if (stage === "published") {
		const asset = await bindings.ASSETS?.fetch(new URL(coveragePath, url));
		if (!asset?.ok) return new Response(null, { status: 503 });
		const { datasets } = await asset.json<PublishedCoverage>();
		for (const { exam, counselling, rows, latestYear } of datasets) {
			recordEvent(
				{
					name: "publish",
					outcome: stage,
					dataset: exam,
					context: counselling,
					value: rows,
					year: latestYear,
				},
				bindings.CRUX_ANALYTICS,
			);
			console.info({
				event: "publish",
				outcome: stage,
				exam,
				counselling,
				rows,
				latest_year: latestYear,
			});
		}
	} else {
		return new Response(null, { status: 400 });
	}
	return new Response(null, { status: 204 });
}

function equalToken(header: string, expected: Buffer) {
	const received = Buffer.from(header);
	return (
		received.length === expected.length && timingSafeEqual(received, expected)
	);
}
