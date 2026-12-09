export const programmeCoveragePath = "/_crux/programme-coverage.json";

export interface ProgrammeCoverageEntry {
	counselling: string;
	counsellingName: string;
	exam: string;
	examName: string;
}

export type ProgrammeCoverage = Record<string, ProgrammeCoverageEntry[]>;
