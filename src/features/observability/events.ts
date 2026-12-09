export const analyticsRoutes = [
	"home",
	"exams",
	"exam",
	"cutoffs",
	"institutions",
	"institution",
	"programme",
	"counsellings",
	"counselling",
	"checker",
	"college_checker",
	"sources",
	"about",
	"privacy",
	"server_function",
	"other",
] as const;

export type AnalyticsRoute = (typeof analyticsRoutes)[number];

export function analyticsRoute(pathname: string): AnalyticsRoute {
	const parts = pathname.split("/").filter(Boolean);
	switch (parts[0]) {
		case undefined:
			return "home";
		case "_serverFn":
			return "server_function";
		case "exams":
			return parts[2] === "cutoffs" ? "cutoffs" : parts[1] ? "exam" : "exams";
		case "inst":
			return parts[2] ? "programme" : parts[1] ? "institution" : "institutions";
		case "cnsls":
			return parts[1] ? "counselling" : "counsellings";
		case "cigtc":
		case "cutoff-check":
			return parts[1] ? "college_checker" : "checker";
		case "sources":
		case "about":
		case "privacy":
			return parts[0];
		default:
			return "other";
	}
}

export const browserEvents = [
	"source_click",
	"cutoff_search",
	"checker_submit",
] as const;
export type BrowserEvent = (typeof browserEvents)[number];

export const browserEventPath = "/_crux/events";
export const publishEventPath = "/_crux/publish";
export const coveragePath = "/_crux/data-coverage.json";

export interface PublishedCoverage {
	builtAt: string;
	datasets: {
		exam: string;
		counselling: string;
		latestYear: number;
		rows: number;
	}[];
}
