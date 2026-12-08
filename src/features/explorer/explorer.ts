import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { publishedExamSlug } from "../exams/catalog.server";
import { measureQuery } from "../observability/metrics.server";
import { readExplorer } from "./explorer.server";
import { explorerSearch, slugValue } from "./search";

export const getExplorer = createServerFn({ method: "GET" })
	.validator(z.object({ exam: slugValue, search: explorerSearch }))
	.handler(({ data }) =>
		measureQuery(
			{
				name: "explorer_query",
				route: "cutoffs",
				dataset: publishedExamSlug(data.exam),
				context: data.search.q?.length ? "search" : "browse",
			},
			() => readExplorer(data.exam, data.search),
			({ covered, total }) => ({
				outcome: !covered ? "unavailable" : total === 0 ? "empty" : "matches",
				count: total,
			}),
		),
	);
