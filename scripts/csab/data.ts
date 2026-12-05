import { rank } from "../cutoff-data.ts";

export const archiveUrl =
	"https://admissions.nic.in/csabspl/Applicant/seatallotmentresult/openingclosingrankarchieve.aspx";
export const currentUrl =
	"https://admissions.nic.in/csabspl/Applicant/seatallotmentresult/currentorcr.aspx";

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
