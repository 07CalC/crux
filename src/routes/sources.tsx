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
		<main className="page-wrap about">
			<h1>Data sources</h1>
			<p>
				Official cutoff publications used by Crux. The years shown are those
				imported from each publication.
			</p>
			{sources.length ? (
				<ul className="catalog-list source-directory">
					{sources.map(({ counselling, url, years }) => (
						<li key={JSON.stringify([counselling, url])}>
							<a href={url}>
								{counselling} cutoff results ({years.join(", ")})
							</a>
						</li>
					))}
				</ul>
			) : (
				<p>Source links are currently unavailable.</p>
			)}
			<Link to="/cnsls">Browse counselling coverage</Link>
		</main>
	);
}
