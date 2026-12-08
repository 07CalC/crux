import { slug } from "../cutoff-data.ts";
import { cellText } from "../web-forms.ts";
import {
	archiveUrl,
	isReportUrl,
	readRound,
	type Track,
	type WbjeeRow,
} from "./data.ts";

export type Report = { year: number; track: Track; source: string };

function tableRows(html: string) {
	return html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi);
}

function cells(row: string) {
	return [...row.matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((match) =>
		cellText(match[1]),
	);
}

export function readArchive(html: string) {
	const reports = new Map<string, Report>();
	for (const [, row] of tableRows(html)) {
		const [title, session] = cells(row);
		if (
			!title ||
			!/^OR\s*-?\s*CR\b/i.test(title) ||
			!/\bWBJEEB?\b/i.test(title) ||
			!/^\d{4}$/.test(session ?? "")
		)
			continue;
		const year = Number(session);
		const track = /\bpharmacy\b/i.test(title) ? "pharmacy" : "main";
		const href = /<a\b[^>]*\bhref\s*=\s*(?:"([^"]+)"|'([^']+)')/i.exec(row);
		const source =
			href && URL.parse(cellText(href[1] ?? href[2]), archiveUrl)?.href;
		if (!source || !isReportUrl(source)) {
			throw new Error(
				`Invalid official WBJEE report link for ${year} ${track}`,
			);
		}
		const key = `${year}/${track}`;
		if (reports.has(key) && reports.get(key)?.source !== source) {
			throw new Error(`Multiple WBJEE reports for ${year} ${track}`);
		}
		reports.set(key, { year, track, source });
	}
	if (!reports.size)
		throw new Error(
			"The official WBJEE archive returned no cutoff report links",
		);
	return [...reports.values()];
}

export function readReport(html: string, report: Report) {
	const { year, track, source } = report;
	const expected = /Total\s+Records\s+Found\s*=\s*([\d,]+)/i.exec(
		html.replace(/<[^>]+>/g, " ").replaceAll("&nbsp;", " "),
	)?.[1];
	const tables = [...html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)];
	for (const [, table] of tables) {
		const [head, ...body] = [...tableRows(table)].map(([, row]) => cells(row));
		const headers = head?.map(slug);
		if (!headers?.includes("opening-rank") || !headers.includes("closing-rank"))
			continue;
		const required = [
			"sr-no",
			"round",
			"institute",
			"program",
			"stream",
			"quota",
			"category",
		];
		if (
			!required.every((header) => headers.includes(header)) ||
			(year >= 2023 && !headers.includes("seat-type"))
		) {
			throw new Error(
				`Unexpected WBJEE report columns at ${source}: ${head.join(", ")}`,
			);
		}
		const groups = new Map<number, WbjeeRow[]>();
		const sourceRows = new Set<string>();
		for (const row of body) {
			const get = (column: string) => row[headers.indexOf(column)] ?? "";
			const sourceRow = get("sr-no");
			const institution = get("institute");
			const programme = get("program");
			if (
				row.length !== headers.length ||
				!/^[1-9]\d*$/.test(sourceRow) ||
				sourceRows.has(sourceRow) ||
				!institution ||
				!programme ||
				!get("stream")
			) {
				throw new Error(`Invalid WBJEE result row ${sourceRow} at ${source}`);
			}
			sourceRows.add(sourceRow);
			const roundLabel = get("round");
			const round = readRound(roundLabel).order;
			const rows = groups.get(round) ?? [];
			rows.push({
				year: String(year),
				round: String(round),
				round_label: roundLabel,
				institution_type: "WBJEE",
				institution_code: slug(institution),
				institution,
				programme,
				stream: get("stream"),
				seat_type: get("seat-type"),
				quota: get("quota"),
				seat_category: get("category"),
				gender_pool: get("gender"),
				opening_rank: get("opening-rank"),
				closing_rank: get("closing-rank"),
				source_row: sourceRow,
			});
			groups.set(round, rows);
		}
		if (
			!expected ||
			!sourceRows.size ||
			sourceRows.size !== Number(expected.replaceAll(",", ""))
		) {
			throw new Error(
				`WBJEE ${year} ${track} returned ${sourceRows.size} rows, expected ${expected ?? "a published total"} at ${source}`,
			);
		}
		return groups;
	}
	throw new Error(
		`WBJEE ${year} ${track} did not return an official cutoff table at ${source}`,
	);
}

export async function fetchHtml(url: string) {
	try {
		const response = await fetch(url, {
			headers: { "User-Agent": "Mozilla/5.0" },
			signal: AbortSignal.timeout(120_000),
		});
		if (!response.ok) throw new Error(`HTTP ${response.status}`);
		return await response.text();
	} catch (cause) {
		throw new Error(`Could not fetch the official WBJEE page at ${url}`, {
			cause,
		});
	}
}
