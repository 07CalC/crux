BEGIN;

CREATE VIEW cutoff_details AS
SELECT
    cutoff.id AS cutoff_id,
    cycle.id AS admission_cycle_id,
    cycle.admission_year,
    counselling.id AS counselling_id,
    counselling.slug AS counselling_slug,
    counselling.name AS counselling_name,
    exam.id AS examination_id,
    exam.slug AS examination_slug,
    exam.name AS examination_name,
    round.id AS round_id,
    cutoff.track_key,
    round.slug AS round_slug,
    round.label AS round_label,
    round.display_order AS round_display_order,
    round.round_number,
    institution.id AS institution_id,
    institution.slug AS institution_slug,
    institution.name AS institution_name,
    institution.institution_type,
    institution.city,
    institution.region,
    institution.country_code,
    programme.id AS institution_programme_id,
    programme.slug AS programme_slug,
    programme.name AS programme_name,
    programme.degree,
    programme.academic_level,
    discipline.id AS discipline_id,
    discipline.slug AS discipline_slug,
    discipline.name AS discipline_name,
    pool.id AS seat_pool_id,
    pool.category,
    pool.quota,
    pool.gender_pool,
    pool.pwd_status,
    pool.attributes AS seat_pool_attributes,
    cutoff.opening_value,
    cutoff.closing_value,
    cutoff.opening_raw,
    cutoff.closing_raw,
    cutoff.opening_rank_list,
    cutoff.closing_rank_list,
    COALESCE(cutoff.cutoff_kind, cycle.attributes ->> 'cutoff_kind') AS cutoff_kind,
    CASE WHEN COALESCE(cutoff.cutoff_kind, cycle.attributes ->> 'cutoff_kind') = 'score'
        THEN COALESCE(cutoff.max_marks, (cycle.attributes ->> 'max_marks')::numeric)
    END AS max_marks,
    publication.id AS source_publication_id,
    publication.official_url AS source_url,
    publication.label AS source_label,
    publication.revision AS source_revision,
    cutoff.source_locator
FROM cutoffs AS cutoff
JOIN admission_cycles AS cycle ON cycle.id = cutoff.admission_cycle_id
JOIN counsellings AS counselling ON counselling.id = cycle.counselling_id
JOIN examinations AS exam ON exam.id = cutoff.examination_id
JOIN rounds AS round ON round.id = cutoff.round_id
JOIN institution_programmes AS programme ON programme.id = cutoff.institution_programme_id
JOIN institutions AS institution ON institution.id = programme.institution_id
LEFT JOIN disciplines AS discipline ON discipline.id = programme.discipline_id
JOIN seat_pools AS pool ON pool.id = cutoff.seat_pool_id
JOIN source_publications AS publication ON publication.id = cutoff.source_publication_id;

COMMIT;
