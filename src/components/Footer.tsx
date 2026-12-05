import { Link } from "@tanstack/react-router";

export default function Footer() {
	return (
		<footer className="site-footer">
			<div className="page-wrap footer-content">
				<span>Crux · Historical admission cutoffs</span>
				<Link to="/about">About</Link>
			</div>
		</footer>
	);
}
