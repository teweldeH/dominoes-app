import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderApp } from "./app";
import { type BotView, chooseCleverMove, chooseEasyMove } from "./bot";
import botSource from "./bot.ts?raw";
import { BOT, CHILD, type Game, legalMovesFor, type Tile } from "./rules";

const played = (view: BotView): Tile | null => {
	const move = chooseCleverMove(view, () => 0);
	return move ? (view.hand[move.handIndex] ?? null) : null;
};

describe("Clever Ezana's choice", () => {
	it("plays a double before a heavier tile", () => {
		const hand: Tile[] = [
			[4, 6],
			[3, 3],
		];
		expect(played({ line: [[3, 4]], hand })).toEqual([3, 3]);
	});

	it("plays the heaviest tile when there is no double", () => {
		const hand: Tile[] = [
			[3, 0],
			[4, 6],
			[3, 1],
		];
		expect(played({ line: [[3, 4]], hand })).toEqual([4, 6]);
	});

	it("keeps a mix of numbers in hand", () => {
		// [1,4] and [5,0] weigh the same. Playing [1,4] keeps 5, 0 and 4;
		// playing [5,0] keeps only 1 and 4.
		const hand: Tile[] = [
			[5, 0],
			[1, 4],
			[4, 4],
		];
		expect(played({ line: [[1, 5]], hand })).toEqual([1, 4]);
	});

	it("leaves an open end showing a number the child drew on", () => {
		// Same weight and same mix: [1,4] to the left shows 4, [5,0] to the
		// right shows 0.
		const hand: Tile[] = [
			[5, 0],
			[1, 4],
		];
		const line: Tile[] = [[1, 5]];
		expect(played({ line, hand, childDrewOn: [4] })).toEqual([1, 4]);
		expect(played({ line, hand, childDrewOn: [0] })).toEqual([5, 0]);
	});

	it("picks the end of one tile by the number the child drew on", () => {
		// [1,3] fits either end of [1,3]... the left shows 3, the right shows 1.
		const line: Tile[] = [[1, 3]];
		const hand: Tile[] = [[1, 3]];
		const left = chooseCleverMove({ line, hand, childDrewOn: [3] }, () => 0);
		expect(left?.end).toBe("left"); // shows 3 and 3
		const right = chooseCleverMove({ line, hand, childDrewOn: [1] }, () => 0);
		expect(right?.end).toBe("right"); // shows 1 and 1
	});

	it("always plays a legal tile when it has one, at both levels", () => {
		const tiles: Tile[] = [
			[0, 0],
			[0, 3],
			[3, 3],
			[4, 6],
			[5, 5],
			[2, 6],
		];
		for (let seed = 0; seed < 30; seed++) {
			const line: Tile[] = [[seed % 7, (seed * 3) % 7]];
			const hand = tiles.slice(seed % 3, (seed % 3) + 4);
			const legal = legalMovesFor(line, hand);
			for (const choose of [chooseCleverMove, chooseEasyMove]) {
				const move = choose({ line, hand, childDrewOn: [1, 2] }, () => 0.5);
				if (legal.length === 0) expect(move).toBeNull();
				else expect(legal).toContainEqual(move);
			}
		}
	});

	it("reads only her hand, the line and the child's draws", () => {
		const seen = new Set<string | symbol>();
		const real: BotView = {
			line: [[3, 4]],
			hand: [
				[4, 6],
				[3, 3],
			],
			childDrewOn: [4],
		};
		const spy = new Proxy(real, {
			get(target, key, receiver) {
				seen.add(key);
				return Reflect.get(target, key, receiver);
			},
		});
		chooseCleverMove(spy, () => 0);
		expect(seen.size).toBeGreaterThan(0);
		for (const key of seen) {
			expect(["line", "hand", "childDrewOn"]).toContain(key);
		}
	});

	it("never mentions the child's hand or the boneyard in its code", () => {
		const code = botSource.replace(/\/\*[\s\S]*?\*\//g, "");
		expect(code).not.toMatch(/boneyard|hands|CHILD/);
	});
});

describe("Clever Ezana in the app", () => {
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

	function start(level: "easy" | "clever" | undefined, initial?: Game): void {
		stop = renderApp(root, {
			mode: "bot",
			initial,
			level,
			rng: () => 0,
			botDelayMs: 100,
			childDelayMs: 50,
		});
	}

	const click = (selector: string) =>
		root.querySelector<HTMLElement>(selector)?.click();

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

	it("defaults to Easy: Ezana wears no glasses", () => {
		start(undefined);
		expect(root.querySelector(".seat.right svg")).not.toBeNull();
		expect(root.querySelector("[data-glasses]")).toBeNull();
	});

	it("Clever Ezana wears her small round glasses", () => {
		start("clever");
		expect(root.querySelector('.seat.right [data-glasses="true"]')).not.toBe(
			null,
		);
		expect(root.querySelector('.seat.left [data-glasses="true"]')).toBeNull();
	});

	it("plays her heaviest tile on her turn", () => {
		start(
			"clever",
			game({
				line: [[1, 2]],
				hands: [
					[[1, 1]],
					[
						[2, 0],
						[2, 5],
						[1, 3],
					],
				],
				turn: BOT,
				boneyard: [[6, 6]],
			}),
		);
		vi.advanceTimersByTime(100);
		expect(lineTiles()).toEqual(["1-2", "2-5"]);
	});

	it("Easy still plays whichever tile her random pick lands on", () => {
		start(
			"easy",
			game({
				line: [[1, 2]],
				hands: [
					[[1, 1]],
					[
						[2, 0],
						[2, 5],
					],
				],
				turn: BOT,
				boneyard: [[6, 6]],
			}),
		);
		vi.advanceTimersByTime(100);
		expect(lineTiles()).toEqual(["1-2", "2-0"]);
	});

	it("remembers what the child drew on and leaves it showing", () => {
		// The child cannot play on 3 or 4, so she draws [3,5] and plays it to
		// the left: the ends are now 5 and 4. Ezana's two tiles weigh the same
		// and keep the same mix, but only [5,1] leaves a 4 (drawn on) showing.
		start(
			"clever",
			game({
				line: [[3, 4]],
				hands: [
					[[0, 0]],
					[
						[4, 2],
						[5, 1],
					],
				],
				turn: CHILD,
				boneyard: [[3, 5]],
			}),
		);
		vi.advanceTimersByTime(2000); // she draws, and the tile lands
		click('[data-tile="3-5"]');
		click('.end[data-end="left"]');
		vi.advanceTimersByTime(110); // Ezana plays once, before the child passes
		expect(lineTiles()).toEqual(["1-5", "5-3", "3-4"]);
	});
});
