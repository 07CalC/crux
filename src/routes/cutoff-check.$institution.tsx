import { createFileRoute } from "@tanstack/react-router";
import { CollegeMatch } from "../features/colleges/CollegeMatch";
import {
	getCollegeMatches,
	getCollegeMatchPage,
} from "../features/colleges/college-match.functions";
import {
	collegeMatchSearch,
	decodeMatchResults,
} from "../features/colleges/college-match-search";
import { pageHead } from "../seo";

export const Route = createFileRoute("/cutoff-check/$institution")({
	validateSearch: collegeMatchSearch,
	loaderDeps: ({ search }) => ({
		result: search.result,
		page: search.page ?? 1,
		filters: { q: search.q, strength: search.strength },
	}),
	loader: async ({ params, deps, abortController }) => {
		const submitted = decodeMatchResults(deps.result);
		const college = await getCollegeMatchPage({ data: params });
		const comparison = submitted.length
			? await getCollegeMatches({
					data: {
						institution: params.institution,
						entries: submitted,
						page: deps.page,
						filters: deps.filters,
					},
					signal: abortController.signal,
				})
			: undefined;
		return { college, comparison, submitted };
	},
	head: ({ loaderData, match }) => {
		if (!loaderData) return {};
		const { college } = loaderData;
		return pageHead({
			path: match.pathname,
			title: `${college.name} Cutoff Checker`,
			description: `Compare your rank or score with published closing cutoffs for programmes at ${college.name}.`,
			noIndex: true,
		});
	},
	component: Page,
});

function Page() {
	const { college, comparison, submitted } = Route.useLoaderData();
	const { result, q, strength } = Route.useSearch();
	const navigate = Route.useNavigate();
	return (
		<CollegeMatch
			key={`${college.slug}/${result ?? ""}`}
			college={college}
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
