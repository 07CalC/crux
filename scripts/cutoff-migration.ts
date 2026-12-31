import { randomBytes } from "node:crypto";
import {
	academicYear,
	type BitsatRow,
	pageUrl,
	readScore,
} from "./bitsat/data.ts";
import { csabRank } from "./csab/data.ts";
import type { SourceRow } from "./cutoff-data.ts";
import {
	institutionType,
	institutionTypes,
	rank,
	seatCategory,
	slug,
} from "./cutoff-data.ts";
import {
	website as mccWebsite,
	type NeetUgRow,
	discipline as neetDiscipline,
	disciplines as neetDisciplines,
	neetRank,
	seatCategory as neetSeatCategory,
	readRound as readNeetRound,
	validateRow as validateNeetRow,
} from "./neet-ug/data.ts";
import {
	classify,
	readRound,
	type Track,
	type WbjeeRow,
	wbjeeRank,
} from "./wbjee/data.ts";

const counsellings = {
	josaa: {
		label: "JoSAA",
		authority: "Joint Seat Allocation Authority",
		website: "https://josaa.nic.in/",
	},
	csab: {
		label: "CSAB",
		authority: "Central Seat Allocation Board",
		website: "https://csab.nic.in/",
	},
	bitsat: {
		label: "BITS Admissions",
		authority: "Birla Institute of Technology and Science, Pilani",
		website: pageUrl,
	},
	wbjee: {
		label: "WBJEE Counselling",
		authority: "West Bengal Joint Entrance Examinations Board",
		website: "https://wbjeeb.nic.in/ewbjee/",
	},
	"mcc-ug": {
		label: "MCC UG Counselling",
		authority:
			"Medical Counselling Committee, Directorate General of Health Services",
		website: mccWebsite,
	},
};
const examNames: Record<string, string> = {
	"jee-advanced": "JEE Advanced",
	"jee-main": "JEE Main",
	bitsat: "BITSAT",
	wbjee: "WBJEE",
	"neet-ug": "NEET UG",
};

function literal(value: string) {
	return `E'${value.replaceAll("\\", "\\\\").replaceAll("'", "''")}'`;
}

function records(rows: object[], fields: string) {
	const json = `[\n${rows.map((row) => JSON.stringify(row)).join(",\n")}\n]`;
	return `jsonb_to_recordset(${literal(json)}::jsonb) AS data(${fields})`;
}

