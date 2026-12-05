import { createFileRoute } from "@tanstack/react-router";
import { collegeSearch } from "../features/colleges/college-cutoffs";
import { ExamPage } from "../features/exams/ExamPages";
import { examPageTitle, getExamPage } from "../features/exams/exam-page";

export const Route = createFileRoute("/exams/$exam/colleges/$institution/")({
	validateSearch: collegeSearch,
	staleTime: Infinity,
	preloadStaleTime: Infinity,
	loader: ({ params }) =>
		getExamPage({ data: { ...params, section: "colleges" } }),
	head: ({ loaderData }) => ({
		meta: [
			{
				title: loaderData
					? `${examPageTitle(loaderData)} | Crux`
					: "Exams | Crux",
			},
		],
	}),
	component: Page,
});

function Page() {
	return <ExamPage page={Route.useLoaderData()} />;
}
