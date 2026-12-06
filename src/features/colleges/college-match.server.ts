import "@tanstack/react-start/server-only";
import type { Client } from "pg";
import { createReadClient } from "../../db/client.server";
import {
	type CollegeMatch,
	type MatchEntry,
	type MatchOption,
	validMatchValue,
} from "./college-match";
import { quotaAliases } from "./quota-aliases";

// Keep the entire published seat definition and the closing cutoff's metric in the comparison key.
const comparableRows = `
	WITH published AS (
		SELECT cutoff_id, examination_slug AS exam, examination_name AS exam_name,
			programme_slug, programme_name, counselling_slug, counselling_name,
			track_key, admission_year, round_label, round_display_order, source_url,
			category, COALESCE($2::jsonb ->> quota, quota) AS quota, gender_pool AS gender,
			pwd_status AS pwd, seat_pool_attributes AS attributes, closing_value,
			cutoff_kind AS kind, closing_rank_list AS rank_list,
			CASE WHEN cutoff_kind = 'percentile' THEN 100 ELSE max_marks END AS scale
		FROM cutoff_details
		WHERE institution_slug = $1 AND closing_value IS NOT NULL
			AND category IS DISTINCT FROM 'unknown' AND quota IS DISTINCT FROM 'unknown'
			AND gender_pool IS DISTINCT FROM 'unknown' AND pwd_status IS DISTINCT FROM 'unknown'
			AND (
				(cutoff_kind = 'rank' AND closing_rank_list IS NOT NULL)
				OR (cutoff_kind = 'score' AND max_marks IS NOT NULL)
				OR cutoff_kind = 'percentile'
			)
	), pools AS (
		SELECT *, md5(jsonb_build_array(category, quota, gender, pwd, attributes)::text) AS pool
		FROM published
	), comparable AS (
		SELECT *, md5(jsonb_build_array(exam, pool, kind, rank_list, trim_scale(scale))::text) AS option_id
		FROM pools
	)
`;

async function selectOptions(client: Client, institution: string) {
	const { rows } = await client.query<MatchOption>(
		`
		${comparableRows}
		SELECT DISTINCT option_id AS id, pool, exam, exam_name AS "examName",
			category, quota, gender, pwd, attributes::text, kind,
			rank_list AS "rankList", trim_scale(scale)::text AS scale
		FROM comparable
		ORDER BY "examName", exam, category, quota, gender, pwd, kind, "rankList", scale, id
	`,
		[institution, JSON.stringify(quotaAliases)],
	);
	return rows;
}

export async function readMatchOptions(institution: string) {
	const client = createReadClient();
	try {
		await client.connect();
		return await selectOptions(client, institution);
	} finally {
		await client.end();
	}
}

export async function readCollegeMatches(
	institution: string,
	entries: MatchEntry[],
) {
	const client = createReadClient();
	try {
		await client.connect();
		const options = await selectOptions(client, institution);
		const optionsById = new Map(options.map((option) => [option.id, option]));
		for (const entry of entries) {
			const option = optionsById.get(entry.option);
			if (!option || !validMatchValue(entry.value, option)) {
				return { kind: "invalid" as const, options };
			}
		}

		const { rows } = await client.query<CollegeMatch>(
			`
			${comparableRows}, comparisons AS (
				SELECT comparable.*, entry.position,
					avg(closing_value) OVER (PARTITION BY option_id, programme_slug) AS average_closing,
					count(*) OVER (
						PARTITION BY option_id, programme_slug, counselling_slug, track_key
					) AS comparable_rounds,
					CASE WHEN kind = 'rank' THEN (entry.data ->> 'value')::numeric <= closing_value
						ELSE (entry.data ->> 'value')::numeric >= closing_value END AS met
				FROM comparable
				JOIN jsonb_array_elements($3::jsonb) WITH ORDINALITY AS entry(data, position)
					ON entry.data ->> 'option' = comparable.option_id
			)
			SELECT option_id AS option, programme_slug AS programme, programme_name AS "programmeName",
				counselling_slug AS counselling, counselling_name AS "counsellingName", track_key AS track,
				max(comparable_rounds)::int AS "comparableRounds",
				json_agg(json_build_object(
					'id', cutoff_id, 'year', admission_year, 'round', round_label, 'closing', closing_value::text,
					'source', source_url
				) ORDER BY admission_year DESC, round_display_order, cutoff_id) AS observations
			FROM comparisons
			WHERE met
			GROUP BY option_id, programme_slug, programme_name, counselling_slug, counselling_name, track_key
			ORDER BY min(position),
				CASE WHEN min(kind) = 'rank' THEN min(average_closing) ELSE -min(average_closing) END,
				programme_name, programme_slug, counselling_name, counselling_slug, track_key
		`,
			[institution, JSON.stringify(quotaAliases), JSON.stringify(entries)],
		);
		return { kind: "matches" as const, rows, options };
	} finally {
		await client.end();
	}
}
