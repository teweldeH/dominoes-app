/**
 * Settings the grown-ups will be able to change (spec §8). Each is read from
 * here only, so the settings screen can switch one off later.
 */

/** Hints (default on): the 8-second pulse of the playable tiles. */
export function hintsOn(): boolean {
	return true;
}

export type BotLevel = "easy" | "clever";

/** Ezana plays: Easy (default) or Clever. Applies from the next game. */
export function botLevel(): BotLevel {
	return "easy";
}

/** Music (default on): the music-box loop. Effects stay on when it is off. */
export function musicOn(): boolean {
	return true;
}
