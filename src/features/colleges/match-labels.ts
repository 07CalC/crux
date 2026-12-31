import { label } from "../explorer/labels";
import { cutoffMetricLabel } from "./college-cutoff-metric";
import type { MatchOption } from "./college-match";
import { seatPoolLabel } from "./college-seat-pool";

export const matchStrengthLabels = {
	full: "All cutoffs on a pathway",
	partial: "Some cutoffs only",
} as const;

export function matchMetricLabel(option: MatchOption) {
	return option.kind === "rank"
		? `${cutoffMetricLabel(option)} rank`
		: cutoffMetricLabel(option);
}

export function matchResultLabel(option: MatchOption, value: string) {
	return option.kind === "score"
		? `Score ${value} / ${option.scale}`
		: `${matchMetricLabel(option)} ${value}`;
}

export function matchSeatLabel(option: MatchOption) {
	const category = seatPoolLabel({
		category: option.category,
		pwd_status: option.pwd,
		seat_pool_attributes: option.attributes,
	});
	return [
		category === "Cutoffs" ? null : category,
		option.quota && label(option.quota),
		option.gender && label(option.gender),
		option.pwd === "non-pwd" && "Non-PwD",
	]
		.filter(Boolean)
		.join(" · ");
}
