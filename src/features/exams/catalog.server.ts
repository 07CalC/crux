import "@tanstack/react-start/server-only";
import { notFound } from "@tanstack/react-router";
import { createSearchIndex, searchCatalog } from "../search/search-data";
import { groupSources } from "../sources/source-groups";
import type { CatalogCollege, CatalogEntry, CatalogExam } from "./catalog";

const files = import.meta.glob<CatalogExam[]>("./exam-catalog.generated.json", {
	eager: true,
	import: "default",
});
const catalog = files["./exam-catalog.generated.json"] ?? [];
let searchIndex: ReturnType<typeof createSearchIndex> | undefined;

export function readGlobalSearch(query: string) {
	searchIndex ??= createSearchIndex(catalog);
	return searchCatalog(searchIndex, query);
}

export function publishedExamSlug(slug: string) {
	return catalog.find((exam) => exam.slug === slug)?.slug;
}

export function readExplorerCatalog(slug: string) {
	const exam = catalog.find((item) => item.slug === slug);
	return {
		coverage: (exam?.counsellings ?? [])
			.flatMap(({ slug: counselling, name, years }) =>
				years.flatMap(({ year, rounds }) =>
					rounds.map(({ slug: round, name: roundName, track }) => ({
						counselling,
						counselling_name: name,
						year,
						round,
						round_name: roundName,
						track,
					})),
				),
			)
			.sort(
				(a, b) =>
					b.year - a.year ||
					a.counselling.localeCompare(b.counselling) ||
					a.track.localeCompare(b.track) ||
					a.round.localeCompare(b.round),
			),
		datasets: exam?.explorerFilters ?? [],
	};
}

function counsellingIdentities(exams: CatalogExam[]) {
	return [
		...new Map(
			exams.flatMap(({ counsellings }) =>
				counsellings.map((item) => [item.slug, identity(item)] as const),
			),
		).values(),
	].sort(compareNames);
}

export function readSiteNavigation() {
	const colleges = new Map<
		string,
		{ college: CatalogEntry; programmes: Set<string> }
	>();
	for (const exam of catalog) {
		for (const college of exam.colleges) {
			const entry = colleges.get(college.slug) ?? {
				college: identity(college),
				programmes: new Set<string>(),
			};
			for (const { slug } of college.programmes) entry.programmes.add(slug);
			colleges.set(college.slug, entry);
		}
	}
	const featuredColleges = [...colleges.values()]
		.sort(
			(left, right) =>
				right.programmes.size - left.programmes.size ||
				compareNames(left.college, right.college),
		)
		.slice(0, 6)
		.map(({ college }) => college);

	return {
		exams: catalog.map(identity),
		counsellings: counsellingIdentities(catalog),
		colleges: featuredColleges,
	};
}

function readExamDirectory() {
	return catalog.map(({ slug, name, colleges, counsellings }) => ({
		slug,
		name,
		collegeCount: colleges.length,
		years: [
			...new Set(
				counsellings.flatMap(({ years }) => years.map(({ year }) => year)),
			),
		].sort((a, b) => a - b),
		counsellings: counsellings.map(({ name }) => name),
	}));
}

export function readHomePage() {
	const colleges = new Set<string>();
	const years = new Set<number>();
	for (const exam of catalog) {
		for (const college of exam.colleges) {
			colleges.add(college.slug);
			for (const { year } of college.coverage) years.add(year);
		}
	}
	return {
		exams: readExamDirectory(),
		previews: catalog.flatMap(({ slug, name, preview }) =>
			preview ? [{ slug, name, data: preview }] : [],
		),
		collegeCount: colleges.size,
		yearCount: years.size,
	};
}

export function readPublishedSources() {
	return groupSources(
		catalog.flatMap(({ colleges }) =>
			colleges.flatMap(({ sources }) => sources ?? []),
		),
	);
}

export function readCollegeIdentity(institution: string): CatalogEntry {
	for (const { colleges } of catalog) {
		const college = colleges.find(({ slug }) => slug === institution);
		if (college) return identity(college);
	}
	throw notFound();
}

export function readExamPage(input: {
	exam?: string;
	section?: "overview" | "colleges" | "counsellings";
	institution?: string;
	counselling?: string;
}) {
	if (input.section === "colleges") return readCollegePage(input);
	if (input.section === "counsellings") return readCounsellingPage(input);

	if (!input.exam) {
		return {
			kind: "exams" as const,
			exams: readExamDirectory(),
		};
	}

	const record = catalog.find((item) => item.slug === input.exam);
	if (!record) throw notFound();
	const exam = { slug: record.slug, name: record.name };

	if (input.section === "overview") {
		const colleges = record.colleges
			.slice()
			.sort(
				(left, right) =>
					right.programmes.length - left.programmes.length ||
					left.name.localeCompare(right.name, "en-IN") ||
					left.slug.localeCompare(right.slug, "en-IN"),
			)
			.slice(0, 10)
			.map(({ slug, name, type, city, region, programmes }) => ({
				slug,
				name,
				type,
				city,
				region,
				programmeCount: programmes.length,
			}));
		return {
			kind: "overview" as const,
			exam,
			colleges,
			collegeCount: record.colleges.length,
			counsellings: record.counsellings.map(({ slug, name }) => ({
				slug,
				name,
			})),
		};
	}

	return { kind: "exam" as const, exam };
}

