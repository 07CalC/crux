import { createFileRoute, Link } from "@tanstack/react-router";
import { getPublishedSources } from "../features/exams/exam-page";
import { SourceCards } from "../features/sources/SourceCards";
import { pageHead } from "../seo";

export const Route = createFileRoute("/sources")({
	loader: () => getPublishedSources(),
	staleTime: Infinity,
	preloadStaleTime: Infinity,
	head: () =>
		pageHead({
			path: "/sources",
			title: "Official Cutoff Data Sources",
			description:
				"Find the official admission cutoff reports behind Crux, with links by counselling process, exam and year.",
		}),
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
				<SourceCards sources={sources} bento />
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
