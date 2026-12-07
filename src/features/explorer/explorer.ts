import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { readExplorer } from "./explorer.server";
import { explorerSearch, slugValue } from "./search";

export const getExplorer = createServerFn({ method: "GET" })
	.validator(z.object({ exam: slugValue, search: explorerSearch }))
	.handler(({ data }) => readExplorer(data.exam, data.search));
