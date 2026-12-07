import handler from "@tanstack/react-start/server-entry";

export default {
	async fetch(request: Request, env: { ASSETS?: Fetcher }) {
		const url = new URL(request.url);
		if (
			env.ASSETS &&
			(request.method === "GET" || request.method === "HEAD") &&
			!url.search &&
			(/^(?:\/inst|\/cnsls|\/cigtc)(?:\/|$)/.test(url.pathname) ||
				/^\/exams\/[^/]+\/cutoffs\/?$/.test(url.pathname))
		) {
			// Filtered URLs use TanStack Start so prerendered assets cannot mask their search parameters.
			const asset = await env.ASSETS.fetch(request);
			if (asset.status !== 404) return asset;
		}
		return handler.fetch(request);
	},
};
