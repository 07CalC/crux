import { useState } from "react";
import type {
	CatalogCollege,
	CollegeRankPoint,
	CollegeRankTrendPool,
} from "../exams/catalog";
import { label } from "../explorer/labels";
import { seatPoolLabel } from "./college-seat-pool";

const numberFormat = new Intl.NumberFormat("en-IN", {
	maximumFractionDigits: 20,
});
const defaultGender = "gender-neutral";
const isOpen = (pool: CollegeRankTrendPool) =>
	pool.category === "open" && pool.pwd_status === "non-pwd";
const hasDefaultGender = (pool: CollegeRankTrendPool) =>
	pool.series.some(({ gender }) => gender === defaultGender);
const poolKey = (pool: CollegeRankTrendPool) =>
	JSON.stringify([
		pool.category,
		pool.quota,
		pool.pwd_status,
		pool.seat_pool_attributes,
	]);

function defaultPool(pools: CollegeRankTrendPool[]) {
	return (
		pools.find(
			(pool) => isOpen(pool) && pool.quota === "ai" && hasDefaultGender(pool),
		) ??
		pools.find((pool) => isOpen(pool) && hasDefaultGender(pool)) ??
		pools.find(isOpen) ??
		pools[0]
	);
}

export function CollegeRankTrends({ college }: { college: CatalogCollege }) {
	const pools = college.rankTrends ?? [];
	const [selectedPool, setSelectedPool] = useState<string>();
	const [selectedGender, setSelectedGender] = useState(defaultGender);
	const [selectedRankList, setSelectedRankList] = useState("crl");
	const pool =
		pools.find((item) => poolKey(item) === selectedPool) ?? defaultPool(pools);
	const genders = [...new Set(pool?.series.map(({ gender }) => gender ?? ""))];
	const gender = [selectedGender, defaultGender, ...genders].find((item) =>
		genders.includes(item),
	);
	const rankLists =
		pool?.series.filter((item) => (item.gender ?? "") === gender) ?? [];
	const series =
		rankLists.find(({ rankList }) => rankList === selectedRankList) ??
		rankLists[0];

	if (!pool || !series) {
		return (
			<section
				className="college-rank-trends"
				aria-labelledby="rank-trends-heading"
			>
				<h2 id="rank-trends-heading">Yearly rank trends</h2>
				<p>No comparable rank history is available for this exam.</p>
			</section>
		);
	}

	const available = new Map(series.points.map((point) => [point.year, point]));
	const years = college.coverage
		.map(({ year }) => year)
		.concat(series.points.map(({ year }) => year));
	const firstYear = Math.min(...years);
	const lastYear = Math.max(...years);
	const points = Array.from(
		{ length: lastYear - firstYear + 1 },
		(_, index) => {
			const year = firstYear + index;
			return available.get(year) ?? { year, opening: null, closing: null };
		},
	);
	const rankListName = label(series.rankList);

	return (
		<section
			className="college-rank-trends"
			aria-labelledby="rank-trends-heading"
		>
			<h2 id="rank-trends-heading">Yearly rank trends</h2>
			<p>
				Smallest opening and largest closing rank across all programmes,
				counsellings and rounds. Lower ranks are better.
			</p>
			<div className="college-rank-trend-controls">
				<label className="filter-field">
					<span>Seat pool</span>
					<select
						value={poolKey(pool)}
						onChange={(event) => setSelectedPool(event.currentTarget.value)}
					>
						{pools.map((item) => (
							<option key={poolKey(item)} value={poolKey(item)}>
								{seatPoolLabel(item)}
								{item.quota && ` · ${label(item.quota)}`}
							</option>
						))}
					</select>
				</label>
				<label className="filter-field">
					<span>Gender</span>
					<select
						value={gender}
						onChange={(event) => setSelectedGender(event.currentTarget.value)}
					>
						{genders.map((item) => (
							<option key={item} value={item}>
								{item ? label(item) : "Not specified"}
							</option>
						))}
					</select>
				</label>
				{rankLists.length > 1 && (
					<label className="filter-field">
						<span>Rank list</span>
						<select
							value={series.rankList}
							onChange={(event) =>
								setSelectedRankList(event.currentTarget.value)
							}
						>
							{rankLists.map(({ rankList }) => (
								<option key={rankList} value={rankList}>
									{label(rankList)}
								</option>
							))}
						</select>
					</label>
				)}
			</div>
			<RankPlot points={points} rankListName={rankListName} />
			<details className="college-rank-trend-values">
				<summary>View yearly rank values</summary>
				<table>
					<caption className="sr-only">
						{rankListName} yearly opening and closing ranks
					</caption>
					<thead>
						<tr>
							<th scope="col">Year</th>
							<th scope="col">Opening</th>
							<th scope="col">Closing</th>
						</tr>
					</thead>
					<tbody>
						{points.map(({ year, opening, closing }) => (
							<tr key={year}>
								<th scope="row">{year}</th>
								<td>{opening === null ? "—" : numberFormat.format(opening)}</td>
								<td>{closing === null ? "—" : numberFormat.format(closing)}</td>
							</tr>
						))}
					</tbody>
				</table>
			</details>
		</section>
	);
}

