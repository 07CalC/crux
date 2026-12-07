import { createFileRoute } from "@tanstack/react-router";
import { collegeSearch } from "../features/colleges/college-cutoffs";
import { ExamPage } from "../features/exams/ExamPages";
import { examPageTitle, getExamPage } from "../features/exams/exam-page";

export const Route = createFileRoute("/inst/$institution/$programme")({
	validateSearch: collegeSearch.pick({
		exam: true,
		counselling: true,
		year: true,
		round: true,
	}),
	staleTime: Infinity,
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
			...(Object.values(match.search).some((value) => value !== undefined)
				? [{ name: "robots", content: "noindex, follow" }]
				: []),
		],
	}),
	component: Page,
});

function Page() {
	return <ExamPage page={Route.useLoaderData()} />;
}
