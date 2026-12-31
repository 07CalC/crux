import { createFileRoute, Link } from "@tanstack/react-router";
import { ExamLinks } from "../features/exams/ExamPages";
import { getHomePage } from "../features/exams/exam-page";
import { HomeCommunities } from "../features/home/HomeCommunities";
import { HomeCutoffPreview } from "../features/home/HomeCutoffPreview";
import {
	HomeCutoffGuide,
	HomeQuestions,
	HomeSources,
	HomeStartingPoints,
} from "../features/home/HomeGuide";
import { homeDescription, homeTitle, pageHead } from "../seo";
import { siteUrl } from "../site";

export const Route = createFileRoute("/")({
	loader: () => getHomePage(),
	staleTime: Infinity,
	preloadStaleTime: Infinity,
	head: () => {
		const head = pageHead({
			path: "/",
			title: homeTitle,
			socialTitle: "Find your place | Crux",
			description: homeDescription,
		});
		return {
			...head,
			scripts: [
				{
					type: "application/ld+json",
					children: JSON.stringify({
						"@context": "https://schema.org",
						"@type": "WebSite",
						name: "Crux",
						url: siteUrl("/"),
					}),
				},
			],
		};
	},
	component: Home,
});

function Home() {
	const { exams, previews, collegeCount, yearCount } = Route.useLoaderData();
	const featuredExams = exams.slice(0, 4);
	return (
		<main className="home">
			<section className="home-hero" aria-labelledby="home-title">
				<div className="page-wrap home-hero-layout">
					<div className="home-hero-copy">
						<h1 id="home-title">
							Find your <mark>cutoff</mark>
						</h1>
						<p>
							Explore college admission cutoffs by exam, college and programme.
							See how your rank or score compares with published results.
						</p>
						<div className="home-actions">
							<Link
								to="/cutoff-check"
								className="button button-accent college-match-cta"
							>
								Check my rank or score <span aria-hidden="true">→</span>
							</Link>
							<a href="#home-exams" className="button college-match-cta">
								Browse exams <span aria-hidden="true">↓</span>
							</a>
						</div>
						{collegeCount > 0 && (
							<dl className="home-coverage" aria-label="Published coverage">
								<div>
									<dt>Colleges</dt>
									<dd>{collegeCount.toLocaleString("en-IN")}</dd>
								</div>
								<div>
									<dt>Exams</dt>
									<dd>{exams.length.toLocaleString("en-IN")}</dd>
								</div>
								<div>
									<dt>Admission years</dt>
									<dd>{yearCount.toLocaleString("en-IN")}</dd>
								</div>
							</dl>
						)}
					</div>
					<HomeCutoffPreview options={previews} />
				</div>
			</section>
			<section
				id="home-exams"
				className="page-wrap home-section home-exams"
				aria-labelledby="home-exams-heading"
			>
				<div className="home-section-heading">
					<h2 id="home-exams-heading">Browse by exam</h2>
					<div className="home-actions">
						<Link to="/inst" className="button">
							Colleges
						</Link>
						<Link to="/cnsls" className="button">
							Counsellings
						</Link>
						{exams.length > featuredExams.length && (
							<Link to="/exams" className="button">
								See more exams
							</Link>
						)}
					</div>
				</div>
				{featuredExams.length ? (
					<ExamLinks exams={featuredExams} showYears />
				) : (
					<p>Exam coverage is currently unavailable.</p>
				)}
			</section>
			<HomeSources />
			<HomeStartingPoints />
			<HomeCutoffGuide />
			<HomeCommunities />
			<HomeQuestions />
		</main>
	);
}
