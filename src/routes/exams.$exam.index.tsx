import { createFileRoute } from "@tanstack/react-router";
import { ExamPage } from "../features/exams/ExamPages";
import { getExamPage } from "../features/exams/exam-page";
import { pageHead } from "../seo";

export const Route = createFileRoute("/exams/$exam/")({
	loader: ({ params }) =>
		getExamPage({ data: { ...params, section: "overview" } }),
	head: ({ loaderData, match }) => {
		const exam =
			loaderData?.kind === "overview" ? loaderData.exam.name : undefined;
		if (!exam) return {};
		return pageHead({
			path: match.pathname,
			title: `${exam} Admission Cutoffs and Colleges`,
			description: `Explore ${exam} admission cutoffs, participating colleges and counselling processes. Find historical opening and closing values with official sources.`,
		});
	},
	component: Page,
});

function Page() {
	return <ExamPage page={Route.useLoaderData()} />;
}
