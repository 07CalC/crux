export function LoadingState({
	message = "Loading…",
	layout = "page",
}: {
	message?: string;
	layout?: "page" | "table";
}) {
	return (
		<div className="loading-state" data-layout={layout}>
			<output className="loading-message">{message}</output>
			<div className="loading-preview" aria-hidden="true">
				{[0, 1, 2, 3].map((row) => (
					<div className="loading-row" key={row}>
						<span />
						{layout === "table" && (
							<>
								<span />
								<span />
							</>
						)}
					</div>
				))}
			</div>
		</div>
	);
}

export function LoadingPage() {
	return (
		<main className="page-wrap state-page">
			<LoadingState />
		</main>
	);
}
