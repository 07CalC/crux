import { getRouteApi, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { LoadingProgrammeTable } from "../../components/LoadingState";
import { NotFoundState } from "../../components/NotFoundState";
import { BookmarkButton } from "../bookmarks/BookmarkButton";
import type { Bookmark } from "../bookmarks/bookmarks";
import type { CatalogCollege, CatalogEntry } from "../exams/catalog";
import { CutoffValue } from "../explorer/CutoffValue";
import { label } from "../explorer/labels";
import {
	type CollegeSearch,
	getCollegeYear,
	poolNotApplicable,
} from "./college-cutoffs";
import type { CollegeCutoff } from "./college-cutoffs.server";
import { seatPoolLabel } from "./college-seat-pool";

const route = getRouteApi("/inst/$institution/");

interface YearResult {
	institution: string;
	exam: string;
	year: number;
	rows?: CollegeCutoff[];
}

function selectPoolValue(
	options: (string | null)[],
	value: string | undefined,
	preferred: string,
) {
	const requested = value === poolNotApplicable ? null : value;
	if (requested !== undefined && options.includes(requested)) return requested;
	return options.includes(preferred) ? preferred : options[0];
}

function PoolFilter({
	title,
	options,
	value,
	onChange,
}: {
	title: string;
	options: (string | null)[];
	value: string | null | undefined;
	onChange: (value: string) => void;
}) {
	if (!options.some((option) => option !== null)) return null;
	return (
		<label className="filter-field">
			<span>{title}</span>
			<select
				value={value ?? poolNotApplicable}
				onChange={(event) => onChange(event.currentTarget.value)}
			>
				{options.map((option) => (
					<option
						key={option ?? poolNotApplicable}
						value={option ?? poolNotApplicable}
					>
						{option ? label(option) : "Not applicable"}
					</option>
				))}
			</select>
		</label>
	);
}

function roundLabel(row: CollegeCutoff) {
	return row.track_key === "main"
		? row.round_label
		: `${row.round_label} · ${label(row.track_key)}`;
}

export function CollegeCutoffs({
	exam,
	college,
}: {
	exam: CatalogEntry;
	college: CatalogCollege;
}) {
	const search = route.useSearch();
	const navigate = route.useNavigate();
	const years = [...new Set(college.coverage.map((entry) => entry.year))].sort(
		(a, b) => b - a,
	);
	const year =
		search.year && years.includes(search.year) ? search.year : years[0];
	const [result, setResult] = useState<YearResult>();
	const [attempt, setAttempt] = useState(0);
	const institution = college.slug;

	// biome-ignore lint/correctness/useExhaustiveDependencies: Retry fetches the same year again.
	useEffect(() => {
		if (year === undefined) return;
		const controller = new AbortController();
		void getCollegeYear({
			data: { exam: exam.slug, institution, year },
			signal: controller.signal,
		}).then(
			(rows) => {
				if (!controller.signal.aborted)
					setResult({ institution, exam: exam.slug, year, rows });
			},
			() => {
				if (!controller.signal.aborted)
					setResult({ institution, exam: exam.slug, year });
			},
		);
		return () => controller.abort();
	}, [exam.slug, institution, year, attempt]);

	const current =
		result?.year === year &&
		result?.institution === institution &&
		result?.exam === exam.slug
			? result
			: undefined;
	const counsellings = college.coverage.filter((entry) => entry.year === year);
	const counselling =
		counsellings.find((entry) => entry.slug === search.counselling) ??
		counsellings[0];
	const counsellingRows =
		current?.rows?.filter(
			(row) => row.counselling_slug === counselling?.slug,
		) ?? [];
	const rounds = new Map(
		counsellingRows.map((row) => [row.round_id, roundLabel(row)]),
	);
	const round =
		search.round && rounds.has(search.round)
			? search.round
			: rounds.keys().next().value;
	const roundRows = counsellingRows.filter((row) => row.round_id === round);
	const genders = [...new Set(roundRows.map((row) => row.gender_pool))];
	const gender = selectPoolValue(genders, search.gender, "gender-neutral");
	const genderRows = roundRows.filter((row) => row.gender_pool === gender);
	const quotas = [...new Set(genderRows.map((row) => row.quota))];
	const quota = selectPoolValue(quotas, search.quota, "ai");
	const quotaRows = genderRows.filter((row) => row.quota === quota);
	const pools = new Map(
		quotaRows.map((row) => [row.seat_pool_id, seatPoolLabel(row)]),
	);
	const seat = search.seat && pools.has(search.seat) ? search.seat : "";
	const query = (search.q ?? "").toLowerCase();
	const visibleRows = quotaRows.filter(
		(row) =>
			(!seat || row.seat_pool_id === seat) &&
			row.programme_name.toLowerCase().includes(query),
	);

	function update(patch: Partial<CollegeSearch>) {
		void navigate({ search: (previous) => ({ ...previous, ...patch }) });
	}

	return (
		<section
			className="college-cutoffs"
			aria-labelledby="college-cutoffs-heading"
		>
			<h2 id="college-cutoffs-heading">Programme cutoffs</h2>
			{year === undefined ? (
				<NotFoundState
					title="Coverage unavailable"
					description="No cutoffs have been published for this college in Crux."
				/>
			) : (
				<>
					<fieldset className="college-counselling-switch">
						<legend>Counselling</legend>
						<div className="college-counselling-options">
							{counsellings.map((entry) => (
								<label key={entry.slug} className="college-counselling-option">
									<input
										type="radio"
										name="college-counselling"
										value={entry.slug}
										checked={entry.slug === counselling?.slug}
										onChange={() =>
											update({
												counselling: entry.slug,
												round: undefined,
												seat: undefined,
											})
										}
									/>
									<span>{entry.name}</span>
								</label>
							))}
						</div>
					</fieldset>
					<div className="college-cutoff-filters">
						<label className="filter-field">
							<span>Admission year</span>
							<select
								value={year}
								onChange={(event) => {
									const nextYear = Number(event.currentTarget.value);
									update({
										year: nextYear,
										counselling: college.coverage.some(
											(entry) =>
												entry.year === nextYear &&
												entry.slug === counselling?.slug,
										)
											? counselling?.slug
											: undefined,
										round: undefined,
										seat: undefined,
									});
								}}
							>
								{years.map((item) => (
									<option key={item} value={item}>
										{item}
									</option>
								))}
							</select>
						</label>
						<label className="filter-field">
							<span>Round</span>
							<select
								value={round ?? ""}
								disabled={!round}
								onChange={(event) =>
									update({ round: event.currentTarget.value, seat: undefined })
								}
							>
								{!round && (
									<option value="">
										{current ? "No rounds" : "Loading rounds…"}
									</option>
								)}
								{Array.from(rounds, ([id, name]) => (
									<option key={id} value={id}>
										{name}
									</option>
								))}
							</select>
						</label>
						<PoolFilter
							title="Gender"
							options={genders}
							value={gender}
							onChange={(value) => update({ gender: value, seat: undefined })}
						/>
						<PoolFilter
							title="Quota"
							options={quotas}
							value={quota}
							onChange={(value) => update({ quota: value, seat: undefined })}
						/>
						<label className="filter-field">
							<span>Seat pool</span>
							<select
								value={seat}
								disabled={pools.size === 0}
								onChange={(event) =>
									update({ seat: event.currentTarget.value || undefined })
								}
							>
								<option value="">All seat pools</option>
								{Array.from(pools, ([id, name]) => (
									<option key={id} value={id}>
										{name}
									</option>
								))}
							</select>
						</label>
						<search>
							<form
								className="search-form"
								onSubmit={(event) => {
									event.preventDefault();
									const value = new FormData(event.currentTarget).get("q");
									if (typeof value === "string")
										update({ q: value.trim() || undefined });
								}}
							>
								<label className="sr-only" htmlFor="programme-search">
									Find a programme
								</label>
								<input
									id="programme-search"
									type="search"
									name="q"
									defaultValue={search.q}
									key={search.q ?? ""}
									maxLength={100}
									placeholder="Find a programme"
								/>
								<button className="button" type="submit">
									Search
								</button>
							</form>
						</search>
					</div>
					{!current ? (
						<LoadingProgrammeTable
							message={`Loading ${year} programme cutoffs…`}
						/>
					) : !current.rows ? (
						<div className="results-placeholder" role="alert">
							<p>Cutoffs for {year} couldn’t be loaded.</p>
							<button
								className="button"
								type="button"
								onClick={() => {
									setResult(undefined);
									setAttempt(attempt + 1);
								}}
							>
								Try again
							</button>
						</div>
					) : !visibleRows.length ? (
						<NotFoundState
							title={
								roundRows.length
									? "No matching programmes"
									: "Coverage unavailable"
							}
							description={
								roundRows.length
									? "Try another programme search, quota, or seat pool."
									: "No cutoffs are available for this selection. Try a different year, round or counselling process."
							}
						/>
					) : (
						<>
							<p className="college-cutoff-key">
								<strong>Closing</strong> above opening
							</p>
							<ProgrammeMatrix
								selection={{
									exam: exam.slug,
									year,
									counselling: counselling?.slug,
									round,
								}}
								institution={institution}
								bookmarkContext={{
									institution_slug: institution,
									institution_name: college.name,
									examination_slug: exam.slug,
									examination_name: exam.name,
									admission_year: year,
								}}
								rows={visibleRows}
							/>
							<Link
								className="college-cutoff-details"
								to="/exams/$exam/cutoffs"
								params={{ exam: exam.slug }}
								search={{
									institution,
									year,
									counselling: counselling?.slug,
									round: visibleRows[0].round_slug,
									gender: gender ?? undefined,
									quota: quota ?? undefined,
									category: seat
										? (visibleRows[0].category ?? undefined)
										: undefined,
									pwd: seat
										? (visibleRows[0].pwd_status ?? undefined)
										: undefined,
									q: search.q || undefined,
								}}
							>
								Sources and rank lists
							</Link>
						</>
					)}
				</>
			)}
		</section>
	);
}

type BookmarkContext = Pick<
	Bookmark,
	| "institution_slug"
	| "institution_name"
	| "examination_slug"
	| "examination_name"
	| "admission_year"
>;

function ProgrammeMatrix({
	selection,
	institution,
	bookmarkContext,
	rows,
}: {
	selection: Pick<CollegeSearch, "exam" | "year" | "counselling" | "round">;
	institution: string;
	bookmarkContext: BookmarkContext;
	rows: CollegeCutoff[];
}) {
	const pools = new Map<string, string>();
	const programmes = new Map<
		string,
		{ name: string; cutoffs: Map<string, CollegeCutoff> }
	>();
	for (const row of rows) {
		pools.set(row.seat_pool_id, seatPoolLabel(row));
		const programme = programmes.get(row.programme_slug) ?? {
			name: row.programme_name,
			cutoffs: new Map(),
		};
		programme.cutoffs.set(row.seat_pool_id, row);
		programmes.set(row.programme_slug, programme);
	}
	const columns = [...pools].sort((left, right) =>
		left[1].localeCompare(right[1], "en-IN"),
	);

	return (
		<section
			className="table-scroll college-matrix-scroll"
			aria-label="Programme cutoffs by seat pool"
			// biome-ignore lint/a11y/noNoninteractiveTabindex: The wide table needs keyboard scrolling.
			tabIndex={0}
		>
			<table className="college-matrix">
				<caption className="sr-only">
					Closing cutoff above opening cutoff for each programme and seat pool
				</caption>
				<thead>
					<tr>
						<th scope="col" className="college-matrix-first">
							Programme
						</th>
						{columns.map(([id, name]) => (
							<th key={id} scope="col" id={`pool-${id}`}>
								{name}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{Array.from(programmes, ([slug, programme]) => (
						<tr key={slug}>
							<th
								scope="row"
								className="college-matrix-first"
								id={`programme-${slug}`}
							>
								<Link
									to="/inst/$institution/$programme"
									params={{ institution, programme: slug }}
									search={selection}
								>
									{programme.name}
								</Link>
							</th>
							{columns.map(([id]) => (
								<td key={id} headers={`programme-${slug} pool-${id}`}>
									<CollegeCutoffCell
										cutoff={programme.cutoffs.get(id)}
										context={bookmarkContext}
									/>
								</td>
							))}
						</tr>
					))}
				</tbody>
			</table>
		</section>
	);
}

function CollegeCutoffCell({
	cutoff,
	context,
}: {
	cutoff?: CollegeCutoff;
	context: BookmarkContext;
}) {
	if (
		!cutoff ||
		(cutoff.opening_value === null && cutoff.closing_value === null)
	) {
		return <CutoffValue value={null} kind={null} scale={null} />;
	}

	return (
		<div className="college-bookmark-cell">
			<BookmarkButton bookmark={{ ...cutoff, ...context }} />
			<div className="college-cutoff-values">
				{(["closing", "opening"] as const).map((end) => (
					<span key={end} data-end={end}>
						<span className="sr-only">
							{end === "closing" ? "Closing " : "Opening "}
						</span>
						<CutoffValue
							value={cutoff[`${end}_value`]}
							rankList={cutoff[`${end}_rank_list`]}
							kind={cutoff.cutoff_kind}
							scale={cutoff.max_marks}
							showRankList={
								end === "closing" ||
								cutoff.closing_value === null ||
								cutoff.opening_rank_list !== cutoff.closing_rank_list
							}
						/>
					</span>
				))}
			</div>
		</div>
	);
}
