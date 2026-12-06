import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { catalogSearch } from "../exams/catalog-search";
import { slugValue } from "../explorer/search";
import { readCollegeYear } from "./college-cutoffs.server";

const year = z.coerce.number().int().min(1000).max(9999);
const id = z
	.string()
	.regex(/^[a-z]+_[0-9a-f]+$/)
	.max(80)
	.optional()
	.catch(undefined);

export const poolNotApplicable = "-";
const poolFilter = z
	.union([slugValue, z.literal(poolNotApplicable)])
	.optional()
	.catch(undefined);

export const collegeSearch = catalogSearch.extend({
	year: year.optional().catch(undefined),
	counselling: slugValue.optional().catch(undefined),
	round: id,
	gender: poolFilter,
	quota: poolFilter,
	seat: id,
	q: z.string().trim().max(100).optional().catch(undefined),
});

export type CollegeSearch = z.infer<typeof collegeSearch>;

export const getCollegeYear = createServerFn({ method: "GET" })
	.validator(z.object({ exam: slugValue, institution: slugValue, year }))
	.handler(({ data }) => readCollegeYear(data));
