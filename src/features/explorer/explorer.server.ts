import "@tanstack/react-start/server-only";
import { createReadClient } from "../../db/client.server";
import { type ExplorerSearch, pageSize } from "./search";

interface Coverage {
	counselling: string;
	counselling_name: string;
	year: number;
	round: string;
	round_name: string;
	track: string;
}

export interface CutoffRow {
	cutoff_id: string;
	institution_slug: string;
	institution_name: string;
	institution_type: string | null;
	programme_slug: string;
	programme_name: string;
	examination_slug: string;
	examination_name: string;
	counselling_name: string;
	admission_year: number;
	round_label: string;
	track_key: string;
	category: string | null;
	quota: string | null;
	gender_pool: string | null;
	pwd_status: string | null;
	opening_value: string | null;
	closing_value: string | null;
	opening_rank_list: string | null;
	closing_rank_list: string | null;
	cutoff_kind: string | null;
	max_marks: string | null;
	source_url: string;
	source_label: string;
	source_locator: string | null;
}

const datasetColumns = {
	counselling: "counselling_slug",
	year: "admission_year",
	round: "round_slug",
} as const;

const resultColumns = {
	...datasetColumns,
	type: "institution_type",
	institution: "institution_slug",
	programme: "programme_slug",
	category: "category",
	quota: "quota",
	gender: "gender_pool",
	pwd: "pwd_status",
} as const;

type FilterColumns = Partial<
	Record<Exclude<keyof ExplorerSearch, "q">, string>
>;

function where(
	exam: string,
	search: ExplorerSearch,
	columns: FilterColumns,
	includeText = false,
) {
	const parameters: (string | number)[] = [exam];
	const conditions = ["examination_slug = $1"];

	for (const key of Object.keys(columns) as (keyof FilterColumns)[]) {
		const value = search[key];
		if (value !== undefined) {
			parameters.push(value);
			conditions.push(`${columns[key]} = $${parameters.length}`);
		}
	}

	for (const term of (includeText ? search.q : undefined) ?? []) {
		const pattern = term.replace(/[\\%_]/g, "\\$&");
		parameters.push(`%${pattern}%`);
		const value = `$${parameters.length}`;
		conditions.push(
			`(institution_name ILIKE ${value} OR programme_name ILIKE ${value})`,
		);
	}

	return {
		clause: `WHERE ${conditions.join(" AND ")}`,
		parameters,
	};
}

export async function readExplorer(exam: string, search: ExplorerSearch) {
	const client = createReadClient();

	try {
		await client.connect();
		const { rows: coverage } = await client.query<Coverage>(
			`
      SELECT DISTINCT
        counselling.slug AS counselling, counselling.name AS counselling_name,
        cycle.admission_year AS year, round.slug AS round, round.label AS round_name,
        round.track_key AS track
      FROM source_coverage AS coverage
      JOIN examinations AS exam ON exam.id = coverage.examination_id
      JOIN rounds AS round ON round.id = coverage.round_id
      JOIN admission_cycles AS cycle ON cycle.id = coverage.admission_cycle_id
      JOIN counsellings AS counselling ON counselling.id = cycle.counselling_id
      WHERE exam.slug = $1
      ORDER BY year DESC, counselling, track, round
    `,
			[exam],
		);

		const covered = coverage.some(
			(entry) =>
				(!search.counselling || search.counselling === entry.counselling) &&
				(!search.year || search.year === entry.year) &&
				(!search.round || search.round === entry.round),
		);

		const rows: CutoffRow[] = [];
		const filters = {
			types: [],
			categories: [],
			quotas: [],
			genders: [],
			pwd: [],
		} as Record<
			"types" | "categories" | "quotas" | "genders" | "pwd",
			string[]
		>;
		const page = search.page ?? 1;
		if (!covered) {
			return { coverage, covered, filters, total: 0, page, rows };
		}

		const dataset = where(exam, search, datasetColumns);
		const results = where(exam, search, resultColumns, true);
		const facets = await client.query<typeof filters>(
			`
      SELECT COALESCE(array_remove(array_agg(DISTINCT institution_type ORDER BY institution_type), NULL), '{}'::text[]) AS types,
        COALESCE(array_remove(array_agg(DISTINCT category ORDER BY category), NULL), '{}'::text[]) AS categories,
        COALESCE(array_remove(array_agg(DISTINCT quota ORDER BY quota), NULL), '{}'::text[]) AS quotas,
        COALESCE(array_remove(array_agg(DISTINCT gender_pool ORDER BY gender_pool), NULL), '{}'::text[]) AS genders,
        COALESCE(array_remove(array_agg(DISTINCT pwd_status ORDER BY pwd_status), NULL), '{}'::text[]) AS pwd
      FROM cutoff_details
      ${dataset.clause}
    `,
			dataset.parameters,
		);

		const count = await client.query<{ total: string }>(
			`SELECT count(*) AS total FROM cutoff_details ${results.clause}`,
			results.parameters,
		);
		const total = Number(count.rows[0].total);
		if (total === 0 || (page - 1) * pageSize >= total) {
			return { coverage, covered, filters: facets.rows[0], total, page, rows };
		}

		const result = await client.query<CutoffRow>(
			`
      SELECT cutoff_id, institution_slug, institution_name, institution_type, programme_slug,
        programme_name, examination_slug, examination_name, counselling_name, admission_year,
        round_label, track_key, category, quota, gender_pool, pwd_status, opening_value, closing_value,
        opening_rank_list, closing_rank_list, cutoff_kind, max_marks, source_url, source_label, source_locator
      FROM cutoff_details
      ${results.clause}
      ORDER BY admission_year DESC, admission_cycle_id, round_display_order, round_id, cutoff_id
      LIMIT $${results.parameters.length + 1} OFFSET $${results.parameters.length + 2}
    `,
			[...results.parameters, pageSize, (page - 1) * pageSize],
		);

		return {
			coverage,
			covered,
			filters: facets.rows[0],
			total,
			page,
			rows: result.rows,
		};
	} finally {
		await client.end();
	}
}

export type ExplorerData = Awaited<ReturnType<typeof readExplorer>>;
