import {
	rank,
	columns as rankColumns,
	type SourceRow,
	slug,
} from "../cutoff-data.ts";

export const website = "https://mcc.nic.in/ug-medical-counselling/";
export const years = [2021, 2022, 2023, 2024, 2025] as const;
export type Year = (typeof years)[number];

export const columns = [
	...rankColumns,
	"round_label",
	"stream",
	"seat_type",
] as const;
export type NeetUgRow = SourceRow &
	Record<"round_label" | "stream" | "seat_type", string>;

export function boardId(year: Year) {
	return `14003${String(year).slice(-2)}21`;
}

export function reportUrl(year: Year) {
	return `https://admissions.nic.in/admiss/admissions/orcrjacd/${boardId(year)}`;
}

// The portal lists rows independently of the counselling schedule. Keep the
// named and numbered rounds in schedule order and retain the report labels.
const roundOrder: Record<Year, readonly string[]> = {
	2021: [
		"round-1",
		"round-2",
		"mopup-round",
		"stray-round",
		"special-stray-round",
		"mopup-round-ii",
		"stray-round-ii",
	],
	2022: [
		"round-1",
		"round-2",
		"mop-up-round",
		"stray-round",
		"mop-up-round-ii",
		"stray-vacancy-round-bds-and-b-sc-nursing",
	],
	2023: [
		"round-1",
		"round-2",
		"round-3",
		"online-stray-round",
		"round-5-for-bds-b-sc-nursing",
		"special-stray-vacancy-round",
	],
	2024: [
		"round-1",
		"round-2",
		"round-3",
		"stray-round",
		"special-stray-round",
		"special-stray-vacancy-round-ii",
		"special-stray-vacancy-round-iii",
		"round-7",
	],
	2025: [
		"roundno-1",
		"roundno-2",
		"roundno-3",
		"stray-vacancy-round",
		"special-stray-round",
		"round-6-for-bds-and-b-sc-nursing",
	],
};

export function readRound(year: number, label: string) {
	const key = slug(label);
	const order = roundOrder[year as Year]?.indexOf(key);
	if (order === undefined || order < 0) {
		throw new Error(`Unrecognized MCC UG ${year} round: ${label}`);
	}
	const number = /^round(?:no)?-(\d+)(?:-|$)/.exec(key)?.[1];
	return {
		order: order + 1,
		number: number ? Number(number) : null,
		slug: number ? `round-${number}` : key,
	};
}

const programmeDisciplines = new Map([
	["mbbs", "medicine"],
	["bds", "dentistry"],
	["b-sc-nursing", "nursing"],
]);
export const disciplines = [
	["medicine", "Medicine"],
	["dentistry", "Dentistry"],
	["nursing", "Nursing"],
] as const;

export function discipline(row: NeetUgRow) {
	return programmeDisciplines.get(slug(row.programme)) ?? null;
}

export function seatCategory(raw: string) {
	const categoryLabel = raw.trim();
	const label = categoryLabel.replace(/\s*(?:\(\s*PwD\s*\)|\s+PwD)$/i, "");
	const category = slug(label);
	if (!category)
		throw new Error(`Missing MCC seat category in ${JSON.stringify(raw)}`);
	return {
		category,
		pwd_status: categoryLabel === label ? "non-pwd" : "pwd",
		list: "air",
	};
}

export function neetRank(raw: string, list: string | null) {
	// MCC publishes fractional All India Ranks in some years.
	if (/^[1-9]\d*(?:\.\d+)?$/.test(raw)) return { value: raw, list };
	const missing = rank(raw, null);
	if (missing.value === null) return missing;
	throw new Error(`Unrecognized MCC UG rank: ${raw}`);
}

export function validateRow(row: NeetUgRow) {
	if (
		row.institution_type !== "MCC" ||
		!["UG Medical", "NEET UG Medical"].includes(row.stream) ||
		row.seat_type !== "NEET UG Seat" ||
		!slug(row.quota)
	) {
		throw new Error(`Unexpected MCC UG source row ${row.source_row}`);
	}
	const opening = neetRank(row.opening_rank, "air");
	const closing = neetRank(row.closing_rank, "air");
	if (
		opening.value &&
		closing.value &&
		Number(opening.value) > Number(closing.value)
	) {
		throw new Error(
			`Opening rank exceeds closing rank in MCC UG source row ${row.source_row}`,
		);
	}
}
