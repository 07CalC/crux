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
	closingRanksByQuota?: CollegeClosingRanks[];
	rankTrends?: CollegeRankTrendPool[];
}

export interface CollegeCoverage extends CatalogEntry {
	year: number;
}

export interface CollegeSource {
	counselling: string;
	url: string;
	years: number[];
}

export interface CollegeClosingRankExtremes {
	rankList: string;
	lowest: string;
	highest: string;
}

export interface CollegeClosingRanks {
	quota: string | null;
	ranks: CollegeClosingRankExtremes[];
}

export interface CollegeRankTrendPool {
	category: string | null;
	quota: string | null;
	pwd_status: string | null;
	seat_pool_attributes: string;
	series: CollegeRankSeries[];
}

export interface CollegeRankSeries {
	gender: string | null;
	rankList: string;
	points: CollegeRankPoint[];
}

export interface CollegeRankPoint {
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

export interface CatalogExam extends CatalogEntry {
	colleges: CatalogCollege[];
	counsellings: CatalogCounselling[];
}
