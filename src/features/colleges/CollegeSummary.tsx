import { Link } from "@tanstack/react-router";
import type { CatalogCollege, CatalogEntry } from "../exams/catalog";
import { label } from "../explorer/labels";

function AverageRank({
	ranks,
	boundary,
}: {
	ranks: CatalogCollege["rankAverages"];
	boundary: "opening" | "closing";
}) {
	const values = ranks.flatMap((rank) => {
		const value = rank[boundary];
		return value === null ? [] : [{ rankList: rank.rankList, value }];
	});
	const [first, ...rest] = values;
	const format = (value: string) =>
		Number(value).toLocaleString("en-IN", { maximumFractionDigits: 0 });
	if (!first)
		return <span className="college-stat-note">No published ranks</span>;

	return (
		<>
			<strong className="college-stat-value">{format(first.value)}</strong>
			<span className="college-stat-note">{label(first.rankList)}</span>
			{rest.length > 0 && (
				<details className="college-rank-lists">
					<summary>Other rank lists</summary>
					<ul>
						{rest.map((row) => (
							<li key={row.rankList}>
								<span>{label(row.rankList)}</span>
								<strong>{format(row.value)}</strong>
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
	const counsellings = new Map(
		college.coverage.map(({ slug, name }) => [slug, name]),
	);

	return (
		<section className="college-summary" aria-label="College summary">
			<dl className="college-stats">
				<div className="college-stat">
					<dt>Average opening rank</dt>
					<dd>
						<AverageRank ranks={college.rankAverages} boundary="opening" />
					</dd>
				</div>
				<div className="college-stat">
					<dt>Average closing rank</dt>
					<dd>
						<AverageRank ranks={college.rankAverages} boundary="closing" />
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
			<p className="college-stat-note">
				Rank averages use published values across all covered years, rounds and
				counsellings, grouped by rank list.
			</p>
		</section>
	);
}
