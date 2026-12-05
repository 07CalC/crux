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
		defaultPendingMs: 200,
		defaultPendingMinMs: 250,
		scrollToTopSelectors: ['[data-scroll-restoration-id="cutoff-results"]'],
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
