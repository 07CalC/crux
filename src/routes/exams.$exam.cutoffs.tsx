import { createFileRoute } from "@tanstack/react-router";
import {
	Explore,
	ExploreError,
	ExplorePending,
} from "../features/explorer/Explore";
import { getExplorer } from "../features/explorer/explorer";
import { explorerSearch } from "../features/explorer/search";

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
	head: ({ match, loaderData }) => ({
		meta: [
			{ title: `${loaderData?.examName ?? "Exam"} cutoffs | Crux` },
			{
				name: "description",
				content:
					"Browse historical admission cutoffs and their official sources.",
			},
			...(Object.values(match.search).some((value) => value !== undefined)
				? [{ name: "robots", content: "noindex, follow" }]
				: []),
		],
	}),
	pendingComponent: ExplorePending,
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
			onNavigate={(next) => void navigate({ search: next })}
		/>
	);
}
