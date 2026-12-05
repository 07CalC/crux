import "@tanstack/react-start/server-only";
import { notFound } from "@tanstack/react-router";
import type { CatalogExam } from "./catalog";

const files = import.meta.glob<CatalogExam[]>("./exam-catalog.generated.json", {
	eager: true,
	import: "default",
});
const catalog = files["./exam-catalog.generated.json"] ?? [];

export function readExamPage(input: {
	exam?: string;
	section?: "overview" | "colleges" | "counsellings";
	institution?: string;
	programme?: string;
	counselling?: string;
	year?: string;
}) {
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

	if (input.section === "colleges") {
		if (!input.institution) {
			return {
				kind: "colleges" as const,
				exam,
				colleges: record.colleges.map(({ slug, name, type, city, region }) => ({
					slug,
					name,
					type,
					city,
					region,
				})),
			};
		}
		const college = record.colleges.find(
			(item) => item.slug === input.institution,
		);
		if (!college) throw notFound();
		if (!input.programme) return { kind: "college" as const, exam, college };
		const programme = college.programmes.find(
			(item) => item.slug === input.programme,
		);
		if (!programme) throw notFound();
		return {
			kind: "programme" as const,
			exam,
			college: { slug: college.slug, name: college.name },
			programme,
		};
	}

	if (input.section === "counsellings") {
		if (!input.counselling) {
			return {
				kind: "counsellings" as const,
				exam,
				counsellings: record.counsellings.map(({ slug, name }) => ({
					slug,
					name,
				})),
			};
		}
		const counselling = record.counsellings.find(
			(item) => item.slug === input.counselling,
		);
		if (!counselling) throw notFound();
		if (!input.year) {
			return {
				kind: "counselling" as const,
				exam,
				counselling: {
					slug: counselling.slug,
					name: counselling.name,
					years: counselling.years.map(({ year }) => year),
				},
			};
		}
		const year = counselling.years.find(
			(item) => String(item.year) === input.year,
		);
		if (!year) throw notFound();
		return {
			kind: "year" as const,
			exam,
			counselling: { slug: counselling.slug, name: counselling.name },
			year,
		};
	}

	return { kind: "exam" as const, exam };
}
