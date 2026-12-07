import type { CollegeCutoffMetric } from "../exams/catalog";
import { label } from "../explorer/labels";

export const cutoffNumber = new Intl.NumberFormat("en-IN", {
	maximumFractionDigits: 20,
});

export function cutoffMetricKey({
	kind,
	rankList,
	scale,
}: CollegeCutoffMetric) {
	return JSON.stringify([kind, rankList, scale]);
}

export function cutoffMetricLabel({
	kind,
	rankList,
	scale,
}: CollegeCutoffMetric) {
	if (kind === "rank" && rankList) return label(rankList);
	if (kind === "score" && scale) return `Score out of ${scale}`;
	return label(kind);
}
