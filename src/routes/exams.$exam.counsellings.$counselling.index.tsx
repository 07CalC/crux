import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/exams/$exam/counsellings/$counselling/")(
	{
		beforeLoad: ({ params: { exam, ...params }, location }) => {
			throw redirect({
				to: "/cnsls/$counselling",
				params,
				search: { ...location.search, exam },
				hash: location.hash,
				statusCode: 308,
			});
		},
	},
);
