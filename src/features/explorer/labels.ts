const labels: Record<string, string> = {
	ai: "All India",
	hs: "Home State",
	os: "Other State",
	open: "OPEN",
	ews: "EWS",
	"obc-ncl": "OBC-NCL",
	sc: "SC",
	st: "ST",
	pwd: "PwD",
	"non-pwd": "Non-PwD",
	"gender-neutral": "Gender-neutral",
	"female-only-including-supernumerary": "Female-only (incl. supernumerary)",
	crl: "CRL",
	air: "AIR",
	obc: "OBC",
	iit: "IIT",
	nit: "NIT",
	iiit: "IIIT",
	gfti: "GFTI",
	rank: "Rank",
	score: "Score",
	percentile: "Percentile",
};

export function label(value: string): string {
	if (Object.hasOwn(labels, value)) return labels[value];
	if (value.endsWith("-preparatory"))
		return `${label(value.slice(0, -12))} (prep.)`;
	if (value.endsWith("-pwd")) return `${label(value.slice(0, -4))} PwD`;
	return value
		.replaceAll("-", " ")
		.replace(/^./, (first) => first.toUpperCase());
}
