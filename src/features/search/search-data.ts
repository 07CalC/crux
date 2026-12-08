import type { CatalogExam } from "../exams/catalog";

export const searchGroups = [
	"Colleges",
	"Programmes",
	"Exams",
	"Counsellings",
] as const;
type SearchGroup = (typeof searchGroups)[number];

export interface SearchResult {
	group: SearchGroup;
	name: string;
	slug: string;
	college?: { slug: string; name: string };
}

function words(value: string) {
	return value.toLowerCase().match(/[a-z0-9]+/g) ?? [];
}

function searchTerms(name: string) {
	const terms = words(name);
	const significant = terms.filter(
		(term) => !["and", "of", "the", "in"].includes(term),
	);
	const initialism = significant.map((term) => term[0]).join("");
	// Keep location words searchable in abbreviations such as "IIT Bombay".
	const prefixes = significant.slice(0, -1).map((_, index) =>
		significant
			.slice(0, index + 2)
			.map((term) => term[0])
			.join(""),
	);
	return [...terms, initialism, ...prefixes];
}

export function createSearchIndex(catalog: CatalogExam[]) {
	const entries = new Map<string, SearchResult>();
	function add(entry: SearchResult) {
		entries.set(
			JSON.stringify([entry.group, entry.college?.slug, entry.slug]),
			entry,
		);
	}
	for (const exam of catalog) {
		add({ group: "Exams", name: exam.name, slug: exam.slug });
		for (const { name, slug } of exam.counsellings) {
			add({ group: "Counsellings", name, slug });
		}
		for (const { name, slug, programmes } of exam.colleges) {
			add({ group: "Colleges", name, slug });
			for (const programme of programmes) {
				add({ group: "Programmes", ...programme, college: { name, slug } });
			}
		}
	}
	return [...entries.values()].map((entry) => ({
		entry,
		name: words(entry.name).join(" "),
		terms: [
			...searchTerms(entry.name),
			...searchTerms(entry.college?.name ?? ""),
		],
	}));
}

function oneEditAway(query: string, term: string) {
	if (Math.abs(query.length - term.length) > 1) return false;
	const [short, long] =
		query.length < term.length ? [query, term] : [term, query];
	let index = 0;
	while (index < short.length && short[index] === long[index]) index++;
	if (short.length !== long.length)
		return short.slice(index) === long.slice(index + 1);
	return (
		short.slice(index + 1) === long.slice(index + 1) ||
		(short[index] === long[index + 1] &&
			short[index + 1] === long[index] &&
			short.slice(index + 2) === long.slice(index + 2))
	);
}

export function searchCatalog(
	index: ReturnType<typeof createSearchIndex>,
	query: string,
) {
	const tokens = words(query);
	if (!tokens.length) return [];
	const phrase = tokens.join(" ");
	const matches = index.flatMap(({ entry, name, terms }) => {
		const scores = tokens.map((token) => {
			if (terms.includes(token)) return 4;
			if (terms.some((term) => term.startsWith(token))) return 3;
			if (termContains(terms, token)) return 2;
			return token.length >= 4 && terms.some((term) => oneEditAway(token, term))
				? 1
				: 0;
		});
		if (scores.includes(0)) return [];
		const phraseScore = name === phrase ? 20 : name.startsWith(phrase) ? 8 : 0;
		return [
			{
				entry,
				score: scores.reduce((total, score) => total + score, phraseScore),
			},
		];
	});
	matches.sort(
		(left, right) =>
			right.score - left.score ||
			left.entry.name.localeCompare(right.entry.name, "en-IN"),
	);
	return searchGroups.flatMap((group) => {
		const entries = matches
			.filter(({ entry }) => entry.group === group)
			.slice(0, 5)
			.map(({ entry }) => entry);
		return entries.length ? [{ group, entries }] : [];
	});
}

function termContains(terms: string[], token: string) {
	return token.length >= 3 && terms.some((term) => term.includes(token));
}
