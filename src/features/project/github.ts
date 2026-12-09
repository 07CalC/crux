import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { projectRepository } from "../../site";

const repositoryEndpoint = new URL(
	`/repos${new URL(projectRepository).pathname}`,
	"https://api.github.com",
);
const repository = z.object({ stargazers_count: z.int().nonnegative() });

export const getProjectStars = createServerFn({ method: "GET" }).handler(
	async () => {
		try {
			const response = await fetch(repositoryEndpoint, {
				headers: {
					Accept: "application/vnd.github+json",
					"User-Agent": "Crux",
				},
				signal: AbortSignal.timeout(3000),
				cf: { cacheTtlByStatus: { "200": 900, "400-599": 60 } },
			});
			if (!response.ok) return null;
			const result = repository.safeParse(await response.json());
			return result.success ? result.data.stargazers_count : null;
		} catch {
			return null;
		}
	},
);
