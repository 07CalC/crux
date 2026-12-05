import { createFileRoute } from "@tanstack/react-router";
import { ExamPage } from "../features/exams/ExamPages";
import { examPageTitle, getExamPage } from "../features/exams/exam-page";

export const Route = createFileRoute("/exams/$exam/counsellings/$counselling/")(
	{
		loader: ({ params }) =>
			getExamPage({ data: { ...params, section: "counsellings" } }),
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
	},
);

function Page() {
	return <ExamPage page={Route.useLoaderData()} />;
}
