export const siteOrigin = "https://crux.vinm.me";
export const projectRepository = "https://github.com/07CalC/crux";

export function siteUrl(path: string) {
	return siteOrigin + (path.replace(/\/+$/, "") || "/");
}
