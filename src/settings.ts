/**
 * The grown-up settings (spec §8), saved in local storage. Each is read from
 * here only; the grown-up panel writes them, and they apply from the next game.
 */

export type BotLevel = "easy" | "clever";

export interface Settings {
	hints: boolean;
	level: BotLevel;
	cover: boolean;
	music: boolean;
}

export const SETTINGS_KEY = "dominoes.settings";

export const DEFAULTS: Settings = {
	hints: true,
	level: "easy",
	cover: false,
	music: true,
};

/** What is saved, with a default for anything missing or not understood. */
export function loadSettings(): Settings {
	let saved: unknown;
	try {
		saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "null");
	} catch {
		saved = null;
	}
	const s = (
		typeof saved === "object" && saved !== null ? saved : {}
	) as Record<string, unknown>;
	const flag = (key: "hints" | "cover" | "music"): boolean => {
		const value = s[key];
		return typeof value === "boolean" ? value : DEFAULTS[key];
	};
	return {
		hints: flag("hints"),
		level: s.level === "clever" ? "clever" : "easy",
		cover: flag("cover"),
		music: flag("music"),
	};
}

export function saveSetting<K extends keyof Settings>(
	key: K,
	value: Settings[K],
): void {
	try {
		localStorage.setItem(
			SETTINGS_KEY,
			JSON.stringify({ ...loadSettings(), [key]: value }),
		);
	} catch {
		// Storage may be full or blocked; the game still plays.
	}
}

/** Hints (default on): the hand glow and the 8-second pulse. */
export function hintsOn(): boolean {
	return loadSettings().hints;
}

/** Ezana plays: Easy (default) or Clever. */
export function botLevel(): BotLevel {
	return loadSettings().level;
}

/** Cover hands when passing (default off). */
export function coverHands(): boolean {
	return loadSettings().cover;
}

/** Music (default on): the music-box loop. Effects stay on when it is off. */
export function musicOn(): boolean {
	return loadSettings().music;
}
