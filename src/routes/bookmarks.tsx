import { createFileRoute, Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { LoadingState } from "../components/LoadingState";
import { NotFoundState } from "../components/NotFoundState";
import {
	BookmarkIcon,
	bookmarkPoolLabel,
} from "../features/bookmarks/BookmarkButton";
import {
	type Bookmark,
	updateBookmark,
	useBookmarks,
} from "../features/bookmarks/bookmarks";
import { CutoffValue } from "../features/explorer/CutoffValue";
import { label } from "../features/explorer/labels";

export const Route = createFileRoute("/bookmarks")({
	head: () => ({
		meta: [
			{ title: "Bookmarks | Crux" },
			{ name: "robots", content: "noindex, follow" },
		],
	}),
	component: Bookmarks,
});

function Bookmarks() {
	const { status, items } = useBookmarks();
	const [removed, setRemoved] = useState<Bookmark>();
	const [message, setMessage] = useState("");
	const [busy, setBusy] = useState(false);
	const heading = useRef<HTMLHeadingElement>(null);
	const groups = new Map<string, Bookmark[]>();
	for (const bookmark of [...items.values()].reverse()) {
		const key = JSON.stringify([
			bookmark.institution_slug,
			bookmark.programme_slug,
		]);
		const group = groups.get(key);
		if (group) group.push(bookmark);
		else groups.set(key, [bookmark]);
	}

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
					? "Bookmark restored."
					: "Bookmark removed."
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
					Saved cutoffs stay in this browser. Clearing Crux’s site data removes
					them.
				</p>
			</header>
			<div className="bookmark-feedback">
				<output>{message}</output>
				{removed && !items.has(removed.cutoff_id) && (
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
					description="Crux couldn’t read saved cutoffs. Check that this browser allows site storage and reload the page."
				/>
			) : groups.size === 0 ? (
				<NotFoundState
					title="No saved cutoffs"
					description="Use the bookmark icon beside a cutoff to add it to your counselling shortlist."
				>
					<Link to="/exams" className="button button-accent">
						Browse exams
					</Link>
				</NotFoundState>
			) : (
				<ul className="bookmark-groups" aria-label="Saved programmes">
					{[...groups].map(([key, bookmarks]) => {
						const [first] = bookmarks;
						return (
							<li className="bookmark-group" key={key}>
								<header>
									<Link
										to="/inst/$institution"
										params={{ institution: first.institution_slug }}
										search={{ exam: first.examination_slug }}
									>
										{first.institution_name}
									</Link>
									<h2>{first.programme_name}</h2>
								</header>
								<ul aria-label={`Saved cutoffs for ${first.programme_name}`}>
									{bookmarks.map((bookmark) => (
										<li className="bookmark-record" key={bookmark.cutoff_id}>
											<div className="bookmark-context">
												<span
													className="entity-tag"
													data-entity={bookmark.examination_slug}
												>
													{bookmark.examination_name}
												</span>
												<p>
													<strong>
														{bookmark.counselling_name}{" "}
														{bookmark.admission_year} · {bookmark.round_label}
													</strong>
													{bookmark.track_key !== "main" &&
														` · ${label(bookmark.track_key)}`}
												</p>
												<p>{bookmarkPoolLabel(bookmark)}</p>
											</div>
											<dl className="bookmark-values">
												{(["closing", "opening"] as const).map((end) => (
													<div key={end}>
														<dt>{end === "closing" ? "Closing" : "Opening"}</dt>
														<dd>
															<CutoffValue
																value={bookmark[`${end}_value`]}
																rankList={bookmark[`${end}_rank_list`]}
																kind={bookmark.cutoff_kind}
																scale={bookmark.max_marks}
															/>
														</dd>
													</div>
												))}
											</dl>
											<button
												className="bookmark-toggle"
												type="button"
												data-saved
												aria-label={`Remove bookmark for ${bookmark.programme_name}, ${bookmark.examination_name}, ${bookmark.counselling_name} ${bookmark.admission_year} ${bookmark.round_label}, ${bookmarkPoolLabel(bookmark)}`}
												title="Remove bookmark"
												aria-disabled={busy || undefined}
												onClick={() => void change(bookmark, false)}
											>
												<BookmarkIcon />
											</button>
											<div className="bookmark-links">
												<Link
													to="/inst/$institution/$programme"
													params={{
														institution: bookmark.institution_slug,
														programme: bookmark.programme_slug,
													}}
													search={{
														exam: bookmark.examination_slug,
														counselling: bookmark.counselling_slug,
														year: bookmark.admission_year,
														round: bookmark.round_id,
													}}
												>
													Programme cutoffs
												</Link>
												<a
													href={bookmark.source_url}
													title={bookmark.source_locator ?? undefined}
												>
													Official source
												</a>
											</div>
										</li>
									))}
								</ul>
							</li>
						);
					})}
				</ul>
			)}
		</main>
	);
}
