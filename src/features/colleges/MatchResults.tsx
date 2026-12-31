import { Link } from "@tanstack/react-router";
import { Fragment, type ReactNode, useEffect, useRef, useState } from "react";
import { LoadingState } from "../../components/LoadingState";
import { NotFoundState } from "../../components/NotFoundState";
import { BookmarkButton } from "../bookmarks/BookmarkButton";
import { CutoffValue } from "../explorer/CutoffValue";
import { label } from "../explorer/labels";
import {
	type CollegeMatch,
	type MatchEntry,
	type MatchOption,
	matchPageSize,
} from "./college-match";
import { encodeMatchResults, type MatchFilters } from "./college-match-search";
import {
	matchResultLabel,
	matchSeatLabel,
	matchStrengthLabels,
} from "./match-labels";

type MatchStrength = keyof typeof matchStrengthLabels;

export function MatchResults({
	rows,
	total,
	page,
	options,
	submitted,
	institution,
	filters,
	pending,
	dirty,
}: {
	rows: CollegeMatch[];
	total: number;
	page: number;
	options: Map<string, MatchOption>;
	submitted: MatchEntry[];
	institution?: string;
	filters: MatchFilters;
	pending: boolean;
	dirty: boolean;
}) {
	const [expanded, setExpanded] = useState<string>();
	const title = useRef<HTMLHeadingElement>(null);
	useEffect(() => {
		if (window.location.hash === "#match-results") {
			title.current?.focus({ preventScroll: true });
		}
	}, []);
	const programmes = new Map<string, CollegeMatch[]>();
	const values = new Map(submitted.map(({ option, value }) => [option, value]));
	for (const row of rows) {
		const key = `${row.institution}/${row.programme}`;
		const matches = programmes.get(key) ?? [];
		matches.push(row);
		programmes.set(key, matches);
	}

	const to = institution ? "/cutoff-check/$institution" : "/cutoff-check";
	const params = institution ? { institution } : undefined;
	const result = encodeMatchResults(submitted);
	const count = institution ? 3 : 4;
	const active = [
		{ key: "q", name: filters.q },
		{
			key: "strength",
			name: filters.strength && matchStrengthLabels[filters.strength],
		},
	].filter(({ name }) => name !== undefined);
	return (
		<section
			id="match-results"
			className="results"
			aria-labelledby="match-results-heading"
		>
			<div className="results-summary">
				<h2 id="match-results-heading" ref={title} tabIndex={-1}>
					{total.toLocaleString("en-IN")}{" "}
					{total === 1 ? "matching programme" : "matching programmes"}
				</h2>
				{active.length > 0 && (
					<Link
						className="reset-link"
						to={to}
						params={params}
						search={{ result }}
					>
						Reset filters
					</Link>
				)}
			</div>
			{active.length > 0 && (
				<ul className="active-filters" aria-label="Active filters">
					{active.map(({ key, name }) => (
						<li key={key}>
							<Link
								to={to}
								params={params}
								search={{ ...filters, result, [key]: undefined }}
								aria-label={`Remove filter ${name}`}
							>
								{name} <span aria-hidden="true">×</span>
							</Link>
						</li>
					))}
				</ul>
			)}
			{pending ? (
				<div className="college-match-eligibility">
					<LoadingState message="Updating matches… Previous results shown." />
				</div>
			) : (
				<p className="college-match-eligibility">
					{dirty
						? "Showing matches for your last submitted results."
						: "Historical matches. Check current eligibility and quota rules before applying."}
				</p>
			)}
			{rows.length > 0 && (
				<ul
					className="college-match-badges college-match-key"
					aria-label="Counselling badge key"
				>
					<li>
						<MatchBadge strength="full">{matchStrengthLabels.full}</MatchBadge>
					</li>
					<li>
						<MatchBadge strength="partial">
							{matchStrengthLabels.partial}
						</MatchBadge>
					</li>
				</ul>
			)}
			{rows.length ? (
				<section
					className="table-scroll"
					data-scroll-restoration-id="match-programmes"
					// biome-ignore lint/a11y/noNoninteractiveTabindex: The overflow region needs keyboard scrolling.
					tabIndex={0}
					aria-label="Match results table"
					aria-busy={pending}
				>
					<table className="cutoff-table college-match-table">
						<caption className="sr-only">
							Matching programmes and published cutoff details
						</caption>
						<thead>
							<tr>
								{!institution && (
									<th scope="col" data-column="institution">
										Institution
									</th>
								)}
								<th scope="col" data-column="programme">
									Programme
								</th>
								<th scope="col" data-column="counsellings">
									Counsellings
								</th>
								<th scope="col" data-column="details">
									Cutoffs
								</th>
							</tr>
						</thead>
						<tbody>
							{[...programmes].map(([key, matches]) => {
								const first = matches[0];
								const exam = options.get(first.option)?.exam;
								const open = expanded === key;
								const detailsId = `match-pathways/${key}`;
								return (
									<Fragment key={key}>
										<tr
											className="college-match-programme-row"
											data-open={open || undefined}
										>
											{!institution && (
												<td data-column="institution">
													<Link
														className="record-link"
														to="/inst/$institution"
														params={{ institution: first.institution }}
														search={{ exam }}
													>
														{first.institutionName}
													</Link>
												</td>
											)}
											<td data-column="programme">
												<div className="programme-bookmark-row">
													<Link
														className="record-link college-match-programme-name"
														to="/inst/$institution/$programme"
														params={{
															institution: first.institution,
															programme: first.programme,
														}}
														search={{ exam }}
													>
														{first.programmeName}
													</Link>
													<BookmarkButton
														bookmark={{
															institution_slug: first.institution,
															institution_name: first.institutionName,
															programme_slug: first.programme,
															programme_name: first.programmeName,
														}}
													/>
												</div>
											</td>
											<td data-column="counsellings">
												<MatchCounsellings matches={matches} />
											</td>
											<td data-column="details">
												<button
													className="button college-match-toggle"
													type="button"
													aria-expanded={open}
													aria-controls={open ? detailsId : undefined}
													aria-label={`${open ? "Hide" : "View"} cutoffs for ${first.programmeName} at ${first.institutionName}`}
													onClick={() => setExpanded(open ? undefined : key)}
												>
													<span className="college-match-toggle-label">
														{open ? "Hide cutoffs" : "View cutoffs"}
													</span>
													<span aria-hidden="true">{open ? "−" : "+"}</span>
												</button>
											</td>
										</tr>
										{open && (
											<tr className="college-match-detail-row">
												<td colSpan={count}>
													<ul id={detailsId} className="college-match-pathways">
														{matches.map((match, index) => {
															const option = options.get(match.option);
															const value = values.get(match.option);
															return (
																option &&
																value !== undefined && (
																	<li
																		key={`${match.option}/${match.counselling}/${match.track}`}
																	>
																		<MatchPathway
																			match={match}
																			option={option}
																			value={value}
																			initiallyOpen={index === 0}
																		/>
																	</li>
																)
															);
														})}
													</ul>
												</td>
											</tr>
										)}
									</Fragment>
								);
							})}
						</tbody>
					</table>
				</section>
			) : (
				<NotFoundState
					title="No matching programmes"
					description={
						active.length
							? "Try a different search or remove a filter."
							: "Your results did not meet any published closing cutoffs for these seat pools."
					}
				/>
			)}
			{rows.length > 0 && (
				<MatchPagination
					page={page}
					total={total}
					visible={programmes.size}
					result={result}
					institution={institution}
					filters={filters}
				/>
			)}
		</section>
	);
}

