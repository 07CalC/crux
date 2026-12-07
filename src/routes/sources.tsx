import { createFileRoute, Link } from "@tanstack/react-router";
import { getPublishedSources } from "../features/exams/exam-page";

export const Route = createFileRoute("/sources")({
	loader: () => getPublishedSources(),
	staleTime: Infinity,
	preloadStaleTime: Infinity,
	head: () => ({ meta: [{ title: "Data sources | Crux" }] }),
	component: Sources,
});

function Sources() {
	const sources = Route.useLoaderData();
	return (
		<main className="page-wrap sources-page">
			<header className="sources-header">
				<div>
					<h1>Data sources</h1>
					<p>
						Open the original cutoff publications and see which years Crux
						imported from each.
					</p>
				</div>
				<Link to="/cnsls" className="button">
					Browse counsellings <span aria-hidden="true">→</span>
				</Link>
			</header>
			{sources.length ? (
				<div className="source-directory">
					{sources.map(({ counselling, publications }) => (
						<section className="source-card" key={counselling}>
							<h2>{counselling}</h2>
							<ul>
								{publications.map(({ url, years }) => (
									<li key={url}>
										<a href={url}>
											<span className="source-link-label">
												Official cutoff results{" "}
												<span className="sr-only">for {counselling}</span>
											</span>
											<span className="source-link-years">
												{formatYears(years)}
											</span>
											<span className="source-link-arrow" aria-hidden="true">
												↗
											</span>
										</a>
									</li>
								))}
							</ul>
						</section>
					))}
				</div>
			) : (
				<p>Source links are currently unavailable.</p>
			)}
			<p className="sources-note">
				Use the official publication to verify any cutoff before making an
				admission decision. <Link to="/about">How Crux collects the data</Link>
			</p>
		</main>
	);
}

function formatYears(years: number[]) {
	const first = years[0];
	const last = years.at(-1);
	return first !== undefined &&
		last !== undefined &&
		years.length > 1 &&
		last - first + 1 === years.length
		? `${first}–${last}`
		: years.join(", ");
}
