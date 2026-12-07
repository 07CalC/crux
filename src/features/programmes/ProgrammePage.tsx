import { getRouteApi, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import {
	LoadingState,
	usePendingNavigation,
} from "../../components/LoadingState";
import { NotFoundState } from "../../components/NotFoundState";
import { CollegeContext } from "../colleges/CollegeContext";
import { CollegeCutoffTrends } from "../colleges/CollegeCutoffTrends";
import { seatPoolLabel } from "../colleges/college-seat-pool";
import type { ExamPageData } from "../exams/exam-page";
import { CutoffValue } from "../explorer/CutoffValue";
import { label } from "../explorer/labels";
import { SourceCards } from "../sources/SourceCards";
import { groupSources } from "../sources/source-groups";
import type { ProgrammeRound } from "./programme-data";
import { programmeSources, programmeTrends } from "./programme-history";

const route = getRouteApi("/inst/$institution/$programme");

export function ProgrammePage({
	page,
}: {
	page: Extract<ExamPageData, { kind: "programme" }>;
}) {
	const { college, exam, exams, programme, rounds } = page;
	const search = route.useSearch();
	const navigate = route.useNavigate();
	const updating = usePendingNavigation() === "results";
	const counsellings = new Map(
		rounds.map(({ counselling }) => [counselling.slug, counselling]),
	);
	const counselling =
		(search.counselling && counsellings.get(search.counselling)) ||
		rounds[0]?.counselling;
	const counsellingRounds = rounds.filter(
		(round) => round.counselling.slug === counselling?.slug,
	);
	const years = [...new Set(counsellingRounds.map(({ year }) => year))];
	const year =
		search.year && years.includes(search.year) ? search.year : years[0];
	const yearRounds = counsellingRounds.filter((round) => round.year === year);
	const round =
		yearRounds.find(({ id }) => id === search.round) ?? yearRounds[0];
	const track = round?.track;
	const trend = useMemo(() => {
		const compatibleRounds = rounds.filter(
			(item) =>
				item.counselling.slug === counselling?.slug && item.track === track,
		);
		return {
			years: [...new Set(compatibleRounds.map((item) => item.year))],
			pools: programmeTrends(compatibleRounds),
		};
	}, [rounds, counselling?.slug, track]);
	const sources = useMemo(
		() => groupSources(programmeSources(rounds)),
		[rounds],
	);

	return (
		<main className="page-wrap catalog-page college-page programme-page">
			<header className="programme-heading">
				<Link
					className="programme-college-link"
					to="/inst/$institution"
					params={{ institution: college.slug }}
					search={{ exam: exam.slug }}
				>
					{college.name}
				</Link>
				<h1>{programme.name}</h1>
				<CollegeContext college={college} />
			</header>
			{exams.length > 1 ? (
				<nav className="directory-exams" aria-label="Examination">
					<div className="programme-exam-links">
						{exams.map(({ slug, name }) =>
							slug === exam.slug ? (
								<span key={slug} className="entity-tag" data-entity={slug}>
									{name}
								</span>
							) : (
								<Link
									key={slug}
									className="button"
									to="/inst/$institution/$programme"
									params={{
										institution: college.slug,
										programme: programme.slug,
									}}
									search={{ exam: slug }}
									resetScroll={false}
								>
									{name}
								</Link>
							),
						)}
					</div>
					{updating && <LoadingState message="Updating cutoffs…" />}
				</nav>
			) : (
				<div>
					<span className="entity-tag" data-entity={exam.slug}>
						{exam.name}
					</span>
				</div>
			)}
			<section
				className="college-cutoffs"
				aria-labelledby="programme-cutoffs-heading"
			>
				<h2 id="programme-cutoffs-heading">Programme cutoffs</h2>
				{round && counselling ? (
					<>
						<div className="college-cutoff-filters programme-cutoff-filters">
							<label className="filter-field">
								<span>Counselling</span>
								<select
									value={counselling.slug}
									onChange={(event) => {
										const counselling = event.currentTarget.value;
										void navigate({
											search: (previous) => ({
												...previous,
												counselling,
												year,
												round: undefined,
											}),
											resetScroll: false,
										});
									}}
								>
									{[...counsellings.values()].map(({ slug, name }) => (
										<option key={slug} value={slug}>
											{name}
										</option>
									))}
								</select>
							</label>
							<label className="filter-field">
								<span>Admission year</span>
								<select
									value={year}
									onChange={(event) => {
										const year = Number(event.currentTarget.value);
										void navigate({
											search: (previous) => ({
												...previous,
												year,
												round: undefined,
											}),
											resetScroll: false,
										});
									}}
								>
									{years.map((option) => (
										<option key={option} value={option}>
											{option}
										</option>
									))}
								</select>
							</label>
							<label className="filter-field">
								<span>Round</span>
								<select
									value={round.id}
									onChange={(event) => {
										const round = event.currentTarget.value;
										void navigate({
											search: (previous) => ({ ...previous, round }),
											resetScroll: false,
										});
									}}
								>
									{yearRounds.map(({ id, name, track }) => (
										<option key={id} value={id}>
											{name}
											{track !== "main" && ` · ${label(track)}`}
										</option>
									))}
								</select>
							</label>
						</div>
						<p className="programme-table-hint">
							Scroll the table to see more columns.
						</p>
						<SeatPoolCutoffs round={round} />
					</>
				) : (
					<NotFoundState
						title="Coverage unavailable"
						description="There are no published cutoffs for this programme in the selected exam."
					/>
				)}
			</section>
			<CollegeCutoffTrends
				key={`${exam.slug}/${counselling?.slug}/${track}`}
				{...trend}
				scope={`across published rounds${counselling ? ` in ${counselling.name}` : ""}${track && track !== "main" ? ` (${label(track)})` : ""}`}
			/>
			{sources.length > 0 && (
				<section
					className="college-sources"
					aria-labelledby="programme-sources-heading"
				>
					<h2 id="programme-sources-heading">Official sources</h2>
					<SourceCards sources={sources} heading="h3" />
				</section>
			)}
		</main>
	);
}

function SeatPoolCutoffs({ round }: { round: ProgrammeRound }) {
	return (
		<section
			className="table-scroll"
			aria-label="Cutoffs by seat pool"
			// biome-ignore lint/a11y/noNoninteractiveTabindex: The overflow region needs keyboard scrolling.
			tabIndex={0}
		>
			<table className="cutoff-table programme-cutoff-table">
				<caption className="sr-only">
					Opening and closing cutoffs for {round.counselling.name}, {round.year}
					, {round.name}
				</caption>
				<thead>
					<tr>
						<th scope="col">Seat pool</th>
						<th scope="col" data-column="opening">
							Opening
						</th>
						<th scope="col" data-column="closing">
							Closing
						</th>
						<th scope="col">Source</th>
					</tr>
				</thead>
				<tbody>
					{round.cutoffs.map((row) => {
						const context = [
							row.quota,
							row.gender_pool,
							row.pwd_status === "non-pwd" ? row.pwd_status : null,
						].flatMap((value) => (value ? [label(value)] : []));
						return (
							<tr key={row.id}>
								<th scope="row">
									{seatPoolLabel(row)}
									{context.length > 0 && (
										<span className="cell-note">{context.join(" · ")}</span>
									)}
								</th>
								<td data-column="opening">
									<CutoffValue
										value={row.opening_value}
										rankList={row.opening_rank_list}
										kind={row.cutoff_kind}
										scale={row.max_marks}
									/>
								</td>
								<td data-column="closing">
									<CutoffValue
										value={row.closing_value}
										rankList={row.closing_rank_list}
										kind={row.cutoff_kind}
										scale={row.max_marks}
									/>
								</td>
								<td>
									<a href={row.source}>Official source</a>
								</td>
							</tr>
						);
					})}
				</tbody>
			</table>
		</section>
	);
}
