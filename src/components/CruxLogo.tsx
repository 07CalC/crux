import { Link } from "@tanstack/react-router";

export function CruxLogo() {
	return (
		<Link to="/" className="wordmark">
			<span className="crux-mark" aria-hidden="true" />
			Crux
		</Link>
	);
}
