import { siteUrl } from "./site";

export const homeTitle = "College Admission Cutoffs";
export const homeDescription =
	"Explore published college admission cutoffs by exam, college, programme and counselling round. Compare your rank or score with previous results.";

const socialImage = siteUrl("/brand/crux-share.png");
const socialImageAlt =
	"Crux. Admission cutoffs, made easy. JoSAA, CSAB, JEE Main, JEE Advanced, WBJEE and BITSAT.";

export const socialMetadata = [
	{ property: "og:type", content: "website" },
	{ property: "og:site_name", content: "Crux" },
	{ property: "og:locale", content: "en_IN" },
	{ property: "og:image", content: socialImage },
	{ property: "og:image:type", content: "image/png" },
	{ property: "og:image:width", content: "1730" },
	{ property: "og:image:height", content: "909" },
	{ property: "og:image:alt", content: socialImageAlt },
	{ name: "twitter:card", content: "summary_large_image" },
	{ name: "twitter:image", content: socialImage },
	{ name: "twitter:image:alt", content: socialImageAlt },
];

export function pageHead({
	path,
	title,
	socialTitle = title,
	description,
	noIndex = false,
}: {
	path: string;
	title: string;
	socialTitle?: string;
	description: string;
	noIndex?: boolean;
}) {
	const url = siteUrl(path);
	return {
		meta: [
			{ title: `${title} | Crux` },
			{ name: "description", content: description },
			{
				name: "robots",
				content: noIndex ? "noindex, follow" : "max-image-preview:large",
			},
			{ property: "og:url", content: url },
			{ property: "og:title", content: socialTitle },
			{ property: "og:description", content: description },
			{ name: "twitter:title", content: socialTitle },
			{ name: "twitter:description", content: description },
		],
		links: [{ rel: "canonical", href: url }],
	};
}

export function hasFilters(search: object) {
	return Object.values(search).some((value) => value !== undefined);
}
