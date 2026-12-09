import handler from "@tanstack/react-start/server-entry";
import {
	analyticsRoute,
	browserEventPath,
	publishEventPath,
} from "./features/observability/events";
import {
	ingestBrowserEvent,
	ingestPublish,
	type ObservabilityBindings,
} from "./features/observability/ingest.server";
import { recordEvent } from "./features/observability/metrics.server";

export default {
	async fetch(request: Request, env: ObservabilityBindings) {
		const url = new URL(request.url);
		if (url.pathname === browserEventPath)
			return ingestBrowserEvent(request, url, env);
		if (url.pathname === publishEventPath)
			return ingestPublish(request, url, env);

		const start = performance.now();
		const route = analyticsRoute(url.pathname);
		let context = route === "server_function" ? "server_function" : "render";
		let status = 500;
		try {
			if (
				env.ASSETS &&
				(request.method === "GET" || request.method === "HEAD") &&
				!url.search &&
				(/^(?:\/inst|\/cnsls|\/cutoff-check)(?:\/|$)/.test(url.pathname) ||
					/^\/exams\/[^/]+\/cutoffs\/?$/.test(url.pathname))
			) {
				// Filtered URLs are rendered by TanStack Start.
				const asset = await env.ASSETS.fetch(request);
				if (asset.status !== 404) {
					context = "asset";
					status = asset.status;
					return asset;
				}
			}
			const response = await handler.fetch(request);
			status = response.status;
			return response;
		} finally {
			const duration = performance.now() - start;
			recordEvent(
				{ name: "request", route, context, status, duration },
				env.CRUX_ANALYTICS,
			);
			if (status >= 500) {
				console.error({
					event: "request",
					route,
					context,
					status,
					duration_ms: Math.round(duration),
				});
			}
		}
	},
};
