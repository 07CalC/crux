import { scopeColumns } from "../cutoff-data.ts";

export const pageUrl = "https://www.bitsadmission.com/FD/BITSAT_cutOffs.html";
export const years = [2022, 2023, 2024, 2025, 2026] as const;
export const finalRound = 1;

export const academicYear = (year: number) => `${year}-${year + 1}`;
export const sourceUrl = (year: number) =>
	`${pageUrl}?yr=${academicYear(year)}`;

export const columns = [
	...scopeColumns,
	"source_campus",
	"closing_score",
	"max_marks",
	"source_row",
] as const;

export type BitsatRow = Record<(typeof columns)[number], string>;

export function readScore(score: string, maxMarks: string) {
	if (!/^[1-9]\d*$/.test(maxMarks) || !Number.isSafeInteger(Number(maxMarks))) {
		throw new Error(`Invalid BITSAT maximum marks: ${maxMarks}`);
	}
	if (/^(?:|[-–—]+|NA|N\/A)$/i.test(score)) return null;
	if (!/^(?:0|[1-9]\d*)$/.test(score) || Number(score) > Number(maxMarks)) {
		throw new Error(`Invalid BITSAT cutoff score: ${score} / ${maxMarks}`);
	}
	return score;
}
