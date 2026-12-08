import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { readGlobalSearch } from "../exams/catalog.server";

export const getGlobalSearch = createServerFn({ method: "GET" })
	.validator(z.string().trim().min(2).max(100))
	.handler(({ data }) => readGlobalSearch(data));
