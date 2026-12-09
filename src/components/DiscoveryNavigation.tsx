import { Link } from "@tanstack/react-router";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { getSiteNavigation } from "../features/exams/exam-page";
import ThemeToggle from "./ThemeToggle";

const cutoffCheckLabel = "Check my rank or score";

const groups = [
	{ key: "exams", label: "Exams", to: "/exams" },
	{ key: "counsellings", label: "Counsellings", to: "/cnsls" },
	{ key: "colleges", label: "Colleges", to: "/inst" },
] as const;
type Group = (typeof groups)[number];
type Navigation = Awaited<ReturnType<typeof getSiteNavigation>>;

function DiscoveryLinks({
	group,
	navigation,
	close,
}: {
	group: Group;
	navigation?: Navigation;
	close: () => void;
}) {
	return (
		<ul className="discovery-links">
			{navigation?.[group.key].slice(0, 6).map(({ slug, name }) => (
				<li key={slug}>
					{group.key === "exams" ? (
						<Link to="/exams/$exam" params={{ exam: slug }} onClick={close}>
							{name}
						</Link>
					) : group.key === "counsellings" ? (
						<Link
							to="/cnsls/$counselling"
							params={{ counselling: slug }}
							onClick={close}
						>
							{name}
						</Link>
					) : (
						<Link
							to="/inst/$institution"
							params={{ institution: slug }}
							onClick={close}
						>
							{name}
						</Link>
					)}
				</li>
			))}
			<li className="discovery-directory-link">
				<Link to={group.to} onClick={close}>
					All {group.key} <span aria-hidden="true">→</span>
				</Link>
			</li>
		</ul>
	);
}

export function DiscoveryNavigation({
	navigation,
	children,
}: {
	navigation?: Navigation;
	children: ReactNode;
}) {
	const [expanded, setExpanded] = useState<Group["key"]>();
	const desktop = useRef<HTMLUListElement>(null);
	const drawer = useRef<HTMLDialogElement>(null);
	const trigger = useRef<HTMLButtonElement>(null);

	useEffect(() => {
		function dismiss(event: PointerEvent) {
			if (
				event.target instanceof Node &&
				!desktop.current?.contains(event.target)
			) {
				setExpanded(undefined);
			}
		}
		const narrowScreen = window.matchMedia("(max-width: 64rem)");
		const closeDrawer = () => {
			if (narrowScreen.matches) setExpanded(undefined);
			else drawer.current?.close();
		};
		document.addEventListener("pointerdown", dismiss);
		narrowScreen.addEventListener("change", closeDrawer);
		return () => {
			document.removeEventListener("pointerdown", dismiss);
			narrowScreen.removeEventListener("change", closeDrawer);
		};
	}, []);

	return (
		<>
			<ul className="desktop-discovery" ref={desktop}>
				{groups.map((group) => {
					const open = expanded === group.key;
					const id = `nav-${group.key}`;
					return (
						<li
							key={group.key}
							className="discovery-group"
							onPointerEnter={(event) => {
								if (event.pointerType === "mouse") setExpanded(group.key);
							}}
							onPointerLeave={(event) => {
								if (
									event.pointerType === "mouse" &&
									!event.currentTarget.querySelector(
										".discovery-links:focus-within",
									)
								) {
									setExpanded((key) => (key === group.key ? undefined : key));
								}
							}}
							onBlur={(event) => {
								if (
									!(event.relatedTarget instanceof Node) ||
									!event.currentTarget.contains(event.relatedTarget)
								) {
									setExpanded((key) => (key === group.key ? undefined : key));
								}
							}}
							onKeyDown={(event) => {
								if (event.key !== "Escape" || !open) return;
								event.preventDefault();
								setExpanded(undefined);
								event.currentTarget.querySelector("button")?.focus();
							}}
						>
							<div className="discovery-trigger">
								<Link
									to={group.to}
									className="nav-link"
									onClick={() => setExpanded(undefined)}
								>
									{group.label}
								</Link>
								<button
									type="button"
									className="nav-disclosure"
									aria-label={`Show ${group.key} links`}
									aria-expanded={open}
									aria-controls={id}
									onClick={() => setExpanded(open ? undefined : group.key)}
								>
									<span aria-hidden="true">▾</span>
								</button>
							</div>
							<div id={id} className="discovery-dropdown" hidden={!open}>
								<DiscoveryLinks
									group={group}
									navigation={navigation}
									close={() => setExpanded(undefined)}
								/>
							</div>
						</li>
					);
				})}
				<li>
					<Link to="/cutoff-check" className="nav-link cutoff-check-nav">
						{cutoffCheckLabel}
					</Link>
				</li>
			</ul>
			<div className="nav-actions">
				{children}
				<button
					type="button"
					className="button mobile-discovery-trigger"
					ref={trigger}
					aria-label="Open site menu"
					aria-haspopup="dialog"
					aria-controls="mobile-discovery"
					onClick={() => drawer.current?.showModal()}
				>
					<svg className="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
						<path d="M3 6h18M3 12h18M3 18h18" />
					</svg>
				</button>
			</div>
			{/* biome-ignore lint/a11y/useKeyWithClickEvents: Escape and the Close button dismiss the native dialog by keyboard. */}
			<dialog
				id="mobile-discovery"
				className="mobile-discovery"
				ref={drawer}
				aria-labelledby="mobile-discovery-title"
				onClose={() => trigger.current?.focus()}
				onClick={(event) => {
					if (event.target !== event.currentTarget) return;
					const panel = event.currentTarget.getBoundingClientRect();
					if (event.clientX < panel.left || event.clientX > panel.right) {
						event.currentTarget.close();
					}
				}}
			>
				<div className="mobile-discovery-header">
					<h2 id="mobile-discovery-title">Browse Crux</h2>
					<button
						type="button"
						className="button"
						onClick={() => drawer.current?.close()}
					>
						Close
					</button>
				</div>
				<Link
					to="/cutoff-check"
					className="nav-link mobile-discovery-direct"
					onClick={() => drawer.current?.close()}
				>
					{cutoffCheckLabel}
				</Link>
				{groups.map((group) => (
					<details key={group.key} className="mobile-discovery-group">
						<summary>{group.label}</summary>
						<DiscoveryLinks
							group={group}
							navigation={navigation}
							close={() => drawer.current?.close()}
						/>
					</details>
				))}
				<div className="mobile-discovery-theme">
					<span>Colour theme</span>
					<ThemeToggle />
				</div>
			</dialog>
		</>
	);
}
