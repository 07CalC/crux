import { createFileRoute, Outlet, useMatches } from "@tanstack/react-router";
import { ExamNavigation } from "../features/exams/ExamPages";
import { getExamPage } from "../features/exams/exam-page";

export const Route = createFileRoute("/exams/$exam")({
	loader: ({ params }) => getExamPage({ data: params }),
	component: ExamLayout,
});

function ExamLayout() {
	const page = Route.useLoaderData();
	const isOverview = useMatches({
		select: (matches) =>
			matches.some((match) => match.routeId === "/exams/$exam/"),
	});
	return (
		<>
			{page.kind === "exam" && !isOverview && (
				<ExamNavigation exam={page.exam} />
			)}
			<Outlet />
		</>
	);
}
