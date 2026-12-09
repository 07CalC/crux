import "@tanstack/react-start/server-only";
import { createReadClient } from "../../db/client.server";
import { readExplorerCatalog } from "../exams/catalog.server";
import { type ExplorerSearch, pageSize } from "./search";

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
	counselling_slug: string;
	round_id: string;
	seat_pool_attributes: string;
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

const resultColumns = {
	counselling: "counselling_slug",
	year: "admission_year",
	round: "round_slug",
	type: "institution_type",
	institution: "institution_slug",
	programme: "programme_slug",
	category: "category",
	quota: "quota",
	gender: "gender_pool",
	pwd: "pwd_status",
} as const;

function where(exam: string, search: ExplorerSearch) {
	const parameters: (string | number)[] = [exam];
	const conditions = ["examination_slug = $1"];

	for (const key of Object.keys(
		resultColumns,
	) as (keyof typeof resultColumns)[]) {
		const value = search[key];
		if (value !== undefined) {
			parameters.push(value);
			conditions.push(`${resultColumns[key]} = $${parameters.length}`);
		}
	}

	for (const term of search.q ?? []) {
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
	const { coverage, datasets } = readExplorerCatalog(exam);
	const covered = coverage.some(
		(entry) =>
			(!search.counselling || search.counselling === entry.counselling) &&
			(!search.year || search.year === entry.year) &&
			(!search.round || search.round === entry.round),
	);
	const filters = datasets.find(
		(entry) =>
			entry.counselling === (search.counselling ?? null) &&
			entry.year === (search.year ?? null) &&
			entry.round === (search.round ?? null),
	)?.filters ?? {
		types: [],
		categories: [],
		quotas: [],
		genders: [],
		pwd: [],
	};
	const page = search.page ?? 1;
	const rows: CutoffRow[] = [];
	if (!covered) {
		return { coverage, covered, filters, total: 0, page, rows };
	}

	const client = createReadClient();

	try {
		await client.connect();
		const results = where(exam, search);

		const count = await client.query<{ total: string }>(
			`SELECT count(*) AS total FROM cutoff_details ${results.clause}`,
			results.parameters,
		);
		const total = Number(count.rows[0].total);
		if (total === 0 || (page - 1) * pageSize >= total) {
			return { coverage, covered, filters, total, page, rows };
		}

		const result = await client.query<CutoffRow>(
			`
      SELECT cutoff_id, institution_slug, institution_name, institution_type, programme_slug,
        programme_name, examination_slug, examination_name, counselling_name, counselling_slug, admission_year,
        round_id, round_label, track_key, category, quota, gender_pool, pwd_status, seat_pool_attributes::text, opening_value, closing_value,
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
			filters,
			total,
			page,
			rows: result.rows,
		};
	} finally {
		await client.end();
	}
}

export type ExplorerData = Awaited<ReturnType<typeof readExplorer>>;
