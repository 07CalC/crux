import { createFileRoute, useRouter } from "@tanstack/react-router";
import { CollegeMatch } from "../features/colleges/CollegeMatch";
import { getAllCollegeMatches } from "../features/colleges/college-match.functions";
import {
	collegeMatchSearch,
	decodeMatchResults,
} from "../features/colleges/college-match-search";
import { hasFilters, pageHead } from "../seo";

export const Route = createFileRoute("/cutoff-check/")({
	validateSearch: collegeMatchSearch,
	loaderDeps: ({ search }) => ({
		result: search.result,
		page: search.page ?? 1,
		filters: { q: search.q, strength: search.strength },
	}),
	loader: async ({ deps, abortController }) => {
		const submitted = decodeMatchResults(deps.result);
		const comparison = submitted.length
			? await getAllCollegeMatches({
					data: { entries: submitted, page: deps.page, filters: deps.filters },
					signal: abortController.signal,
				})
			: undefined;
		return { comparison, submitted };
	},
	head: ({ loaderData, match }) => {
		if (!loaderData) return {};
		return pageHead({
			path: match.pathname,
			title: "College Cutoff Checker by Rank or Score",
			description:
				"Compare your entrance exam rank or score with published closing cutoffs across colleges and programmes.",
			noIndex: hasFilters(collegeMatchSearch.parse(match.search)),
		});
	},
	errorComponent: MatchError,
	component: Page,
});

function Page() {
	const { comparison, submitted } = Route.useLoaderData();
	const { result, q, strength } = Route.useSearch();
	const navigate = Route.useNavigate();
	return (
		<CollegeMatch
			key={result ?? ""}
			comparison={comparison}
			submitted={submitted}
			filters={{ q, strength }}
			onCheck={(next, filters) =>
				navigate({
					search: { ...filters, result: next },
					hash: result ? undefined : "match-results",
				})
			}
		/>
	);
}

function MatchError() {
	const router = useRouter();
	return (
		<main className="page-wrap college-match-page">
			<h1>Could not check the cutoffs</h1>
			<p>Try again to compare your results with published cutoffs.</p>
			<div>
				<button
					className="button"
					type="button"
					onClick={() => void router.invalidate()}
				>
					Try again
				</button>
			</div>
		</main>
	);
}
