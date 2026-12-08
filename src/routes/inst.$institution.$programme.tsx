import { createFileRoute, useRouter } from "@tanstack/react-router";
import { NotFoundState } from "../components/NotFoundState";
import { ProgrammePage } from "../features/programmes/ProgrammePage";
import { programmeSearch } from "../features/programmes/programme-data";
import { getProgrammePage } from "../features/programmes/programme-page";

export const Route = createFileRoute("/inst/$institution/$programme")({
	validateSearch: programmeSearch,
	loaderDeps: ({ search }) => search,
	loader: ({ params, deps, abortController }) =>
		getProgrammePage({
			data: { ...params, ...deps },
			signal: abortController.signal,
		}),
	head: ({ loaderData, match }) => ({
		meta: [
			{
				title: loaderData
					? `${loaderData.programme.name} · ${loaderData.college.name} | Crux`
					: "Programme cutoffs | Crux",
			},
			...(Object.values(match.search).some((value) => value !== undefined)
				? [{ name: "robots", content: "noindex, follow" }]
				: []),
		],
	}),
	component: Page,
	errorComponent: ProgrammeError,
});

function Page() {
	return <ProgrammePage page={Route.useLoaderData()} />;
}

function ProgrammeError() {
	const router = useRouter();
	return (
		<main className="page-wrap state-page">
			<NotFoundState
				heading="h1"
				title="Programme cutoffs could not be loaded"
				description="Try loading the selected cutoffs again."
			>
				<button
					type="button"
					className="button"
					onClick={() => void router.invalidate()}
				>
					Try again
				</button>
			</NotFoundState>
		</main>
	);
}
