import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { getGlobalSearch } from "./search";
import type { SearchResult } from "./search-data";

const dialogId = "global-search";
const openSearch = "crux:open-search";

export function SearchTrigger({
	label = "Search",
	className = "button global-search-trigger",
}: {
	label?: string;
	className?: string;
}) {
	return (
		<button
			type="button"
			className={className}
			aria-label={label}
			aria-haspopup="dialog"
			aria-controls={dialogId}
			onClick={() => window.dispatchEvent(new Event(openSearch))}
		>
			<svg className="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
				<circle cx="10" cy="10" r="6" />
				<path d="m14.5 14.5 5.5 5.5" />
			</svg>
			<span>{label}</span>
			<kbd>Ctrl / ⌘ K</kbd>
		</button>
	);
}

function ResultLink({
	result,
	close,
}: {
	result: SearchResult;
	close: () => void;
}) {
	const params = result.slug;
	const content = (
		<>
			<span>{result.name}</span>
			{result.college && <small>{result.college.name}</small>}
		</>
	);
	if (result.group === "Colleges") {
		return (
			<Link
				to="/inst/$institution"
				params={{ institution: params }}
				onClick={close}
			>
				{content}
			</Link>
		);
	}
	if (result.group === "Programmes" && result.college) {
		return (
			<Link
				to="/inst/$institution/$programme"
				params={{ institution: result.college.slug, programme: params }}
				onClick={close}
			>
				{content}
			</Link>
		);
	}
	if (result.group === "Exams") {
		return (
			<Link
				to="/exams/$exam"
				params={{ exam: params }}
				data-entity={params}
				onClick={close}
			>
				{content}
			</Link>
		);
	}
	return (
		<Link
			to="/cnsls/$counselling"
			params={{ counselling: params }}
			onClick={close}
		>
			{content}
		</Link>
	);
}

type Results = Awaited<ReturnType<typeof getGlobalSearch>>;

export function GlobalSearch() {
	const dialog = useRef<HTMLDialogElement>(null);
	const input = useRef<HTMLInputElement>(null);
	const results = useRef<HTMLDivElement>(null);
	const opener = useRef<HTMLElement | null>(null);
	const [query, setQuery] = useState("");
	const [response, setResponse] = useState<{
		query: string;
		results: Results | null;
	}>();
	const term = query.trim();
	const current = response?.query === term ? response : undefined;

	useEffect(() => {
		function open() {
			if (!dialog.current || dialog.current.open) return;
			opener.current =
				document.activeElement instanceof HTMLElement
					? document.activeElement
					: null;
			dialog.current.showModal();
			input.current?.focus();
		}
		function shortcut(event: KeyboardEvent) {
			if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
				event.preventDefault();
				open();
			}
		}
		window.addEventListener(openSearch, open);
		window.addEventListener("keydown", shortcut);
		return () => {
			window.removeEventListener(openSearch, open);
			window.removeEventListener("keydown", shortcut);
		};
	}, []);

	useEffect(() => {
		if (term.length < 2) return;
		let current = true;
		const timer = window.setTimeout(() => {
			void getGlobalSearch({ data: term }).then(
				(results) => {
					if (current) setResponse({ query: term, results });
				},
				() => {
					if (current) setResponse({ query: term, results: null });
				},
			);
		}, 180);
		return () => {
			current = false;
			window.clearTimeout(timer);
		};
	}, [term]);

	function close() {
		dialog.current?.close();
	}

	return (
		<dialog
			ref={dialog}
			id={dialogId}
			className="global-search-dialog"
			aria-labelledby="global-search-title"
			onClose={() => {
				setQuery("");
				setResponse(undefined);
				opener.current?.focus();
			}}
			onKeyDown={(event) => {
				if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
				const links = [...(results.current?.querySelectorAll("a") ?? [])];
				if (!links.length || !(event.target instanceof HTMLElement)) return;
				const index = links.indexOf(event.target as HTMLAnchorElement);
				if (index < 0 && event.target !== input.current) return;
				event.preventDefault();
				if (event.key === "ArrowUp" && index === 0) input.current?.focus();
				else if (event.key === "ArrowUp" && index < 0) links.at(-1)?.focus();
				else
					links[
						Math.min(
							index + (event.key === "ArrowDown" ? 1 : -1),
							links.length - 1,
						)
					]?.focus();
			}}
		>
			<div className="global-search-heading">
				<h2 id="global-search-title">Search Crux</h2>
				<button type="button" className="button" onClick={close}>
					Close
				</button>
			</div>
			<form
				onSubmit={(event) => {
					event.preventDefault();
					results.current?.querySelector("a")?.click();
				}}
			>
				<label className="sr-only" htmlFor="global-search-query">
					Search colleges, programmes, exams, and counsellings
				</label>
				<input
					ref={input}
					id="global-search-query"
					type="search"
					enterKeyHint="search"
					placeholder="Try IIT Bombay or WBJEE"
					maxLength={100}
					value={query}
					onChange={(event) => setQuery(event.target.value)}
				/>
			</form>
			<div className="global-search-results" ref={results}>
				{term.length < 2 ? (
					<output>Enter at least two characters.</output>
				) : !current ? (
					<output>Searching…</output>
				) : current.results === null ? (
					<output>Search is unavailable. Try again in a moment.</output>
				) : current.results.length === 0 ? (
					<output>No matches for “{term}”.</output>
				) : (
					current.results.map(({ group, entries }) => (
						<section key={group} aria-label={group}>
							<h3>{group}</h3>
							<ul>
								{entries.map((result) => (
									<li key={JSON.stringify([result.college?.slug, result.slug])}>
										<ResultLink result={result} close={close} />
									</li>
								))}
							</ul>
						</section>
					))
				)}
			</div>
		</dialog>
	);
}
