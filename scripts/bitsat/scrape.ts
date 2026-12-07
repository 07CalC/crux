import { cellText } from "../web-forms.ts";
import {
	academicYear,
	type BitsatRow,
	finalRound,
	pageUrl,
	readScore,
} from "./data.ts";

const campuses = new Map([
	["Pilani", ["pilani", "BITS Pilani"]],
	["Goa", ["goa", "BITS Pilani, K. K. Birla Goa Campus"]],
	["K K Birla Goa", ["goa", "BITS Pilani, K. K. Birla Goa Campus"]],
	["Hyderabad", ["hyderabad", "BITS Pilani, Hyderabad Campus"]],
]);
const headers = ["campus", "program", "cut-off score", "bitsat maximum marks"];

export async function fetchCutoffs() {
	const response = await fetch(pageUrl, {
		signal: AbortSignal.timeout(60_000),
	});
	if (!response.ok) {
		throw new Error(`BITSAT cutoff page returned HTTP ${response.status}`);
	}
	return response.text();
}

export function readCutoffs(html: string, year: number): BitsatRow[] {
	const session = academicYear(year);
	const section = new RegExp(
		`<div\\b[^>]*\\bid=["']${session}["'][^>]*>([\\s\\S]*?)</div>`,
		"i",
	).exec(html)?.[1];
	if (!section)
		throw new Error(`BITSAT published no cutoff section for ${session}`);

	const rows: BitsatRow[] = [];
	let hasHeader = false;
	// Later years nest campus tables inside layout rows. Read only leaf rows.
	for (const [, row] of section.matchAll(
		/<tr\b[^>]*>((?:(?!<tr\b)[\s\S])*?)<\/tr>/gi,
	)) {
		const cells = [...row.matchAll(/<(td|th)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map(
			(cell) => cellText(cell[2]),
		);
		if (cells.every((cell) => !cell)) continue;
		// The source includes a full-width introduction and a tie-breaking note.
		if (cells.length === 1 && /\bcolspan\s*=\s*["']?4\b/i.test(row)) continue;
		if (
			cells.length === headers.length &&
			cells.every((cell, index) => cell.toLowerCase() === headers[index])
		) {
			hasHeader = true;
			continue;
		}
		const [campus, programme, score, maxMarks] = cells;
		const institution = campuses.get(campus);
		const index = rows.length + 1;
		if (
			!hasHeader ||
			cells.length !== headers.length ||
			!institution ||
			!programme
		) {
			throw new Error(
				`Unexpected BITSAT ${session} cutoff row ${index}: ${cells.join(" | ")}`,
			);
		}
		readScore(score, maxMarks);
		rows.push({
			year: String(year),
			round: String(finalRound),
			institution_type: "BITS",
			institution_code: institution[0],
			institution: institution[1],
			programme,
			source_campus: campus,
			closing_score: score,
			max_marks: maxMarks,
			source_row: String(index),
		});
	}
	if (!rows.length)
		throw new Error(`BITSAT published no cutoff rows for ${session}`);
	return rows;
}
