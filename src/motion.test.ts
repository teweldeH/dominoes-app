import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderApp } from "./app";
import {
	EASE,
	MAKE_ROOM_MS,
	PLACE_MS,
	placeFrom,
	REDUCED_FADE_MS,
} from "./motion";
import { CHILD, type Game } from "./rules";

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
		const g = game();
		g.hands[CHILD] = [
			[2, 3],
			[3, 6],
		];
		stop = renderApp(root, {
			mode: "bot",
			initial: g,
			rng: () => 0,
			botDelayMs: 100,
			childDelayMs: 50,
		});
		tap('[data-tile="2-3"]');
		// Ezana has no move and passes, so it is the child's turn mid-glide.
		vi.advanceTimersByTime(100);
		expect(root.querySelectorAll(".line-tile")).toHaveLength(2);
		tap('[data-tile="3-6"]');
		expect(root.querySelectorAll(".line-tile")).toHaveLength(2);
		vi.advanceTimersByTime(PLACE_MS);
		tap('[data-tile="3-6"]');
		expect(root.querySelectorAll(".line-tile")).toHaveLength(3);
	});

	it("with reduced motion nothing travels: a fade and a glow, no ring", () => {
		vi.stubGlobal("matchMedia", (q: string) => ({
			matches: q.includes("reduce"),
		}));
		start();
		tap('[data-tile="2-3"]');
		expect(calls).toHaveLength(1);
		const [fade] = calls;
		expect(fade?.node.dataset.tile).toBe("2-3");
		expect(fade?.options.duration).toBe(REDUCED_FADE_MS);
		expect(fade?.frames.some((f) => f.transform !== undefined)).toBe(false);
		expect(fade?.frames.some((f) => f.boxShadow !== undefined)).toBe(true);
	});
});