const endpoints = [
	{ key: "opening", name: "Opening rank" },
	{ key: "closing", name: "Closing rank" },
] as const;

function RankPlot({
	points,
	rankListName,
}: {
	points: CollegeRankPoint[];
	rankListName: string;
}) {
	const [activeYear, setActiveYear] = useState<number>();
	const active = points.find(({ year }) => year === activeYear);
	const ranks = points.flatMap(({ opening, closing }) =>
		[opening, closing].filter((rank) => rank !== null),
	);
	const lowest = Math.min(...ranks);
	const highest = Math.max(...ranks);
	const targetStep = Math.max(1, (highest - lowest) / 4);
	const magnitude = 10 ** Math.floor(Math.log10(targetStep));
	const factor =
		[1, 2, 5, 10].find((value) => value * magnitude >= targetStep) ?? 10;
	const step = factor * magnitude;
	const min = Math.max(
		0,
		Math.floor(lowest / step) * step - (lowest === highest ? step : 0),
	);
	const max = Math.max(min + step, Math.ceil(highest / step) * step);
	const ticks = Array.from(
		{ length: (max - min) / step + 1 },
		(_, index) => min + step * index,
	);
	const x = (index: number) => ((index + 0.5) / points.length) * 100;
	const y = (rank: number) => ((rank - min) / (max - min)) * 100;

	return (
		<figure className="college-rank-trend-figure">
			<figcaption>
				{endpoints.map(({ key, name }) => (
					<span key={key} className={`rank-trend-${key}`}>
						<i aria-hidden="true" />
						{name}
					</span>
				))}
			</figcaption>
			<p className="college-rank-trend-readout">
				{active ? (
					<>
						<strong>{active.year}</strong>
						{endpoints.map(({ key, name }) => (
							<span key={key}>
								{name} <strong>{formatRank(active[key])}</strong>
							</span>
						))}
					</>
				) : (
					"Hover, focus or tap a year for exact ranks."
				)}
			</p>
			<div className="college-rank-trend-plot">
				<div className="college-rank-trend-axis-title">{rankListName} rank</div>
				<div className="college-rank-trend-y-axis" aria-hidden="true">
					{ticks.map((tick) => (
						<span key={tick} style={{ top: `${y(tick)}%` }}>
							{numberFormat.format(tick)}
						</span>
					))}
				</div>
				<div className="college-rank-trend-area">
					<svg
						viewBox="0 0 100 100"
						preserveAspectRatio="none"
						aria-hidden="true"
					>
						{ticks.map((tick) => (
							<line
								key={tick}
								className="rank-trend-grid"
								x1={0}
								x2={100}
								y1={y(tick)}
								y2={y(tick)}
								vectorEffect="non-scaling-stroke"
							/>
						))}
						{endpoints.map(({ key }) => (
							<g key={key} className={`rank-trend-${key}`}>
								{points.map((point, index) => {
									const previous = points[index - 1]?.[key];
									const rank = point[key];
									if (previous == null || rank === null) return null;
									return (
										<line
											key={point.year}
											x1={x(index - 1)}
											y1={y(previous)}
											x2={x(index)}
											y2={y(rank)}
											vectorEffect="non-scaling-stroke"
										/>
									);
								})}
							</g>
						))}
					</svg>
					{endpoints.map(({ key }) =>
						points.map((point, index) => {
							const rank = point[key];
							if (rank === null) return null;
							return (
								<span
									key={`${point.year}/${key}`}
									aria-hidden="true"
									className={`rank-trend-marker rank-trend-${key}`}
									style={{ left: `${x(index)}%`, top: `${y(rank)}%` }}
								/>
							);
						}),
					)}
					<div
						className="college-rank-trend-years"
						data-dense={points.length > 7 || undefined}
						style={{
							gridTemplateColumns: `repeat(${points.length}, minmax(0, 1fr))`,
						}}
					>
						{points.map(({ year, opening, closing }) => (
							<button
								key={year}
								type="button"
								aria-label={`${year}, opening rank ${formatRank(opening)}, closing rank ${formatRank(closing)}`}
								data-active={activeYear === year || undefined}
								onPointerEnter={() => setActiveYear(year)}
								onFocus={() => setActiveYear(year)}
								onClick={() => setActiveYear(year)}
							>
								<span aria-hidden="true">{year}</span>
							</button>
						))}
					</div>
				</div>
				<p className="college-rank-trend-x-axis">Admission year</p>
			</div>
		</figure>
	);
}

function formatRank(rank: number | null) {
	return rank === null ? "Unavailable" : numberFormat.format(rank);
}
