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
import type { MatchFilters } from "./college-match-search";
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
	page: number,
	{ strength, q }: MatchFilters,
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
				WHERE ($7::text IS NULL OR institution_name ILIKE $7 OR programme_name ILIKE $7)
			), pathway_stats AS (
				SELECT programme_id, position, kind, min(institution) AS institution,
					min(programme_slug) AS programme_slug, min(programme_name) AS programme_name,
					sum(closing_value) AS closing_total, count(*) AS closing_count,
					bool_and(met) AS stronger, bool_or(met) AS matched
				FROM comparisons
				GROUP BY programme_id, position, kind, counselling_slug, track_key
			), matching_entries AS (
				SELECT programme_id, position, min(institution) AS institution,
					min(programme_slug) AS programme_slug, min(programme_name) AS programme_name,
					bool_or(stronger) AS stronger,
					(CASE WHEN kind = 'rank' THEN 1 ELSE -1 END)
						* sum(closing_total) / sum(closing_count) AS sort_value
				FROM pathway_stats
				GROUP BY programme_id, position, kind
				HAVING bool_or(matched)
			), first_matches AS (
				SELECT DISTINCT ON (programme_id) *
				FROM matching_entries
				ORDER BY programme_id, stronger DESC, position
			), filtered_matches AS (
				SELECT * FROM first_matches
				WHERE ($6::text IS NULL OR stronger = ($6 = 'full'))
			), summary AS (
				SELECT count(*)::int AS total,
					least($5::int, greatest(1, ceil(count(*)::numeric / $4::int)::int)) AS page
				FROM filtered_matches
			), programme_page AS (
				SELECT *
				FROM filtered_matches
				ORDER BY stronger DESC, position, sort_value, programme_name, institution, programme_slug
				LIMIT $4::int OFFSET (SELECT (page - 1) * $4 FROM summary)
			), pathways AS (
				SELECT comparison.option, comparison.programme_id, comparison.position AS entry_position,
					comparison.institution, comparison.institution_name AS "institutionName",
					comparison.programme_slug AS programme, comparison.programme_name AS "programmeName",
					comparison.counselling_slug AS counselling, comparison.counselling_name AS "counsellingName",
					comparison.track_key AS track, count(*)::int AS "comparableRounds",
					bool_and(met) AS stronger,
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
				SELECT json_agg((to_jsonb(pathways) - 'entry_position' - 'programme_id' - 'stronger')
					ORDER BY programme_page.stronger DESC, programme_page.position, programme_page.sort_value, programme_page.programme_name,
						programme_page.institution, programme_page.programme_slug, pathways.stronger DESC, pathways.entry_position,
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
				matchPageSize,
				page,
				strength ?? null,
				q ? `%${q.replace(/[\\%_]/g, "\\$&")}%` : null,
			],
		);
		return { kind: "matches" as const, ...result, options };
	} finally {
		await client.end();
	}
}
