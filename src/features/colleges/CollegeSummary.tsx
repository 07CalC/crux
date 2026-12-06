import { Link } from "@tanstack/react-router";
import type { CatalogCollege, CatalogEntry } from "../exams/catalog";
import { label } from "../explorer/labels";

function ClosingRank({
	ranks,
	boundary,
}: {
	ranks: NonNullable<CatalogCollege["closingRankExtremes"]>;
	boundary: "lowest" | "highest";
}) {
	const [first, ...rest] = ranks;
	const format = (value: string) =>
		Number(value).toLocaleString("en-IN", { maximumFractionDigits: 20 });
	if (!first) return <span className="college-stat-note">Unavailable</span>;

	return (
		<>
			<strong className="college-stat-value">{format(first[boundary])}</strong>
			<span className="college-stat-note">{label(first.rankList)}</span>
			{rest.length > 0 && (
				<details className="college-rank-lists">
					<summary>Other rank lists</summary>
					<ul>
						{rest.map((row) => (
							<li key={row.rankList}>
								<span>{label(row.rankList)}</span>
								<strong>{format(row[boundary])}</strong>
							</li>
						))}
					</ul>
				</details>
			)}
		</>
	);
}

export function CollegeSummary({
	exam,
	college,
}: {
	exam: CatalogEntry;
	college: CatalogCollege;
}) {
	const latestYear = college.coverage[0]?.year;
	const ranks = college.closingRankExtremes ?? [];
	const counsellings = new Map(
		college.coverage.map(({ slug, name }) => [slug, name]),
	);

	return (
		<section className="college-summary" aria-label="College summary">
			<dl className="college-stats">
				<div className="college-stat">
					<dt>Lowest closing rank</dt>
					<dd>
						<ClosingRank ranks={ranks} boundary="lowest" />
					</dd>
				</div>
				<div className="college-stat">
					<dt>Highest closing rank</dt>
					<dd>
						<ClosingRank ranks={ranks} boundary="highest" />
					</dd>
				</div>
				<div className="college-stat">
					<dt>Programmes with cutoffs</dt>
					<dd>
						<strong className="college-stat-value">
							{college.programmes.length.toLocaleString("en-IN")}
						</strong>
					</dd>
				</div>
				<div className="college-stat">
					<dt>Counsellings</dt>
					<dd>
						<ul className="college-stat-counsellings">
							{Array.from(counsellings, ([slug, name]) => (
								<li key={slug}>
									<Link
										className="entity-tag counselling-badge"
										data-entity={slug}
										to="/cnsls/$counselling"
										params={{ counselling: slug }}
										search={{ exam: exam.slug }}
									>
										{name}
									</Link>
								</li>
							))}
						</ul>
					</dd>
				</div>
			</dl>
			{latestYear !== undefined && (
				<p className="college-stat-note">
					Closing ranks for {latestYear} · OPEN · non-PwD · All India · All
					gender pools
				</p>
			)}
		</section>
	);
}
