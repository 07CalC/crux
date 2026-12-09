import { createFileRoute } from "@tanstack/react-router";
import { ExamPage } from "../features/exams/ExamPages";
import { getExamPage } from "../features/exams/exam-page";
import { pageHead } from "../seo";

export const Route = createFileRoute("/exams/")({
	loader: () => getExamPage({ data: {} }),
	head: () =>
		pageHead({
			path: "/exams",
			title: "Entrance Exams and Previous-Year Cutoffs",
			description:
				"Browse entrance exams with published admission cutoffs and explore their colleges, counselling processes and cutoff tables.",
		}),
	component: Page,
});

function Page() {
	return <ExamPage page={Route.useLoaderData()} />;
}
