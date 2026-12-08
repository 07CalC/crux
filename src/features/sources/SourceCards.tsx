import { formatAdmissionYears } from "../exams/catalog";
import type { groupSources } from "./source-groups";

export function SourceCards({
	sources,
	heading: Heading = "h2",
	bento = false,
}: {
	sources: ReturnType<typeof groupSources>;
	heading?: "h2" | "h3";
	bento?: boolean;
}) {
	const cards = bento
		? [...sources].sort(
				(left, right) => right.publications.length - left.publications.length,
			)
		: sources;

	return (
		<div
			className={
				bento ? "source-directory source-directory-bento" : "source-directory"
			}
		>
			{cards.map(({ counselling, publications }) => (
				<section
					className="source-card"
					key={counselling}
					data-entity={
						bento
							? counselling
									.toLowerCase()
									.replace(/ counselling$/, "")
									.replaceAll(" ", "-")
							: undefined
					}
				>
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
