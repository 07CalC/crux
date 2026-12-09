import { createFileRoute } from "@tanstack/react-router";
import { collegeSearch } from "../features/colleges/college-cutoffs";
import { ExamPage } from "../features/exams/ExamPages";
import { getExamPage } from "../features/exams/exam-page";
import { hasFilters, pageHead } from "../seo";

export const Route = createFileRoute("/inst/$institution/")({
	validateSearch: collegeSearch,
	staleTime: Infinity,
	preloadStaleTime: Infinity,
	loaderDeps: ({ search }) => ({ exam: search.exam }),
	loader: ({ params, deps }) =>
		getExamPage({ data: { ...params, ...deps, section: "colleges" } }),
	head: ({ loaderData, match }) => {
		if (loaderData?.kind !== "college") return {};
		const { college } = loaderData;
		const exams = loaderData.exams.map(({ name }) => name).join(", ");
		return pageHead({
			path: match.pathname,
			title: `${college.name} Admission Cutoffs`,
			description: `Explore ${college.name} admission cutoffs for ${exams}. Browse programmes, seat pools and historical trends from official sources.`,
			noIndex: hasFilters(collegeSearch.parse(match.search)),
		});
	},
	component: Page,
});

function Page() {
	return <ExamPage page={Route.useLoaderData()} />;
}
