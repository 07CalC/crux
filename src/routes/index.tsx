import { createFileRoute, Link } from "@tanstack/react-router";
import { ExamLinks } from "../features/exams/ExamPages";
import { getHomePage } from "../features/exams/exam-page";
import { HomeCommunities } from "../features/home/HomeCommunities";
import { HomeCutoffPreview } from "../features/home/HomeCutoffPreview";

export const Route = createFileRoute("/")({
	loader: () => getHomePage(),
	staleTime: Infinity,
	preloadStaleTime: Infinity,
	component: Home,
});

function Home() {
	const { exams, previews, collegeCount, yearCount } = Route.useLoaderData();
	return (
		<main className="home">
			<section className="home-hero" aria-labelledby="home-title">
				<div className="page-wrap home-hero-layout">
					<div className="home-hero-copy">
						<h1 id="home-title">
							Find your <mark>cutoff.</mark>
						</h1>
						<p>
							Explore past admission cutoffs across India. Check your rank or
							score against published results, or browse by exam and college.
						</p>
						<div className="home-actions">
							<Link
								to="/cigtc"
								className="button button-accent college-match-cta"
							>
								Check my results <span aria-hidden="true">→</span>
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
					<div>
						<h2 id="home-exams-heading">Browse by exam</h2>
						<p>
							Find past cutoffs, participating colleges and counselling rounds.
						</p>
					</div>
					<div className="home-actions">
						<Link to="/inst" className="button">
							Browse colleges
						</Link>
						<Link to="/cnsls" className="button">
							Browse counsellings
						</Link>
					</div>
				</div>
				{exams.length ? (
					<ExamLinks exams={exams} />
				) : (
					<p>Exam coverage is currently unavailable.</p>
				)}
			</section>
			<HomeCommunities />
			<section
				className="page-wrap home-section home-final-cta"
				aria-labelledby="home-final-heading"
			>
				<h2 id="home-final-heading">Have your rank or score?</h2>
				<Link to="/cigtc" className="button college-match-cta">
					Find historical matches <span aria-hidden="true">→</span>
				</Link>
			</section>
		</main>
	);
}
