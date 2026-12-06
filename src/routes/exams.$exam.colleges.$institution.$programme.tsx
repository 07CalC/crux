import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute(
	"/exams/$exam/colleges/$institution/$programme",
)({
	beforeLoad: ({ params: { exam, ...params }, location }) => {
		throw redirect({
			to: "/inst/$institution/$programme",
			params,
			search: { ...location.search, exam },
			hash: location.hash,
			statusCode: 308,
		});
	},
});
