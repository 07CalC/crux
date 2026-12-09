import { useSyncExternalStore } from "react";
import { z } from "zod";

const key = "crux:bookmarks:v1";
const changed = "crux:bookmarks:change";
const nullable = z.string().nullable();
const bookmarkSchema = z.object({
	cutoff_id: z.string(),
	institution_slug: z.string(),
	institution_name: z.string(),
	programme_slug: z.string(),
	programme_name: z.string(),
	examination_slug: z.string(),
	examination_name: z.string(),
	counselling_slug: z.string(),
	counselling_name: z.string(),
	admission_year: z.number().int(),
	round_id: z.string(),
	round_label: z.string(),
	track_key: z.string(),
	category: nullable,
	quota: nullable,
	gender_pool: nullable,
	pwd_status: nullable,
	seat_pool_attributes: z.string().refine((text) => {
		try {
			return z.record(z.string(), z.unknown()).safeParse(JSON.parse(text))
				.success;
		} catch {
			return false;
		}
	}),
	opening_value: nullable,
	closing_value: nullable,
	opening_rank_list: nullable,
	closing_rank_list: nullable,
	cutoff_kind: nullable,
	max_marks: nullable,
	source_url: z.url({ protocol: /^https?$/ }),
	source_locator: nullable,
});

export type Bookmark = z.infer<typeof bookmarkSchema>;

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
					items: new Map(parsed.data.map((item) => [item.cutoff_id, item])),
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
		if (current.items.has(bookmark.cutoff_id) === save) return true;

		const next = new Map(current.items);
		if (save) next.set(bookmark.cutoff_id, bookmarkSchema.parse(bookmark));
		else next.delete(bookmark.cutoff_id);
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
