export const maxMatchEntries = 32;
export const matchPageSize = 20;

export interface MatchEntry {
	option: string;
	value: string;
}

export interface MatchOption {
	id: string;
	pool: string;
	exam: string;
	examName: string;
	category: string | null;
	quota: string | null;
	gender: string | null;
	pwd: string | null;
	attributes: string;
	kind: "rank" | "score" | "percentile";
	rankList: string | null;
	scale: string | null;
}

export interface CollegeMatch {
	option: string;
	institution: string;
	institutionName: string;
	programme: string;
	programmeName: string;
	counselling: string;
	counsellingName: string;
	track: string;
	comparableRounds: number;
	observations: {
		id: string;
		year: number;
		round: string;
		closing: string;
		source: string;
	}[];
}

export function validMatchValue(value: string, option: MatchOption) {
	if (!/^\d+(?:\.\d+)?$/.test(value) || value.length > 24) return false;
	const numeric = Number(value);
	if (option.kind === "rank") return /^\d+$/.test(value) && numeric >= 1;
	return numeric <= Number(option.scale);
}
