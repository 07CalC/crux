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
}

export interface ProgrammeRound {
	id: string;
	name: string;
	year: number;
	counselling: CatalogEntry;
	track: string;
	cutoffs: ProgrammeCutoff[];
}

export const programmeDataDirectory = "_programme-cutoffs";

export function programmeAssetPath(
	exam: string,
	institution: string,
	programme: string,
) {
	return `/${programmeDataDirectory}/${[exam, institution, programme].map(encodeURIComponent).join("/")}.json`;
}
