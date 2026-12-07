import { Link } from "@tanstack/react-router";
import { useState } from "react";
import type {
	CatalogCollege,
	CatalogEntry,
	CollegeClosingExtremes,
} from "../exams/catalog";
import { label } from "../explorer/labels";
import {
	cutoffMetricKey,
	cutoffMetricLabel,
	cutoffNumber,
} from "./college-cutoff-metric";
import { seatPoolLabel } from "./college-seat-pool";

function closingLabel(cutoff: CollegeClosingExtremes) {
	const pool = seatPoolLabel(cutoff);
	return [
		cutoffMetricLabel(cutoff),
		cutoff.kind !== "rank" && pool !== "Cutoffs" ? pool : null,
	]
		.filter(Boolean)
		.join(" · ");
}

function ClosingCutoff({
	cutoffs,
	boundary,
}: {
	cutoffs: CollegeClosingExtremes[];
	boundary: "lowest" | "highest";
}) {
	const [first, ...rest] = cutoffs;
	if (!first) return <span className="college-stat-note">Unavailable</span>;

	return (
		<>
			<strong className="college-stat-value">
				{cutoffNumber.format(Number(first[boundary]))}
			</strong>
			<span className="college-stat-note">{closingLabel(first)}</span>
			{rest.length > 0 && (
				<details className="college-rank-lists">
					<summary>
						{cutoffs.every(({ kind }) => kind === "rank")
							? "Other rank lists"
							: "Other cutoff series"}
					</summary>
					<ul>
						{rest.map((row) => (
							<li
								key={JSON.stringify([
									cutoffMetricKey(row),
									row.category,
									row.pwd_status,
									row.seat_pool_attributes,
								])}
							>
								<span>{closingLabel(row)}</span>
								<strong>{cutoffNumber.format(Number(row[boundary]))}</strong>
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
	const [chosenQuota, setChosenQuota] = useState<string>();
	const latestYear = college.coverage[0]?.year;
	const quotas = college.closingCutoffsByQuota ?? [];
	const latestCutoffs = quotas.flatMap(({ cutoffs }) => cutoffs);
	const rankSummary = latestCutoffs.length
		? latestCutoffs.every(({ kind }) => kind === "rank")
		: college.cutoffTrends?.some(({ series }) =>
				series.some(({ kind }) => kind === "rank"),
			);
	const hasAllIndia = quotas.some(({ quota }) => quota === "ai");
	const selectedQuota =
		chosenQuota ??
		(rankSummary || hasAllIndia ? "ai" : (quotas[0]?.quota ?? ""));
	const cutoffs =
		quotas.find(({ quota }) => (quota ?? "") === selectedQuota)?.cutoffs ?? [];
	const kind = cutoffs[0]?.kind ?? (rankSummary ? "rank" : undefined);
	const unit = kind ?? "cutoff";
	const quotaName = selectedQuota
		? label(selectedQuota)
		: "Quota not specified";
	const allIndiaMissing = rankSummary && !hasAllIndia;
	const counsellings = new Map(
		college.coverage.map(({ slug, name }) => [slug, name]),
	);

	return (
		<section className="college-summary" aria-label="College summary">
			{(rankSummary ? allIndiaMissing : quotas.length > 1) &&
				quotas.length > 0 && (
					<label className="filter-field college-summary-quota">
						<span>Closing-cutoff quota</span>
						<select
							value={selectedQuota}
							onChange={(event) => setChosenQuota(event.currentTarget.value)}
						>
							{allIndiaMissing && (
								<option value="ai">All India (unavailable)</option>
							)}
							{quotas.map(({ quota }) => (
								<option key={quota ?? ""} value={quota ?? ""}>
									{quota ? label(quota) : "Quota not specified"}
								</option>
							))}
						</select>
					</label>
				)}
			<dl className="college-stats">
				<div className="college-stat">
					<dt>Lowest closing {unit}</dt>
					<dd>
						<ClosingCutoff cutoffs={cutoffs} boundary="lowest" />
					</dd>
				</div>
				<div className="college-stat">
					<dt>Highest closing {unit}</dt>
					<dd>
						<ClosingCutoff cutoffs={cutoffs} boundary="highest" />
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
					{cutoffs.length
						? `Closing ${unit}s for ${latestYear}${kind === "rank" ? ` · OPEN · non-PwD · ${quotaName} · All gender pools` : selectedQuota ? ` · ${quotaName}` : ""}`
						: rankSummary
							? `No comparable closing ranks for OPEN, non-PwD, ${quotaName} seats in ${latestYear}.`
							: `No comparable closing cutoffs in ${latestYear}.`}
				</p>
			)}
		</section>
	);
}
