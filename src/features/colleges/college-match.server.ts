import "@tanstack/react-start/server-only";
import type { Client } from "pg";
import { createReadClient } from "../../db/client.server";
import {
	type CollegeMatch,
	type MatchEntry,
	type MatchOption,
	matchPageSize,
	validMatchValue,
} from "./college-match";
import { quotaAliases } from "./quota-aliases";

const publishedCutoffs = `
	WITH published AS (
		SELECT cutoff_id, examination_slug AS exam, examination_name AS exam_name,
			institution_slug AS institution, institution_name,
			institution_programme_id AS programme_id, programme_slug, programme_name,
			counselling_slug, counselling_name, track_key, admission_year, round_label,
			round_display_order, source_url, category, COALESCE($2::jsonb ->> quota, quota) AS quota,
			gender_pool AS gender, pwd_status AS pwd, seat_pool_attributes AS attributes, closing_value,
			cutoff_kind AS kind, closing_rank_list AS rank_list,
			CASE WHEN cutoff_kind = 'percentile' THEN 100 ELSE max_marks END AS scale
		FROM cutoff_details
		WHERE ($1::text IS NULL OR institution_slug = $1) AND closing_value IS NOT NULL
			AND category IS DISTINCT FROM 'unknown' AND quota IS DISTINCT FROM 'unknown'
			AND gender_pool IS DISTINCT FROM 'unknown' AND pwd_status IS DISTINCT FROM 'unknown'
			AND (
				(cutoff_kind = 'rank' AND closing_rank_list IS NOT NULL)
				OR (cutoff_kind = 'score' AND max_marks IS NOT NULL)
				OR cutoff_kind = 'percentile'
			)
	)
`;

async function selectOptions(client: Client, institution?: string) {
	const { rows } = await client.query<MatchOption>(
		`
		${publishedCutoffs}, seat_options AS (
			SELECT DISTINCT exam, exam_name, category, quota, gender, pwd, attributes, kind, rank_list, scale
			FROM published
		), pools AS (
			SELECT *, md5(jsonb_build_array(category, quota, gender, pwd, attributes)::text) AS pool
			FROM seat_options
		)
		SELECT md5(jsonb_build_array(exam, pool, kind, rank_list, trim_scale(scale))::text) AS id,
			pool, exam, exam_name AS "examName", category, quota, gender, pwd, attributes::text,
			kind, rank_list AS "rankList", trim_scale(scale)::text AS scale
		FROM pools
		ORDER BY "examName", exam, category, quota, gender, pwd, kind, "rankList", scale, id
		`,
		[institution ?? null, JSON.stringify(quotaAliases)],
	);
	return rows;
}

export async function readMatchOptions(institution?: string) {
	const client = createReadClient();
	try {
		await client.connect();
		return await selectOptions(client, institution);
	} finally {
		await client.end();
	}
}

export async function readCollegeMatches(
	institution: string | undefined,
	entries: MatchEntry[],
	page = 1,
) {
	const client = createReadClient();
	try {
		await client.connect();
		const options = await selectOptions(client, institution);
		const optionsById = new Map(options.map((option) => [option.id, option]));
		const selected = [];
		for (const [position, entry] of entries.entries()) {
			const option = optionsById.get(entry.option);
			if (!option || !validMatchValue(entry.value, option)) {
				return { kind: "invalid" as const, options };
			}
			selected.push({ ...option, value: entry.value, position });
		}

		const {
			rows: [result],
		} = await client.query<{
			rows: CollegeMatch[];
			total: number;
			page: number;
		}>(
			`
			${publishedCutoffs}, selected AS (
				SELECT * FROM jsonb_to_recordset($3::jsonb) AS entry(
					id text, position int, value numeric, exam text, category text, quota text,
					gender text, pwd text, attributes text, kind text, "rankList" text, scale numeric
				)
			), comparisons AS MATERIALIZED (
				SELECT published.*, entry.id AS option, entry.position,
					CASE WHEN published.kind = 'rank' THEN entry.value <= closing_value
						ELSE entry.value >= closing_value END AS met
				FROM published
				JOIN selected AS entry ON published.exam = entry.exam AND published.kind = entry.kind
					AND published.rank_list IS NOT DISTINCT FROM entry."rankList"
					AND published.scale IS NOT DISTINCT FROM entry.scale
					AND published.category IS NOT DISTINCT FROM entry.category
					AND published.quota IS NOT DISTINCT FROM entry.quota
					AND published.gender IS NOT DISTINCT FROM entry.gender
					AND published.pwd IS NOT DISTINCT FROM entry.pwd
					AND published.attributes = entry.attributes::jsonb
			), matching_entries AS (
				SELECT programme_id, position, min(institution) AS institution,
					min(programme_slug) AS programme_slug, min(programme_name) AS programme_name,
					CASE WHEN kind = 'rank' THEN avg(closing_value) ELSE -avg(closing_value) END AS sort_value
				FROM comparisons
				GROUP BY programme_id, position, kind
				HAVING bool_or(met)
			), first_matches AS (
				SELECT DISTINCT ON (programme_id) *
				FROM matching_entries
				ORDER BY programme_id, position
			), summary AS (
				SELECT count(*)::int AS total,
					CASE WHEN $4::int IS NULL THEN 1
						ELSE least($5::int, greatest(1, ceil(count(*)::numeric / $4)::int))
					END AS page
				FROM first_matches
			), programme_page AS (
				SELECT *
				FROM first_matches
				ORDER BY position, sort_value, programme_name, institution, programme_slug
				LIMIT $4::int OFFSET (SELECT (page - 1) * coalesce($4, 0) FROM summary)
			), pathways AS (
				SELECT comparison.option, comparison.programme_id, comparison.position AS entry_position,
					comparison.institution, comparison.institution_name AS "institutionName",
					comparison.programme_slug AS programme, comparison.programme_name AS "programmeName",
					comparison.counselling_slug AS counselling, comparison.counselling_name AS "counsellingName",
					comparison.track_key AS track, count(*)::int AS "comparableRounds",
					json_agg(json_build_object(
						'id', cutoff_id, 'year', admission_year, 'round', round_label,
						'closing', closing_value::text, 'source', source_url
					) ORDER BY admission_year DESC, round_display_order, cutoff_id) FILTER (WHERE met) AS observations
				FROM comparisons AS comparison
				JOIN programme_page USING (programme_id)
				GROUP BY comparison.option, comparison.programme_id, comparison.position,
					comparison.institution, comparison.institution_name, comparison.programme_slug,
					comparison.programme_name, comparison.counselling_slug, comparison.counselling_name, comparison.track_key
				HAVING bool_or(met)
			)
			SELECT summary.total, summary.page, coalesce((
				SELECT json_agg((to_jsonb(pathways) - 'entry_position' - 'programme_id')
					ORDER BY programme_page.position, programme_page.sort_value, programme_page.programme_name,
						programme_page.institution, programme_page.programme_slug, pathways.entry_position,
						pathways."counsellingName", pathways.counselling, pathways.track)
				FROM pathways
				JOIN programme_page USING (programme_id)
			), '[]'::json) AS rows
			FROM summary
			`,
			[
				institution ?? null,
				JSON.stringify(quotaAliases),
				JSON.stringify(selected),
				institution ? null : matchPageSize,
				page,
			],
		);
		return { kind: "matches" as const, ...result, options };
	} finally {
		await client.end();
	}
}
