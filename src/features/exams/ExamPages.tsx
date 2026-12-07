import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { NotFoundState } from "../../components/NotFoundState";
import { CollegeCutoffs } from "../colleges/CollegeCutoffs";
import { CollegeCutoffTrends } from "../colleges/CollegeCutoffTrends";
import { CollegeSummary } from "../colleges/CollegeSummary";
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

export function ExamPage({ page }: { page: ExamPageData }) {
	if (page.kind === "overview") return <ExamOverview page={page} />;
	return (
		<main
			className={
				page.kind === "exams"
					? "page-wrap exams-directory"
					: page.kind === "college"
						? "page-wrap catalog-page college-page"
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
	switch (page.kind) {
		case "exams":
			return <ExamLinks exams={page.exams} />;
		case "exam":
			return null;
		case "colleges":
			return (
				<>
					<ExamFilter exam={page.exam} exams={page.exams} allowAll />
					<CollegeDirectory page={page} />
				</>
			);
		case "college":
			return (
				<>
					<CollegeContext college={page.college} />
					<ExamFilter exam={page.exam} exams={page.exams} />
					<Link
						to="/cigtc/$institution"
						params={{ institution: page.college.slug }}
						className="button button-accent college-match-cta"
					>
						Can I get into this college? <span aria-hidden="true">→</span>
					</Link>
					<CollegeSummary
						key={`summary/${page.exam.slug}/${page.college.slug}`}
						exam={page.exam}
						college={page.college}
					/>
					<CollegeCutoffs
						key={`${page.exam.slug}/${page.college.slug}`}
						exam={page.exam}
						college={page.college}
					/>
					<CollegeCutoffTrends
						key={`cutoff-trends/${page.exam.slug}/${page.college.slug}`}
						college={page.college}
					/>
					{!!page.college.sources?.length && (
						<section
							className="college-sources"
							aria-labelledby="college-sources-heading"
						>
							<h2 id="college-sources-heading">Official sources</h2>
							<ul className="catalog-list">
								{page.college.sources.map(({ counselling, url, years }) => (
									<li key={JSON.stringify([counselling, url])}>
										<a href={url}>
											{counselling} cutoff results ({years.join(", ")})
										</a>
									</li>
								))}
							</ul>
						</section>
					)}
				</>
			);
		case "programme":
			return (
				<>
					<Link
						to="/inst/$institution"
						params={{ institution: page.college.slug }}
						search={{ exam: page.exam.slug }}
					>
						{page.college.name}
					</Link>
					<ul className="catalog-list">
						{page.exams.map((exam) => (
							<li key={exam.slug}>
								<Link
									to="/exams/$exam/cutoffs"
									params={{ exam: exam.slug }}
									search={{
										institution: page.college.slug,
										programme: page.programme.slug,
									}}
								>
									{exam.name} cutoffs
								</Link>
							</li>
						))}
					</ul>
				</>
			);
		case "counsellings":
			return (
				<>
					<ExamFilter exam={page.exam} exams={page.exams} allowAll />
					<ul className="catalog-list">
						{page.counsellings.map((item) => (
							<li key={item.slug}>
								<Link
									to="/cnsls/$counselling"
									params={{ counselling: item.slug }}
									search={{ exam: page.exam?.slug }}
								>
									{item.name}
								</Link>
							</li>
						))}
					</ul>
				</>
			);
		case "counselling":
			return (
				<>
					<ExamFilter exam={page.exam} exams={page.exams} allowAll />
					<ul className="catalog-list">
						{(page.exam ? [page.exam] : page.exams).map((exam) => (
							<li key={exam.slug}>
								<Link
									to="/exams/$exam/cutoffs"
									params={{ exam: exam.slug }}
									search={{ counselling: page.counselling.slug }}
								>
									{exam.name} cutoffs
								</Link>
							</li>
						))}
					</ul>
					<h2>Admission years</h2>
					<ul className="catalog-list">
						{page.years.map((year) => (
							<li key={year}>
								<Link
									to="/cnsls/$counselling/$year"
									params={{
										counselling: page.counselling.slug,
										year: String(year),
									}}
									search={{ exam: page.exam?.slug }}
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
						to="/cnsls/$counselling"
						params={{ counselling: page.counselling.slug }}
						search={{ exam: page.exam?.slug }}
					>
						All admission years
					</Link>
					<ExamFilter exam={page.exam} exams={page.exams} allowAll />
					<h2>Published rounds</h2>
					{page.datasets.map(({ exam, rounds }) => (
						<section key={exam.slug}>
							<h3>{exam.name}</h3>
							<ul className="catalog-list">
								{rounds.map((round) => (
									<li key={`${round.track}:${round.slug}`}>
										{round.name}
										{round.track === "main" ? "" : ` · ${label(round.track)}`}
									</li>
								))}
							</ul>
							<Link
								className="button"
								to="/exams/$exam/cutoffs"
								params={{ exam: exam.slug }}
								search={{ counselling: page.counselling.slug, year: page.year }}
							>
								View {exam.name} cutoffs
							</Link>
						</section>
					))}
				</>
			);
	}
}

function ExamFilter({
	exam,
	exams,
	allowAll = false,
}: {
	exam?: CatalogEntry;
	exams: CatalogEntry[];
	allowAll?: boolean;
}) {
	if (!exams.length) return null;
	if (!allowAll && exams.length === 1) return <p>{exams[0]?.name}</p>;

	return (
		<form method="get" className="catalog-exam-filter">
			<label>
				Exam
				<select
					name="exam"
					key={exam?.slug ?? ""}
					defaultValue={exam?.slug ?? ""}
				>
					{allowAll && <option value="">All exams</option>}
					{exams.map(({ slug, name }) => (
						<option key={slug} value={slug}>
							{name}
						</option>
					))}
				</select>
			</label>
			<button className="button" type="submit">
				Apply
			</button>
		</form>
	);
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
										to="/cnsls/$counselling"
										params={{ counselling: counselling.slug }}
										search={params}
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
					<Link className="button" to="/inst" search={params}>
						See all {page.collegeCount.toLocaleString("en-IN")} colleges
					</Link>
				</div>
				<ol className="exam-overview-colleges">
					{page.colleges.map((college) => (
						<li key={college.slug}>
							<Link
								to="/inst/$institution"
								params={{ institution: college.slug }}
								search={params}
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
				<NotFoundState
					title="No matching colleges"
					description="Try another name or location."
				/>
			) : (
				<ul className="catalog-list">
					{colleges.map((college) => (
						<li key={college.slug}>
							<Link
								to="/inst/$institution"
								params={{ institution: college.slug }}
								search={{ exam: page.exam?.slug }}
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
