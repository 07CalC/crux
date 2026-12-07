import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { readCollegeIdentity } from "../exams/catalog.server";
import { slugValue } from "../explorer/search";
import { readCollegeMatches, readMatchOptions } from "./college-match.server";
import { matchEntries, matchPage } from "./college-match-search";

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
		}),
	)
	.handler(({ data }) => readCollegeMatches(data.institution, data.entries));

export const getAllCollegeMatches = createServerFn({ method: "POST" })
	.validator(z.object({ entries: matchEntries, page: matchPage }))
	.handler(({ data }) =>
		readCollegeMatches(undefined, data.entries, data.page),
	);
