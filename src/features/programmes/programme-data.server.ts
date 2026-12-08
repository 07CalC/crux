import "@tanstack/react-start/server-only";
import { env } from "cloudflare:workers";
import { getRequestUrl } from "@tanstack/react-start/server";
import { type ProgrammeRound, programmeAssetPath } from "./programme-data";

export async function readProgrammeData(
	exam: string,
	institution: string,
	programme: string,
): Promise<ProgrammeRound[]> {
	const { ASSETS } = env as typeof env & { ASSETS?: Fetcher };
	const url = new URL(
		programmeAssetPath(exam, institution, programme),
		getRequestUrl(),
	);
	const response = await ASSETS?.fetch(url);
	if (!response?.ok) throw new Error("Programme cutoffs could not be loaded.");
	return response.json();
}
