import "@tanstack/react-start/server-only";
import { notFound } from "@tanstack/react-router";
import { createReadClient } from "../../db/client.server";
import { quotaAliases } from "../colleges/quota-aliases";
import type {
	CatalogEntry,
	CollegeCutoffTrendPool,
	CollegeSource,
} from "../exams/catalog";
import { recordEvent } from "../observability/metrics.server";
import { groupSources } from "../sources/source-groups";
import type {
	ProgrammeCutoff,
	ProgrammeRound,
	ProgrammeSearch,
} from "./programme-data";

export async function readProgrammePage({
	institution,
	programme,
	exam: requestedExam,
	counselling,
	year,
	round,
}: ProgrammeSearch & { institution: string; programme: string }) {
	const client = createReadClient();
	const start = performance.now();
	let outcome = "error";
	try {
		await client.connect();
		const { rows: coverage } = await client.query<{
			exam: CatalogEntry;
			college: CatalogEntry & {
				type: string | null;
				city: string | null;
				region: string | null;
			};
			programme: CatalogEntry;
			selection: ProgrammeRound;
		}>(
			`
			SELECT DISTINCT
				examination_name, examination_slug, admission_year,
				counselling_name, counselling_slug, round_display_order, track_key, round_id,
				jsonb_build_object('slug', examination_slug, 'name', examination_name) AS exam,
				jsonb_build_object('slug', institution_slug, 'name', institution_name,
					'type', institution_type, 'city', city, 'region', region) AS college,
				jsonb_build_object('slug', programme_slug, 'name', programme_name) AS programme,
				jsonb_build_object('id', round_id, 'name', round_label, 'track', track_key,
					'year', admission_year, 'counselling', jsonb_build_object(
						'slug', counselling_slug, 'name', counselling_name)) AS selection
			FROM cutoff_details
			WHERE institution_slug = $1 AND programme_slug = $2
			ORDER BY examination_name, examination_slug, admission_year DESC,
				counselling_name, counselling_slug, round_display_order DESC, track_key, round_id
		`,
			[institution, programme],
		);
		const first = requestedExam
			? coverage.find(({ exam }) => exam.slug === requestedExam)
			: coverage[0];
		if (!first) {
			outcome = "unavailable";
			throw notFound();
		}

		const exams = [
			...new Map(coverage.map(({ exam }) => [exam.slug, exam])).values(),
		];
		const rounds = coverage
			.filter(({ exam }) => exam.slug === first.exam.slug)
			.map(({ selection }) => selection);
		const counsellingRounds = rounds.filter(
			(item) => item.counselling.slug === counselling,
		);
		const availableRounds = counsellingRounds.length
			? counsellingRounds
			: rounds.filter(
					(item) => item.counselling.slug === first.selection.counselling.slug,
				);
		const selectedYearRanges = availableRounds.filter(
			(item) => item.year === year,
		);
		const yearRounds = selectedYearRanges.length
			? selectedYearRanges
			: availableRounds.filter((item) => item.year === availableRounds[0].year);
		const selected =
			yearRounds.find((item) => item.id === round) ?? yearRounds[0];

		const {
			rows: [details],
		} = await client.query<{
			cutoffs: ProgrammeCutoff[];
			trends: CollegeCutoffTrendPool[];
			sources: CollegeSource[];
		}>(
			`
			WITH published AS MATERIALIZED (
				SELECT cutoff_id, admission_year AS year, round_id, track_key,
					counselling_slug, counselling_name, category, quota, gender_pool, pwd_status,
					seat_pool_id, seat_pool_attributes::text, opening_value, closing_value, opening_rank_list,
					closing_rank_list, cutoff_kind AS kind, trim_scale(max_marks)::text AS scale, source_url, source_locator
				FROM cutoff_details
				WHERE institution_slug = $1 AND programme_slug = $2 AND examination_slug = $3
			), points AS (
				SELECT kind, CASE WHEN kind = 'rank' THEN endpoint.rank_list END AS rank_list, scale, category,
					COALESCE($7::jsonb ->> quota, quota) AS quota, pwd_status, seat_pool_attributes,
					gender_pool AS gender, year,
					CASE WHEN kind = 'rank' THEN min(endpoint.value) FILTER (WHERE endpoint.opening)
						ELSE max(endpoint.value) FILTER (WHERE endpoint.opening) END AS opening,
					CASE WHEN kind = 'rank' THEN max(endpoint.value) FILTER (WHERE NOT endpoint.opening)
						ELSE min(endpoint.value) FILTER (WHERE NOT endpoint.opening) END AS closing
				FROM published
				CROSS JOIN LATERAL (VALUES
					(opening_rank_list, opening_value, true),
					(closing_rank_list, closing_value, false)
				) AS endpoint(rank_list, value, opening)
				WHERE counselling_slug = $5 AND track_key = $6 AND endpoint.value IS NOT NULL AND (
					(kind = 'rank' AND endpoint.rank_list IS NOT NULL)
					OR (kind = 'score' AND scale IS NOT NULL)
					OR kind = 'percentile'
				)
				GROUP BY kind, CASE WHEN kind = 'rank' THEN endpoint.rank_list END, scale, category,
					COALESCE($7::jsonb ->> quota, quota), pwd_status, seat_pool_attributes, gender, year
			), series AS (
				SELECT kind, rank_list, scale, category, quota, pwd_status, seat_pool_attributes, gender,
					json_agg(json_build_object('year', year, 'opening', opening, 'closing', closing)
						ORDER BY year) AS points
				FROM points
				GROUP BY kind, rank_list, scale, category, quota, pwd_status, seat_pool_attributes, gender
			), pools AS (
				SELECT category, quota, pwd_status, seat_pool_attributes,
					json_agg(json_build_object('kind', kind, 'rankList', rank_list, 'scale', scale,
						'gender', gender, 'points', points)
						ORDER BY gender, json_array_length(points) DESC, kind, rank_list, scale) AS series
				FROM series
				GROUP BY category, quota, pwd_status, seat_pool_attributes
			), sources AS (
				SELECT counselling_name AS counselling, source_url AS url,
					array_agg(DISTINCT year ORDER BY year) AS years
				FROM published GROUP BY counselling_name, source_url
			)
			SELECT
				coalesce((SELECT json_agg(json_build_object(
					'id', cutoff_id, 'category', category, 'quota', quota, 'gender_pool', gender_pool,
					'pwd_status', pwd_status, 'seat_pool_attributes', seat_pool_attributes,
					'opening_value', opening_value::text, 'closing_value', closing_value::text,
					'opening_rank_list', opening_rank_list, 'closing_rank_list', closing_rank_list,
					'cutoff_kind', kind, 'max_marks', scale, 'source', source_url, 'source_locator', source_locator
				) ORDER BY category, quota, gender_pool, pwd_status, seat_pool_id, cutoff_id)
					FROM published WHERE round_id = $4 AND track_key = $6), '[]'::json) AS cutoffs,
				coalesce((SELECT json_agg(pools ORDER BY category, quota, pwd_status, seat_pool_attributes)
					FROM pools), '[]'::json) AS trends,
				coalesce((SELECT json_agg(sources) FROM sources), '[]'::json) AS sources
		`,
			[
				institution,
				programme,
				first.exam.slug,
				selected.id,
				selected.counselling.slug,
				selected.track,
				JSON.stringify(quotaAliases),
			],
		);
		outcome = "ok";
		return {
			exam: first.exam,
			exams,
			college: first.college,
			programme: first.programme,
			rounds,
			selected: { ...selected, cutoffs: details.cutoffs },
			sources: groupSources(details.sources),
			trend: {
				years: [
					...new Set(
						availableRounds
							.filter((item) => item.track === selected.track)
							.map((item) => item.year),
					),
				],
				pools: details.trends,
			},
		};
	} finally {
		recordEvent({
			name: "programme_query",
			route: "programme",
			outcome,
			duration: performance.now() - start,
		});
		await client.end();
	}
}
