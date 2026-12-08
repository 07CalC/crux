import { createFileRoute, Link } from "@tanstack/react-router";
import { ExamLinks } from "../features/exams/ExamPages";
import { getHomePage } from "../features/exams/exam-page";
import { HomeCommunities } from "../features/home/HomeCommunities";
import { HomeCutoffPreview } from "../features/home/HomeCutoffPreview";
import { SearchTrigger } from "../features/search/GlobalSearch";

export const Route = createFileRoute("/")({
	loader: () => getHomePage(),
	staleTime: Infinity,
	preloadStaleTime: Infinity,
	component: Home,
});

function Home() {
	const { exams, previews } = Route.useLoaderData();
	return (
		<main className="home">
			<section className="home-hero" aria-labelledby="home-title">
				<div className="page-wrap home-hero-layout">
					<div className="home-hero-copy">
						<h1 id="home-title">
							Find your <mark>cutoff.</mark>
						</h1>
						<p>
							Explore published admission cutoffs from previous years across
							India.
						</p>
					</div>
					<div className="home-hero-search">
						<SearchTrigger home />
						<Link to="/cigtc" className="button college-match-cta">
							Check my rank or score <span aria-hidden="true">→</span>
						</Link>
					</div>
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
					</div>
				</div>
				{exams.length ? (
					<ExamLinks exams={exams} cutoffs />
				) : (
					<p>Exam coverage is currently unavailable.</p>
				)}
			</section>
			{previews.length > 0 && (
				<div className="page-wrap home-section">
					<HomeCutoffPreview options={previews} />
				</div>
			)}
			<HomeCommunities />
		</main>
	);
}
