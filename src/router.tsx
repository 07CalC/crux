import { createRouter as createTanStackRouter } from "@tanstack/react-router";
import { LoadingPage } from "./components/LoadingState";
import { NotFoundPage } from "./components/NotFoundState";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
	const router = createTanStackRouter({
		routeTree,
		scrollRestoration: true,
		notFoundMode: "root",
		defaultNotFoundComponent: NotFoundPage,
		defaultPendingComponent: LoadingPage,
		// Keep the current view mounted while new route data loads.
		defaultPendingMs: Infinity,
		scrollToTopSelectors: [
			'[data-scroll-restoration-id="cutoff-results"]',
			'[data-scroll-restoration-id="match-programmes"]',
		],
		defaultPreload: "intent",
		defaultPreloadStaleTime: 0,
	});

	return router;
}

declare module "@tanstack/react-router" {
	interface Register {
		router: ReturnType<typeof getRouter>;
	}
}
