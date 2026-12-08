import { Link } from "@tanstack/react-router";
import { type FormEvent, useEffect, useRef, useState } from "react";
import {
	LoadingState,
	usePendingNavigation,
} from "../../components/LoadingState";
import { NotFoundState } from "../../components/NotFoundState";
import type { CatalogEntry } from "../exams/catalog";
import { trackBrowserEvent } from "../observability/browser-events";
import { cutoffMetricKey } from "./college-cutoff-metric";
import {
	type MatchEntry,
	type MatchOption,
	maxMatchEntries,
	validMatchValue,
} from "./college-match";
import {
	type getCollegeMatches,
	getMatchOptions,
} from "./college-match.functions";
import {
	encodeMatchResults,
	type MatchFilters,
	matchFilters,
} from "./college-match-search";
import {
	blankMatchEntry,
	type FormEntry,
	MatchEntryFields,
	matchEntrySelection,
} from "./MatchEntryFields";
import { MatchResults } from "./MatchResults";
import {
	matchMetricLabel,
	matchResultLabel,
	matchSeatLabel,
} from "./match-labels";

function entriesFromResults(submitted: MatchEntry[], options?: MatchOption[]) {
	return submitted.length
		? submitted.map((entry, key) => {
				const option = options?.find(({ id }) => id === entry.option);
				return {
					key,
					exam: option?.exam ?? "",
					metric: option ? cutoffMetricKey(option) : "",
					pool: option?.pool ?? "",
					value: entry.value,
				};
			})
		: [{ ...blankMatchEntry, key: 0 }];
}

