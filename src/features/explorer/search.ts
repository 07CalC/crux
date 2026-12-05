import { z } from "zod";

export const slugValue = z
	.string()
	.max(240)
	.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const slug = slugValue.optional().catch(undefined);

function integer(min: number, max: number) {
	return z
		.union([z.number(), z.string().regex(/^\d+$/).transform(Number)])
		.pipe(z.number().int().min(min).max(max))
		.optional()
		.catch(undefined);
}

export const maxSearchTerms = 10;
export const searchTerm = z.string().trim().min(1).max(100);

const textFilters = z
	.union([z.string(), z.number(), z.boolean(), z.array(z.unknown())])
	.transform((value) => {
		const terms: string[] = [];
		const seen = new Set<string>();
		for (const entry of Array.isArray(value) ? value : [value]) {
			const term = searchTerm.safeParse(
				typeof entry === "number" || typeof entry === "boolean"
					? String(entry)
					: entry,
			);
			if (!term.success || seen.has(term.data.toLowerCase())) continue;
			terms.push(term.data);
			seen.add(term.data.toLowerCase());
			if (terms.length === maxSearchTerms) break;
		}
		return terms.length ? terms : undefined;
	})
	.optional()
	.catch(undefined);

export const explorerSearch = z
	.object({
		q: textFilters,
		counselling: slug,
		year: integer(1000, 9999),
		round: slug,
		type: slug,
		institution: slug,
		programme: slug,
		category: slug,
		quota: slug,
		gender: slug,
		pwd: z.enum(["pwd", "non-pwd", "unknown"]).optional().catch(undefined),
		page: integer(1, 1_000_000),
	})
	.transform(({ page, ...filters }) => ({
		...filters,
		page: page === 1 ? undefined : page,
	}));

export type ExplorerSearch = z.output<typeof explorerSearch>;
export const pageSize = 25;
