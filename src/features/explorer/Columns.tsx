import { useEffect, useState } from "react";

const optionalColumns = {
	dataset: "Dataset",
	seat: "Seat pool",
	opening: "Opening cutoff",
	source: "Official source",
} as const;

type OptionalColumn = keyof typeof optionalColumns;
type Preferences = Partial<Record<OptionalColumn | "fullTable", boolean>>;
const preferenceKey = "cutoff-table-columns";

export function useCutoffColumns() {
	const [preferences, setPreferences] = useState<Preferences>({});

	useEffect(() => {
		try {
			const saved = JSON.parse(localStorage.getItem(preferenceKey) ?? "{}");
			const entries = [...Object.keys(optionalColumns), "fullTable"].flatMap(
				(key) => (typeof saved?.[key] === "boolean" ? [[key, saved[key]]] : []),
			);
			setPreferences(Object.fromEntries(entries));
		} catch {
			// The defaults work when local storage is unavailable.
		}
	}, []);

	function update(next: Preferences) {
		setPreferences(next);
		try {
			localStorage.setItem(preferenceKey, JSON.stringify(next));
		} catch {
			// Preferences remain available for the current page.
		}
	}

	const { fullTable, ...columnVisibility } = preferences;
	return {
		columnVisibility,
		fullTable: fullTable === true,
		settings: (
			<div className="column-settings">
				<p>Choose columns for the full table.</p>
				{Object.entries(optionalColumns).map(([key, label]) => (
					<label key={key}>
						<input
							type="checkbox"
							checked={preferences[key as OptionalColumn] !== false}
							onChange={(event) =>
								update({ ...preferences, [key]: event.target.checked })
							}
						/>
						{label}
					</label>
				))}
				<label className="mobile-full-table-option">
					<input
						type="checkbox"
						checked={fullTable === true}
						onChange={(event) =>
							update({ ...preferences, fullTable: event.target.checked })
						}
					/>
					Use full table on small screens
				</label>
				<button type="button" className="button" onClick={() => update({})}>
					Reset columns
				</button>
			</div>
		),
	};
}
