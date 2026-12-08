export interface CatalogEntry {
	slug: string;
	name: string;
}

export interface CatalogCollege extends CatalogEntry {
	type: string | null;
	city: string | null;
	region: string | null;
	programmes: CatalogEntry[];
	coverage: CollegeCoverage[];
	sources?: CollegeSource[];
	closingCutoffsByQuota?: CollegeClosingCutoffs[];
	cutoffTrends?: CollegeCutoffTrendPool[];
}

export interface CollegeCoverage extends CatalogEntry {
	year: number;
}

export interface CollegeSource {
	counselling: string;
	url: string;
	years: number[];
}

export interface CollegeCutoffMetric {
	kind: "rank" | "score" | "percentile";
	rankList: string | null;
	scale: string | null;
}

export interface CollegeClosingExtremes extends CollegeCutoffMetric {
	category: string | null;
	pwd_status: string | null;
	seat_pool_attributes: string;
	lowest: string;
	highest: string;
}

export interface CollegeClosingCutoffs {
	quota: string | null;
	cutoffs: CollegeClosingExtremes[];
}

export interface CollegeCutoffTrendPool {
	category: string | null;
	quota: string | null;
	pwd_status: string | null;
	seat_pool_attributes: string;
	series: CollegeCutoffSeries[];
}

export interface CollegeCutoffSeries extends CollegeCutoffMetric {
	gender: string | null;
	points: CollegeCutoffPoint[];
}

export interface CollegeCutoffPoint {
	year: number;
	opening: number | null;
	closing: number | null;
}

export interface CatalogRound extends CatalogEntry {
	track: string;
}

export interface CatalogYear {
	year: number;
	rounds: CatalogRound[];
}

export interface CatalogCounselling extends CatalogEntry {
	years: CatalogYear[];
}

export interface ExplorerFilterOptions {
	types: string[];
	categories: string[];
	quotas: string[];
	genders: string[];
	pwd: string[];
}

export interface ExplorerDatasetOptions {
	counselling: string | null;
	year: number | null;
	round: string | null;
	filters: ExplorerFilterOptions;
}

export interface CatalogExam extends CatalogEntry {
	colleges: CatalogCollege[];
	counsellings: CatalogCounselling[];
	explorerFilters: ExplorerDatasetOptions[];
	preview?: CatalogCutoffPreview;
}

export interface CatalogCutoffPreview extends CollegeCutoffMetric {
	institution: string;
	institutionName: string;
	counselling: string;
	counsellingName: string;
	year: number;
	round: string;
	roundName: string;
	track: string;
	category: string | null;
	quota: string | null;
	gender: string | null;
	pwd: "pwd" | "non-pwd" | "unknown" | null;
	attributes: string;
	rows: (CatalogEntry & { closing: string; source: string })[];
}

export function formatAdmissionYears(years: number[]) {
	const first = years[0];
	const last = years.at(-1);
	return first !== undefined &&
		last !== undefined &&
		years.length > 1 &&
		last - first + 1 === years.length
		? `${first}–${last}`
		: years.join(", ");
}
