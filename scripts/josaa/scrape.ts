import { institutionType } from "../cutoff-data.ts";
import { type Institute, readCutoffTable } from "../cutoff-table.ts";
import {
	currentYear,
	readForm,
	selectField,
	WebFormsSession,
} from "../web-forms.ts";
import { archiveUrl, currentUrl } from "./data.ts";

class JosaaSession extends WebFormsSession {
	constructor(url: string) {
		super(url, "JoSAA");
	}

	async submit(html: string) {
		const form = readForm(html);
		const { name, options } = selectField(form, "ddlseattype");
		if (!options.has("ALL"))
			throw new Error("JoSAA did not offer all seat categories");
		form.controls.set(name, "ALL");
		form.controls.set("__EVENTTARGET", "");
		form.controls.set("__EVENTARGUMENT", "");
		form.controls.set(...form.submit);
		return this.request(form.controls, "downloading the complete cutoff table");
	}
}

function readResults(
	html: string,
	year: number,
	round: number,
	institutes: Map<string, Institute>,
) {
	const form = readForm(html);
	for (const [field, value] of Object.entries({
		ddlroundno: String(round),
		ddlinstype: "ALL",
		ddlinstitute: "ALL",
		ddlbranch: "ALL",
		ddlseattype: "ALL",
		...(form.selects.has("ddlyear") ? { ddlyear: String(year) } : {}),
	})) {
		if (form.controls.get(selectField(form, field).name) !== value) {
			throw new Error(`JoSAA result did not retain ${field}=${value}`);
		}
	}
	return readCutoffTable(html, year, round, institutes, "JoSAA");
}

export async function publishedRoundsSince(firstYear: number) {
	const archiveSession = new JosaaSession(archiveUrl);
	const archive = await archiveSession.request();
	const years = [...selectField(readForm(archive), "ddlyear").options.keys()]
		.filter((year) => /^\d{4}$/.test(year) && Number(year) >= firstYear)
		.map(Number)
		.sort((a, b) => a - b);
	const readRounds = (page: string) =>
		[...selectField(readForm(page), "ddlroundno").options.keys()]
			.filter((round) => /^[1-9]\d*$/.test(round))
			.map(Number)
			.sort((a, b) => a - b);
	const scopes: { year: number; round: number }[] = [];
	for (const year of years) {
		const rounds = readRounds(
			await archiveSession.select(archive, "ddlyear", String(year)),
		);
		if (!rounds.length)
			throw new Error(`JoSAA listed no archived rounds for ${year}`);
		for (const round of rounds) scopes.push({ year, round });
	}
	const current = await new JosaaSession(currentUrl).request();
	const year = currentYear(current, "JoSAA");
	if (year >= firstYear && !years.includes(year)) {
		for (const round of readRounds(current)) scopes.push({ year, round });
	}
	return scopes;
}

export async function scrape(year: number, round: number) {
	let session = new JosaaSession(archiveUrl);
	const archive = await session.request();
	const years = selectField(readForm(archive), "ddlyear").options;
	let html: string;
	if (years.has(String(year))) {
		html = await session.select(archive, "ddlyear", String(year));
	} else {
		session = new JosaaSession(currentUrl);
		html = await session.request();
		if (currentYear(html, "JoSAA") !== year) {
			throw new Error(
				`JoSAA does not list ${year} in its current or archived cutoff form`,
			);
		}
	}
	console.log(
		`Fetching official JoSAA cutoff rows for ${year}, round ${round}`,
	);
	const roundPage = await session.select(html, "ddlroundno", String(round));
	const types = selectField(readForm(roundPage), "ddlinstype").options;
	const institutes = new Map<string, Institute>();
	for (const value of types.keys()) {
		if (value === "0" || value === "ALL" || value === "") continue;
		const type = institutionType(value);
		const page = await session.select(roundPage, "ddlinstype", type);
		for (const [code, name] of selectField(readForm(page), "ddlinstitute")
			.options) {
			if (code === "0" || code === "ALL" || code === "") continue;
			const existing = institutes.get(name);
			if (existing && (existing.type !== type || existing.code !== code)) {
				throw new Error(
					`JoSAA listed two institution codes or types for ${name}`,
				);
			}
			institutes.set(name, { type, code });
		}
	}
	if (!institutes.size)
		throw new Error("JoSAA did not list institutions for this round");

	html = await session.select(roundPage, "ddlinstype", "ALL");
	html = await session.select(html, "ddlinstitute", "ALL");
	html = await session.select(html, "ddlbranch", "ALL");
	return {
		source: session.url,
		groups: readResults(await session.submit(html), year, round, institutes),
	};
}
