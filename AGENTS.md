# Crux

Historical admission cutoffs, all in one place.

Crux is a free, search-first website for exploring previous-year college admission cutoffs across India. It brings fragmented official admission data into a consistent, accessible interface so students can find and compare cutoffs without navigating multiple counselling portals, PDFs and spreadsheets.

The goal is simple: a student comes with a question, finds the answer, and leaves.

This document defines the product requirements and conventions for agents working on Crux. Preserve the product's narrow scope, data semantics and visual identity when making changes. Do not introduce new features or architectural dependencies without a clear requirement.

## Scope

For v1, Crux will support the following examinations and counselling processes:

| Counselling | Examinations |
| --- | --- |
| JoSAA | JEE Main, JEE Advanced |
| CSAB | JEE Main |
| WBJEE | WBJEE, JEE Main |
| BITSAT (BITS admissions) | BITSAT |

Coverage will expand as more official datasets are collected and validated. Available years, rounds, examination relationships and filters must reflect actual imported data. Medical admissions and other disciplines are future extensions, not v1 requirements.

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

Provide a separate View or Columns control that lets students select and deselect visible columns. Column visibility changes presentation, not the underlying result set. Keep essential row identification available and provide a reset to default columns. Prefer persisting the user's display preferences locally without an account.

### Examination and counselling discovery

Students can enter the explorer through an examination, a counselling process or an institution. None of these entry points is mandatory.

Examinations and counselling processes are distinct concepts. JoSAA, for example, uses JEE Advanced ranks for IIT admissions and JEE Main ranks for NITs, IIITs and other participating GFTIs. JEE Main is also used by other counselling processes, including CSAB.

Crux must preserve the meaning of every published cutoff:

- Scores, ranks and percentiles must not be treated as interchangeable.
- Mixed datasets must clearly label their ranking systems.
- Rank or score filtering must operate on a selected compatible ranking system.
- Numeric sorting across incompatible ranking systems must be disabled or grouped.

Students can enter their rank or score to find programmes whose historical closing cutoff meets that value. This is historical exploration, not an admission prediction or guarantee of eligibility.

For rank systems where lower is better, a historical closing rank greater than or equal to the entered rank meets the numeric threshold. For scores or percentiles where higher is better, a closing value less than or equal to the entered value meets the threshold. Use the published ranking system's direction, not assumptions based on the examination name. Do not infer eligibility from the numeric threshold alone.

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

## Website map

Use the following proposed route structure. Reuse the same explorer and query logic across entry points rather than building a separate cutoff tool for each counselling authority.

```text
/
├── /explore
├── /exams
│   └── /:exam
├── /counselling
│   └── /:counselling
│       └── /:year
├── /colleges
│   └── /:institution
│       └── /:programme
├── /sources
└── /about
```

| Route | Purpose |
| --- | --- |
| `/` | Search-first homepage and discovery entry points |
| `/explore` | Unified cutoff explorer |
| `/exams` | Browse supported examinations |
| `/exams/:exam` | Examination overview, available counselling systems and prefiltered cutoffs |
| `/counselling` | Browse supported counselling processes |
| `/counselling/:counselling` | Counselling overview, examinations and available years |
| `/counselling/:counselling/:year` | Year-specific dataset, rounds and cutoffs |
| `/colleges` | Searchable institution directory |
| `/colleges/:institution` | Institution programmes and historical cutoffs |
| `/colleges/:institution/:programme` | Institutional programme cutoff history |
| `/sources` | Dataset coverage and official source links |
| `/about` | Purpose, limitations and data methodology |

Use stable slugs and meaningful page titles. Discovery pages should offer direct links to the corresponding explorer state. Do not create empty pages for unsupported datasets.

## Design philosophy

Crux retains its existing neo-brutalist identity while removing unnecessary product and marketing clutter. It should feel like a public data browser, not a generic SaaS landing page or an education lead-generation portal.

- Bold typography, strong contrast, square or slightly rounded geometry, solid borders and hard offset shadows.
- Use colour to identify entities and communicate context, not merely to decorate.
- Keep the homepage expressive and the explorer compact, calm and readable.
- Prioritize actual cutoff data over illustrations, marketing copy and decorative cards.
- Retain the hashtag-inspired Crux logo; remove the old purple-to-pink gradient treatment.
- Avoid gradients, glassmorphism, glowing effects, excessive pills, blurred shadows and unnecessary animations.
- Subtle dotted backgrounds are acceptable in discovery areas, but not behind dense tables.

### Colour palette

The supplied palette is the official accent palette. There is no single primary brand accent.

| Token | Colour | Hex |
| --- | --- | --- |
| black | Black | `#000000` |
| off-white | Off-White | `#FFFDF5` |
| yellow | Bold Yellow | `#FFD23F` |
| coral | Coral Pink | `#FF6B6B` |
| blue | Sky Blue | `#74B9FF` |
| green | Soft Green | `#88D498` |
| orange | Orange | `#FFA552` |
| lavender | Lavender | `#B8A9FA` |

