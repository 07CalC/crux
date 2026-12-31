# Crux

Historical admission cutoffs, all in one place.

Crux is a free, search-first website for exploring previous-year college admission cutoffs across India. It brings fragmented official admission data into a consistent, accessible interface so students can find and compare cutoffs without navigating multiple counselling portals, PDFs and spreadsheets.

The goal is simple: a student comes with a question, finds the answer, and leaves.

If Crux helped you find a cutoff, [star the project on GitHub](https://github.com/07CalC/crux).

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

## Scrape WBJEE cutoffs

Run `bun scripts/scrape.ts wbjee` to fetch the reports linked from the [official WBJEE archive](https://wbjeeb.nic.in/ewbjee/), or add a year to process its reports. The command checks each report against its published row count and writes CSVs and checksum manifests under `.crux/source/wbjee/` and SQL migrations under `.crux/migrations/`. Use `--stage scrape` to save CSVs only or `--stage migration` to rebuild SQL from saved CSVs offline.

## Scrape NEET UG cutoffs

Run `bun scripts/scrape.ts neet-ug` to fetch the [official MCC opening and closing rank reports](https://admissions.nic.in/admiss/admissions/orcr) for 2021–2025. Add a year, such as `bun scripts/scrape.ts neet-ug 2025`, to process one year. The reports cover MCC seats for MBBS, BDS and B.Sc. Nursing, with both ranks on the NEET All India rank list.

The command writes one CSV and checksum manifest per published round under `.crux/source/neet-ug/` and SQL migrations under `.crux/migrations/`. Use `--stage scrape` to save CSVs and manifests, or `--stage migration` to rebuild SQL offline from the saved rounds.

## Build

Set `DATABASE_URL` to a PostgreSQL database with applied migrations and imported cutoff records. Run `bun run build` to generate the exam catalog and prerender the public exam, college and counselling pages. Rebuild after publishing new or corrected cutoff data so the pages reflect the new coverage.

The build also writes the local catalog snapshot used by `bun run dev`, including explorer coverage and filter options for each dataset selection. Cutoff result counts and rows use the Worker’s Hyperdrive binding at runtime.

## Observability

The `crux` Worker uses [Workers Observability](https://developers.cloudflare.com/workers/observability/) for logs, Issues and traces. Traces sample 5% of requests. The Worker records bounded route labels, response status, runtime duration and whether it served an asset or ran TanStack Start. Explorer and checker queries also report duration and outcome. Query strings are redacted from Worker logs and traces. Custom events exclude raw URLs, searches, ranks, scores, and seat-pool choices.

| Signal | Where to look |
| --- | --- |
| Worker errors and slow requests | Workers & Pages → crux → Observability. Logs include `request` for 5xx responses, `explorer_query` for errors and requests taking at least 1 second, and `checker_query` for errors and requests taking at least 2 seconds. |
| Database latency, cache and connection pools | [Hyperdrive Analytics](https://developers.cloudflare.com/hyperdrive/observability/metrics/) for the bound database configuration. |
| Visits, referrers and Core Web Vitals | [Cloudflare Web Analytics](https://developers.cloudflare.com/web-analytics/). Set up the production hostname with manual installation and set its public `VITE_CLOUDFLARE_WEB_ANALYTICS_TOKEN` in the build environment. Use a single beacon installation. |
| Feature usage and publish results | [Workers Analytics Engine](https://developers.cloudflare.com/analytics/analytics-engine/sql-api/) dataset `crux_events`, created on the first production write. The browser reports search submissions, checker submissions and official-source clicks as separate events from the server queries. |
| Latest deployed cutoff coverage | `/_crux/data-coverage.json` contains the snapshot's build time, dataset row counts and latest admission years. |

### Deploy reporting and alerts

Set `CRUX_PUBLISH_TOKEN` as a Worker secret and set the same value in the deploy process, with `CRUX_PUBLISH_ORIGIN` set to the live site origin. `bun run deploy` reports build and deployment failures to the currently live Worker. After a successful deploy, it reports the published row count and latest year for each exam and counselling. Reporting is optional and does not change the exit status of the build or deploy. On the first deployment, the receiving Worker needs to be live before it can receive reports.

In [Cloudflare Alerts → Monitors](https://developers.cloudflare.com/notifications/monitors/), choose the production account and a delivery destination. Start with these signals:

- **Worker availability** — A sustained rise in `request` logs with `status >= 500`. Use the Worker request metric as the denominator for an error-rate SLO.
- **Slow cutoff queries** — Explorer or checker warning logs with `duration_ms` above the thresholds above. Monitor each operation separately.
- **Publish failures and freshness** — Alert on `publish` errors. For overdue publishes, use a count of successful publish events over the expected release window for each dataset and alert when it reaches zero. Pick a window that matches the admissions release schedule and confirm the monitor preview returns a numeric zero when the window is empty.

Custom event columns in the Analytics Engine SQL API are `blob1` event name, `blob2` route, `blob3` outcome or result-count bucket, `blob4` context, `blob5` dataset or exam, `double1` duration in milliseconds, `double2` HTTP status, `double3` publication row count, and `double4` latest admission year. For example:

```sql
SELECT blob1 AS event, blob2 AS route, blob3 AS outcome,
       sum(_sample_interval) AS events,
       quantileExactWeighted(0.95)(double1, _sample_interval) AS p95_ms
FROM crux_events
WHERE timestamp >= NOW() - INTERVAL '24' HOUR
  AND blob1 IN ('request', 'explorer_query', 'checker_query', 'programme_query')
GROUP BY event, route, outcome
ORDER BY events DESC
```
