import "@tanstack/react-start/server-only";
import { createReadClient } from "../../db/client.server";
import type { CutoffRow } from "../explorer/explorer.server";

export interface CollegeCutoff
	extends Pick<
		CutoffRow,
		| "cutoff_id"
		| "source_url"
		| "source_locator"
		| "programme_slug"
		| "programme_name"
		| "counselling_name"
		| "round_label"
		| "track_key"
		| "category"
		| "quota"
		| "gender_pool"
		| "pwd_status"
		| "opening_value"
		| "closing_value"
		| "opening_rank_list"
		| "closing_rank_list"
		| "cutoff_kind"
		| "max_marks"
	> {
	counselling_slug: string;
	round_id: string;
	round_slug: string;
	seat_pool_id: string;
	seat_pool_attributes: string;
	pwd_status: "pwd" | "non-pwd" | "unknown" | null;
}

export async function readCollegeYear({
	exam,
	institution,
	year,
}: {
	exam: string;
	institution: string;
	year: number;
}) {
	const client = createReadClient();
	try {
		await client.connect();
		const { rows } = await client.query<CollegeCutoff>(
			`
			SELECT cutoff_id, source_url, source_locator, programme_slug, programme_name, counselling_slug, counselling_name,
				round_id, round_slug, round_label, track_key, seat_pool_id, category, quota, gender_pool,
				pwd_status, seat_pool_attributes::text, opening_value, closing_value,
				opening_rank_list, closing_rank_list, cutoff_kind, max_marks
			FROM cutoff_details
			WHERE examination_slug = $1 AND institution_slug = $2 AND admission_year = $3
			ORDER BY counselling_name, counselling_slug, round_display_order DESC, track_key,
				round_id, programme_name, programme_slug, seat_pool_id
		`,
			[exam, institution, year],
		);
		return rows;
	} finally {
		await client.end();
	}
}
