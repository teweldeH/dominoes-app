import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderApp } from "./app";
import { BOT, CHILD, type Game } from "./rules";
import { renderHalf, SYMBOLS } from "./tiles";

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

function start(initial?: Game, rng: () => number = () => 0): void {
	stop = renderApp(root, {
		mode: "bot",
		initial,
		rng,
		botDelayMs: 100,
		childDelayMs: 50,
	});
}

const mood = (selector: string) =>
	root.querySelector<HTMLElement>(`${selector} svg`)?.dataset.mood;

function click(selector: string): void {
	const node = root.querySelector<HTMLElement>(selector);
	if (!node) throw new Error(`No ${selector}`);
	node.click();
}

const lineTiles = () =>
	[...root.querySelectorAll<HTMLElement>(".line-tile")].map(
		(n) => n.dataset.tile,
	);

beforeEach(() => {
	localStorage.clear();
	vi.useFakeTimers();
	root = document.createElement("div");
	document.body.append(root);
});

afterEach(() => {
	stop?.();
	root.remove();
	vi.useRealTimers();
});

describe("the page", () => {
	it("opens straight into a game, with none of the old page", () => {
		start();
		expect(root.querySelector("h1")).toBeNull();
		expect(root.querySelector("footer")).toBeNull();
		expect(root.querySelector("a")).toBeNull();
		expect(root.querySelector(".tile-grid, .tile-count")).toBeNull();
		expect(root.textContent).not.toMatch(/[A-Za-z]{3}/);
	});

	it("deals 7 tiles each and shows 14 left in the basket", () => {
		start();
		expect(root.querySelectorAll("button.hand-tile")).toHaveLength(7);
		expect(root.querySelectorAll(".seat.right .back")).toHaveLength(7);
		expect(root.querySelector(".basket .count")?.textContent).toBe("14");
	});

	it("seats the child on the left and Ezana on the right, lighting the turn", () => {
		start();
		const seats = root.querySelectorAll<HTMLElement>(".seat");
		expect(seats[0]?.dataset.seat).toBe(String(CHILD));
		expect(seats[1]?.dataset.seat).toBe(String(BOT));
		expect(seats[0]?.classList.contains("lit")).toBe(true);
		expect(seats[1]?.classList.contains("lit")).toBe(false);
	});

	it("glows every tile on the first move", () => {
		start();
		expect(root.querySelectorAll(".hand-tile.playable")).toHaveLength(7);
	});
});

describe("tiles", () => {
	it("draws n pips of one symbol and color per number", () => {
		const colors = new Set<string>();
		for (let n = 0; n <= 6; n++) {
			const half = renderHalf(n);
			expect(half.querySelectorAll(".pip")).toHaveLength(Math.max(n, 1));
			colors.add(half.style.color);
		}
		expect(SYMBOLS).toHaveLength(7);
		expect(colors.size).toBe(7);
	});

	it("keeps the empty sparkle outline-only", () => {
		const half = renderHalf(0);
		expect(half.innerHTML).toContain('fill="none"');
		expect(half.querySelector("path")?.getAttribute("stroke")).toBe(
			"currentColor",
		);
	});

	it("never uses gold on a tile", () => {
		for (const symbol of SYMBOLS) {
			expect(symbol.color.toLowerCase()).not.toBe("#ffb800");
		}
	});

	it("lays doubles crosswise", () => {
		start(
			game({
				line: [
					[2, 2],
					[2, 5],
				],
				hands: [[[1, 1]], [[3, 3]]],
				turn: BOT,
			}),
		);
		const [double, plain] = root.querySelectorAll(".line-tile");
		expect(double?.classList.contains("double")).toBe(true);
		expect(plain?.classList.contains("double")).toBe(false);
	});
});

