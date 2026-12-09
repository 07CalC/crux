import { createFileRoute } from "@tanstack/react-router";
import { catalogSearch } from "../features/exams/catalog-search";
import { ExamPage } from "../features/exams/ExamPages";
import { getExamPage } from "../features/exams/exam-page";
import { pageHead } from "../seo";

export const Route = createFileRoute("/cnsls/$counselling/")({
	validateSearch: catalogSearch,
	loaderDeps: ({ search }) => ({ exam: search.exam }),
	loader: ({ params, deps }) =>
		getExamPage({ data: { ...params, ...deps, section: "counsellings" } }),
	head: ({ loaderData, match }) => {
		if (loaderData?.kind !== "counselling") return {};
		const { counselling } = loaderData;
		const exams = loaderData.exams.map(({ name }) => name).join(", ");
		return pageHead({
			path: match.pathname,
			title: `${counselling.name} Previous-Year Cutoffs`,
			description: `Find published ${counselling.name} admission cutoffs for ${exams}. Browse available years and rounds and open the cutoff tables by exam.`,
			noIndex: Boolean(match.search.exam),
		});
	},
	component: Page,
});

function Page() {
	return <ExamPage page={Route.useLoaderData()} />;
}
