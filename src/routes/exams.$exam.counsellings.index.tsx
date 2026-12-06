import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/exams/$exam/counsellings/")({
	beforeLoad: ({ params: { exam, ...params }, location }) => {
		throw redirect({
			to: "/cnsls",
			params,
			search: { ...location.search, exam },
			hash: location.hash,
			statusCode: 308,
		});
	},
});