describe("the child's turn", () => {
	it("plays the first tile to the centre when tapped", () => {
		start(
			game({
				hands: [
					[
						[1, 2],
						[3, 4],
					],
					[[0, 0]],
				],
				boneyard: [[5, 5]],
			}),
		);
		click('[data-tile="1-2"]');
		expect(lineTiles()).toEqual(["1-2"]);
		expect(root.querySelectorAll("button.hand-tile")).toHaveLength(1);
	});

	it("places a tile that fits one end by itself", () => {
		start(
			game({
				line: [
					[1, 2],
					[2, 3],
				],
				hands: [[[3, 6]], [[0, 0]]],
				boneyard: [[5, 5]],
			}),
		);
		click('[data-tile="3-6"]');
		expect(lineTiles()).toEqual(["1-2", "2-3", "3-6"]);
	});

	it("asks for an end when a tile fits both, then places it", () => {
		start(
			game({
				line: [
					[1, 2],
					[2, 3],
				],
				hands: [
					[
						[1, 3],
						[6, 6],
					],
					[[0, 0]],
				],
				boneyard: [[5, 5]],
			}),
		);
		expect(root.querySelectorAll(".end.open")).toHaveLength(0);
		click('[data-tile="1-3"]');
		expect(lineTiles()).toEqual(["1-2", "2-3"]);
		expect(root.querySelectorAll(".end.open")).toHaveLength(2);
		click('.end[data-end="left"]');
		expect(lineTiles()).toEqual(["3-1", "1-2", "2-3"]);
	});

	it("does nothing yet for a tile that fits nowhere", () => {
		start(
			game({
				line: [[1, 2]],
				hands: [
					[
						[4, 4],
						[2, 6],
					],
					[[0, 0]],
				],
				boneyard: [[5, 5]],
			}),
		);
		expect(root.querySelectorAll(".hand-tile.playable")).toHaveLength(1);
		click('[data-tile="4-4"]');
		expect(lineTiles()).toEqual(["1-2"]);
		expect(root.querySelectorAll("button.hand-tile")).toHaveLength(2);
		expect(root.querySelectorAll(".end.open")).toHaveLength(0);
	});

	it("draws automatically until a tile plays", () => {
		start(
			game({
				line: [[1, 2]],
				hands: [[[4, 4]], [[0, 0]]],
				boneyard: [
					[5, 5],
					[2, 6],
					[0, 1],
				],
			}),
		);
		expect(root.querySelector(".basket .count")?.textContent).toBe("3");
		vi.advanceTimersByTime(50);
		expect(root.querySelector(".basket .count")?.textContent).toBe("2");
		vi.advanceTimersByTime(50);
		expect(root.querySelector(".basket .count")?.textContent).toBe("1");
		expect(root.querySelectorAll("button.hand-tile")).toHaveLength(3);
		// Now a tile plays: the child waits for a tap.
		vi.advanceTimersByTime(5000);
		expect(root.querySelector(".basket .count")?.textContent).toBe("1");
		expect(root.querySelector(".seat.left")?.classList.contains("lit")).toBe(
			true,
		);
	});

	it("passes automatically when the boneyard is empty", () => {
		start(
			game({
				line: [[1, 2]],
				hands: [
					[[4, 4]],
					[
						[2, 5],
						[0, 0],
					],
				],
			}),
		);
		vi.advanceTimersByTime(50);
		expect(root.querySelector(".seat.right")?.classList.contains("lit")).toBe(
			true,
		);
	});
});

