import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { readCollegeIdentity } from "../exams/catalog.server";
import { slugValue } from "../explorer/search";
import { measureQuery } from "../observability/metrics.server";
import { readCollegeMatches, readMatchOptions } from "./college-match.server";
import { matchEntries, matchFilters, matchPage } from "./college-match-search";

export const getCollegeMatchPage = createServerFn({ method: "GET" })
	.validator(z.object({ institution: slugValue }))
	.handler(({ data }) => readCollegeIdentity(data.institution));

export const getMatchOptions = createServerFn({ method: "GET" })
	.validator(z.object({ institution: slugValue.optional() }))
	.handler(({ data }) => readMatchOptions(data.institution));

export const getCollegeMatches = createServerFn({ method: "POST" })
	.validator(
		z.object({
			institution: slugValue,
			entries: matchEntries,
			page: matchPage,
			filters: matchFilters,
		}),
	)
	.handler(({ data }) =>
		measuredMatches(data.institution, data.entries, data.page, data.filters),
	);

export const getAllCollegeMatches = createServerFn({ method: "POST" })
	.validator(
		z.object({ entries: matchEntries, page: matchPage, filters: matchFilters }),
	)
	.handler(({ data }) =>
		measuredMatches(undefined, data.entries, data.page, data.filters),
	);

function measuredMatches(...args: Parameters<typeof readCollegeMatches>) {
	return measureQuery(
		{
			name: "checker_query",
			route: args[0] ? "college_checker" : "checker",
			context: args[2] === 1 ? "first_page" : "pagination",
		},
		() => readCollegeMatches(...args),
		(result) =>
			result.kind === "invalid"
				? { outcome: "invalid" }
				: {
						outcome: result.total === 0 ? "empty" : "matches",
						count: result.total,
					},
	);
}
