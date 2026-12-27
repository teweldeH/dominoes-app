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

describe("start a new meadow", () => {
	function seed(): void {
		localStorage.setItem("dominoes.meadow", '["flower-green"]');
		localStorage.setItem("dominoes.muted", "1");
		localStorage.setItem(SETTINGS_KEY, '{"hints":false,"level":"clever"}');
	}

	// A pending pick is only offered on the meadow, so it is saved once the panel is open.
	function pend(): void {
		localStorage.setItem(
			"dominoes.seeds",
			JSON.stringify([["flower-green", "flower-green", "flower-green"]]),
		);
	}

	function ask(rng: () => number): number {
		stop = renderApp(root, { rng });
		openPanel();
		q("[data-action=new-meadow]").click();
		const [a, b] = q(".quiz-question").textContent?.split(" × ") ?? [];
		return Number(a) * Number(b);
	}

	it("asks a multiplication question with number buttons", () => {
		const answer = ask(() => 0);
		expect(q(".quiz-question").textContent).toBe("2 × 2");
		expect(answer).toBe(4);
		const buttons = [...root.querySelectorAll<HTMLElement>("[data-answer]")];
		expect(buttons).toHaveLength(4);
		expect(buttons.map((b) => b.dataset.answer)).toContain("4");
	});

	it("asks a fresh question each time", () => {
		let value = 0;
		ask(() => value);
		expect(q(".quiz-question").textContent).toBe("2 × 2");
		q("[data-answer]").click();
		value = 0.99;
		openPanel();
		q("[data-action=new-meadow]").click();
		expect(q(".quiz-question").textContent).toBe("9 × 9");
	});

	it("a wrong answer closes quietly and keeps everything", () => {
		seed();
		const answer = ask(() => 0);
		pend();
		q(`[data-answer="${answer + 1}"]`).click();
		expect(root.querySelector(".panel")).toBeNull();
		expect(root.textContent).not.toMatch(/wrong|try again|sorry/i);
		expect(localStorage.getItem("dominoes.meadow")).toBe('["flower-green"]');
		expect(localStorage.getItem("dominoes.seeds")).not.toBeNull();
	});

	it("a right answer clears only the meadow and the pending pick", () => {
		seed();
		const answer = ask(() => 0);
		pend();
		q(`[data-answer="${answer}"]`).click();
		expect(root.querySelector(".panel")).toBeNull();
		expect(localStorage.getItem("dominoes.meadow")).toBeNull();
		expect(localStorage.getItem("dominoes.seeds")).toBeNull();
		expect(localStorage.getItem("dominoes.muted")).toBe("1");
		expect(loadSettings()).toMatchObject({ hints: false, level: "clever" });
		expect(root.querySelector(".seeds")).toBeNull();
	});
});
