import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { readCollegeIdentity } from "../exams/catalog.server";
import { slugValue } from "../explorer/search";
import { matchEntries } from "./college-match-search";
import { readCollegeMatches, readMatchOptions } from "./college-match.server";

export const getCollegeMatchPage = createServerFn({ method: "GET" })
	.validator(z.object({ institution: slugValue }))
	.handler(({ data }) => readCollegeIdentity(data.institution));

export const getMatchOptions = createServerFn({ method: "GET" })
	.validator(z.object({ institution: slugValue }))
	.handler(({ data }) => readMatchOptions(data.institution));

export const getCollegeMatches = createServerFn({ method: "POST" })
	.validator(
		z.object({
			institution: slugValue,
			entries: matchEntries,
		}),
	)
	.handler(({ data }) => readCollegeMatches(data.institution, data.entries));
