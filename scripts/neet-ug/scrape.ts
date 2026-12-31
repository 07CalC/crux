import { z } from "zod";
import {
	boardId,
	type NeetUgRow,
	readRound,
	validateRow,
	type Year,
} from "./data.ts";

const api =
	"https://admissions.nic.in/ecounsapi/admissionapi/api/cmsservice.asmx/getConfiguredORCRInfo";

const responseSchema = z.object({ d: z.string() });
const reportSchema = z.object({
	CounsellingDetail: z.tuple([
		z.object({ boardId: z.string(), boardName: z.string() }),
	]),
	CounsellingData: z
		.array(
			z.strictObject({
				RoundName: z.string().min(1),
				InstituteName: z.string().min(1),
				ProgramName: z.string().min(1),
				StreamName: z.string().min(1),
				SeatTypeName: z.string().min(1),
				QuotaName: z.string().min(1),
				Category: z.string().min(1),
				OpeningRank: z.string(),
				ClosingRank: z.string(),
			}),
		)
		.min(1),
});

export async function fetchReport(year: Year) {
	const response = await fetch(`${api}?boardId=${boardId(year)}`, {
		headers: { "Content-Type": "application/json" },
		redirect: "error",
		signal: AbortSignal.timeout(60_000),
	});
	if (!response.ok)
		throw new Error(`MCC UG ${year} report returned HTTP ${response.status}`);
	return readReport(await response.json(), year);
}

export function readReport(payload: unknown, year: Year) {
	const { d } = responseSchema.parse(payload);
	const {
		CounsellingDetail: [report],
		CounsellingData: records,
	} = reportSchema.parse(JSON.parse(d));
	if (
		report.boardId !== boardId(year) ||
		!/^NEET UG Counselling\b/i.test(report.boardName) ||
		!report.boardName.endsWith(` ${year}`)
	) {
		throw new Error(
			`Unexpected MCC UG report for ${year}: ${report.boardName}`,
		);
	}

	const groups = new Map<number, NeetUgRow[]>();
	for (const [index, record] of records.entries()) {
		const { order } = readRound(year, record.RoundName);
		const row: NeetUgRow = {
			year: String(year),
			round: String(order),
			institution_type: "MCC",
			institution_code: "",
			institution: record.InstituteName,
			programme: record.ProgramName,
			quota: record.QuotaName,
			seat_category: record.Category,
			gender_pool: "",
			opening_rank: record.OpeningRank,
			closing_rank: record.ClosingRank,
			source_row: String(index + 1),
			round_label: record.RoundName,
			stream: record.StreamName,
			seat_type: record.SeatTypeName,
		};
		validateRow(row);
		const existing = groups.get(order);
		if (existing) existing.push(row);
		else groups.set(order, [row]);
	}
	return groups;
}
