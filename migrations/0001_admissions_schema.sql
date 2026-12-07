BEGIN;

-- Importers supply IDs and retry primary-key collisions. Slugs are public identifiers.
CREATE TABLE disciplines (
    id text PRIMARY KEY CHECK (id ~ '^dsc_[0-9a-f]{16}$'),
    slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    name text NOT NULL CHECK (btrim(name) <> '')
);

CREATE TABLE examinations (
    id text PRIMARY KEY CHECK (id ~ '^exm_[0-9a-f]{16}$'),
    slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    name text NOT NULL CHECK (btrim(name) <> ''),
    authority text,
    website text,
    description text
);

CREATE TABLE counsellings (
    id text PRIMARY KEY CHECK (id ~ '^csl_[0-9a-f]{16}$'),
    slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    name text NOT NULL CHECK (btrim(name) <> ''),
    authority text,
    website text,
    description text
);

CREATE TABLE institutions (
    id text PRIMARY KEY CHECK (id ~ '^clg_[0-9a-f]{20}$'),
    slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    name text NOT NULL CHECK (btrim(name) <> ''),
    institution_type text CHECK (institution_type ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    city text,
    region text,
    country_code text NOT NULL DEFAULT 'IN' CHECK (country_code ~ '^[A-Z]{2}$')
);

CREATE TABLE institution_programmes (
    id text PRIMARY KEY CHECK (id ~ '^prg_[0-9a-f]{20}$'),
    institution_id text NOT NULL REFERENCES institutions (id),
    discipline_id text REFERENCES disciplines (id),
    slug text NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    name text NOT NULL CHECK (btrim(name) <> ''),
    degree text,
    academic_level text,
    UNIQUE (institution_id, slug)
);

CREATE TABLE admission_cycles (
    id text PRIMARY KEY CHECK (id ~ '^cyc_[0-9a-f]{16}$'),
    counselling_id text NOT NULL REFERENCES counsellings (id),
    admission_year smallint NOT NULL CHECK (admission_year BETWEEN 1000 AND 9999),
    attributes jsonb NOT NULL DEFAULT '{}'::jsonb,
    UNIQUE (counselling_id, admission_year),
    CHECK (jsonb_typeof(attributes) = 'object'),
    CHECK (NOT (attributes ? 'cutoff_kind') OR (
        jsonb_typeof(attributes -> 'cutoff_kind') = 'string'
        AND attributes ->> 'cutoff_kind' IN ('rank', 'score', 'percentile')
    )),
    CHECK (CASE
        WHEN NOT (attributes ? 'max_marks') THEN true
        WHEN jsonb_typeof(attributes -> 'max_marks') = 'number' THEN
            (attributes ->> 'max_marks')::numeric > 0
            AND (attributes ->> 'cutoff_kind') IS NOT DISTINCT FROM 'score'
        ELSE false
    END)
);

CREATE TABLE rounds (
    id text PRIMARY KEY CHECK (id ~ '^rnd_[0-9a-f]{16}$'),
    admission_cycle_id text NOT NULL REFERENCES admission_cycles (id),
    track_key text NOT NULL DEFAULT 'main' CHECK (track_key ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    slug text NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    label text NOT NULL CHECK (btrim(label) <> ''),
    display_order integer NOT NULL CHECK (display_order >= 0),
    round_number integer CHECK (round_number > 0),
    UNIQUE (admission_cycle_id, track_key, slug),
    UNIQUE (id, admission_cycle_id, track_key)
);

CREATE TABLE seat_pools (
    id text PRIMARY KEY CHECK (id ~ '^pol_[0-9a-f]{20}$'),
    admission_cycle_id text NOT NULL REFERENCES admission_cycles (id),
    track_key text NOT NULL DEFAULT 'main' CHECK (track_key ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    -- NULL means inapplicable. Use the code 'unknown' for an applicable field the source omits.
    category text CHECK (category ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    quota text CHECK (quota ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    gender_pool text CHECK (gender_pool ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    pwd_status text CHECK (pwd_status IN ('pwd', 'non-pwd', 'unknown')),
    attributes jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(attributes) = 'object'),
    UNIQUE NULLS NOT DISTINCT (admission_cycle_id, track_key, category, quota, gender_pool, pwd_status, attributes),
    UNIQUE (id, admission_cycle_id, track_key)
);

CREATE TABLE source_publications (
    id text PRIMARY KEY CHECK (id ~ '^pub_[0-9a-f]{20}$'),
    admission_cycle_id text NOT NULL REFERENCES admission_cycles (id),
    official_url text NOT NULL CHECK (official_url ~ '^https?://[^[:space:]]+$'),
    label text NOT NULL CHECK (btrim(label) <> ''),
    revision text NOT NULL CHECK (btrim(revision) <> ''),
    published_at timestamptz,
    imported_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (admission_cycle_id, official_url, revision),
    UNIQUE (id, admission_cycle_id)
);

-- Insert coverage with the validated import, including published scopes with zero rows.
CREATE TABLE source_coverage (
    id text PRIMARY KEY CHECK (id ~ '^cov_[0-9a-f]{20}$'),
    source_publication_id text NOT NULL,
    round_id text NOT NULL,
    examination_id text NOT NULL REFERENCES examinations (id),
    admission_cycle_id text NOT NULL,
    track_key text NOT NULL,
    UNIQUE (round_id, examination_id, source_publication_id),
    FOREIGN KEY (source_publication_id, admission_cycle_id)
        REFERENCES source_publications (id, admission_cycle_id),
    FOREIGN KEY (round_id, admission_cycle_id, track_key)
        REFERENCES rounds (id, admission_cycle_id, track_key)
);

CREATE TABLE cutoffs (
    id text PRIMARY KEY CHECK (id ~ '^ctf_[0-9a-f]{24}$'),
    round_id text NOT NULL,
    examination_id text NOT NULL,
    institution_programme_id text NOT NULL REFERENCES institution_programmes (id),
    seat_pool_id text NOT NULL,
    admission_cycle_id text NOT NULL,
    track_key text NOT NULL,
    source_publication_id text NOT NULL,
    source_locator text,
    opening_value numeric,
    closing_value numeric,
    opening_raw text,
    closing_raw text,
    opening_rank_list text CHECK (opening_rank_list ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    closing_rank_list text CHECK (closing_rank_list ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    -- A row can override cycle defaults when a publication mixes measurement types or scales.
    cutoff_kind text CHECK (cutoff_kind IN ('rank', 'score', 'percentile')),
    max_marks numeric CHECK (max_marks > 0 AND max_marks < 'Infinity'::numeric),
    CHECK (opening_value > '-Infinity'::numeric AND opening_value < 'Infinity'::numeric),
    CHECK (closing_value > '-Infinity'::numeric AND closing_value < 'Infinity'::numeric),
    CHECK (max_marks IS NULL OR cutoff_kind IS NULL OR cutoff_kind = 'score'),
    CHECK (cutoff_kind IS NULL OR cutoff_kind = 'rank' OR (
        opening_rank_list IS NULL AND closing_rank_list IS NULL
    )),
    UNIQUE (round_id, institution_programme_id, examination_id, seat_pool_id),
    FOREIGN KEY (round_id, admission_cycle_id, track_key)
        REFERENCES rounds (id, admission_cycle_id, track_key),
    FOREIGN KEY (seat_pool_id, admission_cycle_id, track_key)
        REFERENCES seat_pools (id, admission_cycle_id, track_key),
    FOREIGN KEY (round_id, examination_id, source_publication_id)
        REFERENCES source_coverage (round_id, examination_id, source_publication_id)
);

COMMIT;
