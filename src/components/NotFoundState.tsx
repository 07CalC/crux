import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

export function NotFoundState({
	title,
	description,
	children,
	heading: Heading = "h3",
}: {
	title: string;
	description: string;
	children?: ReactNode;
	heading?: "h1" | "h3";
}) {
	const page = Heading === "h1";
	return (
		<div className="not-found-state" data-layout={page ? "page" : "inline"}>
			{page && (
				<span className="not-found-code" aria-hidden="true">
					404
				</span>
			)}
			<div className="not-found-copy">
				<Heading>{title}</Heading>
				<p>{description}</p>
				{children && <div className="not-found-actions">{children}</div>}
			</div>
		</div>
	);
}

export function NotFoundPage() {
	return (
		<main className="page-wrap state-page">
			<NotFoundState
				heading="h1"
				title="Page not found"
				description="Check the address or browse exams to find the cutoffs you’re looking for."
			>
				<Link className="button button-accent" to="/exams">
					Browse exams
				</Link>
				<Link className="button" to="/">
					Go home
				</Link>
			</NotFoundState>
		</main>
	);
}
