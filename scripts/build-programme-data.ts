import { mkdir, rm, writeFile } from "node:fs/promises";
import type { Client } from "pg";
import {
	programmeAssetPath,
	programmeDataDirectory,
	type ProgrammeRound,
} from "../src/features/programmes/programme-data.ts";

export async function writeProgrammeData(client: Client, exams: string[]) {
	const publicDirectory = new URL("../public/", import.meta.url);
	await rm(new URL(programmeDataDirectory, publicDirectory), {
		recursive: true,
		force: true,
	});

	for (const exam of exams) {
		const { rows } = await client.query<{
			institution: string;
			programme: string;
			rounds: ProgrammeRound[];
		}>(`
			WITH programme_rounds AS (
				SELECT institution_slug AS institution, programme_slug AS programme,
					admission_year AS year, counselling_slug, counselling_name,
					round_id, round_label, round_display_order, track_key,
					json_agg(json_build_object(
						'id', cutoff_id, 'category', category, 'quota', quota,
						'gender_pool', gender_pool, 'pwd_status', pwd_status,
						'seat_pool_attributes', seat_pool_attributes::text,
						'opening_value', opening_value::text, 'closing_value', closing_value::text,
						'opening_rank_list', opening_rank_list, 'closing_rank_list', closing_rank_list,
						'cutoff_kind', cutoff_kind, 'max_marks', trim_scale(max_marks)::text,
						'source', source_url
					) ORDER BY category, quota, gender_pool, pwd_status, seat_pool_id, cutoff_id) AS cutoffs
				FROM cutoff_details
				WHERE examination_slug = $1
				GROUP BY institution, programme, year, counselling_slug, counselling_name,
					round_id, round_label, round_display_order, track_key
			)
			SELECT institution, programme, json_agg(json_build_object(
				'year', year, 'id', round_id, 'name', round_label, 'track', track_key,
				'counselling', json_build_object('slug', counselling_slug, 'name', counselling_name),
				'cutoffs', cutoffs
			) ORDER BY year DESC, counselling_name, counselling_slug, round_display_order DESC,
				track_key, round_id) AS rounds
			FROM programme_rounds
			GROUP BY institution, programme
		`, [exam]);
		for (const { institution, programme, rounds } of rows) {
			const path = programmeAssetPath(exam, institution, programme);
			const destination = new URL(path.slice(1), publicDirectory);
			await mkdir(new URL(".", destination), { recursive: true });
			await writeFile(destination, JSON.stringify(rounds));
		}
	}
}
