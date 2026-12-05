import type { InstitutionType, SourceRow } from "./cutoff-data.ts";
import { cellText } from "./web-forms.ts";

export type Institute = { type: InstitutionType; code: string };

export function readCutoffTable(
	html: string,
	year: number,
	round: number,
	institutes: Map<string, Institute>,
	label: string,
) {
	const table =
		/<table\b[^>]*\bid="[^"]*GridView1"[^>]*>([\s\S]*?)<\/table>/i.exec(
			html,
		)?.[1];
	if (!table)
		throw new Error(
			`${label} returned no cutoff table for ${year} round ${round}`,
		);
	const [head, ...body] = table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi);
	const headers = [
		...(head?.[1] ?? "").matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/gi),
	].map((match) => cellText(match[1]).toLowerCase());
	const index = (...labels: string[]) =>
		headers.findIndex((header) => labels.includes(header));
	const institution = index("institute", "institute name");
	const programme = index(
		"academic program name",
		"academic program",
		"academic programme name",
	);
	const quota = index("quota");
	const category = index("seat type", "seat type / category", "category");
	const gender = index("gender", "gender pool");
	const opening = index("opening rank");
	const closing = index("closing rank");
	if (
		[institution, programme, quota, category, opening, closing].includes(-1) ||
		body.length === 0
	) {
		throw new Error(
			`Unexpected ${label} cutoff table columns: ${headers.join(", ") || "(empty)"}`,
		);
	}
	const groups = new Map<InstitutionType, SourceRow[]>();
	for (const [index, match] of body.entries()) {
		const cells = [...match[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(
			(cell) => cellText(cell[1]),
		);
		// JoSAA renders a blank GridView footer after the final cutoff.
		if (
			index === body.length - 1 &&
			cells.length === headers.length &&
			cells.every((cell) => !cell)
		)
			continue;
		const name = cells[institution];
		const entry = institutes.get(name);
		if (
			cells.length !== headers.length ||
			!entry ||
			!cells[programme] ||
			!cells[category]
		) {
			throw new Error(
				`Unexpected cutoff table row ${index + 1}: ${name || "(missing institution)"}`,
			);
		}
		const rows = groups.get(entry.type) ?? [];
		rows.push({
			year: String(year),
			round: String(round),
			institution_type: entry.type,
			institution_code: entry.code,
			institution: name,
			programme: cells[programme],
			quota: cells[quota],
			seat_category: cells[category],
			gender_pool: cells[gender] ?? "",
			opening_rank: cells[opening],
			closing_rank: cells[closing],
			source_row: String(index + 1),
		});
		groups.set(entry.type, rows);
	}
	if (!groups.size)
		throw new Error(
			`${label} returned no cutoff rows for ${year} round ${round}`,
		);
	return groups;
}
