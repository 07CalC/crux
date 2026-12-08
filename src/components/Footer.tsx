import { Link } from "@tanstack/react-router";

const repository = "https://github.com/07CalC/crux";

export default function Footer() {
	return (
		<footer className="site-footer">
			<div className="page-wrap footer-content">
				<div className="footer-brand">
					<Link to="/" className="wordmark">
						<span className="crux-mark" aria-hidden="true">
							#
						</span>
						Crux
					</Link>
					<p>Historical admission cutoffs across India.</p>
				</div>
				<nav className="footer-nav" aria-label="Footer navigation">
					<section aria-labelledby="footer-explore">
						<h2 id="footer-explore">Explore</h2>
						<ul>
							<li>
								<Link to="/exams">Exams</Link>
							</li>
							<li>
								<Link to="/inst">Colleges</Link>
							</li>
							<li>
								<Link to="/cnsls">Counsellings</Link>
							</li>
						</ul>
					</section>
					<section aria-labelledby="footer-data">
						<h2 id="footer-data">Data &amp; methodology</h2>
						<ul>
							<li>
								<Link to="/sources">Data sources</Link>
							</li>
							<li>
								<Link to="/about">How Crux collects data</Link>
							</li>
							<li>
								<Link to="/privacy">Privacy policy</Link>
							</li>
						</ul>
					</section>
					<section aria-labelledby="footer-project">
						<h2 id="footer-project">Project</h2>
						<ul>
							<li>
								<a href={repository}>GitHub</a>
							</li>
							<li>
								<a href={`${repository}/blob/main/LICENSE`}>Software license</a>
							</li>
							<li>
								<a href="mailto:hello@vinm.me">Contact</a>
							</li>
						</ul>
					</section>
				</nav>
			</div>
		</footer>
	);
}
