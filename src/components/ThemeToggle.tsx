import { useEffect, useState } from "react";

const themeChanged = "crux:theme-change";

type ThemeMode = "light" | "dark" | "auto";

function getInitialMode(): ThemeMode {
	if (typeof window === "undefined") {
		return "auto";
	}

	let stored: string | null = null;
	try {
		stored = window.localStorage.getItem("theme");
	} catch {
		return "auto";
	}
	if (stored === "light" || stored === "dark" || stored === "auto") {
		return stored;
	}

	return "auto";
}

function applyThemeMode(mode: ThemeMode) {
	const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
	const resolved = mode === "auto" ? (prefersDark ? "dark" : "light") : mode;

	document.documentElement.classList.remove("light", "dark");
	document.documentElement.classList.add(resolved);

	if (mode === "auto") {
		document.documentElement.removeAttribute("data-theme");
	} else {
		document.documentElement.setAttribute("data-theme", mode);
	}

	document.documentElement.style.colorScheme = resolved;
}

export default function ThemeToggle() {
	const [mode, setMode] = useState<ThemeMode>("auto");

	useEffect(() => {
		const syncTheme = () => {
			const current = getInitialMode();
			setMode(current);
			applyThemeMode(current);
		};
		syncTheme();
		window.addEventListener(themeChanged, syncTheme);
		return () => window.removeEventListener(themeChanged, syncTheme);
	}, []);

	useEffect(() => {
		if (mode !== "auto") {
			return;
		}

		const media = window.matchMedia("(prefers-color-scheme: dark)");
		const onChange = () => applyThemeMode("auto");

		media.addEventListener("change", onChange);
		return () => {
			media.removeEventListener("change", onChange);
		};
	}, [mode]);

	function selectMode(nextMode: ThemeMode) {
		setMode(nextMode);
		applyThemeMode(nextMode);
		try {
			window.localStorage.setItem("theme", nextMode);
			window.dispatchEvent(new Event(themeChanged));
		} catch {
			return;
		}
	}

	return (
		<select
			className="button theme-button"
			aria-label="Colour theme"
			value={mode}
			onChange={(event) => {
				const selection = event.target.value;
				if (
					selection === "light" ||
					selection === "dark" ||
					selection === "auto"
				) {
					selectMode(selection);
				}
			}}
		>
			<option value="auto">System</option>
			<option value="light">Light</option>
			<option value="dark">Dark</option>
		</select>
	);
}
