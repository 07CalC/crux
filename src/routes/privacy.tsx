import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "../seo";

export const Route = createFileRoute("/privacy")({
	head: () =>
		pageHead({
			path: "/privacy",
			title: "Privacy policy",
			description:
				"See how Crux handles browser preferences, shared cutoff links and site analytics.",
		}),
	component: Privacy,
});

function Privacy() {
	return (
		<main className="page-wrap about">
			<h1>Privacy policy</h1>
			<p>
				Crux is an independent website for exploring historical admission
				cutoffs. You can browse the site and use its cutoff tools without an
				account.
			</p>
			<h2>Public admission data</h2>
			<p>
				Automated scripts collect cutoff tables from publicly accessible
				admissions portals. Crux publishes cutoff values and related information
				such as the college, programme, year, round and seat pool. If a record
				appears to identify an applicant or exposes information that should be
				private, contact us with the Crux page and record so we can investigate.
			</p>
			<p>
				The original publications are listed on the{" "}
				<Link to="/sources">Data sources page</Link>. For a correction to the
				official record itself, contact the publishing authority. Publishers can
				contact Crux about attribution, copyright or removal requests.
			</p>
			<h2>Searches, filters and submitted results</h2>
			<p>
				Crux uses search terms, filter choices and the rank or score you enter
				to find matching historical cutoffs. These values can be sent to the
				server and used to query the hosted cutoff database. Some choices,
				including submitted results and seat pool selections, appear in the page
				URL. That URL may be visible in browser history, bookmarks, shared
				messages. Review a link before sharing it. Leave out names, roll
				numbers, application numbers, login details and other information that
				identifies you.
			</p>
			<h2>Browser preferences</h2>
			<p>
				Crux saves your theme preference and programme bookmarks in your
				browser. Your saved list is available in that browser profile. You can
				remove individual bookmarks from the Bookmarks page or clear all saved
				data through your browser settings.
			</p>
			<h2>Hosting, request data and external sites</h2>
			<p>
				Cloudflare hosts and delivers Crux. It may process information such as
				your IP address, browser information, the requested URL and request time
				to deliver, secure and troubleshoot the site. Technical data may be
				processed in the countries where hosting services operate. See{" "}
				<a href="https://www.cloudflare.com/privacypolicy/">
					Cloudflare’s privacy policy
				</a>
				.
			</p>
			<p>
				Crux uses Cloudflare to measure site performance and aggregate activity,
				such as how often a cutoff search returns no results or readers open an
				official source. Crux excludes URL query strings from its Worker logs
				and traces and leaves submitted ranks, scores and raw search terms out
				of its custom analytics events.
			</p>
			<p>
				Official admissions portals and other linked websites handle their own
				requests, sign-ins and cookies. Their privacy policies apply when you
				visit them.
			</p>
			<h2>Contact, retention and disclosure</h2>
			<p>
				If you email Crux, your address and any details you send are used to
				respond to and investigate your request. Keep attachments and personal
				details to what is needed. How long information remains available
				depends on its purpose, service settings and applicable legal
				requirements. Information may be disclosed when required by law.
			</p>
			<h2>Students under 18</h2>
			<p>
				Students can read the published data without providing their identity.
				If you are under 18, ask a parent or guardian for help before sharing
				personal information. Parents or guardians can contact Crux about
				information relating to a child.
			</p>
			<h2>Privacy requests and complaints</h2>
			<p>
				Email <a href="mailto:hello@vinm.me">hello@vinm.me</a> to ask about
				personal information, request access, correction or deletion, or raise a
				privacy concern. Include the relevant Crux page if there is one. We may
				ask for enough information to locate the record and confirm that you are
				authorised to make the request. If processing relies on your consent,
				you can ask to withdraw it. You can also contact the relevant data
				protection authority where applicable law provides that option.
			</p>
			<h2>Changes to this policy</h2>
			<p>Updates to this policy appear on this page.</p>
		</main>
	);
}
