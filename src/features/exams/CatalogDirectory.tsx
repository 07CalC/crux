import { createLink, Link } from "@tanstack/react-router";
import { type ComponentProps, type ReactNode, useState } from "react";
import {
	LoadingState,
	usePendingNavigation,
} from "../../components/LoadingState";
import { NotFoundState } from "../../components/NotFoundState";
import { CollegeContext } from "../colleges/CollegeContext";
import { formatAdmissionYears } from "./catalog";
import { type ExamPageData, examPageTitle } from "./exam-page";

type Directory = Extract<ExamPageData, { kind: "colleges" | "counsellings" }>;
type CounsellingPage = Extract<ExamPageData, { kind: "counselling" }>;

export function DirectoryHeader({
	title,
	description,
	children,
	counselling,
}: {
	title: string;
	description: string;
	children: ReactNode;
	counselling?: string;
}) {
	return (
		<header
			className={
				counselling
					? "directory-header directory-counselling-banner"
					: "directory-header"
			}
			data-entity={counselling}
		>
			<div>
				<h1>{title}</h1>
				<p>{description}</p>
			</div>
			{children}
		</header>
	);
}

// The selected exam follows the loaded coverage while navigation is pending.
const DirectoryFilterLink = createLink(function DirectoryFilterAnchor({
	"aria-current": _current,
	children,
	...props
}: ComponentProps<"a">) {
	return <a {...props}>{children}</a>;
});

function DirectoryExamFilter({ page }: { page: Directory | CounsellingPage }) {
	const updating = usePendingNavigation() === "results";
	if (!page.exams.length) return null;
	const counselling =
		page.kind === "counselling" ? page.counselling.slug : undefined;
	const to =
		page.kind === "colleges"
			? "/inst"
			: counselling
				? "/cnsls/$counselling"
				: "/cnsls";

	return (
		<div className="directory-exams">
			<span id="directory-exam-label">Exam</span>
			<nav aria-labelledby="directory-exam-label">
				{[{ slug: undefined, name: "All exams" }, ...page.exams].map(
					({ slug, name }) =>
						slug === page.exam?.slug ? (
							<span key={slug ?? ""} aria-current="page" data-entity={slug}>
								{name}
							</span>
						) : (
							<DirectoryFilterLink
								key={slug ?? ""}
								to={to}
								params={counselling ? { counselling } : undefined}
								search={{ exam: slug }}
								data-entity={slug}
								activeOptions={{
									exact: true,
									explicitUndefined: true,
									includeSearch: true,
								}}
							>
								{name}
							</DirectoryFilterLink>
						),
				)}
			</nav>
			{updating && <LoadingState message="Updating exam filter…" />}
		</div>
	);
}

