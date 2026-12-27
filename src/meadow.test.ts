import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { renderApp } from "./app";
import { loadMeadow, plant, THINGS } from "./meadow";

let root: HTMLElement;
let stop: (() => void) | undefined;

beforeEach(() => {
	localStorage.clear();
	root = document.createElement("div");
	document.body.append(root);
});

afterEach(() => {
	stop?.();
	stop = undefined;
	root.remove();
	localStorage.clear();
});

const things = () =>
	[...root.querySelectorAll<HTMLElement>(".meadow-thing")].map(
		(n) => n.dataset.thing,
	);

describe("the meadow", () => {
	it("starts with a flower in each pip color, in order", () => {
		expect(THINGS.map((t) => t.id)).toEqual([
			"flower-red",
			"flower-orange",
			"flower-yellow",
			"flower-green",
			"flower-blue",
			"flower-purple",
		]);
	});

	it("draws no gold", () => {
		for (const thing of THINGS) {
			expect(thing.svg).not.toMatch(/#ffb800|gold/i);
		}
	});

	it("is the home screen, with both mode buttons and nothing planted", () => {
		stop = renderApp(root);
		expect(root.querySelector(".meadow")).not.toBeNull();
		expect(root.querySelectorAll("[data-mode]")).toHaveLength(2);
		expect(loadMeadow()).toEqual([]);
		expect(localStorage.getItem("dominoes.meadow")).toBeNull();
	});

	it("looks inviting when empty", () => {
		stop = renderApp(root);
		expect(things()).toEqual([]);
		expect(root.querySelector(".meadow-tuft svg")).not.toBeNull();
	});

	it("draws what has grown, in order, from local storage", () => {
		plant("flower-blue");
		plant("flower-red");
		plant("flower-blue");
		stop = renderApp(root);
		expect(things()).toEqual(["flower-blue", "flower-red", "flower-blue"]);
		expect(root.querySelectorAll(".meadow-thing svg")).toHaveLength(3);
		expect(root.querySelector(".meadow-tuft")).toBeNull();
	});

	it("skips unknown or unreadable saved things", () => {
		localStorage.setItem("dominoes.meadow", '["nope","flower-green",3]');
		expect(loadMeadow()).toEqual(["flower-green"]);
		localStorage.setItem("dominoes.meadow", "not json");
		expect(loadMeadow()).toEqual([]);
	});

	it("shows the newest part by scrolling to the far end", () => {
		// jsdom has no layout, so give every element a width to scroll to.
		Object.defineProperty(HTMLElement.prototype, "scrollWidth", {
			configurable: true,
			get: () => 500,
		});
		try {
			plant("flower-red");
			stop = renderApp(root);
			const meadow = root.querySelector<HTMLElement>(".meadow");
			expect(meadow).not.toBeNull();
			expect(meadow?.scrollLeft).toBe(500);
		} finally {
			Reflect.deleteProperty(HTMLElement.prototype, "scrollWidth");
		}
	});

	it("still starts a game from a mode button", () => {
		stop = renderApp(root);
		root.querySelector<HTMLElement>("[data-mode=bot]")?.click();
		expect(root.querySelector(".pick")).not.toBeNull();
	});
});
