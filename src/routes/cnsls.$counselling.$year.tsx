import { createFileRoute } from "@tanstack/react-router";
import { catalogSearch } from "../features/exams/catalog-search";
import { ExamPage } from "../features/exams/ExamPages";
import { examPageTitle, getExamPage } from "../features/exams/exam-page";

export const Route = createFileRoute("/cnsls/$counselling/$year")({
	validateSearch: catalogSearch,
	loaderDeps: ({ search }) => ({ exam: search.exam }),
	loader: ({ params, deps }) =>
		getExamPage({ data: { ...params, ...deps, section: "counsellings" } }),
	head: ({ loaderData, match }) => ({
		meta: [
			{
				title: loaderData
					? `${examPageTitle(loaderData)} | Crux`
					: "Counsellings | Crux",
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
