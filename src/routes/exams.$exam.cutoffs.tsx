import { createFileRoute } from "@tanstack/react-router";
import { Explore, ExploreError } from "../features/explorer/Explore";
import { getExplorer } from "../features/explorer/explorer";
import { explorerSearch } from "../features/explorer/search";
import { hasFilters, pageHead } from "../seo";

export const Route = createFileRoute("/exams/$exam/cutoffs")({
	validateSearch: explorerSearch,
	loaderDeps: ({ search }) => search,
	loader: async ({ params, deps, parentMatchPromise }) => {
		const parent = await parentMatchPromise;
		return {
			data: await getExplorer({ data: { exam: params.exam, search: deps } }),
			examName: parent?.loaderData?.exam?.name ?? params.exam,
		};
	},
	head: ({ match, loaderData }) => {
		if (!loaderData) return {};
		const { examName } = loaderData;
		return pageHead({
			path: match.pathname,
			title: `${examName} Previous-Year Cutoffs`,
			description: `Find published ${examName} opening and closing cutoffs. Filter by counselling, admission year, round, college, programme and seat pool.`,
			noIndex: hasFilters(explorerSearch.parse(match.search)),
		});
	},
	errorComponent: ExploreError,
	component: Cutoffs,
});

function Cutoffs() {
	const { exam } = Route.useParams();
	const search = Route.useSearch();
	const { data, examName } = Route.useLoaderData();
	const navigate = Route.useNavigate();
	return (
		<Explore
			exam={exam}
			examName={examName}
			search={search}
			data={data}
			onNavigate={(next) => void navigate({ search: next, resetScroll: false })}
		/>
	);
}
