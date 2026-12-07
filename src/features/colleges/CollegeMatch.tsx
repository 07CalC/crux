import { Link } from "@tanstack/react-router";
import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import type { CatalogEntry } from "../exams/catalog";
import { CutoffValue } from "../explorer/CutoffValue";
import { label } from "../explorer/labels";
import {
	type CollegeMatch as Match,
	matchPageSize,
	maxMatchEntries,
	type MatchEntry,
	type MatchOption,
	validMatchValue,
} from "./college-match";
import { encodeMatchResults } from "./college-match-search";
import {
	type getCollegeMatches,
	getMatchOptions,
} from "./college-match.functions";
import { seatPoolLabel } from "./college-seat-pool";

interface Entry {
	key: number;
	exam: string;
	pool: string;
	option: string;
	value: string;
	poolSearch: string;
}

const blankEntry = { exam: "", pool: "", option: "", value: "", poolSearch: "" };

function seatLabel(option: MatchOption) {
	return [
		seatPoolLabel({
			category: option.category,
			pwd_status: option.pwd,
			seat_pool_attributes: option.attributes,
		}),
		option.quota && label(option.quota),
		option.gender && label(option.gender),
		option.pwd === "non-pwd" && "Non-PwD",
	]
		.filter(Boolean)
		.join(" · ");
}

function metricLabel(option: MatchOption) {
	if (option.kind === "rank" && option.rankList)
		return `${label(option.rankList)} rank`;
	if (option.kind === "score") return `Score out of ${option.scale}`;
	return label(option.kind);
}

