export const institutionTypes = {
	IIT: { slug: "iit", exam: "jee-advanced" },
	NIT: { slug: "nit", exam: "jee-main" },
	"3IT": { slug: "iiit", exam: "jee-main" },
	CFI: { slug: "gfti", exam: "jee-main" },
	BITS: { slug: "bits", exam: "bitsat" },
} as const;

export type InstitutionType = keyof typeof institutionTypes;

export function institutionType(code: string): InstitutionType {
	if (Object.hasOwn(institutionTypes, code)) return code as InstitutionType;
	throw new Error(`Unrecognized institution type ${JSON.stringify(code)}`);
}

export const scopeColumns = [
	"year",
	"round",
	"institution_type",
	"institution_code",
	"institution",
	"programme",
] as const;

export const columns = [
	...scopeColumns,
	"quota",
	"seat_category",
	"gender_pool",
	"opening_rank",
	"closing_rank",
	"source_row",
] as const;

export type SourceRow = Record<(typeof columns)[number], string>;
export type ScopedSourceRow = Record<(typeof scopeColumns)[number], string>;

export function slug(value: string) {
	return value
		.normalize("NFKD")
		.replace(/\p{M}/gu, "")
		.toLowerCase()
		.replace(/&/g, " and ")
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "");
}

export function rank(raw: string, list: string | null) {
	if (/^(?:|[-–—]+|NA|N\/A)$/i.test(raw)) return { value: null, list: null };
	const match = /^([1-9]\d*)(?:\.0+)?\s*(P)?$/i.exec(raw);
	if (!match) throw new Error(`Unrecognized rank ${JSON.stringify(raw)}`);
	return {
		value: match[1],
		list: list && match[2] ? `${list}-preparatory` : list,
	};
}

export function seatCategory(value: string) {
	const label = value.replace(/\s*\(\s*PwD\s*\)$/i, "");
	const category = slug(label).replace(/^gen-ews$/, "ews");
	if (!category)
		throw new Error(`Missing seat category label in ${JSON.stringify(value)}`);
	const pwd = label !== value;
	// JoSAA documents rank lists for these categories. Other published
	// labels still identify a seat pool, but do not establish a rank list.
	const hasKnownRankList = /^(open|ews|obc-ncl|sc|st)$/.test(category);
	const list = pwd ? `${category}-pwd` : category === "open" ? "crl" : category;
	return {
		category,
		pwd_status: pwd ? "pwd" : hasKnownRankList ? "non-pwd" : "unknown",
		list: hasKnownRankList ? list : null,
	};
}
