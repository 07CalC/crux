import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/cigtc/")({
	beforeLoad: ({ location }) => {
		throw redirect({
			to: "/cutoff-check",
			search: location.search,
			hash: location.hash,
			statusCode: 308,
		});
	},
});
