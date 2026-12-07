import { cutoffMetricKey } from "../colleges/college-cutoff-metric";
import { quotaAliases } from "../colleges/quota-aliases";
import type {
	CollegeCutoffMetric,
	CollegeCutoffPoint,
	CollegeCutoffTrendPool,
	CollegeSource,
} from "../exams/catalog";
import type { ProgrammeRound } from "./programme-data";

const canonicalQuotas: Readonly<Record<string, string>> = quotaAliases;
const endpoints = ["opening", "closing"] as const;

export function programmeTrends(
	rounds: ProgrammeRound[],
): CollegeCutoffTrendPool[] {
	const pools = new Map<
		string,
		{
			pool: Omit<CollegeCutoffTrendPool, "series">;
			series: Map<
				string,
				CollegeCutoffMetric & {
					gender: string | null;
					points: Map<number, CollegeCutoffPoint>;
				}
			>;
		}
	>();

	for (const { year, cutoffs } of rounds) {
		for (const row of cutoffs) {
			const kind = row.cutoff_kind;
			if (kind !== "rank" && kind !== "score" && kind !== "percentile")
				continue;
			const scale = row.max_marks;
			if (kind === "score" && !scale) continue;
			const pool = {
				category: row.category,
				quota: row.quota && (canonicalQuotas[row.quota] ?? row.quota),
				pwd_status: row.pwd_status,
				seat_pool_attributes: row.seat_pool_attributes,
			};
			const poolKey = JSON.stringify(pool);
			for (const endpoint of endpoints) {
				const value = row[`${endpoint}_value`];
				const rankList = kind === "rank" ? row[`${endpoint}_rank_list`] : null;
				if (value === null || (kind === "rank" && !rankList)) continue;
				const metric: CollegeCutoffMetric = { kind, rankList, scale };
				const gender = row.gender_pool;
				const metricKey = JSON.stringify([gender, cutoffMetricKey(metric)]);
				const group = pools.get(poolKey) ?? { pool, series: new Map() };
				const series = group.series.get(metricKey) ?? {
					...metric,
					gender,
					points: new Map(),
				};
				const point = series.points.get(year) ?? {
					year,
					opening: null,
					closing: null,
				};
				const number = Number(value);
				const previous = point[endpoint];
				const takeMinimum =
					kind === "rank" ? endpoint === "opening" : endpoint === "closing";
				point[endpoint] =
					previous === null
						? number
						: takeMinimum
							? Math.min(previous, number)
							: Math.max(previous, number);
				series.points.set(year, point);
				group.series.set(metricKey, series);
				pools.set(poolKey, group);
			}
		}
	}

	return [...pools.values()].map(({ pool, series }) => ({
		...pool,
		series: [...series.values()]
			.map(({ points, ...metric }) => ({
				...metric,
				points: [...points.values()].sort(
					(left, right) => left.year - right.year,
				),
			}))
			.sort((left, right) => right.points.length - left.points.length),
	}));
}

export function programmeSources(rounds: ProgrammeRound[]): CollegeSource[] {
	const sources: CollegeSource[] = [];
	for (const { year, counselling, cutoffs } of rounds) {
		for (const url of new Set(cutoffs.map(({ source }) => source))) {
			sources.push({ counselling: counselling.name, url, years: [year] });
		}
	}
	return sources;
}
