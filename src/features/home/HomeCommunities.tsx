const communities = [
	{
		name: "r/JEENEETards",
		platform: "Reddit",
		description:
			"Exam prep, resources and student discussions for JEE and NEET.",
		href: "https://www.reddit.com/r/JEENEETards/",
	},
	{
		name: "r/JEENEETards",
		platform: "Discord",
		description: "Study discussions and resource sharing with other aspirants.",
		href: "https://discord.gg/hMUrVEp7e9",
	},
	{
		name: "JEENEETards Archive",
		platform: "Discord",
		description:
			"Past study discussions and exam-prep resources from 2022–2025.",
		href: "https://discord.gg/yQKbveTCEK",
	},
	{
		name: "iTeachChem",
		platform: "Discord",
		description: "Chemistry doubt-solving and study discussions.",
		href: "https://discord.gg/jvEcxybBEP",
	},
	{
		name: "neetfam",
		platform: "Discord",
		description: "Connect with other students preparing for NEET.",
		href: "https://discord.gg/kXsVZuTedj",
	},
];

export function HomeCommunities() {
	return (
		<section
			className="page-wrap home-section home-communities"
			aria-labelledby="home-communities-heading"
		>
			<div className="home-section-heading">
				<h2 id="home-communities-heading">Student communities</h2>
				<p>Find peers, prep resources and answers to exam questions.</p>
			</div>
			<ul className="home-community-grid">
				{communities.map(({ name, platform, description, href }) => (
					<li key={href}>
						<a
							href={href}
							className="home-community-link"
							data-platform={platform.toLowerCase()}
						>
							<span className="home-community-platform">{platform}</span>
							<span className="home-community-arrow" aria-hidden="true">
								↗
							</span>
							<h3>{name}</h3>
							<p>{description}</p>
						</a>
					</li>
				))}
			</ul>
		</section>
	);
}
