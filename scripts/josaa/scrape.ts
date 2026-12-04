import { request as httpsRequest } from "node:https";
import type { InstitutionType, SourceRow } from "./data.ts";
import { archiveUrl, currentUrl, institutionType } from "./data.ts";

const entities: Readonly<Record<string, string>> = {
	amp: "&",
	apos: "'",
	quot: '"',
	lt: "<",
	gt: ">",
	nbsp: " ",
	ndash: "–",
	mdash: "—",
	lsquo: "‘",
	rsquo: "’",
	ldquo: "“",
	rdquo: "”",
};

function decode(html: string) {
	return html.replace(
		/&(#x[\da-f]+|#\d+|[a-z]+);/gi,
		(reference, name: string) => {
			if (name.startsWith("#")) {
				const hex = name[1].toLowerCase() === "x";
				return String.fromCodePoint(
					Number.parseInt(name.slice(hex ? 2 : 1), hex ? 16 : 10),
				);
			}
			if (!Object.hasOwn(entities, name))
				throw new Error(`Unexpected JoSAA HTML entity ${reference}`);
			return entities[name];
		},
	);
}

function cellText(html: string) {
	return decode(html.replace(/<br\b[^>]*>/gi, " ").replace(/<[^>]+>/g, ""))
		.replace(/\s+/g, " ")
		.trim();
}

function attributes(html: string) {
	const result = new Map<string, string>();
	for (const match of html.matchAll(
		/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g,
	)) {
		result.set(
			match[1].toLowerCase(),
			decode(match[2] ?? match[3] ?? match[4] ?? ""),
		);
	}
	return result;
}

function readForm(html: string) {
	const form = /<form\b[^>]*\bid="aspnetForm"[^>]*>([\s\S]*?)<\/form>/i.exec(
		html,
	)?.[1];
	if (!form) throw new Error("JoSAA did not return its public cutoff form");
	const controls = new URLSearchParams();
	let submit: [string, string] | undefined;
	for (const match of form.matchAll(/<input\b([^>]*)>/gi)) {
		const attrs = attributes(match[1]);
		const name = attrs.get("name");
		const type = attrs.get("type");
		const value = attrs.get("value") ?? "";
		if (!name || attrs.has("disabled")) continue;
		if (
			type === "hidden" ||
			(attrs.has("checked") && (type === "checkbox" || type === "radio"))
		) {
			controls.append(name, value);
		}
		if (type === "submit" && /\$btnSubmit$/i.test(name)) submit = [name, value];
	}
	if (!controls.has("__VIEWSTATE") || !submit)
		throw new Error("JoSAA form state or submit button is missing");

	const selects = new Map<
		string,
		{ name: string; options: Map<string, string> }
	>();
	for (const match of form.matchAll(
		/<select\b([^>]*)>([\s\S]*?)<\/select>/gi,
	)) {
		const name = attributes(match[1]).get("name");
		if (!name) continue;
		const options = new Map<string, string>();
		for (const option of match[2].matchAll(
			/<option\b([^>]*)>([\s\S]*?)<\/option>/gi,
		)) {
			const attrs = attributes(option[1]);
			const label = cellText(option[2]);
			const value = attrs.get("value") ?? label;
			options.set(value, label);
			if (attrs.has("selected") || !controls.has(name))
				controls.set(name, value);
		}
		selects.set(name.split("$").at(-1)?.toLowerCase() ?? name, {
			name,
			options,
		});
	}
	return { controls, selects, submit };
}

function selectField(form: ReturnType<typeof readForm>, field: string) {
	const select = form.selects.get(field);
	if (!select) throw new Error(`Missing JoSAA form field ${field}`);
	return select;
}

class JosaaSession {
	private readonly cookies = new Map<string, string>();

	constructor(readonly url: string) {}

	async request(body?: URLSearchParams, step = "loading the form") {
		const payload = body?.toString();
		const headers: Record<string, string> = {
			"User-Agent": "Mozilla/5.0",
			"Accept-Encoding": "identity",
		};
		if (payload !== undefined) {
			headers.Referer = this.url;
			headers["Content-Type"] = "application/x-www-form-urlencoded";
			headers["Content-Length"] = String(Buffer.byteLength(payload));
		}
		if (this.cookies.size) {
			headers.Cookie = [...this.cookies]
				.map(([name, value]) => `${name}=${value}`)
				.join("; ");
		}
		const fetchPage = () =>
			new Promise<{ status: number; cookies: string[]; html: string }>(
				(resolve, reject) => {
					const request = httpsRequest(
						this.url,
						{
							method: payload === undefined ? "GET" : "POST",
							headers,
							agent: false,
							signal: AbortSignal.timeout(75_000),
						},
						(response) => {
							response.setEncoding("utf8");
							const chunks: string[] = [];
							response.on("data", (chunk: string) => chunks.push(chunk));
							response.on("error", reject);
							response.on("end", () =>
								resolve({
									status: response.statusCode ?? 0,
									cookies: response.headers["set-cookie"] ?? [],
									html: chunks.join(""),
								}),
							);
						},
					);
					request.on("error", reject);
					request.end(payload);
				},
			);
		let page: Awaited<ReturnType<typeof fetchPage>>;
		try {
			page = await fetchPage();
		} catch {
			try {
				page = await fetchPage();
			} catch (cause) {
				throw new Error(`JoSAA request failed while ${step} at ${this.url}`, {
					cause,
				});
			}
		}
		const { status, cookies, html } = page;
		if (status !== 200)
			throw new Error(
				`JoSAA returned HTTP ${status} while ${step} at ${this.url}`,
			);
		for (const cookie of cookies) {
			const pair = cookie.split(";", 1)[0];
			const equals = pair.indexOf("=");
			if (equals > 0)
				this.cookies.set(pair.slice(0, equals), pair.slice(equals + 1));
		}
		return html;
	}

	async select(html: string, field: string, value: string) {
		const form = readForm(html);
		const { name, options } = selectField(form, field);
		if (!options.has(value))
			throw new Error(
				`JoSAA does not publish ${field}=${value} for this selection`,
			);
		form.controls.set(name, value);
		form.controls.set("__EVENTTARGET", name);
		form.controls.set("__EVENTARGUMENT", "");
		const next = await this.request(
			form.controls,
			`selecting ${field}=${value}`,
		);
		if (readForm(next).controls.get(name) !== value)
			throw new Error(`JoSAA did not select ${field}=${value}`);
		return next;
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

type Institute = { type: InstitutionType; code: string };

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
	const table =
		/<table\b[^>]*\bid="[^"]*GridView1"[^>]*>([\s\S]*?)<\/table>/i.exec(
			html,
		)?.[1];
	if (!table)
		throw new Error(
			`JoSAA returned no cutoff table for ${year} round ${round}`,
		);
	const [head, ...body] = table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi);
	const headers = [
		...(head?.[1] ?? "").matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/gi),
	].map((match) => cellText(match[1]).toLowerCase());
	const index = (...labels: string[]) =>
		headers.findIndex((header) => labels.includes(header));
	const institution = index("institute", "institute name");
	const programme = index(
		"academic program name",
		"academic program",
		"academic programme name",
	);
	const quota = index("quota");
	const category = index("seat type", "seat type / category", "category");
	const gender = index("gender", "gender pool");
	const opening = index("opening rank");
	const closing = index("closing rank");
	if (
		[institution, programme, quota, category, opening, closing].includes(-1) ||
		body.length === 0
	) {
		throw new Error(
			`Unexpected JoSAA cutoff table columns: ${headers.join(", ") || "(empty)"}`,
		);
	}
	const groups = new Map<InstitutionType, SourceRow[]>();
	for (const [index, match] of body.entries()) {
		const cells = [...match[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(
			(cell) => cellText(cell[1]),
		);
		// JoSAA renders a blank GridView footer after the final cutoff.
		if (
			index === body.length - 1 &&
			cells.length === headers.length &&
			cells.every((cell) => !cell)
		)
			continue;
		const name = cells[institution];
		const entry = institutes.get(name);
		if (
			cells.length !== headers.length ||
			!entry ||
			!cells[programme] ||
			!cells[category]
		) {
			throw new Error(
				`Unexpected cutoff table row ${index + 1}: ${name || "(missing institution)"}`,
			);
		}
		const rows = groups.get(entry.type) ?? [];
		rows.push({
			year: String(year),
			round: String(round),
			institution_type: entry.type,
			institution_code: entry.code,
			institution: name,
			programme: cells[programme],
			quota: cells[quota],
			seat_category: cells[category],
			gender_pool: cells[gender] ?? "",
			opening_rank: cells[opening],
			closing_rank: cells[closing],
			source_row: String(index + 1),
		});
		groups.set(entry.type, rows);
	}
	if (!groups.size)
		throw new Error(`JoSAA returned no cutoff rows for ${year} round ${round}`);
	return groups;
}

function currentYear(html: string) {
	const heading =
		/<span\b[^>]*\bid="[^"]*lblCounsellingBoardHeader"[^>]*>([\s\S]*?)<\/span>/i.exec(
			html,
		)?.[1];
	const year = heading && /\b\d{4}\b/.exec(cellText(heading))?.[0];
	if (!year)
		throw new Error("JoSAA did not identify its current admission year");
	return Number(year);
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
	const year = currentYear(current);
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
		if (currentYear(html) !== year) {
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
