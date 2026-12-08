import { type ReactNode, useEffect, useRef, useState } from "react";
import type { ExplorerData } from "./explorer.server";
import { label } from "./labels";
import { type ExplorerSearch, explorerSearch } from "./search";

type Option = { value: string; name: string };

function options(values: string[]) {
	return values.map((value) => ({ value, name: label(value) }));
}

interface SelectProps {
	name: keyof ExplorerSearch;
	title: string;
	any: string;
	choices: Option[];
	value?: string | number;
	onChange?: (value: string) => void;
}

function FilterSelect({
	name,
	title,
	any,
	choices,
	value,
	onChange,
}: SelectProps) {
	const selected = value == null ? "" : String(value);
	if (choices.length === 0 && !selected) return null;

	return (
		<label className="filter-field">
			<span>{title}</span>
			<select
				name={name}
				{...(onChange
					? {
							value: selected,
							onChange: (event) => onChange(event.currentTarget.value),
						}
					: { defaultValue: selected })}
			>
				<option value="">{any}</option>
				{selected && !choices.some((choice) => choice.value === selected) && (
					<option value={selected}>{label(selected)} (unavailable)</option>
				)}
				{choices.map((choice) => (
					<option key={choice.value} value={choice.value}>
						{choice.name}
					</option>
				))}
			</select>
		</label>
	);
}

