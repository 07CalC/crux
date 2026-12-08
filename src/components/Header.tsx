import { Link } from "@tanstack/react-router";
import { GlobalSearch, SearchTrigger } from "../features/search/GlobalSearch";
import { LoadingState, usePendingNavigation } from "./LoadingState";
import ThemeToggle from "./ThemeToggle";

export default function Header() {
	const navigating = usePendingNavigation() === "page";
	return (
		<header className="site-header">
			<nav className="page-wrap site-nav" aria-label="Main navigation">
				<Link to="/" className="wordmark">
					<span className="crux-mark" aria-hidden="true">
						#
					</span>
					Crux
				</Link>
				<Link
					to="/exams"
					className="nav-link"
					activeProps={{ className: "nav-link is-active" }}
				>
					Exams
				</Link>
				<div className="nav-actions">
					<SearchTrigger />
					<ThemeToggle />
				</div>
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
