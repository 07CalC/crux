import { Link } from "@tanstack/react-router";
import { type FormEvent, useEffect, useRef, useState } from "react";
import type { CatalogEntry } from "../exams/catalog";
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
import { encodeMatchResults } from "./college-match-search";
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
	onCheck,
}: {
	college?: CatalogEntry;
	comparison?: Awaited<ReturnType<typeof getCollegeMatches>>;
	submitted: MatchEntry[];
	onCheck: (result: string) => Promise<void>;
}) {
	const institution = college?.slug;
	const sequence = useRef(Math.max(1, submitted.length));
	const form = useRef<HTMLFormElement>(null);
	const focusEntry = useRef<number | undefined>(undefined);
	const [loadedOptions, setLoadedOptions] = useState<MatchOption[]>();
	const [attempt, setAttempt] = useState(0);
	const [loading, setLoading] = useState(!comparison);
	const [checking, setChecking] = useState(false);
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
		setChecking(true);
		try {
			await onCheck(encodeMatchResults(data));
			setDirty(false);
			setEditing(false);
		} catch {
			setError("Could not check the cutoffs. Try again.");
		} finally {
			setChecking(false);
		}
	}

	return (
		<main className="page-wrap college-match-page">
			<header className="college-match-header">
				{college && (
					<div className="college-match-header-links">
						<Link
							className="college-match-back"
							to="/inst/$institution"
							params={{ institution: college.slug }}
						>
							<span aria-hidden="true">← </span>
							{college.name}
						</Link>
						<Link
							className="college-match-back"
							to="/cigtc"
							search={{
								result: matches ? encodeMatchResults(submitted) : undefined,
							}}
						>
							Check all colleges
						</Link>
					</div>
				)}
				<h1>
					{college
						? "Can I get into this college?"
						: "Which colleges can I get into?"}
				</h1>
				<p>
					{college
						? "Compare your exam results with this college’s published closing cutoffs."
						: "Add your exam results to find colleges and programmes where you met published closing cutoffs."}
				</p>
			</header>
			<section
				className="college-match-input-panel"
				aria-labelledby="match-input-heading"
			>
				<h2 id="match-input-heading">Your exam results</h2>
				{loading && <output>Loading exam options…</output>}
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
									entries.length >= Math.min(options.length, maxMatchEntries)
								}
								onClick={add}
							>
								Add another result
							</button>
							<div>
								{matches && (
									<button
										type="button"
										className="college-match-text-button"
										onClick={cancelEdit}
										disabled={checking}
									>
										Cancel
									</button>
								)}
								<button
									type="submit"
									className="button button-accent"
									disabled={checking}
								>
									{checking ? "Checking cutoffs…" : "Find matches"}
								</button>
							</div>
						</div>
					</form>
				)}
			</section>
			{matches && !dirty && (
				<MatchResults
					key={matches.page}
					rows={matches.rows}
					total={matches.total}
					page={matches.page}
					options={optionsById}
					submitted={submitted}
					showInstitutions={!college}
					onEdit={
						editing
							? undefined
							: () => {
									focusEntry.current = entries[0]?.key;
									setEditing(true);
								}
					}
				/>
			)}
		</main>
	);
}
