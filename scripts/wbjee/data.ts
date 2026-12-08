import {
	columns as rankColumns,
	rank,
	type SourceRow,
	slug,
} from "../cutoff-data.ts";

export const archiveUrl = "https://wbjeeb.nic.in/ewbjee/";
export const tracks = ["main", "pharmacy"] as const;
export type Track = (typeof tracks)[number];

export const columns = [
	...rankColumns,
	"round_label",
	"stream",
	"seat_type",
] as const;
export type WbjeeRow = SourceRow &
	Record<"round_label" | "stream" | "seat_type", string>;

export function wbjeeRank(raw: string, list: string | null) {
	// The 2021 report includes a fractional opening rank. Preserve the
	// published value without rounding or changing the rank list.
	if (/^[1-9]\d*\.\d*[1-9]\d*$/.test(raw)) return { value: raw, list };
	return rank(raw, list);
}

export function isReportUrl(value: string) {
	const url = URL.parse(value);
	return (
		url?.origin === "https://admissions.nic.in" &&
		/^\/wbjeeb\/applicant\/report\/orcrreport\.aspx$/i.test(url.pathname) &&
		Boolean(url.searchParams.get("enc")) &&
		!url.username &&
		!url.password &&
		!url.hash
	);
}

export function readRound(label: string) {
	const number = /^Round\s+(\d{1,3})$/i.exec(label)?.[1];
	if (number && Number(number) > 0) {
		return {
			order: Number(number),
			number: Number(number),
			slug: `round-${Number(number)}`,
		};
	}
	if (/^mop[\s-]*up(?:\s+round)?$/i.test(label)) {
		return { order: 1000, number: null, slug: "mop-up" };
	}
	throw new Error(`Unrecognized WBJEE round: ${label}`);
}

export function classify(row: WbjeeRow, year: number, track: Track) {
	const stream = slug(row.stream);
	const seatType = slug(row.seat_type);
	const pharmacy =
		track === "pharmacy" ||
		/^(?:b-pharm|bpharm|pharmacy|pharmaceutical-technology)(?:-|$)/.test(
			slug(row.programme),
		) ||
		/^(?:b-pharm|bpharm|pharmacy)/.test(stream);
	const jee = seatType === "jee-main-seats" || seatType === "jee-main";
	const wbjee = seatType === "wbjee-seats" || seatType === "wbjee";
	if (
		(jee && year < 2023) ||
		(seatType && !jee && !wbjee) ||
		(!seatType && year >= 2023)
	) {
		throw new Error(
			`Unrecognized WBJEE ${year} examination for seat type "${row.seat_type}"`,
		);
	}
	return {
		exam: jee ? "jee-main" : "wbjee",
		discipline: pharmacy ? "pharmacy" : "engineering",
		list: jee
			? "crl"
			: pharmacy && slug(row.institution) !== "jadavpur-university"
				? "pmr"
				: "gmr",
	};
}
