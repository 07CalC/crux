# Crux

Historical admission cutoffs, all in one place.

Crux is a free, search-first website for exploring previous-year college admission cutoffs across India. It brings fragmented official admission data into a consistent, accessible interface so students can find and compare cutoffs without navigating multiple counselling portals, PDFs and spreadsheets.

The goal is simple: a student comes with a question, finds the answer, and leaves.

## Scope

For v1 crux will support the following examinations and counsellings:

- JoSAA: JEE Mains, JEE Advanced
- CSAB: JEE Mains
- WBJEE: WBJEE, JEE Mains
- BITSAT: BITSAT

Coverage will expand as more official datasets are collected and validated. Available years and rounds should always reflect actual imported data.

## Features

### Exam cutoff pages

Each exam has its own Cutoffs page at `/exams/:exam/cutoffs`. College and counselling pages live under `/inst` and `/cnsls`, where students can browse coverage by exam. Students can browse, search, filter and sort the exam's historical cutoff records across all covered counselling processes.

Filters include:

- Counselling within the selected exam
- Admission year and round
- Institution, institution type and location
- Programme, degree and academic level
- Seat category, quota, gender pool and PwD status
- Ranking system and cutoff range
- Additional counselling-specific attributes, such as domicile or minority status, where applicable

Filters adapt to the selected dataset. Only relevant filters and available values should be shown. For example, BITSAT score data should not display JoSAA-specific reservation filters.

The default results view is a compact table containing the institution, programme, opening and closing cutoff values, and relevant admission context. Students can sort compatible cutoff values and navigate paginated results.

Their will be a view filter too, we can select/deselect the columns to be shown.

### Examination and counselling discovery

Students can enter an exam section from the homepage or a shared link to its colleges, counselling processes or cutoff results.

Examinations and counselling processes are distinct concepts. JoSAA, for example, uses JEE Advanced ranks for IIT admissions and JEE Main ranks for NITs, IIITs and other participating GFTIs. JEE Main is also used by other counselling processes, including CSAB.

Crux must preserve the meaning of every published cutoff:

- Scores, ranks and percentiles must not be treated as interchangeable.
- Mixed datasets must clearly label their ranking systems.
- Rank or score filtering must operate on a selected compatible ranking system.
- Numeric sorting across incompatible ranking systems must be disabled or grouped.

Students can enter their rank or score to find programmes whose historical closing cutoff meets that value. This is historical exploration, not an admission prediction or guarantee of eligibility.

### Institution pages

Every institution has a permanent, shareable page with its name, location, institution type, available programmes and historical admission cutoffs.

Students can explore all available counselling processes and admission years for that institution without searching for it repeatedly.

Institution pages focus on admissions data rather than becoming general college profiles.

### Programme pages and historical trends

Each institutional programme has a dedicated page for exploring its cutoff history.

Students can compare opening and closing cutoffs across years and rounds using tables and charts. Comparisons must preserve equivalent ranking systems, seat pools and counselling context. Missing rounds or values should be shown as unavailable rather than estimated.

### Global search

A single search interface helps students find institutions, programmes, examinations and counselling processes. Search should support common abbreviations, partial names and reasonable spelling variations.

Results link directly to the relevant page or a prefiltered explorer. A keyboard-accessible command palette provides quick navigation on desktop.

### Shareable results

The URL is the source of truth for exploration filters. Students can bookmark a filtered view, share it with friends, refresh the page or use browser back and forward navigation without losing their selection.

No account is required.

### Data transparency

Every cutoff should be traceable to its official source. Crux should clearly identify the admission year, round, ranking system and applicable seat pool, and link to the original published data.

Missing data must be distinguished from zero values and empty search results. Crux should never invent cutoffs or silently combine incompatible datasets.

## Scrape BITSAT cutoffs

Run `bun scripts/scrape.ts bitsat` to download the 2022–2026 final cutoffs. Add a year, such as `bun scripts/scrape.ts bitsat 2026`, to process one year. The command writes CSVs and checksum manifests under `.crux/source/bitsat/` and SQL migrations under `.crux/migrations/`. Use `--stage scrape` for CSVs and manifests only, or `--stage migration` to rebuild SQL from saved CSVs.

## Build

Set `DATABASE_URL` to a PostgreSQL database with applied migrations and imported cutoff records. Run `bun run build` to generate the exam catalog and prerender the public exam, college and counselling pages. Rebuild after publishing new or corrected cutoff data so the pages reflect the new coverage.

The build also writes the local catalog snapshot used by `bun run dev`. Cutoff filtering and pagination use the Worker’s Hyperdrive binding at runtime.
