import assert from "node:assert/strict";
import { test } from "node:test";
import { createMigration } from "../cutoff-migration.ts";
import { classify, wbjeeRank } from "./data.ts";
import { readArchive, readReport } from "./scrape.ts";

const source =
	"https://admissions.nic.in/wbjeeb/Applicant/Report/orcrreport.aspx?enc=fixture";
const archive = `<table>
	<tr><td>ORCR WBJEEB 2022 Counselling</td><td>2022</td><td><a href="${source}">View</a></td></tr>
	<tr><td>ORCR WBJEE Pharmacy 2024 Counselling</td><td>2024</td><td><a href="${source}">View</a></td></tr>
</table>`;

test("a fractional WBJEE opening rank keeps the published precision", () => {
	assert.deepEqual(wbjeeRank("66.1", "gmr"), { value: "66.1", list: "gmr" });
	assert.deepEqual(wbjeeRank("66.0", "gmr"), { value: "66", list: "gmr" });
});

function report(rows: string[][], withSeatType: boolean, count = rows.length) {
	const headers = [
		"Sr.No",
		"Round",
		"Institute",
		"Program",
		"Stream",
		...(withSeatType ? ["Seat Type"] : []),
		"Quota",
		"Category",
		"Opening Rank",
		"Closing Rank",
	];
	return `<span>Total Records Found = ${count}</span><table>
		<tr>${headers.map((name) => `<th>${name}</th>`).join("")}</tr>
		${rows.map((row) => `<tr>${row.map((value) => `<td>${value}</td>`).join("")}</tr>`).join("")}
	</table>`;
}

test("the WBJEE archive exposes engineering and pharmacy reports separately", () => {
	assert.deepEqual(readArchive(archive), [
		{ year: 2022, track: "main", source },
		{ year: 2024, track: "pharmacy", source },
	]);
	assert.throws(
		() => readArchive(archive.replaceAll("admissions.nic.in", "example.org")),
		/Invalid official/,
	);
});

test("legacy rows without a seat type stay on WBJEE and repeated seat pools survive", () => {
	const legacy = { year: 2022, track: "main", source } as const;
	const sourceRows = [
		[
			"1",
			"Round 1",
			"Example College",
			"B.Pharm/Pharmaceutical Technology",
			"B. Pharma",
			"All India",
			"Open",
			"100.0",
			"200",
		],
		[
			"2",
			"Round 1",
			"Example College",
			"B.Pharm/Pharmaceutical Technology",
			"B. Pharma",
			"All India",
			"Open",
			"300",
			"400",
		],
		[
			"3",
			"Round 2",
			"Example College",
			"Civil Engineering",
			"B.E/B. Tech",
			"New Quota",
			"New Category (PwD)",
			"—",
			"900",
		],
	];
	assert.throws(
		() => readReport(report(sourceRows, false, 4), legacy),
		/returned 3 rows, expected 4/,
	);
	const groups = readReport(report(sourceRows, false), legacy);
	const rows = groups.get(1);
	assert.ok(rows);
	assert.deepEqual(classify(rows[0], 2022, "main"), {
		exam: "wbjee",
		discipline: "pharmacy",
		list: "pmr",
	});
	assert.throws(
		() => classify({ ...rows[0], seat_type: "JEE(Main) Seats" }, 2022, "main"),
		/examination/,
	);
	const sql = createMigration(2022, 1, source, "a".repeat(64), rows, "wbjee");
	assert.match(sql, /"exam":"wbjee"/);
	assert.doesNotMatch(sql, /"exam":"jee-main"/);
	assert.match(sql, /"attributes":\{"source_variant":2\}/);
	assert.match(sql, /"opening_raw":"100.0"/);
	const next = groups.get(2);
	assert.ok(next);
	assert.equal(next[0].seat_category, "New Category (PwD)");
	assert.match(
		createMigration(2022, 2, source, "a".repeat(64), next, "wbjee"),
		/"quota":"new-quota"[^\n]*"pwd":"pwd"[^\n]*"opening":null[^\n]*"closing_list":"gmr"/,
	);
});

test("pharmacy rows distinguish JEE Main CRL from WBJEE PMR", () => {
	const html = report(
		[
			[
				"1",
				"Round 1",
				"Example College",
				"B.Pharm",
				"B. Pharma",
				"WBJEE Seats",
				"Home State",
				"SC",
				"2000",
				"3000",
			],
			[
				"2",
				"Round 1",
				"Example College",
				"B.Pharm",
				"B.E/B.Tech",
				"JEE(Main) Seats",
				"All India",
				"Open",
				"20000",
				"30000",
			],
		],
		true,
	);
	for (const year of [2023, 2024]) {
		const rows = readReport(html, { year, track: "pharmacy", source }).get(1);
		assert.ok(rows);
		const sql = createMigration(
			year,
			1,
			source,
			"b".repeat(64),
			rows,
			"wbjee",
			"pharmacy",
		);
		assert.match(sql, /"exam":"wbjee"[^\n]*"closing_list":"pmr"/);
		assert.match(sql, /"exam":"jee-main"[^\n]*"closing_list":"crl"/);
		assert.match(sql, /"discipline":"pharmacy"/);
		assert.match(sql, /r\.track_key = E'pharmacy'/);
		assert.equal(
			classify({ ...rows[0], institution: "Jadavpur University" }, year, "main")
				.list,
			"gmr",
		);
	}
});
