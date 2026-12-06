import { Link } from "@tanstack/react-router";

export default function Footer() {
	return (
		<footer className="site-footer">
			<div className="page-wrap footer-content">
				<span>Crux · Historical admission cutoffs</span>
				<nav aria-label="Footer navigation">
					<Link to="/inst">Colleges</Link>
					<Link to="/cnsls">Counsellings</Link>
					<Link to="/about">About</Link>
				</nav>
			</div>
		</footer>
	);
}
