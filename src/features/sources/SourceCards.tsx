import type { groupSources } from "./source-groups";

export function SourceCards({
	sources,
	heading: Heading = "h2",
}: {
	sources: ReturnType<typeof groupSources>;
	heading?: "h2" | "h3";
}) {
	return (
		<div className="source-directory">
			{sources.map(({ counselling, publications }) => (
				<section className="source-card" key={counselling}>
					<Heading className="source-card-heading">{counselling}</Heading>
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
