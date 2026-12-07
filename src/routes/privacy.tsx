import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/privacy")({
	head: () => ({ meta: [{ title: "Privacy policy | Crux" }] }),
	component: Privacy,
});

function Privacy() {
	return (
		<main className="page-wrap about">
			<h1>Privacy policy</h1>
			<p>
				You can browse Crux and check historical cutoffs without an account.
			</p>
			<h2>Browser preferences</h2>
			<p>
				Crux saves your theme preference in your browser. You can remove it by
				clearing site data in your browser settings.
			</p>
			<h2>Filters and shared links</h2>
			<p>
				Crux uses your selected filters and any exam results you submit to look
				up historical cutoffs. These values can appear in the page URL, which
				means they can be visible in your browser history and to anyone who
				receives a shared link.
			</p>
			<h2>Hosting and external links</h2>
			<p>
				Crux runs on Cloudflare, which processes web requests to serve the site.
				See{" "}
				<a href="https://www.cloudflare.com/privacypolicy/">
					Cloudflare’s privacy policy
				</a>
				. When you follow a link to an official admissions portal or another
				website, that site’s privacy policy applies.
			</p>
			<h2>Contact</h2>
			<p>
				For privacy questions, email{" "}
				<a href="mailto:hello@vinm.me">hello@vinm.me</a>.
			</p>
		</main>
	);
}
