import type { Client } from "pg";
import type { CatalogCutoffPreview } from "../src/features/exams/catalog";

export async function readHomePreviews(client: Client) {
	const { rows } = await client.query<{ exam: string; preview: CatalogCutoffPreview }>(
		`
		WITH available AS MATERIALIZED (
			SELECT examination_slug AS exam, institution_slug AS institution, institution_name,
				counselling_slug AS counselling, counselling_name, admission_year AS year,
				round_id, round_slug AS round, round_label, round_display_order, track_key,
				seat_pool_id, seat_pool_attributes::text AS attributes, category, quota, gender_pool, pwd_status,
				cutoff_kind AS kind, closing_rank_list AS rank_list, trim_scale(max_marks)::text AS scale,
				programme_slug, programme_name, closing_value, source_url, cutoff_id
			FROM cutoff_details
			WHERE closing_value IS NOT NULL AND (
				(cutoff_kind = 'rank' AND closing_rank_list IS NOT NULL AND closing_rank_list <> 'unknown')
				OR (cutoff_kind = 'score' AND max_marks IS NOT NULL)
				OR cutoff_kind = 'percentile'
			)
		), featured AS (
			SELECT DISTINCT ON (exam) exam, institution, institution_name, counselling, counselling_name,
				year, round_id, round, round_label, track_key, seat_pool_id, attributes, category,
				quota, gender_pool, pwd_status, kind, rank_list, scale
			FROM available
			GROUP BY exam, institution, institution_name, counselling, counselling_name, year,
				round_id, round, round_label, round_display_order, track_key, seat_pool_id, attributes,
				category, quota, gender_pool, pwd_status, kind, rank_list, scale
			ORDER BY exam, (institution = $1) DESC, year DESC,
				(category = 'open' AND quota = 'ai' AND gender_pool = 'gender-neutral'
					AND pwd_status = 'non-pwd') DESC NULLS LAST,
				count(DISTINCT programme_slug) DESC, counselling, round_display_order DESC,
				institution, round, track_key, round_id, seat_pool_id, kind, rank_list, scale
		)
		SELECT featured.exam, json_build_object(
			'institution', featured.institution, 'institutionName', featured.institution_name,
			'counselling', featured.counselling, 'counsellingName', featured.counselling_name,
			'year', featured.year, 'round', featured.round, 'roundName', featured.round_label,
			'track', featured.track_key, 'attributes', featured.attributes, 'category', featured.category,
			'quota', featured.quota, 'gender', featured.gender_pool, 'pwd', featured.pwd_status,
			'kind', featured.kind, 'rankList', featured.rank_list, 'scale', featured.scale,
			'rows', sample.rows
		) AS preview
		FROM featured
		CROSS JOIN LATERAL (
			SELECT json_agg(json_build_object('slug', programme_slug, 'name', programme_name,
				'closing', closing_value::text, 'source', source_url)
				ORDER BY display_order, programme_name, programme_slug) AS rows
			FROM (
				SELECT *, CASE WHEN featured.kind = 'rank' THEN closing_value ELSE -closing_value END AS display_order
				FROM (
					SELECT DISTINCT ON (programme_slug) programme_slug, programme_name, closing_value, source_url
					FROM available
					WHERE exam = featured.exam AND institution = featured.institution
						AND round_id = featured.round_id AND track_key = featured.track_key
						AND seat_pool_id = featured.seat_pool_id AND kind = featured.kind
						AND rank_list IS NOT DISTINCT FROM featured.rank_list
						AND scale IS NOT DISTINCT FROM featured.scale
					ORDER BY programme_slug, cutoff_id
				) AS programmes
				ORDER BY display_order, programme_name, programme_slug
				LIMIT 3
			) AS limited
		) AS sample
		`,
		["indian-institute-of-information-technology-allahabad"],
	);
	return new Map(rows.map(({ exam, preview }) => [exam, preview]));
}
