import { useState } from "react";
import { cutoffMetricKey } from "./college-cutoff-metric";
import type { MatchOption } from "./college-match";
import { matchMetricLabel, matchSeatLabel } from "./match-labels";

export interface FormEntry {
	key: number;
	exam: string;
	metric: string;
	pool: string;
	value: string;
}

export const blankMatchEntry = { exam: "", metric: "", pool: "", value: "" };

export function matchEntrySelection(
	entry: FormEntry,
	exams: Map<string, string>,
	options: MatchOption[],
) {
	const exam =
		entry.exam || (exams.size === 1 ? (exams.keys().next().value ?? "") : "");
	const examOptions = options.filter((option) => option.exam === exam);
	const metrics = new Map(
		examOptions.map((option) => [cutoffMetricKey(option), option]),
	);
	const metric =
		entry.metric ||
		(metrics.size === 1 ? (metrics.keys().next().value ?? "") : "");
	const pools = new Map(
		examOptions
			.filter((option) => cutoffMetricKey(option) === metric)
			.map((option) => [option.pool, option]),
	);
	const pool =
		entry.pool || (pools.size === 1 ? (pools.keys().next().value ?? "") : "");
	return { exam, metrics, metric, pools, pool, option: pools.get(pool) };
}

export function MatchEntryFields({
	entry,
	index,
	exams,
	options,
	checking,
	onEdit,
	onRemove,
}: {
	entry: FormEntry;
	index: number;
	exams: Map<string, string>;
	options: MatchOption[];
	checking: boolean;
	onEdit: (changes: Partial<FormEntry>) => void;
	onRemove?: () => void;
}) {
	const { exam, metrics, metric, pools, pool } = matchEntrySelection(
		entry,
		exams,
		options,
	);
	const selectedMetric = metrics.get(metric);
	const firstPool = pools.values().next().value;
	const showPool = pools.size > 1 || (firstPool && matchSeatLabel(firstPool));
	const unit = selectedMetric?.kind;

	return (
		<fieldset
			className="college-match-entry"
			disabled={checking}
			data-entry={entry.key}
		>
			<legend className={onRemove ? undefined : "sr-only"}>
				Result {index + 1}
			</legend>
			<div className="college-match-entry-fields">
				{exams.size > 1 ? (
					<label className="filter-field">
						<span>Exam</span>
						<select
							required
							value={exam}
							onChange={(event) =>
								onEdit({
									...blankMatchEntry,
									exam: event.currentTarget.value,
								})
							}
						>
							<option value="">Choose an exam</option>
							{[...exams].map(([slug, name]) => (
								<option key={slug} value={slug}>
									{name}
								</option>
							))}
						</select>
					</label>
				) : (
					<div className="college-match-fixed-field">
						<span>Exam</span>
						<strong>{exams.get(exam)}</strong>
					</div>
				)}
				{metrics.size > 1 && (
					<label className="filter-field">
						<span>Ranking system</span>
						<select
							required
							value={metric}
							onChange={(event) =>
								onEdit({
									metric: event.currentTarget.value,
									pool: "",
									value: "",
								})
							}
						>
							<option value="">Choose a rank list or scale</option>
							{[...metrics].map(([key, option]) => (
								<option key={key} value={key}>
									{matchMetricLabel(option)}
								</option>
							))}
						</select>
					</label>
				)}
				{showPool && (
					<MatchSeatPool
						key={`${exam}/${metric}`}
						pools={pools}
						pool={pool}
						onChange={(value) => onEdit({ pool: value })}
					/>
				)}
				{selectedMetric && (
					<label className="filter-field college-match-value">
						<span>
							{unit === "score"
								? `Score out of ${selectedMetric.scale}`
								: metrics.size === 1
									? matchMetricLabel(selectedMetric)
									: unit === "rank"
										? "Your rank"
										: "Your percentile"}
						</span>
						<input
							type="text"
							inputMode={unit === "rank" ? "numeric" : "decimal"}
							required
							maxLength={24}
							autoComplete="off"
							value={entry.value}
							onChange={(event) => onEdit({ value: event.currentTarget.value })}
						/>
					</label>
				)}
			</div>
			{onRemove && (
				<button
					type="button"
					className="college-match-text-button college-match-remove"
					onClick={onRemove}
					aria-label={`Remove result ${index + 1}`}
				>
					Remove
				</button>
			)}
		</fieldset>
	);
}

function MatchSeatPool({
	pools,
	pool,
	onChange,
}: {
	pools: Map<string, MatchOption>;
	pool: string;
	onChange: (pool: string) => void;
}) {
	const [search, setSearch] = useState("");
	const terms = search.toLowerCase().trim().split(/\s+/);
	const visible = [...pools]
		.map(
			([key, option]) =>
				[key, matchSeatLabel(option) || "Published cutoff pool"] as const,
		)
		.filter(
			([key, name]) =>
				key === pool ||
				terms.every((term) => name.toLowerCase().includes(term)),
		);

	if (pools.size === 1) {
		return (
			<div className="college-match-fixed-field">
				<span>Seat pool</span>
				<strong>{visible[0]?.[1]}</strong>
			</div>
		);
	}
	return (
		<div className="college-match-pools">
			{pools.size > 15 && (
				<label className="filter-field">
					<span className="sr-only">Search seat pools</span>
					<input
						type="search"
						placeholder="Filter seat pools"
						value={search}
						onChange={(event) => setSearch(event.currentTarget.value)}
						onKeyDown={(event) => {
							if (event.key === "Enter") event.preventDefault();
						}}
					/>
				</label>
			)}
			<label className="filter-field">
				<span>Seat pool</span>
				<select
					required
					value={pool}
					onChange={(event) => {
						onChange(event.currentTarget.value);
						setSearch("");
					}}
				>
					<option value="">
						{visible.length ? "Choose a seat pool" : "No seat pools match"}
					</option>
					{visible.map(([key, name]) => (
						<option key={key} value={key}>
							{name}
						</option>
					))}
				</select>
			</label>
		</div>
	);
}
