import { request as httpsRequest } from "node:https";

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
				throw new Error(`Unexpected HTML entity ${reference}`);
			return entities[name];
		},
	);
}

export function cellText(html: string) {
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

export function readForm(html: string, label = "JoSAA") {
	const form = /<form\b[^>]*\bid="aspnetForm"[^>]*>([\s\S]*?)<\/form>/i.exec(
		html,
	)?.[1];
	if (!form) throw new Error(`${label} did not return its public cutoff form`);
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
		throw new Error(`${label} form state or submit button is missing`);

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
	return { controls, selects, submit, label };
}

export function selectField(form: ReturnType<typeof readForm>, field: string) {
	const select = form.selects.get(field);
	if (!select) throw new Error(`Missing ${form.label} form field ${field}`);
	return select;
}

export class WebFormsSession {
	private readonly cookies = new Map<string, string>();

	constructor(
		readonly url: string,
		private readonly label: string,
	) {}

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
				throw new Error(
					`${this.label} request failed while ${step} at ${this.url}`,
					{
						cause,
					},
				);
			}
		}
		const { status, cookies, html } = page;
		if (status !== 200)
			throw new Error(
				`${this.label} returned HTTP ${status} while ${step} at ${this.url}`,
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
		const form = readForm(html, this.label);
		const { name, options } = selectField(form, field);
		if (!options.has(value))
			throw new Error(
				`${this.label} does not publish ${field}=${value} for this selection`,
			);
		form.controls.set(name, value);
		form.controls.set("__EVENTTARGET", name);
		form.controls.set("__EVENTARGUMENT", "");
		const next = await this.request(
			form.controls,
			`selecting ${field}=${value}`,
		);
		if (readForm(next, this.label).controls.get(name) !== value)
			throw new Error(`${this.label} did not select ${field}=${value}`);
		return next;
	}
}

export function currentYear(html: string, label: string) {
	const heading =
		/<span\b[^>]*\bid="[^"]*lblCounsellingBoardHeader"[^>]*>([\s\S]*?)<\/span>/i.exec(
			html,
		)?.[1];
	const year = heading && /\b\d{4}\b/.exec(cellText(heading))?.[0];
	if (!year)
		throw new Error(`${label} did not identify its current admission year`);
	return Number(year);
}
