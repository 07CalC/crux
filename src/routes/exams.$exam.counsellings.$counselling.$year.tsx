import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute(
	"/exams/$exam/counsellings/$counselling/$year",
)({
	beforeLoad: ({ params: { exam, counselling, year }, location }) => {
		throw redirect({
			to: "/exams/$exam/cutoffs",
			params: { exam },
			search: { ...location.search, counselling, year: Number(year) },
			hash: location.hash,
			statusCode: 308,
		});
	},
});
