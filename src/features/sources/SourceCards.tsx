import { formatAdmissionYears } from "../exams/catalog";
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
								<a href={url} data-official-source>
									<span className="source-link-label">
										Official cutoff results{" "}
										<span className="sr-only">for {counselling}</span>
									</span>
									<span className="source-link-years">
										{formatAdmissionYears(years)}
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
