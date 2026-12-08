import { useEffect } from "react";
import { trackBrowserEvent } from "./browser-events";

declare const __CRUX_WEB_ANALYTICS_TOKEN__: string;

export function BrowserAnalytics() {
	useEffect(() => {
		function trackSource(event: MouseEvent) {
			if (
				event.defaultPrevented ||
				(event.type === "auxclick" && event.button !== 1)
			)
				return;
			if (
				!(event.target instanceof Element) ||
				!event.target.closest("a[data-official-source]")
			)
				return;
			trackBrowserEvent("source_click");
		}
		document.addEventListener("click", trackSource);
		document.addEventListener("auxclick", trackSource);
		return () => {
			document.removeEventListener("click", trackSource);
			document.removeEventListener("auxclick", trackSource);
		};
	}, []);

	const token = __CRUX_WEB_ANALYTICS_TOKEN__;
	return token ? (
		<script
			defer
			src="https://static.cloudflareinsights.com/beacon.min.js"
			data-cf-beacon={JSON.stringify({ token })}
		/>
	) : null;
}
