import type { z } from "zod";
import { collegeSearch } from "../colleges/college-cutoffs";
import type { CollegeCutoff } from "../colleges/college-cutoffs.server";
import type { CatalogEntry } from "../exams/catalog";

export interface ProgrammeCutoff
	extends Pick<
		CollegeCutoff,
		| "category"
		| "quota"
		| "gender_pool"
		| "pwd_status"
		| "seat_pool_attributes"
		| "opening_value"
		| "closing_value"
		| "opening_rank_list"
		| "closing_rank_list"
		| "cutoff_kind"
		| "max_marks"
	> {
	id: string;
	source: string;
	source_locator: string | null;
}

export interface ProgrammeRound {
	id: string;
	name: string;
	year: number;
	counselling: CatalogEntry;
	track: string;
}

export const programmeSearch = collegeSearch.pick({
	exam: true,
	counselling: true,
	year: true,
	round: true,
});
export type ProgrammeSearch = z.infer<typeof programmeSearch>;