Assign stable palette tokens to examinations, counselling systems and institution types. Reuse colours when needed; they are not globally unique identifiers. Keep assignments centralized and deterministic across routes, components and themes. Do not randomly assign colours on render or use arbitrary per-component hex values.

Initial proposed assignments (not fixed product requirements): JEE Main yellow, JEE Advanced coral, BITSAT blue, WBJEE green; JoSAA blue, CSAB orange, BITS admissions yellow, WBJEE counselling lavender; IIT coral, NIT blue, IIIT yellow, GFTI green. Always display text labels alongside colour. Avoid implying that an exam and counselling with the same colour are equivalent.

### Light and dark modes

Both themes are first-class requirements. Use the same accent palette and component geometry in both. The following neutral tokens are starting defaults and may be refined for contrast.

| Semantic token | Light | Dark |
| --- | --- | --- |
| Canvas | `#FFFDF5` | `#171717` |
| Surface | `#FFFFFF` | `#262626` |
| Foreground | `#000000` | `#FFFDF5` |
| Neutral border | `#000000` | `#FFFDF5` |
| Hard shadow | `#000000` | `#000000` |
| Text on accent fills | `#000000` | `#000000` |

Use semantic CSS variables and Tailwind theme tokens. Respect system preference by default, offer a manual light/dark/system selection, persist it locally and avoid theme flashes on initial rendering. Check contrast in both themes, including muted text, focus rings, disabled controls and charts. Use visible borders on dark surfaces where black shadows alone are insufficient.

### Component styling

Use approximately 2px borders, 4px hard offset shadows and 0–4px corner radii for prominent controls and cards. These are starting defaults, not mandatory for every element. Tables should use thinner separators and minimal shadows. Use a readable sans-serif typeface, clear heading hierarchy and tabular numerals for cutoff values. Reserve bold accent fills for meaningful controls, discovery cards and entity labels. Use a shared component library rather than recreating styles page by page.

## UI/UX requirements

### Global navigation and homepage

Keep the header small: Crux logo, Explore, Colleges, examination/counselling discovery, global search and theme control. Secondary navigation and About/Sources can live in the footer or a compact menu.

The homepage should immediately explain what Crux does and expose global search and an Explore action. Provide coloured examination and counselling discovery cards based on available coverage. Institution discovery should be easy to reach. Avoid giant campus photographs, testimonials, fake trust badges, promotional claims and unverified statistics. Display dataset counts only when derived from real data.

### Explorer layout

On desktop, prefer a data-browser layout with a persistent, collapsible filter sidebar and a wide results area. This is a proposed layout default; keep components adaptable if testing favours a top filter bar.

The results toolbar contains institution/programme search, active-filter summary, result count, column visibility, compatible sorting and share/reset controls. Keep dataset selection easy to access. Group filters by dataset, eligibility and preferences. Support clearing individual filters and resetting all filters. Use searchable selectors for large option sets.

Allow broad browsing without requiring an exam or counselling selection. When a numeric filter is requested, require a compatible ranking system. When an upstream selection changes, preserve compatible filters and clear incompatible ones explicitly. Do not silently apply hidden stale filters. Derive available options from matching data and metadata; distinguish unavailable options from unselected ones.

Use a compact table with clear headers, right-aligned numeric columns and readable institution/programme links. Show examination, counselling, year, round, ranking system and seat-pool context when needed to disambiguate results. If a context column is hidden, keep essential context accessible in the row details or surrounding dataset summary. Use server-side pagination, deterministic sorting with a tie-breaker and clear page controls. Reset pagination when filters change. Do not load the entire dataset into the browser.

### Institution and programme pages

Show institution identity, location and type, followed by available programmes and cutoff data. Avoid unrelated placement, hostel, review or fee content. Reuse the explorer's filters and table components.

Programme pages should make year-by-year and round-by-round comparisons easy. Use tables as the authoritative presentation and charts as a supplementary view. Label metric, direction, year, round and seat pool. Never interpolate missing values or join incompatible series. Do not assume round numbers mean the same thing across years or counselling processes.

### Search

Group global search results by entity type and label them clearly. Support keyboard navigation, Enter to open, Escape to dismiss and a visible focus state. Offer Ctrl/Cmd+K on desktop and a touch-friendly search entry on mobile. Debounce queries, cancel or ignore stale responses and show meaningful empty states. Search must remain usable without the shortcut.

### Mobile

Treat mobile as a first-class layout, not a scaled-down desktop page. Keep the main dataset controls and search visible. Put advanced filters and column settings in accessible sheets or drawers with clear apply/reset actions. Show active filter counts and preserve scroll position where practical.

Use compact stacked results or a horizontally scrollable table with clear overflow affordances; retain all essential admission context. Avoid forcing ten columns into a narrow viewport. Ensure touch targets are comfortably sized, long institution names wrap, and sticky controls do not cover content. Keep navigation compact and avoid excessive fixed bars.

### Loading, empty and error states