function identity({ slug, name }: CatalogEntry) {
	return { slug, name };
}

function collegeIdentity({ slug, name, type, city, region }: CatalogCollege) {
	return { slug, name, type, city, region };
}

function directoryExams(exam: string | undefined, exams: CatalogExam[]) {
	const selected = exams.find(({ slug }) => slug === exam);
	if (exam && !selected) throw notFound();
	return {
		selected: selected ? [selected] : exams,
		exam: selected ? identity(selected) : undefined,
		exams: exams.map(identity),
	};
}

function readCollegePage(input: { exam?: string; institution?: string }) {
	if (!input.institution) {
		const { selected, exam, exams } = directoryExams(input.exam, catalog);
		const colleges = new Map<
			string,
			ReturnType<typeof collegeIdentity> & { programmes: Set<string> }
		>();
		for (const dataset of selected) {
			for (const college of dataset.colleges) {
				const entry = colleges.get(college.slug) ?? {
					...collegeIdentity(college),
					programmes: new Set<string>(),
				};
				for (const programme of college.programmes)
					entry.programmes.add(programme.slug);
				colleges.set(college.slug, entry);
			}
		}
		return {
			kind: "colleges" as const,
			exam,
			exams,
			colleges: [...colleges.values()]
				.map(({ programmes, ...college }) => ({
					...college,
					programmeCount: programmes.size,
				}))
				.sort(compareNames),
		};
	}

	const coverage = catalog.flatMap((entry) => {
		const college = entry.colleges.find(
			({ slug }) => slug === input.institution,
		);
		if (!college) return [];
		return [{ exam: identity(entry), college }];
	});
	const selected = input.exam
		? coverage.find(({ exam }) => exam.slug === input.exam)
		: coverage[0];
	if (!selected) throw notFound();

	const { college, exam } = selected;
	const exams = coverage.map((entry) => entry.exam);
	return { kind: "college" as const, exam, exams, college };
}

function readCounsellingPage(input: { exam?: string; counselling?: string }) {
	if (!input.counselling) {
		const { selected, exam, exams } = directoryExams(
			input.exam,
			catalog.filter(({ counsellings }) => counsellings.length > 0),
		);
		const counsellings = new Map<
			string,
			CatalogEntry & { exams: CatalogEntry[]; years: Set<number> }
		>();
		for (const dataset of selected) {
			for (const counselling of dataset.counsellings) {
				const entry = counsellings.get(counselling.slug) ?? {
					...identity(counselling),
					exams: [],
					years: new Set<number>(),
				};
				entry.exams.push(identity(dataset));
				for (const { year } of counselling.years) entry.years.add(year);
				counsellings.set(counselling.slug, entry);
			}
		}
		return {
			kind: "counsellings" as const,
			exam,
			exams,
			counsellings: [...counsellings.values()]
				.map(({ years, ...counselling }) => ({
					...counselling,
					years: [...years].sort((left, right) => left - right),
				}))
				.sort(compareNames),
		};
	}

	const coverage = catalog.flatMap((entry) => {
		const counselling = entry.counsellings.find(
			({ slug }) => slug === input.counselling,
		);
		return counselling?.years.length
			? [
					{
						exam: identity(entry),
						counselling: identity(counselling),
						years: counselling.years,
					},
				]
			: [];
	});
	const first = coverage[0];
	const selected = input.exam
		? coverage.filter(({ exam }) => exam.slug === input.exam)
		: coverage;
	if (!first || !selected.length) throw notFound();

	const exam = input.exam ? selected[0]?.exam : undefined;
	const years = new Map<number, CatalogEntry[]>();
	for (const { exam, years: admissionYears } of selected) {
		for (const { year } of admissionYears) {
			const exams = years.get(year) ?? [];
			exams.push(exam);
			years.set(year, exams);
		}
	}
	return {
		kind: "counselling" as const,
		exam,
		exams: coverage.map((entry) => entry.exam),
		counselling: first.counselling,
		years: [...years]
			.sort(([left], [right]) => right - left)
			.map(([year, exams]) => ({ year, exams })),
	};
}

function compareNames(left: CatalogEntry, right: CatalogEntry) {
	return (
		left.name.localeCompare(right.name, "en-IN") ||
		left.slug.localeCompare(right.slug, "en-IN")
	);
}
