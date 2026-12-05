import handler from "@tanstack/react-start/server-entry";

export default {
	async fetch(request: Request, env: { ASSETS?: Fetcher }) {
		const url = new URL(request.url);
		if (
			env.ASSETS &&
			(request.method === "GET" || request.method === "HEAD") &&
			!url.search &&
			/^\/exams\/[^/]+\/cutoffs\/?$/.test(url.pathname)
		) {
			// A filtered cutoff URL must reach TanStack Start even when the base page has an asset.
			const asset = await env.ASSETS.fetch(request);
			if (asset.status !== 404) return asset;
		}
		return handler.fetch(request);
	},
};
