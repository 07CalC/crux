import { Link } from "@tanstack/react-router";
import { projectRepository } from "../site";
import { CruxLogo } from "./CruxLogo";

export default function Footer() {
	return (
		<footer className="site-footer">
			<div className="page-wrap footer-content">
				<div className="footer-brand">
					<CruxLogo />
					<p>admission cutoff made easy</p>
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
								<a href={projectRepository}>GitHub</a>
							</li>
							<li>
								<a href={`${projectRepository}/blob/main/LICENSE`}>
									Software license
								</a>
							</li>
							<li>
								<a href="mailto:hello@vinm.me">Contact</a>
							</li>
						</ul>
					</section>
				</nav>
			</div>
			<div className="footer-support">
				<p className="page-wrap">
					Crux is free to use. If you find it helpful,{" "}
					<a href={projectRepository}>give us a star on GitHub</a>.
				</p>
			</div>
		</footer>
	);
}
