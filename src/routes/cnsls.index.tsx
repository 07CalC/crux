import { createFileRoute } from "@tanstack/react-router";
import { catalogSearch } from "../features/exams/catalog-search";
import { ExamPage } from "../features/exams/ExamPages";
import { getExamPage } from "../features/exams/exam-page";
import { pageHead } from "../seo";

export const Route = createFileRoute("/cnsls/")({
	validateSearch: catalogSearch,
	loaderDeps: ({ search }) => ({ exam: search.exam }),
	loader: ({ params, deps }) =>
		getExamPage({ data: { ...params, ...deps, section: "counsellings" } }),
	head: ({ loaderData, match }) => {
		if (loaderData?.kind !== "counsellings") return {};
		const exam = loaderData.exam?.name;
		return pageHead({
			path: match.pathname,
			title: exam
				? `${exam} Admission Counselling`
				: "Admission Counselling and Cutoffs",
			description: exam
				? `Browse counselling processes with published ${exam} cutoffs by admission year and round.`
				: "Browse Indian college admission counselling processes. Find participating exams and published cutoffs by admission year and round.",
			noIndex: Boolean(match.search.exam),
		});
	},
	component: Page,
});

function Page() {
	return <ExamPage page={Route.useLoaderData()} />;
}
