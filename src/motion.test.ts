import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderApp } from "./app";
import {
	BOT_MOVE_MS,
	BREATHE_MS,
	DRAW_MS,
	DRAW_STAGGER_MS,
	drawFrom,
	drawTotalMs,
	EASE,
	END_GROW_MS,
	HINT_AFTER_MS,
	HINT_MS,
	MAKE_ROOM_MS,
	PLACE_MS,
	placeFrom,
	REDUCED_FADE_MS,
	SHAKE_MS,
	THINK_MS,
} from "./motion";
import { CHILD, type Game } from "./rules";

const hints = vi.hoisted(() => ({ on: true }));
vi.mock("./settings", () => ({
	hintsOn: () => hints.on,
	musicOn: () => false,
	botLevel: () => "easy",
	coverHands: () => false,
}));

const rect = (left: number, top: number, width: number, height: number) =>
	({
		left,
		top,
		width,
		height,
		right: left + width,
		bottom: top + height,
	}) as DOMRect;

type Call = {
	node: HTMLElement;
	frames: Keyframe[];
	options: KeyframeAnimationOptions;
};
let calls: Call[];
let root: HTMLElement;
let stop: (() => void) | undefined;

function game(): Game {
	return {
		line: [[1, 2]],
		hands: [
			[
				[2, 3],
				[5, 6],
			],
			[[4, 4]],
		],
		boneyard: [],
		turn: CHILD,
		outcome: null,
	};
}

beforeEach(() => {
	localStorage.clear();
	hints.on = true;
	vi.useFakeTimers();
	calls = [];
	Element.prototype.animate = function (frames, options) {
		calls.push({
			node: this as HTMLElement,
			frames: frames as Keyframe[],
			options: options as KeyframeAnimationOptions,
		});
		return { onfinish: null } as unknown as Animation;
	};
	root = document.createElement("div");
	document.body.append(root);
});

afterEach(() => {
	stop?.();
	root.remove();
	vi.useRealTimers();
	vi.unstubAllGlobals();
	// biome-ignore lint/suspicious/noExplicitAny: remove the test stub
	delete (Element.prototype as any).animate;
});

function start(): void {
	stop = renderApp(root, {
		mode: "bot",
		initial: game(),
		rng: () => 0,
		botDelayMs: 100,
		childDelayMs: 50,
	});
}

const tap = (selector: string) =>
	root.querySelector<HTMLElement>(selector)?.click();

const forTile = (tile: string) =>
	calls.filter((c) => c.node.dataset?.tile === tile);

describe("motion timings", () => {
	it("keeps the spec's numbers and ease in one place", () => {
		expect(EASE).toBe("cubic-bezier(0.16, 1, 0.3, 1)");
		expect(PLACE_MS).toBe(260);
		expect(MAKE_ROOM_MS).toBe(220);
		expect(REDUCED_FADE_MS).toBe(160);
	});
});

