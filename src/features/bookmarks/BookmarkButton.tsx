import { useState } from "react";
import {
	type Bookmark,
	bookmarkKey,
	updateBookmark,
	useBookmarks,
} from "./bookmarks";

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

export function BookmarkButton({
	bookmark,
	showLabel = false,
}: {
	bookmark: Bookmark;
	showLabel?: boolean;
}) {
	const { items, status } = useBookmarks();
	const saved = items.has(
		bookmarkKey(bookmark.institution_slug, bookmark.programme_slug),
	);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState(false);

	return (
		<>
			<button
				className={showLabel ? "button programme-bookmark" : "bookmark-toggle"}
				type="button"
				aria-label={`Bookmark ${bookmark.programme_name} at ${bookmark.institution_name}`}
				aria-pressed={saved}
				disabled={status === "loading"}
				aria-disabled={busy || undefined}
				title={saved ? "Remove bookmark" : "Bookmark programme"}
				onClick={async () => {
					if (busy) return;
					setBusy(true);
					setError(!(await updateBookmark(bookmark, !saved)));
					setBusy(false);
				}}
			>
				<BookmarkIcon />
				{showLabel && <span>{saved ? "Saved" : "Bookmark programme"}</span>}
			</button>
			{error && (
				<span className="bookmark-error" role="alert">
					Bookmark couldn’t be updated. Check browser storage and try again.
				</span>
			)}
		</>
	);
}
