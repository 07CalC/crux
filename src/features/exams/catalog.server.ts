import "@tanstack/react-start/server-only";
import { notFound } from "@tanstack/react-router";
import type { CatalogCollege, CatalogEntry, CatalogExam } from "./catalog";

const files = import.meta.glob<CatalogExam[]>("./exam-catalog.generated.json", {
	eager: true,
	import: "default",
});
const catalog = files["./exam-catalog.generated.json"] ?? [];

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
	return {
		exams: catalog.map(identity),
		counsellings: counsellingIdentities(catalog),
	};
}

export function readPublishedSources() {
	const sources = new Map<string, Map<string, Set<number>>>();
	for (const { colleges } of catalog) {
		for (const college of colleges) {
			for (const { counselling, url, years } of college.sources ?? []) {
				const publications =
					sources.get(counselling) ?? new Map<string, Set<number>>();
				const publishedYears = publications.get(url) ?? new Set<number>();
				for (const year of years) publishedYears.add(year);
				publications.set(url, publishedYears);
				sources.set(counselling, publications);
			}
		}
	}
	return [...sources]
		.sort(([left], [right]) => left.localeCompare(right, "en-IN"))
		.map(([counselling, publications]) => ({
			counselling,
			publications: [...publications]
				.map(([url, years]) => ({
					url,
					years: [...years].sort((left, right) => left - right),
				}))
				.sort(
					(left, right) =>
						(right.years.at(-1) ?? 0) - (left.years.at(-1) ?? 0) ||
						left.url.localeCompare(right.url, "en-IN"),
				),
		}));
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
	programme?: string;
	counselling?: string;
	year?: string;
}) {
	if (input.section === "colleges") return readCollegePage(input);
	if (input.section === "counsellings") return readCounsellingPage(input);

	if (!input.exam) {
		return {
			kind: "exams" as const,
			exams: catalog.map(({ slug, name, colleges, counsellings }) => ({
				slug,
				name,
				collegeCount: colleges.length,
				counsellings: counsellings.map(({ name }) => name),
			})),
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

function readCollegePage(input: {
	exam?: string;
	institution?: string;
	programme?: string;
}) {
	if (!input.institution) {
		const { selected, exam, exams } = directoryExams(input.exam, catalog);
		const colleges = new Map(
			selected.flatMap(({ colleges }) =>
				colleges.map(
					(college) => [college.slug, collegeIdentity(college)] as const,
				),
			),
		);
		return {
			kind: "colleges" as const,
			exam,
			exams,
			colleges: [...colleges.values()].sort(compareNames),
		};
	}

	const coverage = catalog.flatMap((entry) => {
		const college = entry.colleges.find(
			({ slug }) => slug === input.institution,
		);
		if (!college) return [];
		const programme = college.programmes.find(
			({ slug }) => slug === input.programme,
		);
		if (input.programme && !programme) return [];
		return [{ exam: identity(entry), college, programme }];
	});
	const selected = input.exam
		? coverage.find(({ exam }) => exam.slug === input.exam)
		: coverage[0];
	if (!selected) throw notFound();

	const { college, exam, programme } = selected;
	const exams = coverage.map((entry) => entry.exam);
	if (programme) {
		return {
			kind: "programme" as const,
			exam,
			exams,
			college: identity(college),
			programme,
		};
	}
	return { kind: "college" as const, exam, exams, college };
}

function readCounsellingPage(input: {
	exam?: string;
	counselling?: string;
	year?: string;
}) {
	if (!input.counselling) {
		const { selected, exam, exams } = directoryExams(
			input.exam,
			catalog.filter(({ counsellings }) => counsellings.length > 0),
		);
		return {
			kind: "counsellings" as const,
			exam,
			exams,
			counsellings: counsellingIdentities(selected),
		};
	}

	const coverage = catalog.flatMap((entry) => {
		const counselling = entry.counsellings.find(
			({ slug }) => slug === input.counselling,
		);
		if (!counselling) return [];
		const years = input.year
			? counselling.years.filter(({ year }) => String(year) === input.year)
			: counselling.years;
		return years.length
			? [{ exam: identity(entry), counselling: identity(counselling), years }]
			: [];
	});
	const first = coverage[0];
	const selected = input.exam
		? coverage.filter(({ exam }) => exam.slug === input.exam)
		: coverage;
	if (!first || !selected.length) throw notFound();

	const exam = input.exam ? selected[0]?.exam : undefined;
	const exams = coverage.map((entry) => entry.exam);
	if (input.year) {
		return {
			kind: "year" as const,
			exam,
			exams,
			counselling: first.counselling,
			year: Number(input.year),
			datasets: selected.map(({ exam, years }) => ({
				exam,
				rounds: years[0]?.rounds ?? [],
			})),
		};
	}
	return {
		kind: "counselling" as const,
		exam,
		exams,
		counselling: first.counselling,
		years: [
			...new Set(
				selected.flatMap(({ years }) => years.map(({ year }) => year)),
			),
		].sort((a, b) => b - a),
	};
}

function compareNames(left: CatalogEntry, right: CatalogEntry) {
	return (
		left.name.localeCompare(right.name, "en-IN") ||
		left.slug.localeCompare(right.slug, "en-IN")
	);
}
