import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderApp } from "./app";
import { BOT, CHILD, type Game } from "./rules";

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

let root: HTMLElement;
let stop: (() => void) | undefined;

function click(selector: string): void {
	const node = root.querySelector<HTMLElement>(selector);
	if (!node) throw new Error(`No ${selector}`);
	node.click();
}

function startPass(options: { cover?: boolean; initial?: Game } = {}): void {
	stop = renderApp(root, {
		...options,
		rng: () => 0,
		botDelayMs: 100,
		childDelayMs: 50,
	});
	click("[data-mode=pass]");
	click("[data-action=go]");
	click("[data-action=go]");
}

const lineTiles = () =>
	[...root.querySelectorAll<HTMLElement>(".line-tile")].map(
		(n) => n.dataset.tile,
	);

const litSeat = () =>
	root.querySelector<HTMLElement>(".seat.lit")?.dataset.seat;

beforeEach(() => {
	vi.useFakeTimers();
	root = document.createElement("div");
	document.body.append(root);
});

afterEach(() => {
	localStorage.clear();
	stop?.();
	root.remove();
	vi.useRealTimers();
});

describe("the start screen", () => {
	it("opens on two picture buttons and no game", () => {
		stop = renderApp(root);
		expect(root.querySelectorAll("[data-mode]")).toHaveLength(2);
		expect(root.querySelectorAll('[data-mode="bot"] .character')).toHaveLength(
			1,
		);
		expect(root.querySelectorAll('[data-mode="pass"] .character')).toHaveLength(
			2,
		);
		expect(root.querySelector(".table")).toBeNull();
		expect(root.textContent?.trim()).toBe("");
	});

	it("starts a game against Ezana", () => {
		stop = renderApp(root);
		click("[data-mode=bot]");
		click("[data-action=go]");
		expect(root.querySelectorAll(".seat.right .back")).toHaveLength(7);
		expect(litSeat()).toBe(String(CHILD));
	});
});

describe("pass-and-play", () => {
	it("shows both hands face up and lets the left seat open", () => {
		startPass();
		expect(root.querySelectorAll(".back")).toHaveLength(0);
		expect(root.querySelectorAll(".seat.left button.hand-tile")).toHaveLength(
			7,
		);
		expect(root.querySelectorAll(".seat.right button.hand-tile")).toHaveLength(
			7,
		);
		expect(litSeat()).toBe(String(CHILD));
	});

	it("lets the right seat play on its turn, with no bot", () => {
		startPass({
			initial: game({
				line: [[1, 2]],
				hands: [
					[[1, 1]],
					[
						[2, 5],
						[0, 0],
					],
				],
				turn: BOT,
			}),
		});
		vi.advanceTimersByTime(5000);
		expect(lineTiles()).toEqual(["1-2"]);
		click('[data-tile="2-5"]');
		expect(lineTiles()).toEqual(["1-2", "2-5"]);
		expect(litSeat()).toBe(String(CHILD));
	});

	it("alternates the first move each game and keeps the mode", () => {
		startPass({
			initial: game({ line: [[1, 2]], hands: [[[2, 3]], [[0, 0]]] }),
		});
		click('[data-tile="2-3"]');
		click("[data-action=again]");
		expect(litSeat()).toBe(String(BOT));
		expect(root.querySelectorAll(".back")).toHaveLength(0);
		expect(root.querySelectorAll("button.hand-tile")).toHaveLength(14);
		// The left seat's tiles do nothing on the right seat's turn.
		click(".seat.left [data-tile]");
		expect(lineTiles()).toEqual([]);
		click(".seat.right [data-tile]");
		expect(litSeat()).toBe(String(CHILD));
	});

	it("shows both children on a tie and plays again in the same mode", () => {
		startPass({
			initial: game({
				line: [[2, 2]],
				hands: [[[3, 3]], [[4, 4]]],
			}),
		});
		vi.advanceTimersByTime(50);
		expect(root.querySelectorAll(".winner")).toHaveLength(2);
		expect(root.querySelectorAll(".winner .character.two")).toHaveLength(1);
		click("[data-action=again]");
		expect(root.querySelector("[data-mode]")).toBeNull();
		expect(root.querySelectorAll("button.hand-tile")).toHaveLength(14);
	});
});

describe("the pass-and-play cover", () => {
	const midGame = () =>
		game({
			line: [[1, 2]],
			hands: [
				[
					[2, 3],
					[0, 0],
				],
				[[2, 5]],
			],
			boneyard: [[6, 6]],
		});

	it("is off by default", () => {
		startPass({ initial: midGame() });
		expect(root.querySelector(".cover")).toBeNull();
	});

	it("covers each turn, hides the other hand and reveals on a tap", () => {
		startPass({ cover: true, initial: midGame() });
		expect(root.querySelector(".cover .character")).not.toBeNull();
		expect(root.querySelectorAll("button.hand-tile")).toHaveLength(0);
		click(".cover");
		expect(root.querySelector(".cover")).toBeNull();
		expect(root.querySelectorAll(".seat.left button.hand-tile")).toHaveLength(
			2,
		);
		expect(root.querySelectorAll(".seat.right .back")).toHaveLength(1);
		click('[data-tile="2-3"]');
		expect(lineTiles()).toEqual(["1-2", "2-3"]);
		// The next player's turn starts covered.
		expect(root.querySelector(".cover")).not.toBeNull();
		expect(root.querySelectorAll(".back")).toHaveLength(2);
	});
});