export function createMigration(
	year: number,
	round: number,
	source: string,
	revision: string,
	rows: (SourceRow | BitsatRow | WbjeeRow | NeetUgRow)[],
	counselling: keyof typeof counsellings = "josaa",
	track: Track = "main",
) {
	const csab = counselling === "csab";
	const bitsat = counselling === "bitsat";
	const wbjee = counselling === "wbjee";
	const mcc = counselling === "mcc-ug";
	const { label, authority, website } = counsellings[counselling];
	const sourceRoundLabel =
		rows[0] && "round_label" in rows[0] ? rows[0].round_label : null;
	const boardRound = sourceRoundLabel
		? mcc
			? readNeetRound(year, sourceRoundLabel)
			: wbjee
				? readRound(sourceRoundLabel)
				: null
		: null;
	if ((wbjee || mcc) && boardRound?.order !== round) {
		throw new Error(`Invalid ${label} round ${round}`);
	}
	const roundLabel =
		boardRound && sourceRoundLabel
			? mcc
				? sourceRoundLabel.trim()
				: sourceRoundLabel
			: bitsat
				? "Final"
				: `${csab ? "Special Round" : "Round"} ${round}`;
	const roundSlug = boardRound?.slug ?? (bitsat ? "final" : `round-${round}`);
	const publicationLabel = bitsat
		? `BITSAT ${academicYear(year)} final cutoff scores`
		: `${label}${track === "pharmacy" ? " (Pharmacy)" : ""} ${year} ${roundLabel} opening and closing ranks`;
	const scope = `${counselling.replaceAll("-", "_")}_import_scope`;
	const disciplines = mcc
		? neetDisciplines
		: wbjee
			? [
					["engineering", "Engineering"],
					["pharmacy", "Pharmacy"],
				]
			: [["engineering", "Engineering"]];

	const allocated = new Set<string>();
	function id(prefix: string, bytes: number) {
		let value: string;
		do {
			value = `${prefix}_${randomBytes(bytes).toString("hex")}`;
		} while (allocated.has(value));
		allocated.add(value);
		return value;
	}

	const institutions = new Map<
		string,
		{
			id: string;
			slug: string;
			name: string;
			type: string | null;
			code: string;
		}
	>();
	const programmes = new Map<
		string,
		{
			id: string;
			institution: string;
			slug: string;
			name: string;
			discipline: string | null;
		}
	>();
	const pools = new Map<
		string,
		{
			id: string;
			category: string | null;
			quota: string | null;
			gender: string | null;
			pwd: string | null;
			attributes: { source_variant?: number };
		}
	>();
	const exams = new Set<string>();
	const cutoffKeys = new Map<string, string>();
	const variants = new Map<string, number>();
	const cutoffs = rows.map((row) => {
		function readField<T>(field: string, parse: () => T) {
			try {
				return parse();
			} catch (cause) {
				throw new Error(
					`Invalid ${field} at ${label} source row ${row.source_row} (${row.institution} / ${row.programme})`,
					{ cause },
				);
			}
		}
		const hasRoundLabel = "round_label" in row;
		const isNeetRow = hasRoundLabel && row.institution_type === "MCC";
		const isWbjeeRow = hasRoundLabel && row.institution_type === "WBJEE";
		if (
			mcc !== isNeetRow ||
			wbjee !== isWbjeeRow ||
			(hasRoundLabel && row.round_label !== sourceRoundLabel)
		) {
			throw new Error(`Unexpected ${label} source row ${row.source_row}`);
		}
		if (isNeetRow) validateNeetRow(row);
		const wbjeeFields = isWbjeeRow
			? readField("examination", () => classify(row, year, track))
			: null;
		const institutionTypeInfo =
			wbjeeFields || isNeetRow
				? null
				: institutionTypes[institutionType(row.institution_type)];
		const type = institutionTypeInfo?.slug ?? null;
		const exam = isNeetRow
			? "neet-ug"
			: (wbjeeFields?.exam ?? institutionTypeInfo?.exam);
		const discipline = isNeetRow
			? neetDiscipline(row)
			: (wbjeeFields?.discipline ?? null);
		if (!exam)
			throw new Error(
				`Missing examination in ${label} source row ${row.source_row}`,
			);
		if (csab && exam !== "jee-main")
			throw new Error(
				`Unexpected CSAB institution type: ${row.institution_type}`,
			);
		const isScore = "closing_score" in row;
		if (bitsat !== isScore || bitsat !== (exam === "bitsat"))
			throw new Error(`Unexpected ${label} cutoff row for ${exam}`);
		// Both portals publish the same names for shared institutions. Use the
		// canonical name-derived slug because their numeric codes can differ.
		const institution = slug(row.institution);
		const programme = slug(row.programme);
		if (
			!institution ||
			!programme ||
			(!isNeetRow && !row.institution_code) ||
			!/^[1-9]\d*$/.test(row.source_row)
		) {
			throw new Error(
				`Incomplete ${label} source row ${row.source_row}: ${row.institution} / ${row.programme}`,
			);
		}
		const previous = institutions.get(institution);
		if (
			previous &&
			(previous.code !== row.institution_code ||
				previous.type !== type ||
				previous.name !== row.institution)
		) {
			throw new Error(
				`Two ${label} institutions share the slug ${institution}`,
			);
		}
		if (!previous)
			institutions.set(institution, {
				id: id("clg", 10),
				slug: institution,
				name: row.institution,
				type,
				code: row.institution_code,
			});
		const programmeKey = `${institution}/${programme}`;
		const existingProgramme = programmes.get(programmeKey);
		if (
			existingProgramme &&
			(existingProgramme.name !== row.programme ||
				existingProgramme.discipline !== discipline)
		) {
			throw new Error(`Two ${label} programmes share the slug ${programmeKey}`);
		}
		if (!existingProgramme)
			programmes.set(programmeKey, {
				id: id("prg", 10),
				institution,
				slug: programme,
				name: row.programme,
				discipline,
			});

		const {
			category,
			pwd_status: pwd,
			list,
		} = isScore
			? { category: null, pwd_status: null, list: null }
			: readField("seat category", () => {
					if (isNeetRow) return neetSeatCategory(row.seat_category);
					const seat = seatCategory(row.seat_category);
					return wbjeeFields
						? {
								...seat,
								pwd_status: seat.pwd_status === "pwd" ? "pwd" : "non-pwd",
								list: wbjeeFields.list,
							}
						: seat;
				});
		const quota = isScore ? null : slug(row.quota) || "unknown";
		const gender = isScore ? null : slug(row.gender_pool) || null;
		const pool = JSON.stringify([category, quota, gender, pwd]);
		const key = JSON.stringify([exam, programmeKey, pool]);
		const originalRow = cutoffKeys.get(key);
		if (originalRow !== undefined && !wbjee)
			throw new Error(
				`Duplicate ${label} cutoff in source rows ${originalRow} and ${row.source_row} (${row.institution} / ${row.programme}${isScore ? "" : `, ${row.quota}, ${row.seat_category}, ${row.gender_pool}`})`,
			);
		if (originalRow === undefined) cutoffKeys.set(key, row.source_row);
		// Some WBJEE reports publish multiple entries with identical seat labels.
		// Store each entry using the existing seat-pool attributes in published order.
		const variant = (variants.get(key) ?? 0) + 1;
		if (wbjee) variants.set(key, variant);
		const attributes = variant > 1 ? { source_variant: variant } : {};
		const poolKey = JSON.stringify([pool, attributes]);
		if (!pools.has(poolKey))
			pools.set(poolKey, {
				id: id("pol", 10),
				category,
				quota,
				gender,
				pwd,
				attributes,
			});
		exams.add(exam);
		const readRank = isNeetRow
			? neetRank
			: csab
				? csabRank
				: wbjee
					? wbjeeRank
					: rank;
		const opening = isScore
			? { value: null, list: null }
			: readField("opening rank", () => readRank(row.opening_rank, list));
		const closing = isScore
			? {
					value: readField("closing score", () =>
						readScore(row.closing_score, row.max_marks),
					),
					list: null,
				}
			: readField("closing rank", () => readRank(row.closing_rank, list));
		return {
			id: id("ctf", 12),
			exam,
			institution,
			programme,
			category,
			quota,
			gender,
			pwd,
			attributes,
			opening: opening.value,
			closing: closing.value,
			opening_list: opening.list,
			closing_list: closing.list,
			opening_raw: isScore ? null : row.opening_rank || null,
			closing_raw: (isScore ? row.closing_score : row.closing_rank) || null,
			max_marks: isScore ? row.max_marks : null,
			locator:
				wbjeeFields || isNeetRow
					? `Year ${year}, ${roundLabel}, results row ${row.source_row}`
					: isScore
						? `Academic year ${academicYear(year)}, results row ${row.source_row} (${row.source_campus})`
						: `Year ${year}, round ${round}, all institutions, results row ${row.source_row} (institute ${row.institution_code})`,
		};
	});
	const examRows = [...exams].map((exam) => ({
		id: id("exm", 8),
		slug: exam,
		name: examNames[exam],
		coverage: id("cov", 10),
	}));
	const examData = records(
		examRows,
		"id text, slug text, name text, coverage text",
	);
	const cycle = `(SELECT ac.id FROM admission_cycles ac JOIN counsellings c ON c.id = ac.counselling_id
    WHERE c.slug = '${counselling}' AND ac.admission_year = ${year})`;

	const cutoffData = records(
		cutoffs,
		`id text, exam text, institution text, programme text, category text, quota text, gender text, pwd text, attributes jsonb,
    opening numeric, closing numeric, opening_raw text, closing_raw text, opening_list text, closing_list text, max_marks numeric, locator text`,
	);

	return `-- ${publicationLabel}. Generated from ${source}
-- CSV SHA-256 manifest revision: ${revision}
BEGIN;

INSERT INTO disciplines (id, slug, name)
VALUES ${disciplines.map(([slug, name]) => `(${literal(id("dsc", 8))}, ${literal(slug)}, ${literal(name)})`).join(", ")}
ON CONFLICT (slug) DO NOTHING;

INSERT INTO counsellings (id, slug, name, authority, website)
VALUES (${literal(id("csl", 8))}, '${counselling}', '${label}', '${authority}', '${website}')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO examinations (id, slug, name)
SELECT id, slug, name FROM ${examData}
ON CONFLICT (slug) DO NOTHING;

INSERT INTO admission_cycles (id, counselling_id, admission_year, attributes)
SELECT ${literal(id("cyc", 8))}, id, ${year}, '{"cutoff_kind":"${bitsat ? "score" : "rank"}"}'::jsonb
FROM counsellings WHERE slug = '${counselling}'
ON CONFLICT (counselling_id, admission_year) ${
		csab
			? "DO NOTHING"
			: `DO UPDATE
SET attributes = admission_cycles.attributes || EXCLUDED.attributes`
	};

INSERT INTO rounds (id, admission_cycle_id, track_key, slug, label, display_order, round_number)
VALUES (${literal(id("rnd", 8))}, ${cycle}, ${literal(track)}, ${literal(roundSlug)}, ${literal(roundLabel)}, ${round}, ${bitsat ? "NULL" : boardRound ? (boardRound.number ?? "NULL") : round})
ON CONFLICT (admission_cycle_id, track_key, slug) DO NOTHING;

INSERT INTO source_publications (id, admission_cycle_id, official_url, label, revision)
VALUES (${literal(id("pub", 10))}, ${cycle}, ${literal(source)}, ${literal(publicationLabel)}, 'sha256:${revision}')
ON CONFLICT (admission_cycle_id, official_url, revision) DO NOTHING;

CREATE TEMP TABLE ${scope} ON COMMIT DROP AS
SELECT r.id AS round_id, r.admission_cycle_id, r.track_key, p.id AS publication_id
FROM rounds r JOIN source_publications p USING (admission_cycle_id)
WHERE r.admission_cycle_id = ${cycle} AND r.track_key = ${literal(track)} AND r.slug = ${literal(roundSlug)}
  AND p.official_url = ${literal(source)} AND p.revision = 'sha256:${revision}';

INSERT INTO source_coverage (id, source_publication_id, round_id, examination_id, admission_cycle_id, track_key)
SELECT data.coverage, s.publication_id, s.round_id, e.id, s.admission_cycle_id, s.track_key
FROM ${examData} JOIN examinations e ON e.slug = data.slug
CROSS JOIN ${scope} s
ON CONFLICT (round_id, examination_id, source_publication_id) DO NOTHING;

INSERT INTO institutions (id, slug, name, institution_type)
SELECT id, slug, name, type
FROM ${records([...institutions.values()], "id text, slug text, name text, type text")}
ON CONFLICT (slug) ${
		csab
			? "DO NOTHING"
			: `DO UPDATE
SET institution_type = COALESCE(institutions.institution_type, EXCLUDED.institution_type)`
	};

-- Associate programmes with their discipline where known.
INSERT INTO institution_programmes (id, institution_id, discipline_id, slug, name)
SELECT data.id, i.id, d.id, data.slug, data.name
FROM ${records([...programmes.values()], "id text, institution text, slug text, name text, discipline text")}
JOIN institutions i ON i.slug = data.institution
LEFT JOIN disciplines d ON d.slug = ${
		wbjee || mcc
			? "data.discipline"
			: `'engineering'
    AND data.name ~* '[(][0-9]+ years?, [^)]*(of technology|in technology|[bm][.] *tech)'`
	}
ON CONFLICT (institution_id, slug) ${
		csab
			? "DO NOTHING"
			: `DO UPDATE
SET discipline_id = EXCLUDED.discipline_id
WHERE institution_programmes.discipline_id IS NULL AND EXCLUDED.discipline_id IS NOT NULL`
	};

${
	csab
		? `-- Earlier CSAB seeds mapped quota labels to codes. Recognize the same
-- published row before creating a new seat pool from the source label.
CREATE TEMP TABLE csab_new_cutoffs ON COMMIT DROP AS
SELECT data.*
FROM ${cutoffData}
CROSS JOIN ${scope} s
WHERE NOT EXISTS (
    SELECT 1
    FROM cutoffs old
    JOIN examinations e ON e.id = old.examination_id
    JOIN institution_programmes prg ON prg.id = old.institution_programme_id
    JOIN institutions i ON i.id = prg.institution_id
    JOIN seat_pools pool ON pool.id = old.seat_pool_id
    WHERE old.round_id = s.round_id AND old.source_locator = data.locator
      AND e.slug = data.exam AND i.slug = data.institution AND prg.slug = data.programme
      AND pool.category = data.category AND pool.pwd_status = data.pwd
      AND pool.gender_pool IS NOT DISTINCT FROM data.gender
      AND old.opening_raw IS NOT DISTINCT FROM data.opening_raw
      AND old.closing_raw IS NOT DISTINCT FROM data.closing_raw
);

`
		: ""
}INSERT INTO seat_pools (id, admission_cycle_id, track_key, category, quota, gender_pool, pwd_status, attributes)
SELECT data.id, s.admission_cycle_id, s.track_key, data.category, data.quota, data.gender, data.pwd, data.attributes
FROM ${records([...pools.values()], "id text, category text, quota text, gender text, pwd text, attributes jsonb")}
CROSS JOIN ${scope} s${
		csab
			? `
WHERE EXISTS (
    SELECT 1 FROM csab_new_cutoffs row
    WHERE row.category = data.category AND row.quota = data.quota AND row.pwd = data.pwd
      AND row.gender IS NOT DISTINCT FROM data.gender
)`
			: ""
	}
ON CONFLICT (admission_cycle_id, track_key, category, quota, gender_pool, pwd_status, attributes) DO NOTHING;

INSERT INTO cutoffs (id, round_id, examination_id, institution_programme_id, seat_pool_id, admission_cycle_id,
    track_key, source_publication_id, source_locator, opening_value, closing_value, opening_raw, closing_raw,
    opening_rank_list, closing_rank_list, cutoff_kind, max_marks)
SELECT data.id, s.round_id, e.id, prg.id, pool.id, s.admission_cycle_id,
    s.track_key, s.publication_id, data.locator, data.opening, data.closing, data.opening_raw, data.closing_raw,
    data.opening_list, data.closing_list, ${bitsat ? "'score'" : "NULL"}, data.max_marks
FROM ${csab ? "csab_new_cutoffs AS data" : cutoffData}
JOIN examinations e ON e.slug = data.exam
JOIN institutions i ON i.slug = data.institution
JOIN institution_programmes prg ON prg.institution_id = i.id AND prg.slug = data.programme
CROSS JOIN ${scope} s
JOIN seat_pools pool ON pool.admission_cycle_id = s.admission_cycle_id AND pool.track_key = s.track_key
    AND ${
			bitsat
				? "pool.category IS NULL AND pool.quota IS NULL AND pool.pwd_status IS NULL"
				: "pool.category = data.category AND pool.quota = data.quota AND pool.pwd_status = data.pwd"
		}
    AND pool.gender_pool IS NOT DISTINCT FROM data.gender AND pool.attributes = data.attributes
ON CONFLICT (round_id, institution_programme_id, examination_id, seat_pool_id) ${
		csab || wbjee
			? "DO NOTHING"
			: `DO UPDATE
SET source_publication_id = EXCLUDED.source_publication_id, source_locator = EXCLUDED.source_locator,
    opening_value = EXCLUDED.opening_value, closing_value = EXCLUDED.closing_value,
    opening_raw = EXCLUDED.opening_raw, closing_raw = EXCLUDED.closing_raw,
    opening_rank_list = EXCLUDED.opening_rank_list, closing_rank_list = EXCLUDED.closing_rank_list,
    cutoff_kind = EXCLUDED.cutoff_kind, max_marks = EXCLUDED.max_marks`
	};

COMMIT;
`;
}
