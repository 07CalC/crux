import { z } from "zod";
import { slugValue } from "../explorer/search";

export const catalogSearch = z.object({
	exam: slugValue.optional().catch(undefined),
});
