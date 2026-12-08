import { Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import {
	LoadingState,
	usePendingNavigation,
} from "../../components/LoadingState";
import { NotFoundState } from "../../components/NotFoundState";
import { trackBrowserEvent } from "../observability/browser-events";
import { useCutoffColumns } from "./Columns";
import { CutoffTable } from "./CutoffTable";
import type { ExplorerData } from "./explorer.server";
import { Filters } from "./Filters";
import { label } from "./labels";
import {
	type ExplorerSearch,
	explorerSearch,
	maxSearchTerms,
	pageSize,
	searchTerm,
} from "./search";

export function ExploreError() {
	const router = useRouter();
	return (
		<main className="page-wrap explore">
			<div className="results-placeholder" role="alert">
				<h1>Cutoffs couldn’t be loaded</h1>
				<p>Try again to reload the current filters.</p>
				<button
					type="button"
					className="button"
					onClick={() => void router.invalidate()}
				>
					Try again
				</button>
			</div>
		</main>
	);
}

export function Explore({
	search,
	data,
	exam,
	examName,
	onNavigate,
}: {
	search: ExplorerSearch;
	data: ExplorerData;
	exam: string;
	examName: string;
	onNavigate: (
		next: ExplorerSearch | ((previous: ExplorerSearch) => ExplorerSearch),
	) => void;
}) {
	const params = { exam };
	const action = `/exams/${encodeURIComponent(exam)}/cutoffs`;
	const [toolbarMessage, setToolbarMessage] = useState("");
	const { columnVisibility, fullTable, settings } = useCutoffColumns();
	const updating = usePendingNavigation() === "results";
	const { coverage, covered, total, page, rows } = data;
	const lastPage = Math.max(1, Math.ceil(total / pageSize));
	const { page: _page, ...filters } = search;
	const { q, ...facets } = filters;
	const terms = q ?? [];
	const activeFacets = Object.entries(facets).filter(
		(entry): entry is [keyof typeof facets, string | number] =>
			entry[1] !== undefined,
	);
	const active = [
		...terms.map((term) => {
			const remaining = terms.filter((value) => value !== term);
			return {
				id: `q:${term}`,
				name: term,
				search: { ...filters, q: remaining.length ? remaining : undefined },
			};
		}),
		...activeFacets.map(([key, value]) => ({
			id: key,
			name: filterLabel(key, value),
			search: { ...filters, [key]: undefined },
		})),
	];
	const formatNumber = (value: number) => value.toLocaleString("en-IN");

	function update(
		next: ExplorerSearch | ((previous: ExplorerSearch) => ExplorerSearch),
	) {
		setToolbarMessage("");
		onNavigate(next);
	}

	async function share() {
		try {
			await navigator.clipboard.writeText(window.location.href);
			setToolbarMessage("Link copied.");
		} catch {
			setToolbarMessage("Copy the link from your address bar.");
		}
	}

	function filterLabel(key: keyof typeof facets, value: string | number) {
		if (key === "counselling")
			return (
				coverage.find((entry) => entry.counselling === value)
					?.counselling_name ?? label(String(value))
			);
		if (key === "round")
			return (
				coverage.find((entry) => entry.round === value)?.round_name ??
				label(String(value))
			);
		if (key === "institution")
			return rows[0]?.institution_name ?? label(String(value));
		if (key === "programme")
			return rows[0]?.programme_name ?? label(String(value));
		return label(String(value));
	}

	return (
		<main className="page-wrap explore">
			<h1 className="sr-only">{examName} cutoffs</h1>
			<div className="explore-layout">
				<div className="results-tools">
					<div className="results-toolbar">
						<search>
							<form
								className="search-form"
								method="get"
								action={action}
								onSubmit={(event) => {
									event.preventDefault();
									const form = event.currentTarget;
									const term = searchTerm.safeParse(
										new FormData(form).getAll("q").at(-1),
									);
									if (!term.success) return;
									if (
										terms.some(
											(value) =>
												value.toLowerCase() === term.data.toLowerCase(),
										)
									) {
										form.reset();
										return;
									}
									if (terms.length >= maxSearchTerms) {
										setToolbarMessage(
											"Remove a search filter before adding another.",
										);
										return;
									}
									form.reset();
									trackBrowserEvent("cutoff_search");
									update((previous) =>
										explorerSearch.parse({
											...previous,
											q: [...(previous.q ?? []), term.data],
											page: undefined,
										}),
									);
								}}
							>
								{activeFacets.map(([key, value]) => (
									<input key={key} type="hidden" name={key} value={value} />
								))}
								{terms.map((term) => (
									<input key={term} type="hidden" name="q" value={term} />
								))}
								<label className="sr-only" htmlFor="cutoff-search">
									Search institutions and programmes
								</label>
								<input
									id="cutoff-search"
									type="search"
									enterKeyHint="search"
									name="q"
									maxLength={100}
									placeholder="Search institutions and programmes"
								/>
								<button className="button add-filter-button" type="submit">
									Add filter
								</button>
							</form>
						</search>
						<details className="desktop-columns">
							<summary className="button">Columns</summary>
							{settings}
						</details>
						<button
							className="button"
							type="button"
							onClick={() => void share()}
						>
							Copy link
						</button>
					</div>
					{toolbarMessage && (
						<output className="field-note">{toolbarMessage}</output>
					)}
				</div>
				<Filters
					data={data}
					activeCount={active.length}
					columnSettings={settings}
					action={action}
					search={search}
					onApply={update}
				/>
				<section
					id="cutoff-results"
					className="results"
					aria-labelledby="results-heading"
				>
					<div className="results-summary">
						<h2 id="results-heading">
							{formatNumber(total)} {total === 1 ? "result" : "results"}
						</h2>
						{active.length > 0 && (
							<Link
								className="reset-link"
								to="/exams/$exam/cutoffs"
								params={params}
								search={{}}
								resetScroll={false}
							>
								Reset filters
							</Link>
						)}
					</div>
					{active.length > 0 && (
						<ul className="active-filters" aria-label="Active filters">
							{active.map(({ id, name, search }) => (
								<li key={id}>
									<Link
										to="/exams/$exam/cutoffs"
										params={params}
										search={search}
										resetScroll={false}
										aria-label={`Remove filter ${name}`}
									>
										{name} <span aria-hidden="true">×</span>
									</Link>
								</li>
							))}
						</ul>
					)}
					{updating && (
						<div className="results-loading">
							<LoadingState message="Updating cutoffs… Previous results shown." />
						</div>
					)}
					{rows.length > 0 ? (
						<CutoffTable
							key={page}
							rows={rows}
							exam={exam}
							pending={updating}
							columnVisibility={columnVisibility}
							fullTable={fullTable}
						/>
					) : (
						<NotFoundState
							title={
								!covered
									? "Coverage unavailable"
									: total > 0
										? "Page unavailable"
										: "No matching cutoffs"
							}
							description={
								!covered
									? "Crux has no published coverage for this selection. Try a different exam, year or round."
									: total > 0
										? "This page is past the end of the matching results."
										: "Try changing your search or removing a filter."
							}
						>
							{total > 0 && (
								<Link
									className="button"
									to="/exams/$exam/cutoffs"
									params={params}
									search={filters}
								>
									First page
								</Link>
							)}
						</NotFoundState>
					)}
					{rows.length > 0 && (
						<nav className="pagination" aria-label="Results pages">
							<output>
								Showing {formatNumber((page - 1) * pageSize + 1)}–
								{formatNumber((page - 1) * pageSize + rows.length)} of{" "}
								{formatNumber(total)}
							</output>
							<div className="page-links">
								{page > 1 ? (
									<Link
										className="button"
										to="/exams/$exam/cutoffs"
										params={params}
										hash="cutoff-results"
										search={{
											...filters,
											page: page === 2 ? undefined : page - 1,
										}}
									>
										Previous
									</Link>
								) : (
									<button className="button" type="button" disabled>
										Previous
									</button>
								)}
								{page < lastPage ? (
									<Link
										className="button"
										to="/exams/$exam/cutoffs"
										params={params}
										hash="cutoff-results"
										search={{ ...filters, page: page + 1 }}
									>
										Next
									</Link>
								) : (
									<button className="button" type="button" disabled>
										Next
									</button>
								)}
							</div>
						</nav>
					)}
				</section>
			</div>
		</main>
	);
}
