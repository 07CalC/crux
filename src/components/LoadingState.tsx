import { useRouterState } from "@tanstack/react-router";

export function usePendingNavigation() {
	return useRouterState({
		select: ({ isLoading, location, resolvedLocation }) =>
			!isLoading || !resolvedLocation
				? undefined
				: location.pathname !== resolvedLocation.pathname
					? "page"
					: location.searchStr !== resolvedLocation.searchStr
						? "results"
						: undefined,
	});
}

export function LoadingState({ message = "Loading…" }: { message?: string }) {
	return (
		<output className="loading-status">
			<span className="loading-meter" aria-hidden="true" />
			{message}
		</output>
	);
}

export function LoadingProgrammeTable({ message }: { message: string }) {
	return (
		<>
			<LoadingState message={message} />
			<div className="loading-matrix" aria-hidden="true">
				<div className="loading-row loading-table-heading">
					<span />
					<span />
					<span />
					<span />
				</div>
				{[1, 2, 3, 4, 5].map((row) => (
					<div className="loading-row" key={row}>
						<span />
						<span />
						<span />
						<span />
					</div>
				))}
			</div>
		</>
	);
}

export function LoadingPage() {
	return (
		<main className="page-wrap state-page loading-page">
			<div className="loading-card">
				<LoadingState message="Loading page…" />
			</div>
		</main>
	);
}