describe("placing a tile", () => {
	it("glides the placed tile in with the ease, and a ring fades", () => {
		start();
		tap('[data-tile="2-3"]');
		const placed = forTile("2-3");
		expect(placed).toHaveLength(1);
		expect(placed[0]?.options.duration).toBe(PLACE_MS);
		expect(placed[0]?.options.easing).toBe(EASE);
		const ring = calls.find((c) => c.node.className === "ring");
		expect(ring?.options.duration).toBe(PLACE_MS);
	});

	it("turns the tile as it travels from the hand", () => {
		const node = document.createElement("div");
		node.getBoundingClientRect = () => rect(100, 100, 80, 40);
		placeFrom(node, rect(0, 300, 30, 60), false);
		const first = calls[0]?.frames[0] as Keyframe;
		expect(String(first.transform)).toContain("rotate(90deg)");
		expect(String(first.transform)).toContain("scale(0.75)");
	});

	it("ignores taps while a tile is moving, then listens again", () => {
		// Pass-and-play: nobody else moves, so only the moving tile holds the taps.
		const g = game();
		g.hands = [
			[
				[2, 3],
				[5, 6],
			],
			[
				[3, 4],
				[6, 6],
			],
		];
		stop = renderApp(root, {
			mode: "pass",
			initial: g,
			rng: () => 0,
			botDelayMs: 100,
			childDelayMs: 50,
		});
		tap('[data-tile="2-3"]');
		expect(root.querySelectorAll(".line-tile")).toHaveLength(2);
		// The next player's 3-4 fits the line's end, but the first tile is still moving.
		vi.advanceTimersByTime(PLACE_MS - 1);
		tap('[data-tile="3-4"]');
		expect(root.querySelectorAll(".line-tile")).toHaveLength(2);
		vi.advanceTimersByTime(1);
		tap('[data-tile="3-4"]');
		expect(root.querySelectorAll(".line-tile")).toHaveLength(3);
	});

	it("with reduced motion nothing travels: a fade and a glow, no ring", () => {
		vi.stubGlobal("matchMedia", (q: string) => ({
			matches: q.includes("reduce"),
		}));
		start();
		tap('[data-tile="2-3"]');
		// The game ends here, so the results' own motion also runs: look at the tile's.
		const tileCalls = calls.filter((c) => c.node.dataset?.tile !== undefined);
		expect(tileCalls).toHaveLength(1);
		const [fade] = tileCalls;
		expect(fade?.node.dataset.tile).toBe("2-3");
		expect(fade?.options.duration).toBe(REDUCED_FADE_MS);
		expect(fade?.frames.some((f) => f.transform !== undefined)).toBe(false);
		expect(fade?.frames.some((f) => f.boxShadow !== undefined)).toBe(true);
	});
});

function drawGame(): Game {
	const g = game();
	g.hands[CHILD] = [[5, 6]];
	g.boneyard = [
		[2, 3],
		[3, 4],
	];
	return g;
}

function startFrom(initial: Game): void {
	stop = renderApp(root, {
		mode: "bot",
		initial,
		rng: () => 0,
		botDelayMs: 100,
		childDelayMs: 50,
	});
}

function reduceMotion(): void {
	vi.stubGlobal("matchMedia", (q: string) => ({
		matches: q.includes("reduce"),
	}));
}

describe("drawing from the basket", () => {
	it("keeps the draw numbers in the motion module", () => {
		expect(DRAW_MS).toBe(280);
		expect(DRAW_STAGGER_MS).toBe(110);
		expect(SHAKE_MS).toBe(220);
		expect(END_GROW_MS).toBe(180);
		expect(drawTotalMs(1, false)).toBe(280);
		expect(drawTotalMs(3, false)).toBe(500);
		expect(drawTotalMs(3, true)).toBe(380);
	});

	it("slides the drawn tile in, growing and fading, with the ease", () => {
		startFrom(drawGame());
		vi.advanceTimersByTime(50);
		const drawn = forTile("2-3");
		expect(drawn).toHaveLength(1);
		expect(drawn[0]?.options.duration).toBe(DRAW_MS);
		expect(drawn[0]?.options.easing).toBe(EASE);
		expect(drawn[0]?.frames[0]?.opacity).toBe(0);
		expect(String(drawn[0]?.frames[0]?.transform)).toContain("scale(0.3)");
		expect(drawn[0]?.frames[1]?.opacity).toBe(1);
	});

	it("staggers tiles drawn together by 110 ms", () => {
		const nodes = [0, 1, 2].map(() => document.createElement("div"));
		nodes.forEach((n, i) => {
			drawFrom(n, rect(0, 0, 10, 10), i, false);
		});
		expect(calls.map((c) => c.options.delay)).toEqual([0, 110, 220]);
	});

	it("ignores taps until the drawn tile lands", () => {
		const g = drawGame();
		g.boneyard = [[2, 3]];
		startFrom(g);
		vi.advanceTimersByTime(50);
		tap('[data-tile="2-3"]');
		expect(root.querySelectorAll(".line-tile")).toHaveLength(1);
		vi.advanceTimersByTime(DRAW_MS);
		tap('[data-tile="2-3"]');
		expect(root.querySelectorAll(".line-tile")).toHaveLength(2);
	});

	it("with reduced motion the drawn tile only fades in, 160 ms", () => {
		reduceMotion();
		startFrom(drawGame());
		vi.advanceTimersByTime(50);
		const [fade] = forTile("2-3");
		expect(fade?.options.duration).toBe(REDUCED_FADE_MS);
		expect(fade?.frames.some((f) => f.transform !== undefined)).toBe(false);
	});
});

