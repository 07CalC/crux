import assert from "node:assert/strict";
import { test } from "node:test";
import { createMigration } from "../cutoff-migration.ts";
import { boardId, reportUrl } from "./data.ts";
import { readReport } from "./scrape.ts";

const row = {
	RoundName: "RoundNo-1",
	InstituteName: "Example Medical College",
	ProgramName: "MBBS",
	StreamName: "NEET UG Medical",
	SeatTypeName: "NEET UG Seat",
	QuotaName: "New Quota",
	Category: "New Category PwD",
	OpeningRank: "123.5",
	ClosingRank: "456",
};
const year = 2025;

function response(records: (typeof row)[], id = boardId(year)) {
	return {
		d: JSON.stringify({
			CounsellingDetail: [
				{
					boardId: id,
					boardName: "NEET UG Counselling for MBBS, BDS & B.Sc. Nursing 2025",
				},
			],
			CounsellingData: records,
		}),
	};
}

test("MCC reports preserve fractional AIRs, unfamiliar seat pools and source row numbers", () => {
	const groups = readReport(
		response([
			row,
			{
				...row,
				RoundName: "Round-6 (For BDS & B.Sc (NURSING))",
				ProgramName: "B.Sc. Nursing",
			},
		]),
		year,
	);
	assert.equal(groups.size, 2);
	const roundOne = groups.get(1);
	const roundSix = groups.get(6);
	assert.ok(roundOne && roundSix);
	assert.equal(roundOne[0].seat_category, "New Category PwD");
	assert.equal(roundOne[0].gender_pool, "");
	assert.equal(roundSix[0].source_row, "2");
	assert.equal(roundSix[0].round_label, "Round-6 (For BDS & B.Sc (NURSING))");
	const sql = createMigration(
		year,
		1,
		reportUrl(year),
		"a".repeat(64),
		roundOne,
		"mcc-ug",
	);
	assert.match(sql, /"exam":"neet-ug"/);
	assert.match(
		sql,
		/"category":"new-category","quota":"new-quota","gender":null,"pwd":"pwd"/,
	);
	assert.match(
		sql,
		/"opening":"123\.5","closing":"456","opening_list":"air","closing_list":"air"/,
	);
	assert.match(sql, /"discipline":"medicine"/);
	assert.match(
		createMigration(
			year,
			6,
			reportUrl(year),
			"a".repeat(64),
			roundSix,
			"mcc-ug",
		),
		/"discipline":"nursing"/,
	);
});

test("MCC import rejects the wrong board and an unrecognized or invalid report row", () => {
	assert.throws(
		() => readReport(response([row], boardId(2024)), year),
		/Unexpected MCC UG report/,
	);
	assert.throws(
		() => readReport(response([{ ...row, RoundName: "Round 99" }]), year),
		/Unrecognized MCC UG/,
	);
	assert.throws(
		() => readReport(response([{ ...row, ClosingRank: "123" }]), year),
		/Opening rank exceeds closing rank/,
	);
});
