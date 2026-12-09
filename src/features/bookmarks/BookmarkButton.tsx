import { useState } from "react";
import { seatPoolLabel } from "../colleges/college-seat-pool";
import { label } from "../explorer/labels";
import { type Bookmark, updateBookmark, useBookmarks } from "./bookmarks";

export function BookmarkIcon() {
	return (
		<svg
			className="nav-icon bookmark-icon"
			viewBox="0 0 24 24"
			aria-hidden="true"
		>
			<path d="M6 4h12v16l-6-4-6 4z" />
		</svg>
	);
}

export function bookmarkPoolLabel(bookmark: Bookmark) {
	const pool = seatPoolLabel({ ...bookmark, pwd_status: null });
	return (
		[
			pool === "Cutoffs" ? null : pool,
			bookmark.quota && label(bookmark.quota),
			bookmark.gender_pool && label(bookmark.gender_pool),
			bookmark.pwd_status && label(bookmark.pwd_status),
		]
			.filter(Boolean)
			.join(" · ") || "Seat pool unavailable"
	);
}

export function BookmarkButton({ bookmark }: { bookmark: Bookmark }) {
	const { items, status } = useBookmarks();
	const saved = items.has(bookmark.cutoff_id);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState(false);

	return (
		<>
			<button
				className="bookmark-toggle"
				type="button"
				aria-label={`Bookmark cutoff for ${bookmark.programme_name}, ${bookmark.institution_name}, ${bookmark.counselling_name} ${bookmark.admission_year} ${bookmark.round_label}, ${bookmarkPoolLabel(bookmark)}`}
				aria-pressed={saved}
				disabled={status === "loading"}
				aria-disabled={busy || undefined}
				title={saved ? "Remove bookmark" : "Bookmark cutoff"}
				onClick={async () => {
					if (busy) return;
					setBusy(true);
					setError(!(await updateBookmark(bookmark, !saved)));
					setBusy(false);
				}}
			>
				<BookmarkIcon />
			</button>
			{error && (
				<span className="bookmark-error" role="alert">
					Bookmark couldn’t be updated. Check browser storage and try again.
				</span>
			)}
		</>
	);
}
