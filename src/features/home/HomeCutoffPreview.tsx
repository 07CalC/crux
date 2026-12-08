import { Link } from "@tanstack/react-router";
import { useState } from "react";
import {
	cutoffMetricLabel,
	cutoffNumber,
} from "../colleges/college-cutoff-metric";
import { seatPoolLabel } from "../colleges/college-seat-pool";
import type { getHomePage } from "../exams/exam-page";
import { label } from "../explorer/labels";

export function HomeCutoffPreview({
	options,
}: {
	options: Awaited<ReturnType<typeof getHomePage>>["previews"];
}) {
	const [selected, setSelected] = useState<string>();
	const preview =
		options.find(({ slug }) => slug === selected) ??
		options.find(({ slug }) => slug === "jee-main") ??
		options[0];
	if (!preview) return null;
	const { slug, data } = preview;
	const pool = seatPoolLabel({
		category: data.category,
		pwd_status: data.pwd,
		seat_pool_attributes: data.attributes,
	});
	const context = [
		pool === "Cutoffs" ? null : pool,
		data.quota && label(data.quota),
		data.gender && label(data.gender),
		data.pwd === "non-pwd" ? "Non-PwD" : null,
		cutoffMetricLabel(data),
	]
		.filter(Boolean)
		.join(" · ");
	const dataset = {
		counselling: data.counselling,
		institution: data.institution,
		year: data.year,
		round: data.round,
		category: data.category ?? undefined,
		quota: data.quota ?? undefined,
		gender: data.gender ?? undefined,
		pwd: data.pwd ?? undefined,
	};

	return (
		<section className="home-preview" aria-labelledby="home-preview-heading">
			<header className="home-preview-header">
				<h2 id="home-preview-heading">Cutoff preview</h2>
				<span>{data.year}</span>
			</header>
			<fieldset className="home-preview-exams">
				<legend className="sr-only">Preview exam</legend>
				{options.map(({ slug: exam, name }) => (
					<button
						key={exam}
						type="button"
						data-entity={exam}
						aria-pressed={slug === exam}
						onClick={() => setSelected(exam)}
					>
						{name}
					</button>
				))}
			</fieldset>
			<div className="home-preview-dataset" aria-live="polite">
				<h3>
					<Link
						to="/inst/$institution"
						params={{ institution: data.institution }}
						search={{ exam: slug }}
					>
						{data.institutionName}
					</Link>
				</h3>
				<p>
					{data.counsellingName} · {data.roundName}
					{data.track !== "main" && ` · ${label(data.track)}`}
				</p>
				<p>{context}</p>
			</div>
			<table
				className="home-preview-table"
				aria-label={`${preview.name} cutoff preview for ${data.institutionName}, ${data.year}`}
			>
				<thead>
					<tr>
						<th scope="col">Programme</th>
						<th scope="col">Closing {data.kind}</th>
						<th scope="col">Source</th>
					</tr>
				</thead>
				<tbody>
					{data.rows.map((row) => (
						<tr key={row.slug}>
							<th scope="row">
								<Link
									to="/inst/$institution/$programme"
									params={{
										institution: data.institution,
										programme: row.slug,
									}}
									search={{ exam: slug }}
								>
									{row.name}
								</Link>
							</th>
							<td>{cutoffNumber.format(Number(row.closing))}</td>
							<td>
								<a
									href={row.source}
									data-official-source
									aria-label={`Official source for ${row.name}`}
									title="Official source"
								>
									↗
								</a>
							</td>
						</tr>
					))}
				</tbody>
			</table>
			<div className="home-preview-footer">
				<Link
					to="/exams/$exam/cutoffs"
					params={{ exam: slug }}
					search={dataset}
				>
					Explore these cutoffs <span aria-hidden="true">→</span>
				</Link>
			</div>
		</section>
	);
}
