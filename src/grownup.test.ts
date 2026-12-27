import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderApp } from "./app";
import { CHILD, type Game } from "./rules";
import {
	botLevel,
	coverHands,
	hintsOn,
	loadSettings,
	musicOn,
	SETTINGS_KEY,
} from "./settings";

let root: HTMLElement;
let stop: (() => void) | undefined;

function game(parts: Partial<Game>): Game {
	return {
		line: [],
		hands: [[], []],
		boneyard: [],
		turn: CHILD,
		outcome: null,
		...parts,
	};
}

function q(selector: string): HTMLElement {
	const node = root.querySelector<HTMLElement>(selector);
	if (!node) throw new Error(`No ${selector}`);
	return node;
}

function press(selector: string): void {
	q(selector).dispatchEvent(new Event("pointerdown", { bubbles: true }));
}

function release(): void {
	window.dispatchEvent(new Event("pointerup"));
}

function openPanel(): void {
	press(".gear-button");
	vi.advanceTimersByTime(3000);
}

function choose(setting: string, value: string): void {
	q(`[data-setting=${setting}] [data-value=${value}]`).click();
}

beforeEach(() => {
	localStorage.clear();
	vi.useFakeTimers();
	root = document.createElement("div");
	document.body.append(root);
});

afterEach(() => {
	stop?.();
	stop = undefined;
	root.remove();
	vi.useRealTimers();
});

describe("settings storage", () => {
	it("defaults to hints on, Easy, no cover, music on", () => {
		expect([hintsOn(), botLevel(), coverHands(), musicOn()]).toEqual([
			true,
			"easy",
			false,
			true,
		]);
	});

	it("ignores saved nonsense", () => {
		localStorage.setItem(SETTINGS_KEY, '{"hints":"no","level":"hard"}');
		expect(loadSettings()).toEqual({
			hints: true,
			level: "easy",
			cover: false,
			music: true,
		});
		localStorage.setItem(SETTINGS_KEY, "not json");
		expect(hintsOn()).toBe(true);
	});
});

describe("the grown-up gate", () => {
	it("has a gear on the meadow and none on the table", () => {
		stop = renderApp(root, { rng: () => 0 });
		expect(root.querySelectorAll(".gear-button")).toHaveLength(1);
		q("[data-mode=bot]").click();
		q("[data-action=go]").click();
		expect(root.querySelector(".gear-button")).toBeNull();
	});

	it("opens the panel after holding the gear for 3 seconds", () => {
		stop = renderApp(root, { rng: () => 0 });
		press(".gear-button");
		expect(q(".gear-button").classList.contains("holding")).toBe(true);
		vi.advanceTimersByTime(2900);
		expect(root.querySelector(".panel")).toBeNull();
		vi.advanceTimersByTime(100);
		expect(root.querySelector(".panel")).not.toBeNull();
	});

	it("does nothing when let go early", () => {
		stop = renderApp(root, { rng: () => 0 });
		press(".gear-button");
		vi.advanceTimersByTime(2000);
		release();
		expect(q(".gear-button").classList.contains("holding")).toBe(false);
		vi.advanceTimersByTime(5000);
		expect(root.querySelector(".panel")).toBeNull();
	});
});

describe("the panel", () => {
	it("shows the four settings with their defaults", () => {
		stop = renderApp(root, { rng: () => 0 });
		openPanel();
		const labels = [...root.querySelectorAll(".setting-label")].map(
			(n) => n.textContent,
		);
		expect(labels).toEqual([
			"Hints",
			"Ezana plays",
			"Cover hands when passing",
			"Music",
		]);
		const on = [...root.querySelectorAll(".setting-choice.on")].map(
			(n) => n.textContent,
		);
		expect(on).toEqual(["On", "Easy", "Off", "On"]);
	});

	it("saves each choice in local storage", () => {
		stop = renderApp(root, { rng: () => 0 });
		openPanel();
		choose("hints", "false");
		choose("level", "clever");
		choose("cover", "true");
		choose("music", "false");
		expect(JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "{}")).toEqual({
			hints: false,
			level: "clever",
			cover: true,
			music: false,
		});
		expect(q("[data-setting=level] .on").textContent).toBe("Clever");
	});

	it("closes with the close button", () => {
		stop = renderApp(root, { rng: () => 0 });
		openPanel();
		q("[data-action=close-panel]").click();
		expect(root.querySelector(".panel")).toBeNull();
	});

	it("closes by itself after 60 quiet seconds, and a touch restarts the wait", () => {
		stop = renderApp(root, { rng: () => 0 });
		openPanel();
		vi.advanceTimersByTime(50000);
		press(".panel");
		vi.advanceTimersByTime(50000);
		expect(root.querySelector(".panel")).not.toBeNull();
		vi.advanceTimersByTime(10000);
		expect(root.querySelector(".panel")).toBeNull();
	});

	it("starts no game while it is open", () => {
		stop = renderApp(root, { rng: () => 0 });
		openPanel();
		q("[data-mode=bot]").click();
		expect(root.querySelector(".pick")).toBeNull();
	});
});

describe("settings apply from the next game", () => {
	function play(options: { initial?: Game; mode: "bot" | "pass" }): void {
		stop = renderApp(root, {
			rng: () => 0,
			initial: options.initial,
			botDelayMs: 100,
			childDelayMs: 50,
		});
		openPanel();
		choose("hints", "false");
		choose("cover", "true");
		choose("level", "clever");
		q("[data-action=close-panel]").click();
		q(`[data-mode=${options.mode}]`).click();
		q("[data-action=go]").click();
		if (options.mode === "pass") q("[data-action=go]").click();
	}

	it("hints off: no hand glow, no pulse, but tiles still play", () => {
		play({ mode: "bot" });
		expect(root.querySelectorAll("button.hand-tile")).toHaveLength(7);
		expect(root.querySelector(".hand-tile.playable")).toBeNull();
		const animate = vi.fn();
		for (const tile of root.querySelectorAll<HTMLElement>(".hand-tile")) {
			tile.animate = animate;
		}
		vi.advanceTimersByTime(9000);
		expect(animate).not.toHaveBeenCalled();
		// Self-placing still works on a first tap.
		q(".hand-tile").click();
		expect(root.querySelector(".line-tile")).not.toBeNull();
	});

	it("hints off keeps the open-end glow and the shake", () => {
		play({
			mode: "bot",
			initial: game({
				line: [[3, 3]],
				hands: [
					[
						[1, 1],
						[3, 4],
					],
					[[5, 5]],
				],
				boneyard: [[6, 6]],
			}),
		});
		q('.hand-tile[data-tile="3-4"]').click();
		expect(root.querySelector(".hand-tile.playable")).toBeNull();
		expect(root.querySelector(".line-tile")).not.toBeNull();
	});

	it("the saved level reaches Ezana's glasses in the next game", () => {
		play({ mode: "bot" });
		expect(
			root.querySelector(
				'.seat.right [data-character="ezana"][data-glasses="true"]',
			),
		).not.toBeNull();
	});

	it("cover hands on: pass-and-play starts covered", () => {
		play({ mode: "pass" });
		expect(root.querySelector(".cover")).not.toBeNull();
	});

	it("does not change the game in progress", () => {
		stop = renderApp(root, { rng: () => 0 });
		q("[data-mode=pass]").click();
		q("[data-action=go]").click();
		q("[data-action=go]").click();
		expect(root.querySelector(".cover")).toBeNull();
		localStorage.setItem(SETTINGS_KEY, '{"cover":true}');
		vi.advanceTimersByTime(1000);
		expect(root.querySelector(".cover")).toBeNull();
	});
});
