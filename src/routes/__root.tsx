import { createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import Footer from "../components/Footer";
import Header from "../components/Header";
import { getSiteNavigation } from "../features/exams/exam-page";
import { BrowserAnalytics } from "../features/observability/BrowserAnalytics";

import { homeDescription, homeTitle, socialMetadata } from "../seo";

import appCss from "../styles.css?url";

const THEME_INIT_SCRIPT = `(function(){try{var stored=window.localStorage.getItem('theme');var mode=(stored==='light'||stored==='dark'||stored==='auto')?stored:'auto';var prefersDark=window.matchMedia('(prefers-color-scheme: dark)').matches;var resolved=mode==='auto'?(prefersDark?'dark':'light'):mode;var root=document.documentElement;root.classList.remove('light','dark');root.classList.add(resolved);if(mode==='auto'){root.removeAttribute('data-theme')}else{root.setAttribute('data-theme',mode)}root.style.colorScheme=resolved;}catch(e){}})();`;

export const Route = createRootRoute({
	loader: () => getSiteNavigation(),
	staleTime: Infinity,
	preloadStaleTime: Infinity,
	head: () => ({
		meta: [
			{
				charSet: "utf-8",
			},
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1",
			},
			{ title: `${homeTitle} | Crux` },
			{ name: "description", content: homeDescription },
			{ name: "robots", content: "noindex, follow" },
			...socialMetadata,
		],
		links: [
			{ rel: "icon", type: "image/svg+xml", href: "/brand/crux-mark.svg" },
			{
				rel: "apple-touch-icon",
				sizes: "180x180",
				href: "/brand/apple-touch-icon.png",
			},
			{
				rel: "stylesheet",
				href: appCss,
			},
		],
	}),
	shellComponent: RootDocument,
});

function RootDocument({ children }: { children: React.ReactNode }) {
	const navigation = Route.useLoaderData();
	return (
		<html lang="en-IN" suppressHydrationWarning>
			<head>
				{/* biome-ignore lint/security/noDangerouslySetInnerHtml: This constant applies the saved theme before paint. */}
				<script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
				<HeadContent />
			</head>
			<body>
				<div className="site-content">
					<Header navigation={navigation} />
					{children}
				</div>
				<Footer />
				<BrowserAnalytics />
				<Scripts />
			</body>
		</html>
	);
}
