import { type Institute, readCutoffTable } from "../cutoff-table.ts";
import {
	currentYear,
	readForm,
	selectField,
	WebFormsSession,
} from "../web-forms.ts";
import { archiveUrl, csabQuota, currentUrl, isDasaQuota } from "./data.ts";

export async function scrape(year: number, round: number) {
	let session = new WebFormsSession(archiveUrl, "CSAB");
	let html = await session.request();
	const archived = selectField(readForm(html, "CSAB"), "ddlyear").options.has(
		String(year),
	);
	if (archived) {
		html = await session.select(html, "ddlyear", String(year));
	} else {
		session = new WebFormsSession(currentUrl, "CSAB");
		html = await session.request();
		if (currentYear(html, "CSAB") !== year) {
			throw new Error(
				`CSAB does not list ${year} in its current or archived cutoff form`,
			);
		}
	}

	console.log(`Fetching official CSAB cutoff rows for ${year}, round ${round}`);
	html = await session.select(html, "ddlroundno", String(round));
	html = await session.select(html, "ddlinstype", "ALL");
	html = await session.select(html, "ddlinstitute", "ALL");

	const form = readForm(html, "CSAB");
	const branch = selectField(form, "ddlbranch");
	if (!branch.options.has("ALL"))
		throw new Error("CSAB did not offer all academic programmes");

	const institutes = new Map<string, Institute>();
	// NIC uses the first digit of the institute code for its type filters.
	const types = new Map<string, Institute["type"]>([
		["2", "NIT"],
		["3", "3IT"],
		["4", "CFI"],
	]);
	for (const [code, name] of selectField(form, "ddlinstitute").options) {
		if (!code || code === "0" || code === "ALL") continue;
		const type = types.get(code[0]);
		if (!type || !/^\d{3}$/.test(code) || !name || institutes.has(name))
			throw new Error(`Unexpected CSAB institution option ${code}: ${name}`);
		institutes.set(name, { code, type });
	}

	form.controls.set(branch.name, "ALL");
	form.controls.set("__EVENTTARGET", "");
	form.controls.set("__EVENTARGUMENT", "");
	form.controls.set(...form.submit);
	const result = await session.request(
		form.controls,
		"downloading the complete cutoff table",
	);
	const resultForm = readForm(result, "CSAB");
	for (const field of [
		"ddlroundno",
		"ddlinstype",
		"ddlinstitute",
		"ddlbranch",
		...(archived ? ["ddlyear"] : []),
	]) {
		const { name } = selectField(resultForm, field);
		if (resultForm.controls.get(name) !== form.controls.get(name))
			throw new Error(`CSAB result did not retain the selected ${field}`);
	}

	const groups = readCutoffTable(result, year, round, institutes, "CSAB");
	for (const [type, rows] of groups) {
		const csabRows = rows.filter((row) => {
			if (isDasaQuota(row.quota)) return false;
			csabQuota(row.quota);
			return true;
		});
		if (csabRows.length) groups.set(type, csabRows);
		else groups.delete(type);
	}
	if (!groups.size)
		throw new Error(`CSAB returned no rows for ${year} round ${round}`);
	return { source: session.url, groups };
}
