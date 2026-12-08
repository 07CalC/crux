import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { devtools } from "@tanstack/devtools-vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import { buildExamCatalog } from "./scripts/build-exam-catalog";

const config = defineConfig(async ({ command, mode, isPreview }) => {
	const databaseUrl =
		process.env.DATABASE_URL ??
		loadEnv(mode, process.cwd(), "DATABASE_URL").DATABASE_URL;
	const analyticsToken =
		process.env.VITE_CLOUDFLARE_WEB_ANALYTICS_TOKEN ??
		loadEnv(mode, process.cwd(), "VITE_CLOUDFLARE_WEB_ANALYTICS_TOKEN")
			.VITE_CLOUDFLARE_WEB_ANALYTICS_TOKEN;
	const building = command === "build" && !isPreview;
	if (building && !databaseUrl) {
		throw new Error(
			"Set DATABASE_URL to the imported cutoff database before building Crux.",
		);
	}
	if (building && databaseUrl) {
		process.env.CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE ??=
			databaseUrl;
	}
	const pages =
		building && databaseUrl ? await buildExamCatalog(databaseUrl) : [];

	return {
		define: {
			__CRUX_WEB_ANALYTICS_TOKEN__: JSON.stringify(
				building ? (analyticsToken ?? "") : "",
			),
		},
		resolve: { tsconfigPaths: true },
		plugins: [
			devtools(),
			cloudflare({ viteEnvironment: { name: "ssr" } }),
			tailwindcss(),
			tanstackStart({
				pages,
				prerender: {
					enabled: building,
					crawlLinks: false,
					autoStaticPathsDiscovery: false,
					failOnError: true,
					concurrency: 8,
				},
			}),
			viteReact(),
		],
	};
});

export default config;