describe("a tile that doesn't fit", () => {
	it("shakes side to side for 220 ms and nothing else happens", () => {
		start();
		tap('[data-tile="5-6"]');
		const shook = forTile("5-6");
		expect(shook).toHaveLength(1);
		expect(shook[0]?.options.duration).toBe(SHAKE_MS);
		expect(shook[0]?.frames.some((f) => f.transform !== undefined)).toBe(true);
		expect(root.querySelectorAll(".line-tile")).toHaveLength(1);
	});

	it("with reduced motion it glows instead of moving", () => {
		reduceMotion();
		start();
		tap('[data-tile="5-6"]');
		const [blink] = forTile("5-6");
		expect(blink?.frames.some((f) => f.transform !== undefined)).toBe(false);
		expect(blink?.frames.some((f) => f.boxShadow !== undefined)).toBe(true);
	});
});

describe("motion during play", () => {
	it("keeps the thinking, breathing and hint numbers in the motion module", () => {
		expect(THINK_MS).toBe(900);
		expect(BREATHE_MS).toBe(1800);
		expect(HINT_AFTER_MS).toBe(8000);
		expect(HINT_MS).toBe(600);
		// Thinking, then the tile travels: about 1.2 s in all.
		expect(Math.abs(THINK_MS + PLACE_MS - BOT_MOVE_MS)).toBeLessThan(100);
	});

	it("shows Ezana's three dots in a bubble while she thinks", () => {
		stop = renderApp(root, {
			mode: "bot",
			initial: { ...game(), turn: 1 },
			rng: () => 0,
		});
		expect(root.querySelectorAll(".seat.right .think-bubble")).toHaveLength(1);
		expect(root.querySelectorAll(".seat.right .think-dot")).toHaveLength(3);
	});

	it("swells each playable tile once after 8 quiet seconds, never again that turn", () => {
		start();
		vi.advanceTimersByTime(HINT_AFTER_MS - 1);
		expect(forTile("2-3")).toHaveLength(0);
		vi.advanceTimersByTime(1);
		const swell = forTile("2-3");
		expect(swell).toHaveLength(1);
		expect(swell[0]?.options.duration).toBe(HINT_MS);
		expect(swell[0]?.frames.some((f) => f.transform !== undefined)).toBe(true);
		// 5-6 fits nowhere, so it does not pulse.
		expect(forTile("5-6")).toHaveLength(0);
		vi.advanceTimersByTime(HINT_AFTER_MS * 3);
		expect(forTile("2-3")).toHaveLength(1);
	});

	it("waits for a child who is still doing something", () => {
		start();
		vi.advanceTimersByTime(HINT_AFTER_MS - 100);
		window.dispatchEvent(new Event("resize"));
		vi.advanceTimersByTime(HINT_AFTER_MS - 100);
		expect(forTile("2-3")).toHaveLength(0);
	});

	it("with reduced motion the hint is a glow, not a swell", () => {
		reduceMotion();
		start();
		vi.advanceTimersByTime(HINT_AFTER_MS);
		const [glow] = forTile("2-3");
		expect(glow?.frames.some((f) => f.transform !== undefined)).toBe(false);
		expect(glow?.frames.some((f) => f.boxShadow !== undefined)).toBe(true);
	});

	it("gives no hint when the hints setting is off", () => {
		hints.on = false;
		start();
		vi.advanceTimersByTime(HINT_AFTER_MS * 2);
		expect(forTile("2-3")).toHaveLength(0);
	});
});
