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
	rankAverages: CollegeRankAverage[];
}

export interface CollegeCoverage extends CatalogEntry {
	year: number;
}

export interface CollegeRankAverage {
	rankList: string;
	opening: string | null;
	closing: string | null;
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
