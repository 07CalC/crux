import assert from "node:assert/strict";
import { test } from "node:test";
import { readCutoffs } from "./bitsat/scrape.ts";
import { rank, seatCategory } from "./cutoff-data.ts";
import { createMigration } from "./cutoff-migration.ts";
import { readCutoffTable } from "./cutoff-table.ts";

test("official cutoff rows reach the SQL migration with unfamiliar quota and category labels", () => {
	const html = `
		<table id="GridView1">
			<tr><th>Institute</th><th>Academic Program Name</th><th>Quota</th>
				<th>Seat Type</th><th>Gender</th><th>Opening Rank</th><th>Closing Rank</th></tr>
			<tr><td>Example NIT</td><td>Information Technology</td><td>New Quota (UT)</td>
				<td>New Category</td><td>Gender-Neutral</td><td>123</td><td>456</td></tr>
			<tr><td>Example NIT</td><td>Information Technology</td><td>DASA-CIWG</td>
				<td>OPEN</td><td>Gender-Neutral</td><td>234</td><td>567</td></tr>
		</table>`;
	const rows = readCutoffTable(
		html,
		2026,
		1,
		new Map([["Example NIT", { type: "NIT", code: "201" }]]),
		"Example portal",
	).get("NIT");
	assert.ok(rows);
	assert.deepEqual(
		rows.map((row) => [row.quota, row.seat_category]),
		[
			["New Quota (UT)", "New Category"],
			["DASA-CIWG", "OPEN"],
		],
	);

	for (const counselling of ["josaa", "csab"] as const) {
		const sql = createMigration(
			2026,
			1,
			"https://example.com/official",
			"a".repeat(64),
			rows,
			counselling,
		);
		assert.match(sql, /"quota":"new-quota-ut"/);
		assert.match(sql, /"quota":"dasa-ciwg"/);
		assert.match(
			sql,
			new RegExp(
				`"category":"new-category"[^\\n]*"opening_list":${counselling === "josaa" ? "null" : '"crl"'}`,
			),
		);
	}
});

test("JoSAA assigns documented rank lists and keeps unclassified ranks", () => {
	assert.equal(seatCategory("OPEN").list, "crl");
	assert.equal(seatCategory("GEN-EWS").list, "ews");
	assert.deepEqual(rank("123P", seatCategory("SC (PwD)").list), {
		value: "123",
		list: "sc-pwd-preparatory",
	});
	assert.deepEqual(rank("456P", seatCategory("New Category (PwD)").list), {
		value: "456",
		list: null,
	});
});

test("BITSAT reads nested campus tables for the selected year", () => {
	const headers =
		"<tr><td>Campus</td><td>Program</td><td>Cut-off Score</td><td>BITSAT maximum marks</td></tr>";
	const html = `
		<div id="2025-2026"><table>${headers}
			<tr><td>Pilani</td><td>B.E. Chemical</td><td>210</td><td>390</td></tr>
		</table></div>
		<div id="2026-2027"><table>${headers}
			<tr><td>Pilani</td><td>B.E. Chemical</td><td>226</td><td>390</td></tr>
			<tr><td colspan="4"><table>${headers}
				<tr><td>K K Birla Goa</td><td>B.E. Chemical</td><td>—</td><td>390</td></tr>
			</table></td></tr>
			<tr><td colspan="4">Tie-breaking note</td></tr>
		</table></div>`;
	const rows = readCutoffs(html, 2026);
	assert.deepEqual(
		rows.map((row) => [row.institution_code, row.closing_score, row.max_marks]),
		[
			["pilani", "226", "390"],
			["goa", "—", "390"],
		],
	);
	assert.equal(readCutoffs(html, 2025)[0].closing_score, "210");
});
