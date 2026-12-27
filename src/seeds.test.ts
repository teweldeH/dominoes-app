import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderApp } from "./app";
import {
	drawOffer,
	loadMeadow,
	loadPending,
	pickOrder,
	THINGS,
} from "./meadow";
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

/** Counts up through the things so offers are predictable. */
function counting(): () => number {
	let n = 0;
	return () => (n++ % THINGS.length) / THINGS.length;
}

const seedIds = () =>
	[...root.querySelectorAll<HTMLElement>("[data-seed]")].map(
		(n) => n.dataset.seed,
	);

const options = () => ({
	rng: counting(),
	botDelayMs: 100,
	childDelayMs: 50,
});

function startBot(initial: Game): void {
	stop = renderApp(root, { ...options(), mode: "bot", initial });
}

function startPass(initial: Game): void {
	stop = renderApp(root, { ...options(), initial });
	click("[data-mode=pass]");
	click("[data-action=go]");
	click("[data-action=go]");
}

const childWins = () => game({ line: [[1, 2]], hands: [[[2, 3]], [[0, 0]]] });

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
	localStorage.clear();
});

describe("seeds after a game", () => {
	it("draws three things from the meadow's things, repeats allowed", () => {
		expect(drawOffer(() => 0)).toEqual(Array(3).fill("flower-red"));
		expect(drawOffer(() => 0.999)).toEqual(Array(3).fill("ladybird-blue"));
	});

	it("offers three things face up; the pick is planted and the meadow shows it", () => {
		startBot(childWins());
		click('[data-tile="2-3"]');
		click("[data-action=seeds]");
		expect(seedIds()).toHaveLength(3);
		const [picked] = seedIds();
		click(`[data-seed="${picked}"]`);
		expect(loadMeadow()).toEqual([picked]);
		expect(loadPending()).toEqual([]);
		expect(root.querySelectorAll("[data-mode]")).toHaveLength(2);
		expect(root.querySelectorAll(".meadow-thing")).toHaveLength(1);
	});

	it("earns a seed for a child who lost, and Ezana cheers the pick", () => {
		startBot(game({ line: [[1, 2]], hands: [[[1, 1]], [[2, 5]]], turn: BOT }));
		vi.advanceTimersByTime(200);
		click("[data-action=seeds]");
		expect(seedIds()).toHaveLength(3);
		expect(
			root.querySelector<HTMLElement>(".seed-cheer [data-character=ezana] svg")
				?.dataset.mood,
		).toBe("cheer");
		click("[data-seed]");
		expect(loadMeadow()).toHaveLength(1);
		expect(root.querySelector("[data-seed]")).toBeNull();
	});

	it("gives each child in pass-and-play one pick, one after the other", () => {
		startPass(childWins());
		click('[data-tile="2-3"]');
		const [one, two] = loadPending();
		expect(loadPending()).toHaveLength(2);
		click("[data-action=seeds]");
		expect(seedIds()).toEqual(one);
		click(`[data-seed="${one?.[0]}"]`);
		expect(seedIds()).toEqual(two);
		click(`[data-seed="${two?.[1]}"]`);
		expect(loadMeadow()).toEqual([one?.[0], two?.[1]]);
		expect(root.querySelectorAll("[data-mode]")).toHaveLength(2);
	});

	it("puts the child who didn't win first, and on a tie the one who went first", () => {
		expect(pickOrder(true, [CHILD], CHILD)).toEqual([BOT, CHILD]);
		expect(pickOrder(true, [BOT], CHILD)).toEqual([CHILD, BOT]);
		expect(pickOrder(true, [CHILD, BOT], CHILD)).toEqual([CHILD, BOT]);
		expect(pickOrder(true, [CHILD, BOT], BOT)).toEqual([BOT, CHILD]);
		expect(pickOrder(false, [CHILD], CHILD)).toEqual([CHILD]);
	});

	it("offers a tie in pass-and-play to both children", () => {
		startPass(
			game({ line: [[2, 2]], hands: [[[3, 3]], [[4, 4]]], turn: CHILD }),
		);
		vi.advanceTimersByTime(300);
		expect(root.querySelectorAll(".winner")).toHaveLength(2);
		expect(loadPending()).toHaveLength(2);
	});

	it("saves an unpicked seed and offers it again when the meadow opens", () => {
		startBot(childWins());
		click('[data-tile="2-3"]');
		const offer = loadPending()[0];
		expect(offer).toHaveLength(3);
		// The page is closed without a pick, then opened again.
		stop?.();
		root.replaceChildren();
		stop = renderApp(root, options());
		expect(seedIds()).toEqual(offer);
		click(`[data-seed="${offer?.[2]}"]`);
		expect(loadMeadow()).toEqual([offer?.[2]]);
		expect(root.querySelectorAll("[data-mode]")).toHaveLength(2);
	});

	it("keeps only the meadow and the pending pick, no names or history", () => {
		const keys = () =>
			Object.keys(localStorage)
				.filter((k) => k.startsWith("dominoes."))
				.sort();
		startBot(childWins());
		click('[data-tile="2-3"]');
		expect(keys()).toEqual(["dominoes.seeds"]);
		click("[data-action=seeds]");
		click("[data-seed]");
		expect(keys()).toEqual(["dominoes.meadow"]);
	});
});