export function CatalogDirectory({ page }: { page: Directory }) {
	const [query, setQuery] = useState("");
	const isColleges = page.kind === "colleges";
	const text = query.trim().toLowerCase();
	const colleges = isColleges
		? page.colleges.filter((college) =>
				[
					college.name,
					college.slug,
					college.type,
					college.city,
					college.region,
				].some((value) => value?.toLowerCase().includes(text)),
			)
		: [];

	return (
		<main className="page-wrap directory-page">
			<DirectoryHeader
				title={examPageTitle(page)}
				description={
					isColleges
						? "Find a college and explore its programmes and historical cutoffs."
						: "Browse counselling processes, covered exams and admission years."
				}
			>
				<Link
					to={isColleges ? "/cnsls" : "/inst"}
					search={{ exam: page.exam?.slug }}
					className="button"
				>
					{isColleges ? "Browse counsellings" : "Browse colleges"}{" "}
					<span aria-hidden="true">→</span>
				</Link>
			</DirectoryHeader>
			<div className="directory-controls">
				{isColleges && (
					<search className="directory-search">
						<label className="filter-field">
							<span>Find a college</span>
							<input
								type="search"
								value={query}
								onChange={(event) => setQuery(event.currentTarget.value)}
								placeholder="Name or location"
							/>
						</label>
					</search>
				)}
				<DirectoryExamFilter page={page} />
			</div>
			{isColleges ? (
				<>
					<output className="directory-count">
						{colleges.length.toLocaleString("en-IN")}{" "}
						{colleges.length === 1 ? "college" : "colleges"}
					</output>
					{colleges.length === 0 ? (
						<NotFoundState
							title="No matching colleges"
							description="Try another name or location."
						/>
					) : (
						<ul className="directory-grid" aria-label="Colleges">
							{colleges.map((college) => (
								<li key={college.slug}>
									<Link
										className="directory-card directory-college-card"
										data-entity={college.type ?? undefined}
										to="/inst/$institution"
										params={{ institution: college.slug }}
										search={{ exam: page.exam?.slug }}
									>
										<h2>{college.name}</h2>
										<span className="directory-card-arrow" aria-hidden="true">
											↗
										</span>
										<CollegeContext college={college} />
										<span className="directory-programme-count">
											{college.programmeCount.toLocaleString("en-IN")}{" "}
											{college.programmeCount === 1
												? "programme"
												: "programmes"}
										</span>
									</Link>
								</li>
							))}
						</ul>
					)}
				</>
			) : (
				<ul
					className="directory-grid directory-counsellings"
					aria-label="Counsellings"
				>
					{page.counsellings.map((counselling) => (
						<li key={counselling.slug}>
							<Link
								className="directory-card directory-counselling-card"
								data-entity={counselling.slug}
								to="/cnsls/$counselling"
								params={{ counselling: counselling.slug }}
								search={{ exam: page.exam?.slug }}
							>
								<h2>{counselling.name}</h2>
								<span className="directory-card-arrow" aria-hidden="true">
									↗
								</span>
								<dl className="directory-counselling-coverage">
									<div>
										<dt>Exams</dt>
										<dd>
											{counselling.exams.map(({ name }) => name).join(" · ")}
										</dd>
									</div>
									{counselling.years.length > 0 && (
										<div>
											<dt>Admission years</dt>
											<dd>{formatAdmissionYears(counselling.years)}</dd>
										</div>
									)}
								</dl>
							</Link>
						</li>
					))}
				</ul>
			)}
		</main>
	);
}

export function CounsellingOverview({ page }: { page: CounsellingPage }) {
	const { counselling, exam, exams, years } = page;
	return (
		<main className="page-wrap directory-page">
			<DirectoryHeader
				title={counselling.name}
				counselling={counselling.slug}
				description="Browse published cutoffs by exam or admission year."
			>
				<Link to="/cnsls" search={{ exam: exam?.slug }} className="button">
					<span aria-hidden="true">←</span> All counsellings
				</Link>
			</DirectoryHeader>
			<div className="directory-controls">
				<DirectoryExamFilter page={page} />
			</div>
			<section
				className="directory-section"
				aria-labelledby="counselling-cutoffs-heading"
			>
				<h2 id="counselling-cutoffs-heading">Explore cutoffs</h2>
				<ul className="directory-grid">
					{(exam ? [exam] : exams).map(({ slug, name }) => (
						<li key={slug}>
							<Link
								className="directory-card directory-college-card"
								data-entity={slug}
								to="/exams/$exam/cutoffs"
								params={{ exam: slug }}
								search={{ counselling: counselling.slug }}
							>
								<h3>{name} cutoffs</h3>
								<span className="directory-card-arrow" aria-hidden="true">
									↗
								</span>
							</Link>
						</li>
					))}
				</ul>
			</section>
			<section
				className="directory-section"
				aria-labelledby="counselling-years-heading"
			>
				<h2 id="counselling-years-heading">Admission years</h2>
				<ul className="directory-grid directory-years">
					{years.map(({ year, exams }) => (
						<li
							key={year}
							id={`admission-year-${year}`}
							className="directory-card directory-year-card"
						>
							<h3>{year}</h3>
							<ul className="directory-year-links">
								{exams.map(({ slug, name }) => (
									<li key={slug}>
										<Link
											to="/exams/$exam/cutoffs"
											params={{ exam: slug }}
											search={{ counselling: counselling.slug, year }}
											aria-label={`${year} ${name} cutoffs`}
										>
											<span className="entity-tag" data-entity={slug}>
												{name}
											</span>
											<span aria-hidden="true">↗</span>
										</Link>
									</li>
								))}
							</ul>
						</li>
					))}
				</ul>
			</section>
		</main>
	);
}