export function CollegeMatch({
	college,
	comparison,
	submitted,
	onCheck,
}: {
	college?: CatalogEntry;
	comparison?: Awaited<ReturnType<typeof getCollegeMatches>>;
	submitted: MatchEntry[];
	onCheck: (result: string) => Promise<void>;
}) {
	const titleId = useId();
	const institution = college?.slug;
	const sequence = useRef(Math.max(1, submitted.length));
	const [options, setOptions] = useState(comparison?.options);
	const [loading, setLoading] = useState(!comparison);
	const [attempt, setAttempt] = useState(0);
	const [checking, setChecking] = useState(false);
	const [dirty, setDirty] = useState(false);
	const [error, setError] = useState(
		comparison?.kind === "invalid"
			? "Some details in this link no longer match the published data. Check the selections and try again."
			: "",
	);
	const [shareStatus, setShareStatus] = useState("");
	const [shareLink, setShareLink] = useState("");
	const [entries, setEntries] = useState<Entry[]>(() =>
		submitted.length
			? submitted.map((entry, key) => {
					const option = comparison?.options.find(
						({ id }) => id === entry.option,
					);
					return {
						...blankEntry,
						key,
						exam: option?.exam ?? "",
						pool: option?.pool ?? "",
						option: option?.id ?? "",
						value: entry.value,
					};
				})
			: [{ ...blankEntry, key: 0 }],
	);
	const results =
		!dirty && comparison?.kind === "matches" ? comparison.rows : undefined;
	const exams = new Map(options?.map(({ exam, examName }) => [exam, examName]));
	const soleExam = exams.size === 1 ? (exams.keys().next().value ?? "") : "";
	const optionsById = new Map(options?.map((option) => [option.id, option]));

	// biome-ignore lint/correctness/useExhaustiveDependencies: Reload repeats the request for the same scope.
	useEffect(() => {
		if (comparison) return;
		const controller = new AbortController();
		void getMatchOptions({
			data: { institution },
			signal: controller.signal,
		}).then(
			(next) => {
				if (controller.signal.aborted) return;
				setOptions(next);
				setLoading(false);
			},
			() => {
				if (controller.signal.aborted) return;
				setError("Could not load the published seat pools.");
				setLoading(false);
			},
		);
		return () => controller.abort();
	}, [institution, comparison, attempt]);

	function reload() {
		setLoading(true);
		setError("");
		setEntries([{ ...blankEntry, key: 0 }]);
		setAttempt((previous) => previous + 1);
	}

	function edit(key: number, changes: Partial<Entry>) {
		setDirty(true);
		setError("");
		setEntries((previous) =>
			previous.map((entry) =>
				entry.key === key ? { ...entry, ...changes } : entry,
			),
		);
	}

	function add() {
		const key = sequence.current++;
		setEntries((previous) => [...previous, { ...blankEntry, key }]);
		setDirty(true);
		setError("");
	}

	function remove(key: number) {
		setEntries((previous) => previous.filter((entry) => entry.key !== key));
		setDirty(true);
		setError("");
	}

	async function check(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setError("");
		setDirty(true);
		const data = entries.map(({ option, value }) => ({
			option,
			value: value.trim(),
		}));
		for (const [index, entry] of data.entries()) {
			const option = optionsById.get(entry.option);
			if (!option || !validMatchValue(entry.value, option)) {
				setError(
					`Enter a valid ${option ? metricLabel(option).toLowerCase() : "result and seat pool"} for result ${index + 1}.`,
				);
				return;
			}
		}
		if (new Set(data.map(({ option }) => option)).size !== data.length) {
			setError("Use one result for each exam, seat pool and ranking system.");
			return;
		}
		setChecking(true);
		try {
			await onCheck(encodeMatchResults(data));
			setDirty(false);
		} catch {
			setError("Could not check the cutoffs. Try again.");
		} finally {
			setChecking(false);
		}
	}

	async function copyLink() {
		try {
			await navigator.clipboard.writeText(window.location.href);
			setShareStatus("Link copied");
		} catch {
			setShareLink(window.location.href);
		}
	}

	return (
		<main className="page-wrap college-match-page">
			<header className="college-match-header">
				{college && (
					<div className="college-match-header-links">
						<Link className="college-match-back" to="/inst/$institution" params={{ institution: college.slug }}>
							<span aria-hidden="true">← </span>{college.name}
						</Link>
						<Link className="college-match-back" to="/cigtc" search={{ result: submitted.length && comparison?.kind === "matches" ? encodeMatchResults(submitted) : undefined }}>
							Check all colleges
						</Link>
					</div>
				)}
				<h1>{college ? "Can I get into this college?" : "Which colleges can I get into?"}</h1>
			</header>
			<div className="college-match-content">
				<p>
					{college
						? "Check which published closing cutoffs your result met. Admission depends on eligibility and this year’s counselling."
						: "Enter your exam results to find colleges and programmes where you met published closing cutoffs. Check current eligibility and quota rules for each college before applying."}
				</p>
				{loading && <output>Loading exam and seat options…</output>}
				{options?.length === 0 && (
					<p>{college ? "No comparable closing cutoffs are published for this college." : "No comparable closing cutoffs are available."}</p>
				)}
				{error && (
					<p className="college-match-error" role="alert">
						{error}
					</p>
				)}
				{!options && !loading && error && (
					<button className="button" type="button" onClick={reload}>
						Reload options
					</button>
				)}
				{options && options.length > 0 && (
					<form
						className="college-match-form"
						onSubmit={(event) => void check(event)}
					>
						{entries.map((entry, index) => {
							const selectedExam = exams.has(entry.exam)
								? entry.exam
								: soleExam;
							const examOptions = options.filter(
								({ exam }) => exam === selectedExam,
							);
							const pools = new Map(
								examOptions.map((option) => [option.pool, seatLabel(option)]),
							);
							const metrics = examOptions.filter(
								({ pool }) => pool === entry.pool,
							);
							const search = entry.poolSearch.trim().toLowerCase();
							const visiblePools = [...pools].filter(([key, name]) => key === entry.pool || name.toLowerCase().includes(search));
							const selected = optionsById.get(entry.option);
							return (
								<fieldset
									key={entry.key}
									className="college-match-entry"
									disabled={checking}
								>
									<legend>{`Exam result ${index + 1}`}</legend>
									<label className="filter-field">
										<span>Exam</span>
										<select
											required
											value={selectedExam}
											onChange={(event) =>
												edit(entry.key, {
													...blankEntry,
													exam: event.currentTarget.value,
												})
											}
										>
											<option value="">Select exam</option>
											{Array.from(exams, ([slug, name]) => (
												<option key={slug} value={slug}>
													{name}
												</option>
											))}
										</select>
									</label>
									<div className="college-match-pools">
										{!college && pools.size > 15 && (
											<label className="filter-field">
												<span>Search seat pools</span>
												<input type="search" value={entry.poolSearch}
													onChange={(event) => {
														const poolSearch = event.currentTarget.value;
														setEntries((previous) => previous.map((item) => item.key === entry.key ? { ...item, poolSearch } : item));
													}}
													onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }}
												/>
											</label>
										)}
									<label className="filter-field">
										<span>Seat pool</span>
										<select
											required
											disabled={!examOptions.length}
											value={entry.pool}
											onChange={(event) =>
												edit(entry.key, {
													pool: event.currentTarget.value,
													poolSearch: "",
													option: "",
													value: "",
												})
											}
										>
											<option value="">
												Select category, quota and gender
											</option>
											{visiblePools.map(([key, name]) => (
												<option key={key} value={key}>
													{name}
												</option>
											))}
										</select>
									</label>
									</div>
									<label className="filter-field">
										<span>Ranking system</span>
										<select
											required
											disabled={!metrics.length}
											value={entry.option}
											onChange={(event) =>
												edit(entry.key, {
													option: event.currentTarget.value,
													value: "",
												})
											}
										>
											<option value="">Select rank list or scale</option>
											{metrics.map((option) => (
												<option key={option.id} value={option.id}>
													{metricLabel(option)}
												</option>
											))}
										</select>
									</label>
									<label className="filter-field">
										<span>
											{selected
												? `Your ${label(selected.kind).toLowerCase()}`
												: "Your result"}
										</span>
										<input
											type="text"
											inputMode={
												selected?.kind === "rank" ? "numeric" : "decimal"
											}
											required
											disabled={!selected}
											maxLength={24}
											value={entry.value}
											onChange={(event) =>
												edit(entry.key, { value: event.currentTarget.value })
											}
										/>
									</label>
									{entries.length > 1 && (
										<button
											type="button"
											className="button college-match-remove"
											onClick={() => remove(entry.key)}
											aria-label={`Remove exam result ${index + 1}`}
										>
											Remove
										</button>
									)}
								</fieldset>
							);
						})}
						<div className="college-match-actions">
							<button
								type="button"
								className="button"
								disabled={
									checking ||
									entries.length >= Math.min(options.length, maxMatchEntries)
								}
								onClick={add}
							>
								Add another result
							</button>
							<button
								type="submit"
								className="button button-accent"
								disabled={checking}
							>
								{checking ? "Checking cutoffs…" : "Check programmes"}
							</button>
						</div>
					</form>
				)}
				{results && comparison?.kind === "matches" && (
					<section
						id="match-results"
						className="college-match-results"
						aria-labelledby={`${titleId}-results`}
					>
						<div className="college-match-results-heading">
							<h2 id={`${titleId}-results`}>Historical matches</h2>
							<button
								className="button"
								type="button"
								onClick={() => void copyLink()}
							>
								Copy share link
							</button>
						</div>
						{!college && comparison.total > 0 && (
							<p>{comparison.total.toLocaleString("en-IN")} matching {comparison.total === 1 ? "programme" : "programmes"}. Matches reflect past cutoffs for the selected seat pools.</p>
						)}
						{shareStatus && <output>{shareStatus}</output>}
						{shareLink && (
							<label className="filter-field">
								<span>Share link</span>
								<input
									type="url"
									readOnly
									value={shareLink}
									onFocus={(event) => event.currentTarget.select()}
								/>
							</label>
						)}
						{results.length ? (
							<MatchResults
								results={results}
								options={optionsById}
								submitted={submitted}
								showInstitutions={!college}
							/>
						) : (
							<p>
								Your entered results did not meet any published closing cutoffs
								for these seat pools.
							</p>
						)}
						{!college && comparison.total > matchPageSize && (
							<MatchPagination page={comparison.page} total={comparison.total} result={encodeMatchResults(submitted)} />
						)}
					</section>
				)}
			</div>
		</main>
	);
}

