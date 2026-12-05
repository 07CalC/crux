import { rank } from "../cutoff-data.ts";

export const archiveUrl =
	"https://admissions.nic.in/csabspl/Applicant/seatallotmentresult/openingclosingrankarchieve.aspx";
export const currentUrl =
	"https://admissions.nic.in/csabspl/Applicant/seatallotmentresult/currentorcr.aspx";

const csabQuotas = new Map([
	["AI", "ai"],
	["All India", "ai"],
	["HS", "hs"],
	["Home State", "hs"],
	["OS", "os"],
	["Other State", "os"],
	["JK", "jk"],
	["Jammu & Kashmir (UT)", "jk"],
	["GO", "go"],
	["Home State for Goa", "go"],
	["LA", "la"],
	["Ladakh (UT)", "la"],
]);

const dasaQuotas = new Set(["AD", "DC", "DASA-CIWG", "DASA-Non CIWG"]);

export function isDasaQuota(value: string) {
	return dasaQuotas.has(value);
}

export function csabQuota(value: string) {
	const quota = csabQuotas.get(value);
	if (!quota)
		throw new Error(`Unrecognized CSAB quota ${JSON.stringify(value)}`);
	return quota;
}

export function csabRank(raw: string) {
	// NIC prints some large CRLs in scientific notation. The CSV and cutoff
	// retain that published spelling alongside the numeric value.
	if (/^[1-9]\d*(?:\.\d+)?e\+\d+$/i.test(raw)) {
		const value = Number(raw);
		if (Number.isSafeInteger(value))
			return { value: String(value), list: "crl" };
	}
	const result = rank(raw, "crl");
	if (result.list && result.list !== "crl")
		throw new Error(`Expected a common rank, received ${JSON.stringify(raw)}`);
	return result;
}
