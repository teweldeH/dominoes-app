import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderApp } from "./app";
import {
	CARD_GROW_MS,
	EASE,
	GREAT_MS,
	GREAT_REDUCED_MS,
	HOP_MS,
	WIN_JUMP_MS,
	WIN_MS,
	WIN_REDUCED_MS,
} from "./motion";
import { BOT, CHILD, type Game } from "./rules";

type Call = {
	node: HTMLElement;
	frames: Keyframe[];
	options: KeyframeAnimationOptions;
};

let calls: Call[];
let root: HTMLElement;
let stop: (() => void) | undefined;

beforeEach(() => {
	localStorage.clear();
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

function start(initial: Game): void {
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

const childWins = (): Game => ({
	line: [[1, 2]],
	hands: [[[2, 3]], [[4, 4]]],
	boneyard: [],
	turn: CHILD,
	outcome: null,
});

const ezanaWins = (): Game => ({
	line: [[1, 2]],
	hands: [[[1, 1]], [[2, 5]]],
	boneyard: [],
	turn: BOT,
	outcome: null,
});

const finishChild = () => {
	start(childWins());
	root.querySelector<HTMLElement>('[data-tile="2-3"]')?.click();
};

const has = (c: Call, selector: string) => c.node.matches(selector);
const symbolCalls = () => calls.filter((c) => has(c, ".pip-symbol"));
const transforms = (c?: Call) =>
	(c?.frames ?? []).some((f) => f.transform !== undefined);

describe("motion for the results", () => {
	it("keeps the numbers in the motion module", () => {
		expect(WIN_MS).toBe(1400);
		expect(GREAT_MS).toBe(700);
		expect(WIN_REDUCED_MS).toBe(600);
		expect(GREAT_REDUCED_MS).toBe(400);
	});

	it("a win grows the card, jumps the winner twice, pops six symbols in turn", () => {
		finishChild();
		const card = calls.find((c) => has(c, ".result"));
		expect(card?.options.duration).toBe(CARD_GROW_MS);
		expect(card?.options.easing).toBe(EASE);
		const jump = calls.find((c) => has(c, ".winner .character"));
		expect(jump?.options.duration).toBe(WIN_JUMP_MS);
		const grounded = (jump?.frames ?? []).filter(
			(f) => f.transform === "translateY(0)",
		);
		expect(grounded).toHaveLength(3);
		const symbols = symbolCalls();
		expect(symbols).toHaveLength(6);
		const delays = symbols.map((c) => Number(c.options.delay));
		expect(delays).toEqual([...delays].sort((a, b) => a - b));
		expect(new Set(delays).size).toBe(6);
		const last = symbols[5]?.options;
		expect(Number(last?.delay) + Number(last?.duration)).toBe(WIN_MS);
		for (const s of symbols) expect(s.options.easing).toBe(EASE);
	});

	it("plays once per game, not on every redraw", () => {
		finishChild();
		const before = calls.length;
		window.dispatchEvent(new Event("resize"));
		expect(calls).toHaveLength(before);
	});

	it("Ezana's win is a small hop with no burst, and the child nods", () => {
		start(ezanaWins());
		vi.advanceTimersByTime(100);
		expect(symbolCalls()).toHaveLength(0);
		const hop = calls.find((c) => has(c, ".winner.kind .character"));
		expect(hop?.options.duration).toBe(HOP_MS);
		const great = calls.find((c) => has(c, ".loser"));
		expect(great?.options.duration).toBe(GREAT_MS);
		expect(great?.frames[0]?.opacity).toBe(0);
		const nod = calls.find((c) => has(c, ".loser .character"));
		expect(nod?.options.duration).toBe(GREAT_MS);
	});

	it("reduced motion: the symbols only fade in and the winner stays put", () => {
		reduceMotion();
		finishChild();
		const symbols = symbolCalls();
		expect(symbols).toHaveLength(6);
		for (const s of symbols) {
			expect(s.options.duration).toBe(WIN_REDUCED_MS);
			expect(
				s.frames.some((f) => f.transform !== undefined || f.translate),
			).toBe(false);
		}
		expect(calls.some((c) => has(c, ".character"))).toBe(false);
	});

	it("reduced motion: Great game fades in, and Ezana does not hop", () => {
		reduceMotion();
		start(ezanaWins());
		vi.advanceTimersByTime(100);
		const great = calls.find((c) => has(c, ".loser"));
		expect(great?.options.duration).toBe(GREAT_REDUCED_MS);
		expect(transforms(great)).toBe(false);
		expect(calls.some((c) => has(c, ".character"))).toBe(false);
	});
});