export function Filters({
	data,
	action,
	search,
	onApply,
	activeCount,
	columnSettings,
}: {
	data: ExplorerData;
	action: string;
	search: ExplorerSearch;
	onApply: (search: ExplorerSearch) => void;
	activeCount: number;
	columnSettings: ReactNode;
}) {
	const [dataset, setDataset] = useState(search);
	const [notice, setNotice] = useState("");
	const [mobile, setMobile] = useState(false);
	const sheet = useRef<HTMLDialogElement>(null);
	const trigger = useRef<HTMLButtonElement>(null);
	useEffect(() => {
		const breakpoint = window.matchMedia("(max-width: 54rem)");
		const sync = () => {
			if (!breakpoint.matches) sheet.current?.close();
			setMobile(breakpoint.matches);
		};
		sync();
		breakpoint.addEventListener("change", sync);
		return () => breakpoint.removeEventListener("change", sync);
	}, []);
	const [draftKey, setDraftKey] = useState(0);
	useEffect(() => {
		setDataset(search);
		setNotice("");
		setDraftKey((value) => value + 1);
	}, [search]);
	const { coverage, filters } = data;
	const counselling = new Map(
		coverage.map((entry) => [entry.counselling, entry.counselling_name]),
	);
	const scope = coverage.filter(
		(entry) =>
			!dataset.counselling || entry.counselling === dataset.counselling,
	);
	const years = [...new Set(scope.map((entry) => entry.year))];
	const rounds = new Map(
		scope
			.filter((entry) => !dataset.year || dataset.year === entry.year)
			.map((entry) => [entry.round, entry.round_name]),
	);
	const named = (entries: Map<string, string>) =>
		[...entries].map(([value, name]) => ({ value, name }));

	function changeDataset(patch: Partial<ExplorerSearch>) {
		const next = { ...dataset, ...patch };
		const cleared: string[] = [];
		const forCounselling = coverage.filter(
			(entry) => !next.counselling || entry.counselling === next.counselling,
		);
		if (
			next.year &&
			!forCounselling.some((entry) => next.year === entry.year)
		) {
			next.year = undefined;
			cleared.push("year");
		}
		if (
			next.round &&
			!forCounselling.some(
				(entry) =>
					next.round === entry.round &&
					(!next.year || next.year === entry.year),
			)
		) {
			next.round = undefined;
			cleared.push("round");
		}
		setDataset(next);
		setNotice(
			cleared.length
				? `Cleared unavailable filters: ${cleared.join(", ")}.`
				: "",
		);
	}

	const advanced = (
		<>
			<fieldset>
				<legend>Institution</legend>
				<FilterSelect
					name="type"
					title="Institution type"
					any="All types"
					choices={options(filters.types)}
					value={search.type}
				/>
			</fieldset>
			{(filters.categories.length > 0 ||
				filters.quotas.length > 0 ||
				filters.genders.length > 0 ||
				filters.pwd.length > 0 ||
				search.category ||
				search.quota ||
				search.gender ||
				search.pwd) && (
				<details className="seat-filters">
					<summary>Seat pool</summary>
					<div className="filter-grid">
						<FilterSelect
							name="category"
							title="Seat category"
							any="All categories"
							choices={options(filters.categories)}
							value={search.category}
						/>
						<FilterSelect
							name="quota"
							title="Quota"
							any="All quotas"
							choices={options(filters.quotas)}
							value={search.quota}
						/>
						<FilterSelect
							name="gender"
							title="Gender pool"
							any="All gender pools"
							choices={options(filters.genders)}
							value={search.gender}
						/>
						<FilterSelect
							name="pwd"
							title="PwD status"
							any="All PwD statuses"
							choices={options(filters.pwd)}
							value={search.pwd}
						/>
					</div>
				</details>
			)}
		</>
	);

	return (
		<aside className="filters-panel" aria-label="Cutoff filters">
			<form
				method="get"
				action={action}
				onSubmit={(event) => {
					event.preventDefault();
					const form = new FormData(event.currentTarget);
					onApply(
						explorerSearch.parse({
							...Object.fromEntries(form),
							q: form.getAll("q"),
						}),
					);
					sheet.current?.close();
				}}
			>
				<div className="filter-heading">
					<h2>Filters</h2>
				</div>
				<section
					className="filter-body"
					aria-label="Filter options"
					// biome-ignore lint/a11y/noNoninteractiveTabindex: The overflow region needs keyboard scrolling.
					tabIndex={0}
				>
					{search.q?.map((term) => (
						<input key={term} type="hidden" name="q" value={term} />
					))}
					{(["institution", "programme"] as const).map(
						(key) =>
							search[key] && (
								<input key={key} type="hidden" name={key} value={search[key]} />
							),
					)}
					<fieldset>
						<legend>Dataset</legend>
						<div className="filter-grid">
							<FilterSelect
								name="counselling"
								title="Counselling"
								any="All counselling"
								choices={named(counselling)}
								value={dataset.counselling}
								onChange={(value) =>
									changeDataset({ counselling: value || undefined })
								}
							/>
							<FilterSelect
								name="year"
								title="Admission year"
								any="All years"
								choices={years.map((year) => ({
									value: String(year),
									name: String(year),
								}))}
								value={dataset.year}
								onChange={(year) =>
									changeDataset({ year: year ? Number(year) : undefined })
								}
							/>
							<FilterSelect
								name="round"
								title="Round"
								any="All rounds"
								choices={named(rounds)}
								value={dataset.round}
								onChange={(round) =>
									changeDataset({ round: round || undefined })
								}
							/>
						</div>
						{notice && <output className="field-note">{notice}</output>}
					</fieldset>
					{mobile ? (
						<dialog
							ref={sheet}
							id="cutoff-filter-sheet"
							className="cutoff-filter-sheet"
							aria-labelledby="cutoff-filter-sheet-title"
							onClose={() => {
								trigger.current?.focus({ preventScroll: true });
								setDraftKey((value) => value + 1);
							}}
						>
							<div className="filter-sheet-heading">
								<h2 id="cutoff-filter-sheet-title">Filters and display</h2>
								<button
									className="button"
									type="button"
									onClick={() => sheet.current?.close()}
								>
									Close
								</button>
							</div>
							<div className="filter-sheet-body">
								<div key={draftKey}>{advanced}</div>
								<details className="filter-sheet-columns">
									<summary>Columns</summary>
									{columnSettings}
								</details>
							</div>
							<div className="filter-actions">
								<button className="button button-accent" type="submit">
									Apply
								</button>
								<button
									className="button"
									type="button"
									onClick={() => {
										const cleared = explorerSearch.parse({});
										sheet.current?.close();
										setDataset(cleared);
										setNotice("");
										onApply(cleared);
									}}
								>
									Reset all filters
								</button>
							</div>
						</dialog>
					) : (
						<div className="desktop-advanced-filters" key={draftKey}>
							{advanced}
						</div>
					)}
				</section>
				<div className="filter-actions inline-filter-actions">
					<button className="button button-accent" type="submit">
						Apply filters
					</button>
					<button
						className="button mobile-filter-trigger"
						type="button"
						ref={trigger}
						aria-haspopup="dialog"
						aria-controls="cutoff-filter-sheet"
						onClick={() => sheet.current?.showModal()}
					>
						Filters ({activeCount})
					</button>
				</div>
			</form>
		</aside>
	);
}
