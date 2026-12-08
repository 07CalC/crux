import { createServerFn } from "@tanstack/react-start";
import { slugValue } from "../explorer/search";
import { programmeSearch } from "./programme-data";
import { readProgrammePage } from "./programme-data.server";

export const getProgrammePage = createServerFn({ method: "GET" })
	.validator(
		programmeSearch.extend({ institution: slugValue, programme: slugValue }),
	)
	.handler(({ data }) => readProgrammePage(data));

export type ProgrammePageData = Awaited<ReturnType<typeof getProgrammePage>>;