function MatchCounsellings({ matches }: { matches: CollegeMatch[] }) {
	const counsellings = new Map<
		string,
		{ name: string; strength: MatchStrength }
	>();
	for (const match of matches) {
		const strength = matchStrength(match);
		if (strength === "full" || !counsellings.has(match.counselling)) {
			counsellings.set(match.counselling, {
				name: match.counsellingName,
				strength,
			});
		}
	}

	return (
		<ul className="college-match-badges">
			{[...counsellings].map(([slug, { name, strength }]) => (
				<li key={slug}>
					<MatchBadge strength={strength}>
						{name}
						<span className="sr-only"> ({matchStrengthLabels[strength]})</span>
					</MatchBadge>
				</li>
			))}
		</ul>
	);
}

function matchStrength(match: CollegeMatch): MatchStrength {
	return match.observations.length === match.comparableRounds
		? "full"
		: "partial";
}

function MatchBadge({
	strength,
	children,
}: {
	strength: MatchStrength;
	children: ReactNode;
}) {
	return (
		<span className="college-match-badge" data-strength={strength}>
			<span aria-hidden="true">{strength === "full" ? "✓" : "◐"}</span>
			<span>{children}</span>
		</span>
	);
}

function MatchPathway({
	match,
	option,
	value,
	initiallyOpen,
}: {
	match: CollegeMatch;
	option: MatchOption;
	value: string;
	initiallyOpen: boolean;
}) {
	const matched = match.observations.length;
	const seat = matchSeatLabel(option);
	return (
		<details className="college-match-result" open={initiallyOpen}>
			<summary>
				<span className="college-match-pathway-title">
					<strong>{match.counsellingName}</strong> · {option.examName}
					{match.track !== "main" && ` · ${label(match.track)}`}
				</span>
				<span className="college-match-round-count">
					<MatchBadge strength={matchStrength(match)}>
						{matched} of {match.comparableRounds} matched
					</MatchBadge>
				</span>
			</summary>
			<div className="college-match-evidence">
				<p>
					<strong>{matchResultLabel(option, value)}</strong>
					{seat && ` · ${seat}`}
				</p>
				<Link
					to="/cnsls/$counselling"
					params={{ counselling: match.counselling }}
					search={{ exam: option.exam }}
				>
					{match.counsellingName} coverage
				</Link>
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
							<a href={round.source} data-official-source>
								Official source
							</a>
						</li>
					))}
				</ul>
			</div>
		</details>
	);
}

function MatchPagination({
	page,
	total,
	visible,
	result,
	institution,
	filters,
}: {
	page: number;
	total: number;
	visible: number;
	result: string;
	institution?: string;
	filters: MatchFilters;
}) {
	const lastPage = Math.ceil(total / matchPageSize);
	const to = institution ? "/cutoff-check/$institution" : "/cutoff-check";
	const params = institution ? { institution } : undefined;
	return (
		<nav className="pagination" aria-label="Match results pages">
			<output>
				Showing {((page - 1) * matchPageSize + 1).toLocaleString("en-IN")}–
				{((page - 1) * matchPageSize + visible).toLocaleString("en-IN")} of{" "}
				{total.toLocaleString("en-IN")}
			</output>
			<div className="page-links">
				{page > 1 ? (
					<Link
						className="button"
						to={to}
						params={params}
						hash="match-results"
						search={{
							...filters,
							result,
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
						to={to}
						params={params}
						hash="match-results"
						search={{ ...filters, result, page: page + 1 }}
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
	);
}
