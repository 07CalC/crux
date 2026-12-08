import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { readProgrammeData } from "../programmes/programme-data.server";
import {
	readExamPage,
	readHomePage,
	readPublishedSources,
	readSiteNavigation,
} from "./catalog.server";

const slug = z.string().min(1).max(240).optional();

export const getHomePage = createServerFn({ method: "GET" }).handler(() =>
	readHomePage(),
);

export const getSiteNavigation = createServerFn({ method: "GET" }).handler(() =>
	readSiteNavigation(),
);

export const getPublishedSources = createServerFn({ method: "GET" }).handler(
	() => readPublishedSources(),
);

export const getExamPage = createServerFn({ method: "GET" })
	.validator(
		z.object({
			exam: slug,
			section: z.enum(["overview", "colleges", "counsellings"]).optional(),
			institution: slug,
			programme: slug,
			counselling: slug,
		}),
	)
	.handler(async ({ data }) => {
		const page = readExamPage(data);
		if (page.kind !== "programme") return page;
		const rounds = await readProgrammeData(
			page.exam.slug,
			page.college.slug,
			page.programme.slug,
		);
		return { ...page, rounds };
	});

export type ExamPageData = Awaited<ReturnType<typeof getExamPage>>;

export function examPageTitle(page: ExamPageData) {
	switch (page.kind) {
		case "exams":
			return "Exams";
		case "exam":
		case "overview":
			return page.exam.name;
		case "colleges":
			return page.exam ? `${page.exam.name} colleges` : "Colleges";
		case "college":
			return page.college.name;
		case "programme":
			return `${page.programme.name} · ${page.college.name}`;
		case "counsellings":
			return page.exam ? `${page.exam.name} counsellings` : "Counsellings";
		case "counselling":
			return page.counselling.name;
	}
}
