import { useSyncExternalStore } from "react";
import { z } from "zod";

const key = "crux:bookmarks:v2";
const changed = "crux:bookmarks:change";
const bookmarkSchema = z.object({
	institution_slug: z.string(),
	institution_name: z.string(),
	programme_slug: z.string(),
	programme_name: z.string(),
});

export type Bookmark = z.infer<typeof bookmarkSchema>;

export function bookmarkKey(institution: string, programme: string) {
	return `${institution}/${programme}`;
}

type Snapshot = {
	status: "loading" | "ready" | "unavailable";
	items: ReadonlyMap<string, Bookmark>;
};
const empty = new Map<string, Bookmark>();
const loading: Snapshot = { status: "loading", items: empty };
const unavailable: Snapshot = { status: "unavailable", items: empty };
const ready: Snapshot = { status: "ready", items: empty };
let lastRaw: string | null = null;
let lastSnapshot = ready;

function read(): Snapshot {
	try {
		const raw = window.localStorage.getItem(key);
		if (lastRaw === raw) return lastSnapshot;

		let snapshot = unavailable;
		if (raw === null) {
			snapshot = ready;
		} else {
			const parsed = z.array(bookmarkSchema).safeParse(JSON.parse(raw));
			if (parsed.success) {
				snapshot = {
					status: "ready",
					items: new Map(
						parsed.data.map((item) => [
							bookmarkKey(item.institution_slug, item.programme_slug),
							item,
						]),
					),
				};
			}
		}
		lastRaw = raw;
		lastSnapshot = snapshot;
		return snapshot;
	} catch {
		return unavailable;
	}
}

function subscribe(onChange: () => void) {
	function onStorage(event: StorageEvent) {
		if (event.key === key || event.key === null) onChange();
	}
	window.addEventListener("storage", onStorage);
	window.addEventListener(changed, onChange);
	return () => {
		window.removeEventListener("storage", onStorage);
		window.removeEventListener(changed, onChange);
	};
}

export function useBookmarks() {
	return useSyncExternalStore(subscribe, read, () => loading);
}

export async function updateBookmark(bookmark: Bookmark, save: boolean) {
	function write() {
		const current = read();
		if (current.status !== "ready") return false;
		const id = bookmarkKey(bookmark.institution_slug, bookmark.programme_slug);
		if (current.items.has(id) === save) return true;

		const next = new Map(current.items);
		if (save) next.set(id, bookmarkSchema.parse(bookmark));
		else next.delete(id);
		window.localStorage.setItem(key, JSON.stringify([...next.values()]));
		window.dispatchEvent(new Event(changed));
		return true;
	}

	try {
		// Serialize mutations across tabs where Web Locks are available.
		return navigator.locks
			? await navigator.locks.request(key, write)
			: write();
	} catch {
		return false;
	}
}