- Initial loading: use restrained skeletons matching the eventual layout.
- Filter updates: preserve previous results where practical, indicate fetching and avoid presenting stale data as the new result.
- No matches: explain that filters returned no records and offer reset or adjustment.
- Missing coverage: explain that the selected dataset/year/round is not available; do not imply zero admissions.
- Missing cutoff value: show an em dash or explicit unavailable label, never zero.
- Errors: provide a concise message and retry action; do not expose internal database errors.

### Accessibility

Use semantic HTML, real links and buttons, labelled inputs, keyboard-accessible menus and dialogs, visible focus indicators and logical tab order. Manage focus when opening and closing sheets and command palettes. Meet WCAG AA contrast targets, respect reduced-motion preferences and avoid relying on colour alone. Provide accessible table headers and textual equivalents for chart information.

## Technology stack

| Layer | Technology |
| --- | --- |
| Application framework | TanStack Start |
| Language and UI | TypeScript, React |
| Routing | TanStack Router |
| Data fetching | TanStack Query where useful |
| Tables | TanStack Table |
| Styling | Tailwind CSS |
| Components | shadcn/ui, customized for Crux |
| Validation | Zod |
| Database | Aiven PostgreSQL |
| driver | `pg` |
| Database connectivity | Cloudflare Hyperdrive |
| Hosting | Cloudflare Workers |
| Build | Vite and Cloudflare Vite plugin |
| Package manager | bun |
| Optional caching | Cloudflare Cache API / Hyperdrive query caching |
<!-- | Optional source archive | Cloudflare R2 | -->

Use TanStack Start server functions and server routes for the application backend. Do not introduce a separate Hono service unless a concrete requirement justifies it. Keep database access server-only and use Hyperdrive for deployed Worker connections. Do not expose credentials to browser bundles. Keep ingestion tools separate from the web request path; share database/query types where appropriate.

## Engineering guidelines

### Routing and state

Validate URL search parameters with Zod and TanStack Router. Use the URL for dataset, filters, sort and pagination; use local state for transient UI such as open dialogs. Local preferences may hold theme and column visibility. Avoid duplicating filter state in a global store. Use canonical slugs and encode URLs correctly. Shared links must reconstruct the same data selection.

### Data access and performance

Use parameterized queries, server-side filtering and pagination. Whitelist sortable fields and validate all inputs, including dynamic filter keys. Fetch only the fields required for a view. Avoid N+1 queries, unbounded queries and redundant counts. Benchmark representative queries against the existing roughly 260,000 records before introducing additional infrastructure. Use caching only where keys include all relevant query parameters and invalidation is understood. Keep public read credentials least-privileged where possible and separate ingestion/migration privileges.

### Database IDs

Use prefixed random IDs in place of UUIDs. Give each table a stable, distinct prefix followed by an underscore and a fixed-length lowercase hexadecimal suffix, such as `clg_{random_hex}` for institutions and `ctf_{random_hex}` for cutoffs. Choose each table's suffix length based on its expected lifetime row count and the probability of a collision across that many generated IDs. Enforce uniqueness in the database and retry ID generation on an ID collision.

### SEO and rendering

Server-render meaningful public pages, including institution and programme pages. Use descriptive titles, descriptions, canonical URLs and a sitemap for supported public routes. Avoid indexing arbitrary filter permutations or empty datasets. Preserve useful HTML content without requiring client-side JavaScript for the initial page. Do not invent structured data or admission claims.

### Maintainability

Organize code around reusable features: explorer, institutions, programmes, examinations, counselling, search and shared UI. Keep data access and admission-domain logic separate from presentation. Avoid counselling-specific UI forks; use dataset metadata and explicit adapters when needed. Prefer existing dependencies and components over new ones. Follow the repository's established conventions and inspect existing code before changing it.

### Testing and acceptance

Test mixed JoSAA examination data, category versus common ranks, BITSAT score direction, missing values, invalid URL filters, dynamic filter transitions, column visibility, pagination and shareable URLs. Verify responsive layouts and both themes, including keyboard navigation and contrast. Check that historical comparisons never mix incompatible ranking systems or seat pools. Run the repository's configured type checks, lint, tests and build before claiming completion; report anything that could not be run.

## Non-goals

Do not add authentication, student profiles, college reviews, placement databases, counselling services, AI assistants, admission predictors, recommendation engines, news feeds, forums, advertisements or lead-generation flows as part of v1. Do not introduce microservices, external search engines, global state libraries or additional databases without a demonstrated need.

## Instructions for agents

- Treat the latest explicit user requirements as authoritative. This document's proposed route names, entity colour mappings and layout defaults may evolve with approval.
- Make the smallest coherent change that satisfies the task; avoid unrelated refactors and scope creep.
- Preserve official data semantics and source attribution. Never fabricate cutoff records, coverage or statistics.
- Build reusable components and keep the same visual language across pages and themes.
- Do not add a new dependency, service or feature simply because it is convenient; explain material trade-offs first.
- Never commit secrets, connection strings or private source credentials.
- Do not claim that a feature works or that tests passed without verification. Report assumptions, limitations and outstanding work.
- Keep this document aligned with explicitly agreed product decisions when those decisions change.
