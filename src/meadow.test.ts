import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { renderApp } from "./app";
import { loadMeadow, plant, renderOffer, THINGS } from "./meadow";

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
		expect(THINGS.slice(0, 6).map((t) => t.id)).toEqual([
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

	it("adds mushrooms, butterflies, bees and ladybirds, each with its own art", () => {
		const ids = THINGS.map((t) => t.id);
		for (const kind of ["mushroom", "butterfly", "bee", "ladybird"]) {
			expect(
				ids.filter((id) => id.startsWith(`${kind}-`)).length,
			).toBeGreaterThanOrEqual(2);
		}
		expect(THINGS.length - 6).toBeGreaterThanOrEqual(10);
		expect(new Set(ids).size).toBe(ids.length);
		expect(new Set(THINGS.map((t) => t.svg)).size).toBe(THINGS.length);
		for (const thing of THINGS) {
			expect(thing.svg).toMatch(/^<svg viewBox="0 0 64 96"/);
			expect(thing.svg).not.toMatch(/NaN|undefined/);
		}
	});

	it("adds a pond and a cameo of each character, about 24 things in all", () => {
		const ids = THINGS.map((t) => t.id);
		expect(ids).toContain("pond");
		for (const who of ["kokob", "saba", "lula", "hawi", "ezana"]) {
			expect(ids).toContain(`cameo-${who}`);
			const art = THINGS.find((t) => t.id === `cameo-${who}`)?.svg ?? "";
			expect(art).toMatch(/^<svg viewBox="0 0 64 96"/);
			expect(art).toContain(`data-character="${who}"`);
		}
		expect(THINGS.length).toBeGreaterThanOrEqual(22);
		expect(THINGS.length).toBeLessThanOrEqual(26);
		expect(new Set(THINGS.map((t) => t.svg)).size).toBe(THINGS.length);
	});

	it("offers and grows the pond and cameos", () => {
		plant("pond");
		plant("cameo-hawi");
		stop = renderApp(root);
		expect(things()).toEqual(["pond", "cameo-hawi"]);
		expect(
			renderOffer(["pond", "cameo-saba", "cameo-ezana"]).children,
		).toHaveLength(3);
	});

	it("grows the new things like flowers", () => {
		plant("bee-green");
		plant("mushroom-red");
		plant("ladybird-blue");
		stop = renderApp(root);
		expect(things()).toEqual(["bee-green", "mushroom-red", "ladybird-blue"]);
		expect(root.querySelectorAll(".meadow-thing svg")).toHaveLength(3);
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
