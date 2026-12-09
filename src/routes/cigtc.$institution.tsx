import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/cigtc/$institution")({
	beforeLoad: ({ location, params }) => {
		throw redirect({
			to: "/cutoff-check/$institution",
			params: { institution: params.institution },
			search: location.search,
			hash: location.hash,
			statusCode: 308,
		});
	},
});
