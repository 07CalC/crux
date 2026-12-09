import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { LoadingState } from "../components/LoadingState";
import { NotFoundState } from "../components/NotFoundState";
import { BookmarkIcon } from "../features/bookmarks/BookmarkButton";
import {
	type Bookmark,
	bookmarkKey,
	updateBookmark,
	useBookmarks,
} from "../features/bookmarks/bookmarks";
import {
	type ProgrammeCoverage,
	type ProgrammeCoverageEntry,
	programmeCoveragePath,
} from "../features/bookmarks/programme-coverage";
import { pageHead } from "../seo";

export const Route = createFileRoute("/bookmarks")({
	head: () =>
		pageHead({
			path: "/bookmarks",
			title: "Bookmarks",
			description:
				"Open your saved college programmes and find their published cutoff history.",
			noIndex: true,
		}),
	component: Bookmarks,
});

function Bookmarks() {
	const { status, items } = useBookmarks();
	const [removed, setRemoved] = useState<Bookmark>();
	const [message, setMessage] = useState("");
	const [busy, setBusy] = useState(false);
	const [coverage, setCoverage] = useState<ProgrammeCoverage | null>();
	const heading = useRef<HTMLHeadingElement>(null);
	const hasBookmarks = items.size > 0;

	useEffect(() => {
		if (!hasBookmarks || coverage !== undefined) return;
		const request = new AbortController();
		void (async () => {
			try {
				const response = await fetch(programmeCoveragePath, {
					signal: request.signal,
				});
				if (!response.ok) throw new Error("Programme coverage unavailable");
				const catalogue: ProgrammeCoverage = await response.json();
				if (!request.signal.aborted) setCoverage(catalogue);
			} catch {
				if (!request.signal.aborted) setCoverage(null);
			}
		})();
		return () => request.abort();
	}, [hasBookmarks, coverage]);

	async function change(bookmark: Bookmark, save: boolean) {
		if (busy) return;
		setBusy(true);
		setMessage("");
		const updated = await updateBookmark(bookmark, save);
		setBusy(false);
		if (updated) {
			heading.current?.focus();
			setRemoved(save ? undefined : bookmark);
		}
		setMessage(
			updated
				? save
					? "Programme restored."
					: "Programme removed."
				: "Bookmark couldn’t be updated. Check browser storage and try again.",
		);
	}

	return (
		<main className="page-wrap catalog-page bookmarks-page">
			<header>
				<h1 ref={heading} tabIndex={-1}>
					Bookmarks
				</h1>
				<p>
					Your counselling shortlist stays in this browser. Clearing Crux’s site
					data removes it.
				</p>
			</header>
			<div className="bookmark-feedback">
				<output>{message}</output>
				{removed &&
					!items.has(
						bookmarkKey(removed.institution_slug, removed.programme_slug),
					) && (
						<button
							type="button"
							className="button"
							aria-disabled={busy || undefined}
							onClick={() => void change(removed, true)}
						>
							Undo removal
						</button>
					)}
			</div>
			{status === "loading" ? (
				<LoadingState message="Loading bookmarks…" />
			) : status === "unavailable" ? (
				<NotFoundState
					title="Bookmarks unavailable"
					description="Crux couldn’t read saved programmes. Check that this browser allows site storage and reload the page."
				/>
			) : !hasBookmarks ? (
				<NotFoundState
					title="No saved programmes"
					description="Use the bookmark icon beside a programme to add it to your counselling shortlist."
				>
					<Link to="/exams" className="button button-accent">
						Browse exams
					</Link>
				</NotFoundState>
			) : (
				<>
					{coverage === undefined && (
						<LoadingState message="Loading counselling coverage…" />
					)}
					{coverage === null && (
						<div className="bookmark-feedback" role="alert">
							<p>Counselling coverage couldn’t be loaded.</p>
							<button
								type="button"
								className="button"
								onClick={() => {
									setCoverage(undefined);
								}}
							>
								Try again
							</button>
						</div>
					)}
					<ul className="bookmark-groups" aria-label="Saved programmes">
						{[...items.entries()].reverse().map(([id, bookmark]) => (
							<li className="bookmark-group" key={id}>
								<header>
									<div>
										<Link
											className="bookmark-institution"
											to="/inst/$institution"
											params={{ institution: bookmark.institution_slug }}
										>
											{bookmark.institution_name}
										</Link>
										<h2>
											<Link
												to="/inst/$institution/$programme"
												params={{
													institution: bookmark.institution_slug,
													programme: bookmark.programme_slug,
												}}
											>
												{bookmark.programme_name}
											</Link>
										</h2>
									</div>
									<button
										className="bookmark-toggle"
										type="button"
										data-saved
										aria-label={`Remove ${bookmark.programme_name} at ${bookmark.institution_name} from bookmarks`}
										title="Remove bookmark"
										aria-disabled={busy || undefined}
										onClick={() => void change(bookmark, false)}
									>
										<BookmarkIcon />
									</button>
								</header>
								{coverage && (
									<CounsellingLinks
										bookmark={bookmark}
										entries={coverage[id] ?? []}
									/>
								)}
							</li>
						))}
					</ul>
				</>
			)}
		</main>
	);
}

function CounsellingLinks({
	bookmark,
	entries,
}: {
	bookmark: Bookmark;
	entries: ProgrammeCoverageEntry[];
}) {
	const counsellings = new Map<string, ProgrammeCoverageEntry[]>();
	for (const entry of entries) {
		const group = counsellings.get(entry.counselling);
		if (group) group.push(entry);
		else counsellings.set(entry.counselling, [entry]);
	}
	if (!entries.length)
		return (
			<p className="bookmark-coverage">
				Published counselling coverage unavailable.
			</p>
		);

	return (
		<div className="bookmark-coverage">
			<p>Published through</p>
			<ul>
				{[...counsellings].map(([slug, exams]) => (
					<li key={slug}>
						{exams.length > 1 && <span>{exams[0].counsellingName}</span>}
						{exams.map((exam) => (
							<Link
								key={exam.exam}
								to="/inst/$institution/$programme"
								params={{
									institution: bookmark.institution_slug,
									programme: bookmark.programme_slug,
								}}
								search={{ counselling: slug, exam: exam.exam }}
								aria-label={`${exam.counsellingName} · ${exam.examName} cutoffs for ${bookmark.programme_name}`}
							>
								{exams.length > 1 ? exam.examName : exam.counsellingName}
							</Link>
						))}
					</li>
				))}
			</ul>
		</div>
	);
}
