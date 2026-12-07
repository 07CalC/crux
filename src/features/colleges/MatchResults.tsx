import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { CutoffValue } from "../explorer/CutoffValue";
import { label } from "../explorer/labels";
import {
	type CollegeMatch,
	type MatchEntry,
	type MatchOption,
	matchPageSize,
} from "./college-match";
import { encodeMatchResults } from "./college-match-search";
import { matchResultLabel, matchSeatLabel } from "./match-labels";

export function MatchResults({
	rows,
	total,
	page,
	options,
	submitted,
	showInstitutions,
	onEdit,
}: {
	rows: CollegeMatch[];
	total: number;
	page: number;
	options: Map<string, MatchOption>;
	submitted: MatchEntry[];
	showInstitutions: boolean;
	onEdit?: () => void;
}) {
	const [shareStatus, setShareStatus] = useState("");
	const [shareLink, setShareLink] = useState("");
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

	async function copyLink() {
		try {
			await navigator.clipboard.writeText(window.location.href);
			setShareStatus("Link copied");
		} catch {
			setShareLink(window.location.href);
		}
	}

	return (
		<section
			id="match-results"
			className="college-match-results"
			aria-labelledby="match-results-heading"
		>
			<div className="college-match-results-heading">
				<h2 id="match-results-heading" ref={title} tabIndex={-1}>
					Historical matches
				</h2>
				<button
					className="button"
					type="button"
					onClick={() => void copyLink()}
				>
					Copy share link
				</button>
			</div>
			<div className="college-match-results-summary">
				<p>
					{total.toLocaleString("en-IN")} matching{" "}
					{total === 1 ? "programme" : "programmes"}
				</p>
				{onEdit && (
					<button
						className="college-match-text-button"
						type="button"
						onClick={onEdit}
					>
						Edit results
					</button>
				)}
			</div>
			<p className="college-match-eligibility">
				Check the current eligibility and quota rules for each college before
				applying.
			</p>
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
			{rows.length ? (
				<ul className="college-match-programmes">
					{[...programmes].map(([key, matches]) => {
						const first = matches[0];
						const exam = options.get(first.option)?.exam;
						return (
							<li key={key}>
								<div className="college-match-programme-heading">
									{showInstitutions && (
										<Link
											className="college-match-institution"
											to="/inst/$institution"
											params={{ institution: first.institution }}
											search={{ exam }}
										>
											{first.institutionName}
										</Link>
									)}
									<h3>
										<Link
											to="/inst/$institution/$programme"
											params={{
												institution: first.institution,
												programme: first.programme,
											}}
											search={{ exam }}
										>
											{first.programmeName}
										</Link>
									</h3>
								</div>
								<ul>
									{matches.map((match) => {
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
													/>
												</li>
											)
										);
									})}
								</ul>
							</li>
						);
					})}
				</ul>
			) : (
				<p className="college-match-empty">
					Your entered results did not meet any published closing cutoffs for
					these seat pools.
				</p>
			)}
			{showInstitutions && total > matchPageSize && (
				<MatchPagination
					page={page}
					total={total}
					result={encodeMatchResults(submitted)}
				/>
			)}
		</section>
	);
}

function MatchPathway({
	match,
	option,
	value,
}: {
	match: CollegeMatch;
	option: MatchOption;
	value: string;
}) {
	const matched = match.observations.length;
	const stronger = matched === match.comparableRounds;
	const seat = matchSeatLabel(option);
	return (
		<details className="college-match-result">
			<summary>
				<span className="college-match-pathway-title">
					<strong>{option.examName}</strong> · {match.counsellingName}
					{match.track !== "main" && ` · ${label(match.track)}`}
				</span>
				<span
					className="college-match-status"
					data-match={stronger ? "stronger" : "partial"}
				>
					{stronger ? "Met all cutoffs" : "Met some cutoffs"}
				</span>
				<span className="college-match-round-count">
					{matched} of {match.comparableRounds} matched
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
							<a href={round.source}>Official source</a>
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
	result,
}: {
	page: number;
	total: number;
	result: string;
}) {
	const lastPage = Math.ceil(total / matchPageSize);
	return (
		<nav className="pagination" aria-label="Match results pages">
			<p>
				Page {page} of {lastPage}
			</p>
			<div className="page-links">
				{page > 1 ? (
					<Link
						className="button"
						to="/cigtc"
						search={{ result, page: page === 2 ? undefined : page - 1 }}
						hash="match-results"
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
						to="/cigtc"
						search={{ result, page: page + 1 }}
						hash="match-results"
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
