BEGIN;

CREATE INDEX institutions_type_idx ON institutions (institution_type);
CREATE INDEX institutions_location_idx ON institutions (region, city);
CREATE INDEX institution_programmes_discipline_idx ON institution_programmes (discipline_id);
CREATE INDEX admission_cycles_year_idx ON admission_cycles (admission_year, id);
CREATE INDEX source_coverage_publication_idx ON source_coverage (source_publication_id);
CREATE INDEX source_coverage_exam_idx ON source_coverage (examination_id, round_id);

-- Browse the latest cycles and paginate deterministically within a round.
CREATE INDEX cutoffs_cycle_page_idx ON cutoffs (admission_cycle_id, round_id, id);
CREATE INDEX cutoffs_round_page_idx ON cutoffs (round_id, id);
CREATE INDEX cutoffs_exam_page_idx ON cutoffs (examination_id, id);
CREATE INDEX cutoffs_programme_history_idx ON cutoffs (institution_programme_id, round_id, id);
CREATE INDEX cutoffs_seat_pool_idx ON cutoffs (seat_pool_id);
CREATE INDEX cutoffs_publication_idx ON cutoffs (source_publication_id);

-- Filter on a compatible exam and rank list (NULL for scores), then compare the value.
CREATE INDEX cutoffs_opening_value_idx ON cutoffs (examination_id, opening_rank_list, opening_value, id)
    WHERE opening_value IS NOT NULL;
CREATE INDEX cutoffs_closing_value_idx ON cutoffs (examination_id, closing_rank_list, closing_value, id)
    WHERE closing_value IS NOT NULL;

COMMIT;
