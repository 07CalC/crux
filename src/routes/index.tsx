import { createFileRoute, Link } from "@tanstack/react-router";
import { ExamLinks } from "../features/exams/ExamPages";
import { getExamPage } from "../features/exams/exam-page";

export const Route = createFileRoute("/")({
	loader: () => getExamPage({ data: {} }),
	component: Home,
});

function Home() {
	const page = Route.useLoaderData();
	return (
		<main className="page-wrap home">
			<h1>Historical admission cutoffs</h1>
			<p>
				Choose an exam to browse colleges, counselling processes and past
				cutoffs.
			</p>
			<Link to="/cigtc" className="button button-accent college-match-cta">
				Which colleges can I get into? <span aria-hidden="true">→</span>
			</Link>
			{page.kind === "exams" && <ExamLinks exams={page.exams} />}
		</main>
	);
}