function MatchPagination({ page, total, result }: { page: number; total: number; result: string }) {
	const lastPage = Math.ceil(total / matchPageSize);
	return (
		<nav className="pagination" aria-label="Match results pages">
			<p>Page {page} of {lastPage}</p>
			<div className="page-links">
				{page > 1 ? (
					<Link className="button" to="/cigtc" search={{ result, page: page === 2 ? undefined : page - 1 }} hash="match-results">Previous</Link>
				) : <button className="button" type="button" disabled>Previous</button>}
				{page < lastPage ? (
					<Link className="button" to="/cigtc" search={{ result, page: page + 1 }} hash="match-results">Next</Link>
				) : <button className="button" type="button" disabled>Next</button>}
			</div>
		</nav>
	);
}

function MatchResults({
	results,
	options,
	submitted,
	showInstitutions,
}: {
	results: Match[];
	options: Map<string, MatchOption>;
	submitted: MatchEntry[];
	showInstitutions: boolean;
}) {
	const programmes = new Map<string, Match[]>();
	const submittedValues = new Map(
		submitted.map(({ option, value }) => [option, value]),
	);
	for (const result of results) {
		const key = `${result.institution}/${result.programme}`;
		const matches = programmes.get(key) ?? [];
		matches.push(result);
		programmes.set(key, matches);
	}

	return (
		<ul className="college-match-programmes">
			{Array.from(programmes, ([key, matches]) => {
				const first = matches[0];
				const exam = options.get(first.option)?.exam;
				return (
					<li key={key}>
						<div className="college-match-programme-heading">
							{showInstitutions && (
								<Link className="college-match-institution" to="/inst/$institution" params={{ institution: first.institution }} search={{ exam }}>{first.institutionName}</Link>
							)}
						<h3>
							<Link
								to="/inst/$institution/$programme"
								params={{ institution: first.institution, programme: first.programme }}
								search={{ exam }}
							>
								{first.programmeName}
							</Link>
						</h3>
						</div>
						<ul>
							{matches.map((match) => {
								const option = options.get(match.option);
								if (!option) return null;
								const matched = match.observations.length;
								const stronger = matched === match.comparableRounds;
								const coverage = `${matched} of ${match.comparableRounds} comparable published cutoffs`;
								const title = stronger
									? `Stronger historical match. Your result met every comparable published cutoff for this pathway (${coverage}).`
									: `Partial historical match. Your result met ${coverage} for this pathway.`;
								return (
									<li
										key={`${match.option}/${match.counselling}/${match.track}`}
										className="college-match-result"
									>
										<div className="college-match-context">
											<Link
												className="entity-tag counselling-badge"
												data-entity={match.counselling}
												to="/cnsls/$counselling"
												params={{ counselling: match.counselling }}
												search={{ exam: option.exam }}
											>
												{match.counsellingName}
												{match.track !== "main" && ` · ${label(match.track)}`}
											</Link>
											<span
												className="college-match-status"
												data-match={stronger ? "stronger" : "partial"}
												title={title}
											>
												{stronger ? "Stronger match" : "Partial match"}
											</span>
										</div>
										<dl className="college-match-pathway">
											<div>
												<dt>Matched exam result</dt>
												<dd>
													<strong>{option.examName}</strong> ·{" "}
													{metricLabel(option)}{" "}
													<strong>{submittedValues.get(match.option)}</strong>
												</dd>
											</div>
											<div>
												<dt>Seat pool</dt>
												<dd>{seatLabel(option)}</dd>
											</div>
										</dl>
										<details>
											<summary>
												{matched} of {match.comparableRounds} published{" "}
												{match.comparableRounds === 1
													? "round matched"
													: "rounds matched"}
											</summary>
											<ul className="college-match-rounds">
												{match.observations.map((round) => (
													<li key={round.id}>
														<span>
															{round.year} · {round.round}
														</span>
														<span>
															<CutoffValue
																value={round.closing}
																kind={option.kind}
																rankList={option.rankList}
																scale={option.scale}
																showRankList={false}
															/>
														</span>
														<a href={round.source}>Official source</a>
													</li>
												))}
											</ul>
										</details>
									</li>
								);
							})}
						</ul>
					</li>
				);
			})}
		</ul>
	);
}
