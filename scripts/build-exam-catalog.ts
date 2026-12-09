import { mkdir, writeFile } from "node:fs/promises";
import { Client } from "pg";
import { type ProgrammeCoverage, type ProgrammeCoverageEntry, programmeCoveragePath } from "../src/features/bookmarks/programme-coverage.ts";
import { quotaAliases } from "../src/features/colleges/quota-aliases";
import type { CatalogCollege, CatalogExam, ExplorerDatasetOptions } from "../src/features/exams/catalog";
import { coveragePath, type PublishedCoverage } from "../src/features/observability/events.ts";
import { siteUrl } from "../src/site.ts";
import { readHomePreviews } from "./build-home-previews.ts";

type CollegeSummary = Pick<CatalogCollege, "coverage" | "closingCutoffsByQuota" | "cutoffTrends" | "sources">;

export async function buildExamCatalog(databaseUrl: string) {
	const client = new Client({
		connectionString: databaseUrl,
		connectionTimeoutMillis: 10_000,
		statement_timeout: 60_000,
	});
	let exams: CatalogExam[];
	let datasets: PublishedCoverage["datasets"];
	const programmeCoverage: ProgrammeCoverage = Object.create(null);
	try {
		await client.connect();
		await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");

		const catalog = await client.query<Pick<CatalogExam, "slug" | "name"> & {
			colleges: Omit<CatalogCollege, keyof CollegeSummary>[];
		}>(`
			WITH programmes AS (
				SELECT DISTINCT cutoff.examination_id, cutoff.institution_programme_id
				FROM cutoffs AS cutoff
			), colleges AS (
				SELECT programmes.examination_id, institution.slug, institution.name,
					institution.institution_type AS type, institution.city, institution.region,
					json_agg(json_build_object('slug', programme.slug, 'name', programme.name)
						ORDER BY programme.name, programme.slug) AS programmes
				FROM programmes
				JOIN institution_programmes AS programme ON programme.id = programmes.institution_programme_id
				JOIN institutions AS institution ON institution.id = programme.institution_id
				GROUP BY programmes.examination_id, institution.id
			)
			SELECT exam.slug, exam.name,
				json_agg(json_build_object('slug', colleges.slug, 'name', colleges.name,
					'type', colleges.type, 'city', colleges.city, 'region', colleges.region,
					'programmes', colleges.programmes) ORDER BY colleges.name, colleges.slug) AS colleges
			FROM colleges
			JOIN examinations AS exam ON exam.id = colleges.examination_id
			GROUP BY exam.id
			ORDER BY exam.name, exam.slug
		`);
		const coverage = await client.query<{
			exam: string;
			counselling: CatalogExam["counsellings"][number];
		}>(`
			WITH published_rounds AS (
				SELECT DISTINCT coverage.examination_id, coverage.round_id
				FROM source_coverage AS coverage
			), years AS (
				SELECT published_rounds.examination_id, cycle.counselling_id, cycle.admission_year,
					json_agg(json_build_object('slug', round.slug, 'name', round.label, 'track', round.track_key)
						ORDER BY round.display_order, round.track_key, round.slug) AS rounds
				FROM published_rounds
				JOIN rounds AS round ON round.id = published_rounds.round_id
				JOIN admission_cycles AS cycle ON cycle.id = round.admission_cycle_id
				GROUP BY published_rounds.examination_id, cycle.counselling_id, cycle.admission_year
			)
			SELECT exam.slug AS exam,
				json_build_object('slug', counselling.slug, 'name', counselling.name,
					'years', json_agg(json_build_object('year', years.admission_year, 'rounds', years.rounds)
						ORDER BY years.admission_year DESC)) AS counselling
			FROM years
			JOIN examinations AS exam ON exam.id = years.examination_id
			JOIN counsellings AS counselling ON counselling.id = years.counselling_id
			GROUP BY exam.id, counselling.id
			ORDER BY exam.slug, counselling.name, counselling.slug
		`);
		const counsellings = new Map<string, CatalogExam["counsellings"]>();
		for (const { exam, counselling } of coverage.rows) {
			const entries = counsellings.get(exam) ?? [];
			entries.push(counselling);
			counsellings.set(exam, entries);
		}
		// Each dataset filter can be omitted independently in a shared URL.
		const explorerFilters = await client.query<ExplorerDatasetOptions & { exam: string }>(`
			SELECT examination_slug AS exam, counselling_slug AS counselling,
				admission_year AS year, round_slug AS round,
				json_build_object(
					'types', array_remove(array_agg(DISTINCT institution_type ORDER BY institution_type), NULL),
					'categories', array_remove(array_agg(DISTINCT category ORDER BY category), NULL),
					'quotas', array_remove(array_agg(DISTINCT quota ORDER BY quota), NULL),
					'genders', array_remove(array_agg(DISTINCT gender_pool ORDER BY gender_pool), NULL),
					'pwd', array_remove(array_agg(DISTINCT pwd_status ORDER BY pwd_status), NULL)
				) AS filters
			FROM cutoff_details
			GROUP BY examination_slug, CUBE (counselling_slug, admission_year, round_slug)
			ORDER BY exam, counselling, year, round
		`);
		const filtersByExam = new Map<string, ExplorerDatasetOptions[]>();
		for (const { exam, ...options } of explorerFilters.rows) {
			const entries = filtersByExam.get(exam) ?? [];
			entries.push(options);
			filtersByExam.set(exam, entries);
		}
		const collegeCoverage = await client.query<{
			exam: string;
			college: string;
			coverage: CollegeSummary["coverage"];
		}>(`
			SELECT exam, college, json_agg(json_build_object('slug', counselling,
				'name', name, 'year', year) ORDER BY year DESC, name, counselling) AS coverage
			FROM (
				SELECT DISTINCT examination_slug AS exam, institution_slug AS college,
					counselling_slug AS counselling, counselling_name AS name, admission_year AS year
				FROM cutoff_details
			) AS published
			GROUP BY exam, college
		`);
		const closingCutoffs = await client.query<{
			exam: string;
			college: string;
			quotas: NonNullable<CatalogCollege["closingCutoffsByQuota"]>;
		}>(`
			WITH latest AS (
				SELECT examination_slug AS exam, institution_slug AS college, max(admission_year) AS year
				FROM cutoff_details
				GROUP BY exam, college
			), extremes AS (
				SELECT latest.exam, latest.college, cutoff.cutoff_kind AS kind,
					CASE WHEN cutoff.cutoff_kind = 'rank' THEN cutoff.closing_rank_list END AS rank_list,
					trim_scale(cutoff.max_marks)::text AS scale,
					COALESCE($1::jsonb ->> cutoff.quota, cutoff.quota) AS quota,
					cutoff.category, cutoff.pwd_status, cutoff.seat_pool_attributes::text AS attributes,
					min(cutoff.closing_value)::text AS lowest,
					max(cutoff.closing_value)::text AS highest,
					count(*) AS published_count
				FROM latest
				JOIN cutoff_details AS cutoff ON cutoff.examination_slug = latest.exam
					AND cutoff.institution_slug = latest.college AND cutoff.admission_year = latest.year
				WHERE cutoff.closing_value IS NOT NULL AND (
					(cutoff.cutoff_kind = 'rank' AND cutoff.closing_rank_list IS NOT NULL
						AND cutoff.category = 'open' AND cutoff.pwd_status = 'non-pwd')
					OR (cutoff.cutoff_kind = 'score' AND cutoff.max_marks IS NOT NULL)
					OR cutoff.cutoff_kind = 'percentile'
				)
				GROUP BY latest.exam, latest.college, kind, rank_list, scale,
					COALESCE($1::jsonb ->> cutoff.quota, cutoff.quota),
					cutoff.category, cutoff.pwd_status, attributes
			), quota_cutoffs AS (
				SELECT exam, college, quota, json_agg(json_build_object('kind', kind,
					'rankList', rank_list, 'scale', scale, 'category', category,
					'pwd_status', pwd_status, 'seat_pool_attributes', attributes,
					'lowest', lowest, 'highest', highest)
					ORDER BY published_count DESC, kind, rank_list, scale, category, pwd_status, attributes) AS cutoffs
				FROM extremes
				GROUP BY exam, college, quota
			)
			SELECT exam, college, json_agg(json_build_object('quota', quota, 'cutoffs', cutoffs)
				ORDER BY quota NULLS FIRST) AS quotas
			FROM quota_cutoffs
			GROUP BY exam, college
		`, [JSON.stringify(quotaAliases)]);
		const collegeSources = await client.query<{
			exam: string;
			college: string;
			sources: NonNullable<CatalogCollege["sources"]>;
		}>(`
			WITH publications AS (
				SELECT examination_slug AS exam, institution_slug AS college,
					counselling_name AS counselling, source_url AS url,
					array_agg(DISTINCT admission_year ORDER BY admission_year DESC) AS years
				FROM cutoff_details
				GROUP BY exam, college, counselling_slug, counselling_name, source_url
			)
			SELECT exam, college, json_agg(json_build_object('counselling', counselling,
				'url', url, 'years', years) ORDER BY counselling, years DESC, url) AS sources
			FROM publications
			GROUP BY exam, college
		`);
		const coverageByCollege = new Map(
			collegeCoverage.rows.map(({ exam, college, coverage }) => [`${exam}/${college}`, coverage]),
		);
		const closingCutoffsByCollege = new Map(
			closingCutoffs.rows.map(({ exam, college, quotas }) => [`${exam}/${college}`, quotas]),
		);
		const sourcesByCollege = new Map(
			collegeSources.rows.map(({ exam, college, sources }) => [`${exam}/${college}`, sources]),
		);
		const cutoffTrends = await client.query<{
			exam: string;
			college: string;
			trends: NonNullable<CatalogCollege["cutoffTrends"]>;
		}>(`
			WITH points AS (
				SELECT examination_slug AS exam, institution_slug AS college, cutoff_kind AS kind,
					CASE WHEN cutoff_kind = 'rank' THEN endpoint.rank_list END AS rank_list,
					trim_scale(max_marks)::text AS scale,
					category, COALESCE($1::jsonb ->> quota, quota) AS quota, pwd_status,
					seat_pool_attributes::text AS seat_pool_attributes, gender_pool AS gender, admission_year,
					CASE WHEN cutoff_kind = 'rank'
						THEN min(endpoint.value) FILTER (WHERE endpoint.opening)
						ELSE max(endpoint.value) FILTER (WHERE endpoint.opening) END AS opening,
					CASE WHEN cutoff_kind = 'rank'
						THEN max(endpoint.value) FILTER (WHERE NOT endpoint.opening)
						ELSE min(endpoint.value) FILTER (WHERE NOT endpoint.opening) END AS closing
				FROM cutoff_details
				CROSS JOIN LATERAL (VALUES
					(opening_rank_list, opening_value, true),
					(closing_rank_list, closing_value, false)
				) AS endpoint(rank_list, value, opening)
				WHERE endpoint.value IS NOT NULL AND (
					(cutoff_kind = 'rank' AND endpoint.rank_list IS NOT NULL)
					OR (cutoff_kind = 'score' AND max_marks IS NOT NULL)
					OR cutoff_kind = 'percentile'
				)
				GROUP BY exam, college, kind, CASE WHEN cutoff_kind = 'rank' THEN endpoint.rank_list END,
					scale, category, COALESCE($1::jsonb ->> quota, quota),
					pwd_status, seat_pool_attributes::text, gender, admission_year
			), series AS (
				SELECT exam, college, kind, rank_list, scale, category, quota, pwd_status, seat_pool_attributes, gender,
					json_agg(json_build_object('year', admission_year, 'opening', opening, 'closing', closing)
						ORDER BY admission_year) AS points
				FROM points
				GROUP BY exam, college, kind, rank_list, scale, category, quota, pwd_status, seat_pool_attributes, gender
			), pools AS (
				SELECT exam, college, category, quota, pwd_status, seat_pool_attributes,
					json_agg(json_build_object('gender', gender, 'kind', kind, 'rankList', rank_list,
						'scale', scale, 'points', points)
						ORDER BY gender, json_array_length(points) DESC, kind, rank_list, scale) AS series
				FROM series
				GROUP BY exam, college, category, quota, pwd_status, seat_pool_attributes
			)
			SELECT exam, college, json_agg(json_build_object('category', category, 'quota', quota,
				'pwd_status', pwd_status, 'seat_pool_attributes', seat_pool_attributes, 'series', series)
				ORDER BY category, quota, pwd_status, seat_pool_attributes) AS trends
			FROM pools
			GROUP BY exam, college
		`, [JSON.stringify(quotaAliases)]);
		const trendsByCollege = new Map(
			cutoffTrends.rows.map(({ exam, college, trends }) => [`${exam}/${college}`, trends]),
		);
		const previews = await readHomePreviews(client);
		exams = catalog.rows.map((exam) => ({
			...exam,
			preview: previews.get(exam.slug),
			counsellings: counsellings.get(exam.slug) ?? [],
			explorerFilters: filtersByExam.get(exam.slug) ?? [],
			colleges: exam.colleges.map((college) => ({
				...college,
				coverage: coverageByCollege.get(`${exam.slug}/${college.slug}`) ?? [],
				sources: sourcesByCollege.get(`${exam.slug}/${college.slug}`) ?? [],
				closingCutoffsByQuota: closingCutoffsByCollege.get(`${exam.slug}/${college.slug}`) ?? [],
				cutoffTrends: trendsByCollege.get(`${exam.slug}/${college.slug}`) ?? [],
			})),
		}));
		({ rows: datasets } = await client.query<PublishedCoverage["datasets"][number]>(`
			SELECT examination_slug AS exam, counselling_slug AS counselling,
				max(admission_year) AS "latestYear", count(*)::int AS rows
			FROM cutoff_details
			GROUP BY exam, counselling
			ORDER BY exam, counselling
		`));
		const { rows: programmeCoverageRows } = await client.query<ProgrammeCoverageEntry & { programmeKey: string }>(`
			SELECT DISTINCT institution_slug || '/' || programme_slug AS "programmeKey",
				counselling_slug AS counselling, counselling_name AS "counsellingName",
				examination_slug AS exam, examination_name AS "examName"
			FROM cutoff_details
			ORDER BY "programmeKey", "counsellingName", counselling, "examName", exam
		`);
		for (const { programmeKey, ...coverage } of programmeCoverageRows) {
			(programmeCoverage[programmeKey] ??= []).push(coverage);
		}
		await client.query("COMMIT");
	} finally {
		await client.end();
	}

	if (!exams.length) throw new Error("The database has no imported cutoff records to publish.");
	await writeFile(new URL("../src/features/exams/exam-catalog.generated.json", import.meta.url), JSON.stringify(exams));

	const coverageAsset = new URL(`../public${coveragePath}`, import.meta.url);
	await mkdir(new URL(".", coverageAsset), { recursive: true });
	await writeFile(coverageAsset, JSON.stringify({ builtAt: new Date().toISOString(), datasets }));
	await writeFile(new URL(`../public${programmeCoveragePath}`, import.meta.url), JSON.stringify(programmeCoverage));
	const { publicPaths, checkerPaths } = examPagePaths(exams);
	const sitemapPaths = new Set(publicPaths);
	for (const programmeKey of Object.keys(programmeCoverage)) {
		const path = programmeKey.split("/").map(encodeURIComponent).join("/");
		sitemapPaths.add(`/inst/${path}`);
	}
	const urls = [...sitemapPaths].sort().map((path) => `  <url><loc>${siteUrl(path)}</loc></url>`);
	await writeFile(
		new URL("../public/sitemap.xml", import.meta.url),
		`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`,
	);
	await writeFile(
		new URL("../public/robots.txt", import.meta.url),
		`User-agent: *\nAllow: /\nSitemap: ${siteUrl("/sitemap.xml")}\n`,
	);
	return [...publicPaths, ...checkerPaths].map((path) => ({ path }));
}

function examPagePaths(exams: CatalogExam[]) {
	const publicPaths = new Set(["/", "/exams", "/inst", "/cutoff-check", "/about", "/privacy", "/sources"]);
	const checkerPaths = new Set<string>();
	for (const exam of exams) {
		const base = `/exams/${encodeURIComponent(exam.slug)}`;
		publicPaths.add(base);
		publicPaths.add(`${base}/cutoffs`);
		for (const college of exam.colleges) {
			const slug = encodeURIComponent(college.slug);
			publicPaths.add(`/inst/${slug}`);
			checkerPaths.add(`/cutoff-check/${slug}`);
		}
		for (const counselling of exam.counsellings) {
			publicPaths.add("/cnsls");
			publicPaths.add(`/cnsls/${encodeURIComponent(counselling.slug)}`);
		}
	}
	return { publicPaths, checkerPaths };
}
