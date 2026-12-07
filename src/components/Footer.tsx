import { Link } from "@tanstack/react-router";
import type { getSiteNavigation } from "../features/exams/exam-page";

const repository = "https://github.com/07CalC/crux";

export default function Footer({
	navigation,
}: {
	navigation?: Awaited<ReturnType<typeof getSiteNavigation>>;
}) {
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
					<Link to="/inst" className="button">
						Browse colleges <span aria-hidden="true">→</span>
					</Link>
					<Link to="/cigtc" className="nav-link">
						Check cutoffs across colleges
					</Link>
				</div>
				<nav className="footer-nav" aria-label="Footer navigation">
					<section aria-labelledby="footer-exams">
						<h2 id="footer-exams">Exams</h2>
						<ul>
							{navigation?.exams.map(({ slug, name }) => (
								<li key={slug}>
									<Link to="/exams/$exam" params={{ exam: slug }}>
										{name}
									</Link>
								</li>
							))}
						</ul>
					</section>
					<section aria-labelledby="footer-counsellings">
						<h2 id="footer-counsellings">Counsellings</h2>
						<ul>
							{navigation?.counsellings.map(({ slug, name }) => (
								<li key={slug}>
									<Link to="/cnsls/$counselling" params={{ counselling: slug }}>
										{name}
									</Link>
								</li>
							))}
						</ul>
					</section>
					<section aria-labelledby="footer-about">
						<h2 id="footer-about">About Crux</h2>
						<ul>
							<li>
								<Link to="/about">About</Link>
							</li>
							<li>
								<Link to="/sources">Data sources</Link>
							</li>
							<li>
								<Link to="/privacy">Privacy policy</Link>
							</li>
							<li>
								<a href={`${repository}/blob/main/LICENSE`}>Software license</a>
							</li>
							<li>
								<a href={repository}>GitHub</a>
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
