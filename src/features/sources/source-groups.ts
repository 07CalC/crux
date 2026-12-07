import type { CollegeSource } from "../exams/catalog";

export function groupSources(entries: CollegeSource[]) {
	const sources = new Map<string, Map<string, Set<number>>>();
	for (const { counselling, url, years } of entries) {
		const publications =
			sources.get(counselling) ?? new Map<string, Set<number>>();
		const publishedYears = publications.get(url) ?? new Set<number>();
		for (const year of years) publishedYears.add(year);
		publications.set(url, publishedYears);
		sources.set(counselling, publications);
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
