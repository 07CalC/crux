import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { label } from "../explorer/labels";
import type { CatalogEntry } from "./catalog";
import { type ExamPageData, examPageTitle } from "./exam-page";

const examMarks: Record<string, [string, string]> = {
	"jee-main": ["JEE", "M"],
	"jee-advanced": ["JEE", "A"],
	bitsat: ["BITS", "AT"],
	wbjee: ["WB", "JEE"],
};

type ExamDirectory = Extract<ExamPageData, { kind: "exams" }>;

function ExamMark({ exam }: { exam: CatalogEntry }) {
	const [prefix, mark] = examMarks[exam.slug] ?? ["", exam.name.slice(0, 2)];
	return (
		<span className="exam-card-mark" aria-hidden="true">
			{prefix && <span>{prefix}</span>}
			<strong>{mark}</strong>
		</span>
	);
}

export function ExamLinks({ exams }: { exams: ExamDirectory["exams"] }) {
	return (
		<ul className="exam-links">
			{exams.map((exam) => {
				return (
					<li key={exam.slug}>
						<Link
							to="/exams/$exam"
							params={{ exam: exam.slug }}
							className="exam-card"
							data-entity={exam.slug}
						>
							<ExamMark exam={exam} />
							<span className="exam-card-arrow" aria-hidden="true">
								↗
							</span>
							<span className="exam-card-name">{exam.name}</span>
							<span className="exam-card-coverage">
								<span>
									<strong>{exam.collegeCount.toLocaleString("en-IN")}</strong>{" "}
									{exam.collegeCount === 1 ? "college" : "colleges"}
								</span>
								{exam.counsellings.length > 0 && (
									<span>{exam.counsellings.join(", ")}</span>
								)}
							</span>
						</Link>
					</li>
				);
			})}
		</ul>
	);
}

export function ExamNavigation({ exam }: { exam: CatalogEntry }) {
	const params = { exam: exam.slug };
	return (
		<nav className="exam-nav" aria-label={`${exam.name} navigation`}>
			<div className="page-wrap exam-nav-links">
				<Link
					to="/exams/$exam"
					params={params}
					className="entity-tag"
					data-entity={exam.slug}
				>
					{exam.name}
				</Link>
				<Link to="/exams/$exam/colleges" params={params}>
					Colleges
				</Link>
				<Link to="/exams/$exam/counsellings" params={params}>
					Counsellings
				</Link>
				<Link to="/exams/$exam/cutoffs" params={params} search={{}}>
					Cutoffs
				</Link>
			</div>
		</nav>
	);
}

export function ExamPage({ page }: { page: ExamPageData }) {
	if (page.kind === "overview") return <ExamOverview page={page} />;
	return (
		<main
			className={
				page.kind === "exams"
					? "page-wrap exams-directory"
					: "page-wrap catalog-page"
			}
		>
			<h1>{examPageTitle(page)}</h1>
			<ExamPageContent page={page} />
		</main>
	);
}

function ExamPageContent({
	page,
}: {
	page: Exclude<ExamPageData, { kind: "overview" }>;
}) {
	if (page.kind === "exams") return <ExamLinks exams={page.exams} />;
	const params = { exam: page.exam.slug };

	switch (page.kind) {
		case "exam":
			return null;
		case "colleges":
			return <CollegeDirectory page={page} />;
		case "college":
			return (
				<>
					<CollegeContext college={page.college} />
					<Link
						className="button"
						to="/exams/$exam/cutoffs"
						params={params}
						search={{ institution: page.college.slug }}
					>
						View cutoffs
					</Link>
					<h2>Programmes</h2>
					<ul className="catalog-list">
						{page.college.programmes.map((programme) => (
							<li key={programme.slug}>
								<Link
									to="/exams/$exam/colleges/$institution/$programme"
									params={{
										...params,
										institution: page.college.slug,
										programme: programme.slug,
									}}
								>
									{programme.name}
								</Link>
							</li>
						))}
					</ul>
				</>
			);
		case "programme":
			return (
				<>
					<Link
						to="/exams/$exam/colleges/$institution"
						params={{ ...params, institution: page.college.slug }}
					>
						{page.college.name}
					</Link>
					<Link
						className="button"
						to="/exams/$exam/cutoffs"
						params={params}
						search={{
							institution: page.college.slug,
							programme: page.programme.slug,
						}}
					>
						View cutoffs
					</Link>
				</>
			);
		case "counsellings":
			return (
				<ul className="catalog-list">
					{page.counsellings.map((item) => (
						<li key={item.slug}>
							<Link
								to="/exams/$exam/counsellings/$counselling"
								params={{ ...params, counselling: item.slug }}
							>
								{item.name}
							</Link>
						</li>
					))}
				</ul>
			);
		case "counselling":
			return (
				<>
					<Link
						className="button"
						to="/exams/$exam/cutoffs"
						params={params}
						search={{ counselling: page.counselling.slug }}
					>
						View cutoffs
					</Link>
					<h2>Admission years</h2>
					<ul className="catalog-list">
						{page.counselling.years.map((year) => (
							<li key={year}>
								<Link
									to="/exams/$exam/counsellings/$counselling/$year"
									params={{
										...params,
										counselling: page.counselling.slug,
										year: String(year),
									}}
								>
									{year}
								</Link>
							</li>
						))}
					</ul>
				</>
			);
		case "year":
			return (
				<>
					<Link
						className="button"
						to="/exams/$exam/cutoffs"
						params={params}
						search={{
							counselling: page.counselling.slug,
							year: page.year.year,
						}}
					>
						View cutoffs
					</Link>
					<h2>Published rounds</h2>
					<ul className="catalog-list">
						{page.year.rounds.map((round) => (
							<li key={`${round.track}:${round.slug}`}>
								{round.name}
								{round.track === "main" ? "" : ` · ${label(round.track)}`}
							</li>
						))}
					</ul>
				</>
			);
	}
}

