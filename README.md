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

### Unified cutoff explorer

The Explore page is the core of Crux. Students can browse, search, filter and sort historical cutoff records through one interface, regardless of the counselling authority.

Filters include:

- Discipline, examination and counselling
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

Students can enter the explorer through an examination, a counselling process or an institution. None of these entry points is mandatory.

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

## User experience

Crux should feel like a search engine for admission data, not a traditional education portal.

### Homepage

A minimal homepage with a prominent global search bar, shortcuts to popular examinations and counselling processes, and entry points for engineering and medical admissions. Students should be able to reach useful data immediately without scrolling through marketing sections.

### Desktop explorer

A data-first, spreadsheet-like interface with a persistent filter sidebar and a spacious results table. Common filters remain easy to access, while less common eligibility filters can be progressively disclosed.

Show active filters, result counts, clear/reset controls, sorting and pagination. Preserve existing results while new results load, and provide clear empty and error states.

### Mobile explorer

A responsive layout designed for students using phones during counselling. Keep search and primary dataset controls accessible, with additional filters in a bottom sheet. Use compact result cards or a readable table layout without forcing users to navigate an oversized desktop table.

### Visual direction

- Minimal, neutral design with a restrained accent colour
- Geist or Inter typography, with tabular numerals for cutoff values
- Thin borders, clear hierarchy and readable, compact tables
- Light and dark themes
- Accessible contrast, keyboard navigation and labelled controls
- Minimal decorative content and unnecessary animations

### Performance and discoverability

Pages should load quickly on mobile networks. Filtering and navigation should feel responsive, and institution, programme, examination and counselling landing pages should be server-rendered and discoverable through search engines. Arbitrary filter combinations should not create an uncontrolled number of indexed pages.

## Website structure

```text
/
/explore
/exams
/exams/:exam
/counselling
/counselling/:counselling
/counselling/:counselling/:year
/colleges
/colleges/:institution
/colleges/:institution/:programme
/sources
/about
```

Examination and counselling pages reuse the unified explorer with predefined filters rather than implementing separate exploration tools.

## Tech stack

| Area | Technology |
| --- | --- |
| Full-stack framework | TanStack Start |
| Language | TypeScript |
| UI | React |
| Routing and URL state | TanStack Router |
| Data fetching | TanStack Query |
| Data tables | TanStack Table |
| Styling | Tailwind CSS |
| UI components | shadcn/ui |
| Validation | Zod |
| ORM | Drizzle ORM |
| PostgreSQL driver | pg (node-postgres) |
| Database | Aiven PostgreSQL |
| Database connectivity and pooling | Cloudflare Hyperdrive |
| Deployment | Cloudflare Workers |
| Response caching | Cloudflare Cache API |
| Original dataset storage | Cloudflare R2 |
| Build tooling | Vite |
| Package manager | pnpm |

The website runs as a single full-stack Worker deployment. TanStack Start server functions handle server-side data access through Drizzle and Hyperdrive. A separate backend service is not required initially.

Data ingestion remains separate from the web application, with dedicated parsers and normalization tools for official datasets. Original source files can be archived in R2. PostgreSQL provides filtering and search, with trigram search where supported. Caching should account for dataset updates so revised cutoffs do not remain stale indefinitely.

## Release priorities

**Initial release:** import and validate existing datasets, build the unified cutoff explorer, dynamic filters, global search, institution pages, shareable URLs, source attribution and responsive layouts.

**Next:** programme-level historical comparisons, charts, grouped result views and expanded examination and counselling coverage.

These are planned features, not a claim that they have already been implemented.

## Non-goals

Crux is not a counselling service, college predictor or general education portal. The initial product will not include user accounts, paid counselling, AI recommendations, college reviews, placement statistics, news, forums, lead-generation forms or unrelated college discovery features.

Avoid introducing separate backend services, external search engines or additional caching infrastructure until real usage demonstrates a need.

## Product principle

Keep the data accurate, the interface simple and the experience fast. Every feature should help a student find, understand or compare historical admission cutoffs.
