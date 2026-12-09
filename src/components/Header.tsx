import { Link } from "@tanstack/react-router";
import { BookmarkIcon } from "../features/bookmarks/BookmarkButton";
import type { getSiteNavigation } from "../features/exams/exam-page";
import { GlobalSearch, SearchTrigger } from "../features/search/GlobalSearch";
import { CruxLogo } from "./CruxLogo";
import { DiscoveryNavigation } from "./DiscoveryNavigation";
import { LoadingState, usePendingNavigation } from "./LoadingState";
import ThemeToggle from "./ThemeToggle";

export default function Header({
	navigation,
}: {
	navigation?: Awaited<ReturnType<typeof getSiteNavigation>>;
}) {
	const navigating = usePendingNavigation() === "page";
	return (
		<header className="site-header">
			<nav className="page-wrap site-nav" aria-label="Main navigation">
				<CruxLogo />
				<DiscoveryNavigation navigation={navigation}>
					<SearchTrigger />
					<Link
						to="/bookmarks"
						className="button bookmarks-nav"
						aria-label="Bookmarks"
						title="Bookmarks"
					>
						<BookmarkIcon />
						<span>Bookmarks</span>
					</Link>
					<div className="desktop-theme">
						<ThemeToggle />
					</div>
				</DiscoveryNavigation>
			</nav>
			<GlobalSearch />
			{navigating && (
				<div className="site-navigation-loading">
					<LoadingState message="Loading page…" />
				</div>
			)}
		</header>
	);
}
