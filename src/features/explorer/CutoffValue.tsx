import { label } from "./labels";

export function CutoffValue({
	value,
	rankList,
	kind,
	scale,
}: {
	value: string | null;
	rankList: string | null;
	kind: string | null;
	scale: string | null;
}) {
	if (value === null)
		return (
			<>
				<span aria-hidden="true">—</span>
				<span className="sr-only">Unavailable</span>
			</>
		);

	const formatted = /^\d+(?:\.0+)?$/.test(value)
		? BigInt(value.split(".")[0]).toLocaleString("en-IN")
		: value;
	const metric =
		kind === "rank" && rankList
			? label(rankList)
			: kind
				? label(kind)
				: "Unit unavailable";

	return (
		<>
			<strong>{formatted}</strong>
			<span className="cell-note">
				{metric}
				{kind === "score" && scale ? ` / ${scale}` : ""}
			</span>
		</>
	);
}
