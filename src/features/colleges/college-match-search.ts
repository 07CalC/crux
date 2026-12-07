import { z } from "zod";
import { type MatchEntry, maxMatchEntries } from "./college-match";

const matchEntry: z.ZodType<MatchEntry> = z.object({
	option: z.string().regex(/^[0-9a-f]{32}$/),
	value: z
		.string()
		.max(24)
		.regex(/^\d+(?:\.\d+)?$/),
});

export const matchEntries = z
	.array(matchEntry)
	.min(1)
	.max(maxMatchEntries)
	.refine(
		(entries) =>
			new Set(entries.map(({ option }) => option)).size === entries.length,
	);

export function decodeMatchResults(result?: string): MatchEntry[] {
	return (
		result?.split(",").map((entry) => {
			const separator = entry.indexOf(":");
			return {
				option: entry.slice(0, separator),
				value: entry.slice(separator + 1),
			};
		}) ?? []
	);
}

export function encodeMatchResults(entries: MatchEntry[]) {
	return entries.map(({ option, value }) => `${option}:${value}`).join(",");
}

export const matchPage = z.coerce.number().int().min(1).max(100_000);
export const matchFilters = z.object({
	strength: z.enum(["full", "partial"]).optional().catch(undefined),
	q: z.string().trim().min(1).max(100).optional().catch(undefined),
});

export type MatchFilters = z.infer<typeof matchFilters>;

export const collegeMatchSearch = matchFilters.extend({
	result: z
		.string()
		.max(maxMatchEntries * 58)
		.refine(
			(result) => matchEntries.safeParse(decodeMatchResults(result)).success,
		)
		.optional()
		.catch(undefined),
	page: matchPage.optional().catch(undefined),
});
