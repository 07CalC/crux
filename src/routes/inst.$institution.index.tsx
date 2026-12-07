import { createFileRoute } from "@tanstack/react-router";
import { collegeSearch } from "../features/colleges/college-cutoffs";
import { ExamPage } from "../features/exams/ExamPages";
import { examPageTitle, getExamPage } from "../features/exams/exam-page";

export const Route = createFileRoute("/inst/$institution/")({
	validateSearch: collegeSearch,
	staleTime: Infinity,
	preloadStaleTime: Infinity,
	loaderDeps: ({ search }) => ({ exam: search.exam }),
	loader: ({ params, deps }) =>
		getExamPage({ data: { ...params, ...deps, section: "colleges" } }),
	head: ({ loaderData, match }) => ({
		meta: [
			{
				title: loaderData
					? `${examPageTitle(loaderData)} | Crux`
					: "Colleges | Crux",
			},
			...(match.search.exam
				? [{ name: "robots", content: "noindex, follow" }]
				: []),
		],
	}),
	component: Page,
});

function Page() {
	return <ExamPage page={Route.useLoaderData()} />;
}
