import { analyticsRoute, type BrowserEvent, browserEventPath } from "./events";

export function trackBrowserEvent(event: BrowserEvent) {
	void fetch(browserEventPath, {
		method: "POST",
		body: `${event}:${analyticsRoute(window.location.pathname)}`,
		keepalive: true,
		referrerPolicy: "no-referrer",
	}).catch(() => {});
}
