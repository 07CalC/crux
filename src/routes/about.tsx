import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "../seo";

export const Route = createFileRoute("/about")({
	head: () =>
		pageHead({
			path: "/about",
			title: "About Crux",
			description:
				"Learn how Crux collects and presents official college admission cutoffs, and how to interpret historical results.",
		}),
	component: About,
});

function About() {
	return (
		<main className="page-wrap about">
			<h1>About Crux</h1>
			<p>
				Crux is a free, independent reference for historical college admission
				cutoffs in India. It brings published results from multiple counselling
				portals together so you can find and compare them in one place.
			</p>
			<h2>What you can do on Crux</h2>
			<ul>
				<li>Browse past cutoffs by exam, college and programme.</li>
				<li>
					Filter results by year, round, counselling process and seat pool.
				</li>
				<li>
					See how a college’s ranks changed across years and compare your result
					with past closing cutoffs.
				</li>
			</ul>
			<h2>Scope and limits</h2>
			<p>
				Crux operates independently of exam authorities, counselling bodies and
				colleges. Applications, choice filling, seat allocation and official
				eligibility decisions belong to the relevant admission authority. Crux’s
				result checker compares numbers against historical records. It cannot
				tell you whether you qualify or will receive a seat.
			</p>
			<p>
				Crux focuses on cutoff data. College rankings, reviews, placement
				statistics and personal counselling are outside that scope.
			</p>
			<h2>Where the data comes from</h2>
			<p>
				Crux uses automated scripts to scrape publicly accessible cutoff tables
				from official admissions portals. The scripts put records into a common
				format while preserving details such as the year, round, ranking system
				and seat pool. Missing values appear as an em dash. You can follow the
				source links to check the original publications.
			</p>
			<h2>How to read a cutoff</h2>
			<p>
				Compare results from the same exam, ranking system and seat pool. An
				overall rank and a category rank can describe different positions even
				when the numbers are the same. Ranks, scores and percentiles each use
				their own scale.
			</p>
			<section className="about-notice" aria-labelledby="about-verification">
				<h2 id="about-verification">
					Check the official source before you decide
				</h2>
				<p>
					Automated collection can miss rows or introduce errors, and
					authorities can revise their publications after an import. If values
					differ, use the official publication. Check the latest rules,
					deadlines and cutoffs on the official portal before submitting
					choices, paying fees or making any final admission decision.
				</p>
				<p>
					Crux provides this information as a reference and, to the extent
					permitted by law, accepts no responsibility for discrepancies or
					decisions made in reliance on it.
				</p>
				<Link to="/sources">Browse official sources</Link>
			</section>
		</main>
	);
}