export function CollegeMatch({
	college,
	comparison,
	submitted,
	filters,
	onCheck,
}: {
	college?: CatalogEntry;
	comparison?: Awaited<ReturnType<typeof getCollegeMatches>>;
	submitted: MatchEntry[];
	filters: MatchFilters;
	onCheck: (result: string, filters: MatchFilters) => Promise<void>;
}) {
	const institution = college?.slug;
	const updating = usePendingNavigation() === "results";
	const sequence = useRef(Math.max(1, submitted.length));
	const form = useRef<HTMLFormElement>(null);
	const focusEntry = useRef<number | undefined>(undefined);
	const [loadedOptions, setLoadedOptions] = useState<MatchOption[]>();
	const [attempt, setAttempt] = useState(0);
	const [loading, setLoading] = useState(!comparison);
	const [checking, setChecking] = useState(false);
	const [filtering, setFiltering] = useState(false);
	const [shareStatus, setShareStatus] = useState("");
	const [dirty, setDirty] = useState(false);
	const [editing, setEditing] = useState(comparison?.kind !== "matches");
	const [error, setError] = useState(
		comparison?.kind === "invalid"
			? "Some details in this link no longer match the published data. Check the selections and try again."
			: "",
	);
	const [entries, setEntries] = useState(() =>
		entriesFromResults(submitted, comparison?.options),
	);
	const matches = comparison?.kind === "matches" ? comparison : undefined;
	const options = comparison?.options ?? loadedOptions;
	const exams = new Map(options?.map(({ exam, examName }) => [exam, examName]));
	const optionsById = new Map(options?.map((option) => [option.id, option]));

	// biome-ignore lint/correctness/useExhaustiveDependencies: Each retry requests options for the same scope.
	useEffect(() => {
		if (comparison) return;
		const controller = new AbortController();
		void getMatchOptions({
			data: { institution },
			signal: controller.signal,
		}).then(
			(next) => {
				if (controller.signal.aborted) return;
				setLoadedOptions(next);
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

	useEffect(() => {
		const key = focusEntry.current;
		if (key === undefined) return;
		const field = form.current?.querySelector<HTMLElement>(
			`[data-entry="${key}"] :is(select, input)`,
		);
		if (field) field.focus();
		else form.current?.querySelector<HTMLElement>("button")?.focus();
		focusEntry.current = undefined;
	});

	function markEdited() {
		setDirty(true);
		setError("");
	}

	function edit(key: number, changes: Partial<FormEntry>) {
		markEdited();
		setEntries((previous) =>
			previous.map((entry) =>
				entry.key === key ? { ...entry, ...changes } : entry,
			),
		);
	}

	function add() {
		markEdited();
		const key = sequence.current++;
		focusEntry.current = key;
		setEntries((previous) => [...previous, { ...blankMatchEntry, key }]);
	}

	function remove(key: number) {
		markEdited();
		const index = entries.findIndex((entry) => entry.key === key);
		focusEntry.current = (entries[index + 1] ?? entries[index - 1])?.key;
		setEntries((previous) => previous.filter((entry) => entry.key !== key));
	}

	function cancelEdit() {
		setEntries(entriesFromResults(submitted, options));
		setDirty(false);
		setEditing(false);
		setError("");
	}

	async function check(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setError("");
		const data: MatchEntry[] = [];
		for (const [index, entry] of entries.entries()) {
			const { option } = matchEntrySelection(entry, exams, options ?? []);
			const value = entry.value.trim();
			if (!option || !validMatchValue(value, option)) {
				setError(
					`Enter a valid ${option ? matchMetricLabel(option).toLowerCase() : "result and seat pool"} for result ${index + 1}.`,
				);
				return;
			}
			data.push({ option: option.id, value });
		}
		if (new Set(data.map(({ option }) => option)).size !== data.length) {
			setError("Use one result for each exam, ranking system and seat pool.");
			return;
		}
		trackBrowserEvent("checker_submit");
		setChecking(true);
		try {
			await onCheck(encodeMatchResults(data), filters);
			setDirty(false);
			setEditing(false);
		} catch {
			setError("Could not check the cutoffs. Try again.");
		} finally {
			setChecking(false);
		}
	}

	async function applyFilters(next: MatchFilters) {
		setFiltering(true);
		setShareStatus("");
		setError("");
		try {
			await onCheck(encodeMatchResults(submitted), next);
		} catch {
			setError("Could not apply filters. Try again.");
		} finally {
			setFiltering(false);
		}
	}

	async function copyLink() {
		try {
			await navigator.clipboard.writeText(window.location.href);
			setShareStatus("Link copied.");
		} catch {
			setShareStatus("Copy the link from your address bar.");
		}
	}

	const result = encodeMatchResults(submitted);
	const canFilter = !!matches && !editing && !filtering;
	const searchLabel = institution
		? "Search programmes"
		: "Search institutions and programmes";

	return (
		<main className="page-wrap explore college-match-workspace">
			<h1 className="sr-only">
				{college
					? "Can I get into this college?"
					: "Which colleges can I get into?"}
			</h1>
			<div className="explore-layout">
				{matches && (
					<div className="results-tools">
						<div className="results-toolbar">
							<search>
								<form
									key={filters.q}
									className="search-form"
									onSubmit={(event) => {
										event.preventDefault();
										const next = matchFilters.parse({
											...filters,
											q: new FormData(event.currentTarget).get("q"),
										});
										if (next.q) void applyFilters(next);
									}}
								>
									<label htmlFor="match-search" className="sr-only">
										{searchLabel}
									</label>
									<input
										id="match-search"
										required
										name="q"
										type="search"
										maxLength={100}
										placeholder={searchLabel}
										enterKeyHint="search"
										disabled={!canFilter}
									/>
									<button
										className="button add-filter-button"
										type="submit"
										disabled={!canFilter}
									>
										Add filter
									</button>
								</form>
							</search>
							<button
								className="button"
								type="button"
								onClick={() => void copyLink()}
							>
								Copy link
							</button>
						</div>
						{shareStatus && (
							<output className="field-note">{shareStatus}</output>
						)}
					</div>
				)}
				<aside
					className="filters-panel college-match-sidebar"
					aria-label="Exam results and filters"
				>
					<div className="filter-heading">
						<h2>Your exam results</h2>
					</div>
					<section
						className="filter-body"
						data-scroll-restoration-id="match-options"
						// biome-ignore lint/a11y/noNoninteractiveTabindex: The overflow region needs keyboard scrolling.
						tabIndex={0}
						aria-label="Result options"
					>
						{college && (
							<nav
								className="college-match-header-links"
								aria-label="College checker links"
							>
								<Link
									className="reset-link"
									to="/inst/$institution"
									params={{ institution: college.slug }}
								>
									{college.name}
								</Link>
								<Link
									className="reset-link"
									to="/cigtc"
									search={{ result: matches ? result : undefined }}
								>
									Check all colleges
								</Link>
							</nav>
						)}
						<section
							className="college-match-input-panel"
							aria-label="Submitted results"
						>
							{!editing && matches && (
								<button
									className="college-match-text-button"
									type="button"
									onClick={() => {
										focusEntry.current = entries[0]?.key;
										setEditing(true);
									}}
								>
									Edit results
								</button>
							)}
							{loading && <LoadingState message="Loading exam options…" />}
							{error && (
								<p className="college-match-error" role="alert">
									{error}
								</p>
							)}
							{!options && !loading && error && (
								<button
									className="button"
									type="button"
									onClick={() => {
										setLoading(true);
										setError("");
										setAttempt((value) => value + 1);
									}}
								>
									Reload options
								</button>
							)}
							{options?.length === 0 && (
								<p>
									No comparable closing cutoffs are available
									{college ? " for this college" : ""}.
								</p>
							)}
							{!editing && matches && (
								<ul className="college-match-submitted">
									{submitted.map(({ option: id, value }) => {
										const option = optionsById.get(id);
										if (!option) return null;
										const seat = matchSeatLabel(option);
										return (
											<li key={id}>
												<span>
													<strong>{option.examName}</strong> ·{" "}
													{matchResultLabel(option, value)}
												</span>
												{seat && <small>{seat}</small>}
											</li>
										);
									})}
								</ul>
							)}
							{editing && !!options?.length && (
								<form
									ref={form}
									id="match-entry-form"
									className="college-match-form"
									onSubmit={(event) => void check(event)}
								>
									{entries.map((entry, index) => (
										<MatchEntryFields
											key={entry.key}
											entry={entry}
											index={index}
											exams={exams}
											options={options}
											checking={checking}
											onEdit={(changes) => edit(entry.key, changes)}
											onRemove={
												entries.length > 1 ? () => remove(entry.key) : undefined
											}
										/>
									))}
									<div className="college-match-actions">
										<button
											type="button"
											className="button"
											disabled={
												checking ||
												entries.length >=
													Math.min(options.length, maxMatchEntries)
											}
											onClick={add}
										>
											Add another result
										</button>
									</div>
								</form>
							)}
						</section>
						{matches && (
							<form
								key={filters.strength}
								id="match-filter-form"
								onSubmit={(event) => {
									event.preventDefault();
									void applyFilters(
										matchFilters.parse({
											...filters,
											strength: new FormData(event.currentTarget).get(
												"strength",
											),
										}),
									);
								}}
							>
								<fieldset disabled={!canFilter}>
									<legend>Filters</legend>
									<label className="filter-field">
										<span>Match strength</span>
										<select
											name="strength"
											defaultValue={filters.strength ?? ""}
										>
											<option value="">All matches</option>
											<option value="full">Met all cutoffs</option>
											<option value="partial">Met some cutoffs</option>
										</select>
									</label>
								</fieldset>
							</form>
						)}
					</section>
					{editing && !!options?.length ? (
						<div className="filter-actions college-match-submit">
							{matches && (
								<button
									type="button"
									className="button"
									onClick={cancelEdit}
									disabled={checking}
								>
									Cancel
								</button>
							)}
							<button
								type="submit"
								form="match-entry-form"
								className="button button-accent"
								disabled={checking}
							>
								{checking ? "Checking cutoffs…" : "Find matches"}
							</button>
						</div>
					) : (
						matches && (
							<div className="filter-actions">
								<button
									type="submit"
									form="match-filter-form"
									className="button button-accent"
									disabled={!canFilter}
								>
									{filtering ? "Applying…" : "Apply filters"}
								</button>
							</div>
						)
					)}
				</aside>
				{matches ? (
					<MatchResults
						key={JSON.stringify([matches.page, filters])}
						rows={matches.rows}
						total={matches.total}
						page={matches.page}
						options={optionsById}
						submitted={submitted}
						institution={institution}
						filters={filters}
						pending={checking || filtering || updating}
						dirty={dirty}
					/>
				) : (
					<section id="match-results" className="results">
						{checking ? (
							<div className="results-placeholder">
								<LoadingState message="Checking published cutoffs…" />
							</div>
						) : (
							<NotFoundState
								title="Historical matches"
								description="Add your ranks or scores to see which programmes’ published closing cutoffs you met."
							/>
						)}
					</section>
				)}
			</div>
		</main>
	);
}
