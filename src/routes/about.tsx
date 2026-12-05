import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/about")({
	head: () => ({ meta: [{ title: "About | Crux" }] }),
	component: About,
});

function About() {
	return (
		<main className="page-wrap about">
			<h1>About Crux</h1>
			<p>
				Crux brings historical college admission cutoffs together in one
				searchable place.
			</p>
			<h2>Where the data comes from</h2>
			<p>
				Each cutoff links to its official publication. The explorer shows the
				exam, counselling process, year, round and seat pool that apply to each
				record. Missing values are shown as an em dash.
			</p>
			<h2>How to read a cutoff</h2>
			<p>
				Compare values from the same exam and ranking system. An overall rank
				and a category rank can describe different positions, even when the
				numbers are the same. Historical cutoffs describe prior admissions and
				cannot determine future eligibility.
			</p>
			<Link to="/exams">Browse exams</Link>
		</main>
	);
}
