import { createFileRoute } from "@tanstack/react-router";
import { catalogSearch } from "../features/exams/catalog-search";
import { ExamPage } from "../features/exams/ExamPages";
import { getExamPage } from "../features/exams/exam-page";
import { pageHead } from "../seo";

export const Route = createFileRoute("/inst/")({
	validateSearch: catalogSearch,
	loaderDeps: ({ search }) => ({ exam: search.exam }),
	loader: ({ params, deps }) =>
		getExamPage({ data: { ...params, ...deps, section: "colleges" } }),
	head: ({ loaderData, match }) => {
		if (loaderData?.kind !== "colleges") return {};
		const exam = loaderData.exam?.name;
		return pageHead({
			path: match.pathname,
			title: exam
				? `${exam} Colleges and Cutoffs`
				: "Colleges and Admission Cutoffs",
			description: exam
				? `Browse colleges with published ${exam} admission cutoffs and explore their programmes and cutoff history.`
				: "Browse Indian colleges with published admission cutoffs. Search by college or filter by exam to find programme-level cutoff history.",
			noIndex: Boolean(match.search.exam),
		});
	},
	component: Page,
});

function Page() {
	return <ExamPage page={Route.useLoaderData()} />;
}
