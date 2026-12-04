export const archiveUrl =
	"https://josaa.admissions.nic.in/applicant/seatmatrix/openingclosingrankarchieve.aspx";
export const currentUrl =
	"https://josaa.admissions.nic.in/Applicant/SeatAllotmentResult/currentorcr.aspx";

export const institutionTypes = {
	IIT: { slug: "iit", exam: "jee-advanced" },
	NIT: { slug: "nit", exam: "jee-main" },
	"3IT": { slug: "iiit", exam: "jee-main" },
	CFI: { slug: "gfti", exam: "jee-main" },
} as const;

export type InstitutionType = keyof typeof institutionTypes;

export function institutionType(code: string): InstitutionType {
	if (Object.hasOwn(institutionTypes, code)) return code as InstitutionType;
	throw new Error(
		`Unrecognized JoSAA institution type ${JSON.stringify(code)}`,
	);
}

export const columns = [
	"year",
	"round",
	"institution_type",
	"institution_code",
	"institution",
	"programme",
	"quota",
	"seat_category",
	"gender_pool",
	"opening_rank",
	"closing_rank",
	"source_row",
] as const;

export type SourceRow = Record<(typeof columns)[number], string>;

export function slug(value: string) {
	return value
		.normalize("NFKD")
		.replace(/\p{M}/gu, "")
		.toLowerCase()
		.replace(/&/g, " and ")
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "");
}

export function rank(raw: string, list: string) {
	if (/^(?:|[-–—]+|NA|N\/A)$/i.test(raw)) return { value: null, list: null };
	const match = /^([1-9]\d*)(?:\.0+)?\s*(P)?$/i.exec(raw);
	if (!match) throw new Error(`Unrecognized JoSAA rank ${JSON.stringify(raw)}`);
	return { value: match[1], list: match[2] ? `${list}-preparatory` : list };
}

export function seatCategory(value: string) {
	const match = /^(OPEN|GEN-EWS|EWS|OBC-NCL|SC|ST)(\s*\(\s*PwD\s*\))?$/i.exec(
		value,
	);
	if (!match)
		throw new Error(
			`Unrecognized JoSAA seat category ${JSON.stringify(value)}`,
		);
	const category = match[1].toLowerCase().replace(/^gen-ews$/, "ews");
	const pwd = Boolean(match[2]);
	return {
		category,
		pwd_status: pwd ? "pwd" : "non-pwd",
		list: pwd ? `${category}-pwd` : category === "open" ? "crl" : category,
	};
}