function ExamOverview({
	page,
}: {
	page: Extract<ExamPageData, { kind: "overview" }>;
}) {
	const params = { exam: page.exam.slug };
	return (
		<main className="page-wrap exam-overview">
			<header className="exam-overview-banner" data-entity={page.exam.slug}>
				<div className="exam-overview-identity">
					<ExamMark exam={page.exam} />
					<h1>{page.exam.name}</h1>
				</div>
				{page.counsellings.length > 0 && (
					<div className="exam-overview-counsellings">
						<h2>Counsellings</h2>
						<ul>
							{page.counsellings.map((counselling) => (
								<li key={counselling.slug}>
									<Link
										className="entity-tag counselling-badge"
										data-entity={counselling.slug}
										to="/exams/$exam/counsellings/$counselling"
										params={{ ...params, counselling: counselling.slug }}
									>
										{counselling.name}
									</Link>
								</li>
							))}
						</ul>
					</div>
				)}
			</header>
			<section
				className="exam-overview-section"
				aria-labelledby="exam-colleges"
			>
				<div className="exam-overview-section-heading">
					<div>
						<h2 id="exam-colleges">Colleges</h2>
						<p>Most programmes with published cutoffs</p>
					</div>
					<Link className="button" to="/exams/$exam/colleges" params={params}>
						See all {page.collegeCount.toLocaleString("en-IN")} colleges
					</Link>
				</div>
				<ol className="exam-overview-colleges">
					{page.colleges.map((college) => (
						<li key={college.slug}>
							<Link
								to="/exams/$exam/colleges/$institution"
								params={{ ...params, institution: college.slug }}
							>
								<span className="exam-overview-college-name">
									{college.name}
								</span>
								<CollegeContext college={college} />
								<span className="exam-overview-programmes">
									<strong>
										{college.programmeCount.toLocaleString("en-IN")}
									</strong>{" "}
									{college.programmeCount === 1 ? "programme" : "programmes"}
								</span>
							</Link>
						</li>
					))}
				</ol>
			</section>
			<Link
				className="button button-accent exam-overview-cutoffs"
				to="/exams/$exam/cutoffs"
				params={params}
				search={{}}
			>
				Explore cutoffs <span aria-hidden="true">→</span>
			</Link>
		</main>
	);
}

type CollegeDirectoryPage = Extract<ExamPageData, { kind: "colleges" }>;
type College = CollegeDirectoryPage["colleges"][number];

function CollegeContext({ college }: { college: College }) {
	const location = [college.city, college.region].filter(Boolean).join(", ");
	if (!college.type && !location) return null;
	return (
		<span className="college-context">
			{college.type && (
				<span className="entity-tag" data-entity={college.type}>
					{label(college.type)}
				</span>
			)}
			{location && <span>{location}</span>}
		</span>
	);
}

function CollegeDirectory({ page }: { page: CollegeDirectoryPage }) {
	const [query, setQuery] = useState("");
	const text = query.trim().toLowerCase();
	const colleges = page.colleges.filter((college) =>
		[
			college.name,
			college.slug,
			college.type,
			college.city,
			college.region,
		].some((value) => value?.toLowerCase().includes(text)),
	);
	return (
		<>
			<label className="catalog-search">
				<span className="sr-only">Find a college</span>
				<input
					type="search"
					value={query}
					onChange={(event) => setQuery(event.target.value)}
					placeholder="Find a college by name or location"
				/>
			</label>
			{colleges.length === 0 ? (
				<p>No colleges match your search.</p>
			) : (
				<ul className="catalog-list">
					{colleges.map((college) => (
						<li key={college.slug}>
							<Link
								to="/exams/$exam/colleges/$institution"
								params={{ exam: page.exam.slug, institution: college.slug }}
							>
								{college.name}
							</Link>
							<CollegeContext college={college} />
						</li>
					))}
				</ul>
			)}
		</>
	);
}
