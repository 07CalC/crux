import { Link } from "@tanstack/react-router";

const startingPoints = [
	{
		question: "Have a college in mind?",
		description:
			"Look up its programmes and compare published opening and closing cutoffs across available years and rounds.",
		action: "Find a college",
		to: "/inst",
		accent: "blue",
	},
	{
		question: "Have your rank or score?",
		description:
			"Enter your result and seat pool to see which programmes it matched in past rounds.",
		action: "Check my rank or score",
		to: "/cutoff-check",
		accent: "yellow",
	},
	{
		question: "Following a counselling round?",
		description:
			"Find the exams and admission years covered by each counselling process, then open its cutoff records.",
		action: "Browse counsellings",
		to: "/cnsls",
		accent: "lavender",
	},
	{
		question: "Making a counselling shortlist?",
		description:
			"Save programmes as you browse, then revisit their published counselling coverage from this browser.",
		action: "Open bookmarks",
		to: "/bookmarks",
		accent: "green",
	},
] as const;

const questions = [
	{
		question: "Which rank should I use for JoSAA cutoffs?",
		answer:
			"Use the JEE Advanced rank shown on the published record for IIT programmes and the JEE Main rank for NITs, IIITs and other participating GFTIs. Match the rank list as well as the exam. An OPEN cutoff may use the Common Rank List, while a reserved seat cutoff may use its category rank list.",
	},
	{
		question: "How do I compare JoSAA and CSAB for the same programme?",
		answer:
			"Open the programme’s cutoff history and switch counselling processes. Compare records with the same admission year, rank list and seat pool. Read the round labels within each process, since the same round number can refer to a different stage.",
	},
	{
		question: "Which cutoff should I use for Home State or a female-only seat?",
		answer:
			"Select the published quota and gender pool you want to check, then match the category, PwD status and rank list too. For example, a Home State, gender-neutral closing rank represents a different seat pool from an Other State, female-only closing rank.",
	},
	{
		question: "How do I check a BITSAT score against past cutoffs?",
		answer:
			"Choose BITSAT in the cutoff checker and use the published score scale. Your score meets the historical threshold if it equals or exceeds the closing score on that scale.",
	},
	{
		question: "What does “Met some cutoffs” mean for a programme?",
		answer:
			"Your result met at least one comparable published closing cutoff for that pathway. Expand View cutoffs to see the matched rounds and their official sources. Check current eligibility and quota rules separately.",
	},
	{
		question: "Why is there no All India summary for a college’s latest year?",
		answer:
			"Crux may have no comparable OPEN, non-PwD All India closing ranks for that exam and year. If another quota has published ranks for the same year, select it in the college summary to see those values.",
	},
	{
		question: "Where can I find the programmes I saved before counselling?",
		answer:
			"Open Bookmarks in the same browser. Each saved programme lists the counselling processes with published cutoffs and links to the relevant history.",
	},
];

export function HomeStartingPoints() {
	return (
		<section
			className="page-wrap home-section"
			aria-labelledby="home-start-heading"
		>
			<div className="home-section-heading">
				<h2 id="home-start-heading">Start with what you know</h2>
			</div>
			<ul className="home-start-grid">
				{startingPoints.map(({ question, description, action, to, accent }) => (
					<li key={to}>
						<Link to={to} className="home-start-card" data-accent={accent}>
							<h3>{question}</h3>
							<p>{description}</p>
							<span className="home-start-action">
								{action} <span aria-hidden="true">→</span>
							</span>
						</Link>
					</li>
				))}
			</ul>
		</section>
	);
}

export function HomeCutoffGuide() {
	return (
		<section
			className="page-wrap home-section home-cutoff-guide"
			aria-labelledby="home-guide-heading"
		>
			<div>
				<div className="home-section-heading">
					<h2 id="home-guide-heading">How to read a cutoff</h2>
					<p>
						Every cutoff belongs to a programme, a counselling round and a seat
						pool.
					</p>
				</div>
				<dl className="home-cutoff-definitions">
					<div>
						<dt>Opening cutoff</dt>
						<dd>The strongest rank or score published for that selection.</dd>
					</div>
					<div>
						<dt>Closing cutoff</dt>
						<dd>
							The least selective rank or score published for that selection.
							Use it to check whether your result met the threshold in that
							round.
						</dd>
					</div>
				</dl>
			</div>
			<div className="home-cutoff-comparison">
				<h3>Compare closing cutoffs</h3>
				<dl>
					<div>
						<dt>Rank</dt>
						<dd>
							Your rank meets the threshold if its number is the same as or
							lower than the closing rank.
						</dd>
					</div>
					<div>
						<dt>Score or percentile</dt>
						<dd>
							Your value meets the threshold if it is the same as or higher than
							the closing value.
						</dd>
					</div>
				</dl>
				<p>
					Use the same ranking system and seat pool. Check the authority’s
					eligibility and quota rules separately before making choices.
				</p>
			</div>
		</section>
	);
}

export function HomeSources() {
	return (
		<section className="home-sources" aria-labelledby="home-sources-heading">
			<div className="page-wrap home-section home-sources-layout">
				<div className="home-section-heading">
					<h2 id="home-sources-heading">From official reports to Crux</h2>
					<p>
						Crux is a free, independent reference for published cutoffs across
						India. The original publication is linked from each record.
					</p>
				</div>
				<ul className="home-sources-steps">
					<li>
						<h3>Read the published tables</h3>
						<p>
							Crux collects opening and closing cutoffs from official admissions
							portals.
						</p>
					</li>
					<li>
						<h3>Keep the admission context</h3>
						<p>
							Records retain their year, round, ranking system, and published
							seat pool.
						</p>
					</li>
					<li>
						<h3>Check the original when it matters</h3>
						<p>
							Follow the source link on a cutoff row to verify the numbers
							before submitting choices.
						</p>
					</li>
				</ul>
				<div className="home-actions">
					<Link to="/sources" className="button button-accent">
						Browse data sources <span aria-hidden="true">→</span>
					</Link>
					<Link to="/about" className="button">
						Read the methodology
					</Link>
				</div>
			</div>
		</section>
	);
}

export function HomeQuestions() {
	return (
		<section
			className="page-wrap home-section home-questions"
			aria-labelledby="home-questions-heading"
		>
			<div className="home-section-heading">
				<h2 id="home-questions-heading">Common queries</h2>
			</div>
			<div className="home-question-list">
				{questions.map(({ question, answer }) => (
					<details key={question}>
						<summary>{question}</summary>
						<p>{answer}</p>
					</details>
				))}
			</div>
		</section>
	);
}
