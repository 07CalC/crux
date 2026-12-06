import { label } from "../explorer/labels";

export function seatPoolLabel(row: {
	category: string | null;
	pwd_status: string | null;
	seat_pool_attributes: string;
}) {
	const category = [
		row.category ? label(row.category) : null,
		row.pwd_status === "pwd" ? "(PwD)" : null,
	]
		.filter(Boolean)
		.join(" ");
	const parts = category ? [category] : [];
	const attributes: Record<string, unknown> = JSON.parse(
		row.seat_pool_attributes,
	);
	for (const [key, value] of Object.entries(attributes)) {
		if (value === null) continue;
		const display =
			typeof value === "string" ? label(value) : JSON.stringify(value);
		parts.push(`${label(key.replaceAll("_", "-"))} ${display}`);
	}
	return parts.join(" · ") || "Cutoffs";
}