describe("Ezana's turn", () => {
	it("plays a playable tile after a pause", () => {
		start(
			game({
				line: [[1, 2]],
				hands: [
					[[1, 1]],
					[
						[2, 5],
						[0, 0],
					],
				],
				turn: BOT,
				boneyard: [[6, 6]],
			}),
		);
		expect(lineTiles()).toEqual(["1-2"]);
		expect(root.querySelector(".seat.right")?.classList.contains("lit")).toBe(
			true,
		);
		vi.advanceTimersByTime(100);
		expect(lineTiles()).toEqual(["1-2", "2-5"]);
		expect(root.querySelector(".seat.left")?.classList.contains("lit")).toBe(
			true,
		);
	});

	it("ignores taps on the child's tiles while she thinks", () => {
		start(
			game({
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
		);
		expect(root.querySelectorAll(".hand-tile.playable")).toHaveLength(0);
		click('[data-tile="1-1"]');
		expect(lineTiles()).toEqual(["1-2"]);
	});

	it("draws when she cannot play", () => {
		start(
			game({
				line: [[1, 2]],
				hands: [[[1, 1]], [[4, 4]]],
				turn: BOT,
				boneyard: [
					[6, 6],
					[2, 3],
				],
			}),
		);
		vi.advanceTimersByTime(100);
		expect(root.querySelector(".basket .count")?.textContent).toBe("1");
		expect(root.querySelectorAll(".seat.right .back")).toHaveLength(2);
	});
});

describe("the result card", () => {
	it("shows the child winning, with a picture button to play again", () => {
		start(
			game({
				line: [[1, 2]],
				hands: [[[2, 3]], [[0, 0]]],
				boneyard: [[5, 5]],
			}),
		);
		expect(root.querySelector(".result")).toBeNull();
		click('[data-tile="2-3"]');
		expect(root.querySelector(".result")).not.toBeNull();
		const winners = root.querySelectorAll<HTMLElement>(".winner");
		expect([...winners].map((w) => w.dataset.winner)).toEqual([String(CHILD)]);
		expect(root.querySelector(".result")?.textContent?.trim()).toBe("");
		expect(root.querySelectorAll(".seat.lit")).toHaveLength(0);
	});

	it("shows Ezana winning", () => {
		start(
			game({
				line: [[1, 2]],
				hands: [[[1, 1]], [[2, 5]]],
				turn: BOT,
			}),
		);
		vi.advanceTimersByTime(100);
		const winners = root.querySelectorAll<HTMLElement>(".winner");
		expect([...winners].map((w) => w.dataset.winner)).toEqual([String(BOT)]);
	});

	it("shows both when a blocked game ties", () => {
		start(
			game({
				line: [[2, 2]],
				hands: [
					[[3, 3]],
					[
						[4, 4],
						[5, 5],
					],
				],
				boneyard: [[1, 1]],
			}),
		);
		vi.advanceTimersByTime(50);
		expect(root.querySelectorAll(".winner")).toHaveLength(2);
	});

	it("rings a winning child with the six pip symbols, in the cheer mood", () => {
		start(
			game({ line: [[1, 2]], hands: [[[2, 3]], [[0, 0]]], boneyard: [[5, 5]] }),
		);
		click('[data-tile="2-3"]');
		const winner = root.querySelector<HTMLElement>(".winner.celebration");
		const symbols = [...(winner?.querySelectorAll("[data-symbol]") ?? [])];
		expect(symbols.map((s) => (s as HTMLElement).dataset.symbol)).toEqual([
			"1",
			"2",
			"3",
			"4",
			"5",
			"6",
		]);
		expect(mood(".winner .character")).toBe("cheer");
		expect(root.querySelector(".loser")).toBeNull();
	});

	it("gives the losing child a quiet good-sport moment", () => {
		start(
			game({
				line: [[1, 2]],
				hands: [[[1, 1]], [[2, 5]]],
				turn: BOT,
			}),
		);
		vi.advanceTimersByTime(100);
		expect(mood(".loser")).toBe("good-sport");
		expect(root.querySelector(".loser .pip-symbol")).toBeNull();
		expect(root.querySelector(".celebration")).toBeNull();
		expect(root.querySelector(".result")?.textContent?.trim()).toBe("");
	});

	it("keeps Ezana's win small: no celebration, no symbols", () => {
		start(
			game({
				line: [[1, 2]],
				hands: [[[1, 1]], [[2, 5]]],
				turn: BOT,
			}),
		);
		vi.advanceTimersByTime(100);
		expect(mood(".winner .character")).toBe("cheer");
		expect(root.querySelector(".winner.kind")).not.toBeNull();
		expect(root.querySelector(".celebration")).toBeNull();
		expect(root.querySelector("[data-symbol]")).toBeNull();
	});

	it("celebrates a child in a tie against Ezana, and she cheers small", () => {
		start(
			game({
				line: [[2, 2]],
				hands: [[[3, 3]], [[4, 4]]],
				boneyard: [],
				turn: CHILD,
			}),
		);
		vi.advanceTimersByTime(200);
		expect(root.querySelectorAll(".winner")).toHaveLength(2);
		expect(root.querySelectorAll(".celebration")).toHaveLength(1);
		expect(root.querySelectorAll(".winner.kind")).toHaveLength(1);
	});

	it("celebrates both children in a pass-and-play tie", () => {
		stop = renderApp(root, {
			mode: "pass",
			initial: game({
				line: [[2, 2]],
				hands: [[[3, 3]], [[4, 4]]],
				boneyard: [],
				turn: CHILD,
			}),
			rng: () => 0,
			botDelayMs: 100,
			childDelayMs: 50,
		});
		vi.advanceTimersByTime(200);
		expect(root.querySelectorAll(".celebration")).toHaveLength(2);
		expect(root.querySelectorAll(".winner.kind")).toHaveLength(0);
	});

	it("goes on to the seed pick when the picture button is tapped", () => {
		start(
			game({
				line: [[1, 2]],
				hands: [[[2, 3]], [[0, 0]]],
			}),
		);
		click('[data-tile="2-3"]');
		click("[data-action=seeds]");
		expect(root.querySelector(".result")).toBeNull();
		expect(root.querySelectorAll("[data-seed]")).toHaveLength(3);
	});
});

describe("the house button", () => {
	const midGame = () =>
		game({
			line: [[1, 2]],
			hands: [
				[
					[2, 3],
					[4, 4],
				],
				[[0, 0]],
			],
		});
	const press = () =>
		root
			.querySelector(".house-button")
			?.dispatchEvent(new Event("pointerdown", { bubbles: true }));
	const release = () => window.dispatchEvent(new Event("pointerup"));

	it("is on the table, in the corner opposite the sound button", () => {
		start(midGame());
		expect(root.querySelector(".house-button")).not.toBeNull();
		const sheets = import.meta.glob("./style.css", {
			query: "?raw",
			import: "default",
			eager: true,
		});
		const css = String(Object.values(sheets)[0]);
		expect(css).toMatch(/\.sound-button\s*\{[^}]*right:/);
		expect(css).toMatch(/\.house-button\s*\{[^}]*left:/);
	});

	it("fills a ring while held and goes to the meadow after a second", () => {
		start(midGame());
		press();
		expect(root.querySelector(".house-button.holding")).not.toBeNull();
		vi.advanceTimersByTime(900);
		expect(root.querySelector(".table")).not.toBeNull();
		vi.advanceTimersByTime(150);
		expect(root.querySelector(".table")).toBeNull();
		expect(root.querySelector(".start")).not.toBeNull();
	});

	it("does nothing when let go early", () => {
		start(midGame());
		press();
		vi.advanceTimersByTime(500);
		release();
		expect(root.querySelector(".house-button.holding")).toBeNull();
		vi.advanceTimersByTime(2000);
		expect(root.querySelector(".table")).not.toBeNull();
	});

	it("does nothing on a quick tap", () => {
		start(midGame());
		click(".house-button");
		vi.advanceTimersByTime(2000);
		expect(root.querySelector(".table")).not.toBeNull();
	});

	it("earns nothing, loses nothing and offers no seed", () => {
		localStorage.setItem("dominoes.meadow", "keep");
		const before = JSON.stringify({ ...localStorage });
		start(midGame());
		press();
		vi.advanceTimersByTime(1100);
		expect(root.querySelector(".start")).not.toBeNull();
		expect(root.querySelector("[data-seed]")).toBeNull();
		expect(JSON.stringify({ ...localStorage })).toBe(before);
	});

	it("is gone once the game is over", () => {
		start(game({ line: [[1, 2]], hands: [[[2, 3]], [[0, 0]]] }));
		click('[data-tile="2-3"]');
		expect(root.querySelector(".house-button")).toBeNull();
	});
});
