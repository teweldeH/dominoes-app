import { describe, expect, it } from "vitest";
import { generateTiles, renderApp } from "./app";

describe("generateTiles", () => {
	it("makes 28 unique tiles in order", () => {
		const tiles = generateTiles();
		expect(tiles).toHaveLength(28);
		expect(new Set(tiles.map(([a, b]) => `${a}-${b}`)).size).toBe(28);
		expect(tiles[0]).toEqual([0, 0]);
		expect(tiles[1]).toEqual([0, 1]);
		expect(tiles[6]).toEqual([0, 6]);
		expect(tiles[7]).toEqual([1, 1]);
		expect(tiles[27]).toEqual([6, 6]);
		for (const [a, b] of tiles) expect(a).toBeLessThanOrEqual(b);
	});
});

describe("renderApp", () => {
	it("shows the app heading", () => {
		const root = document.createElement("div");
		renderApp(root);
		expect(root.querySelector("h1")?.textContent).toBe("Dominoes");
	});

	it("shows a tile count matching the rendered tiles", () => {
		const root = document.createElement("div");
		renderApp(root);
		const rendered = root.querySelectorAll(".tile").length;
		expect(rendered).toBe(28);
		expect(root.querySelector(".tile-count")?.textContent).toBe(
			`${rendered} tiles, ${generateTiles().filter(([a, b]) => a === b).length} doubles`,
		);
	});

	it("links 'File an issue' in the intro to the new issue page", () => {
		const root = document.createElement("div");
		renderApp(root);
		const intro = root.querySelector("p");
		const link = intro?.querySelector("a");
		expect(link?.textContent).toBe("File an issue");
		expect(link?.getAttribute("href")).toBe(
			"https://github.com/teweldeH/dominoes-app/issues/new",
		);
		expect(intro?.textContent).toBe(
			"Built by a software factory. File an issue to add a feature.",
		);
	});

	it("ends with a footer linking to the source repository", () => {
		const root = document.createElement("div");
		renderApp(root);
		const footer = root.querySelector("footer");
		expect(root.lastElementChild).toBe(footer);
		const link = footer?.querySelector("a");
		expect(link?.textContent).toBe("Source on GitHub");
		expect(link?.getAttribute("href")).toBe(
			"https://github.com/teweldeH/dominoes-app",
		);
	});

	it("renders a grid of all 28 labelled tiles after the intro", () => {
		const root = document.createElement("div");
		renderApp(root);
		const tiles = root.querySelectorAll(".tile-grid .tile");
		expect(tiles).toHaveLength(28);
		const label = (i: number) =>
			tiles[i]?.querySelector("[aria-label]")?.getAttribute("aria-label");
		expect(label(0)).toBe("Domino 0-0");
		expect(label(27)).toBe("Domino 6-6");
		const t25 = root.querySelector('[aria-label="Domino 2-5"]');
		expect(t25?.textContent).toBe("2|5");
		expect(root.querySelectorAll("ul > li")).toHaveLength(28);
		for (const li of root.querySelectorAll("ul > li"))
			expect(li.hasAttribute("role")).toBe(false);
		expect(t25?.getAttribute("role")).toBe("img");
		expect(t25?.parentElement?.tagName).toBe("LI");
		expect(root.querySelector("p")?.nextElementSibling?.className).toBe(
			"tile-grid",
		);
	});

	it("marks exactly the seven doubles with the double class", () => {
		const root = document.createElement("div");
		renderApp(root);
		const doubles = [...root.querySelectorAll(".tile.double")];
		expect(doubles).toHaveLength(7);
		const labels = doubles.map((el) =>
			el.querySelector("[aria-label]")?.getAttribute("aria-label"),
		);
		expect(labels).toEqual(
			[0, 1, 2, 3, 4, 5, 6].map((n) => `Domino ${n}-${n}`),
		);
		for (const li of root.querySelectorAll(".tile:not(.double)")) {
			const [a, b] = (li.textContent ?? "").split("|");
			expect(a).not.toBe(b);
		}
	});

	it("gives each tile a title with its pip total", () => {
		const root = document.createElement("div");
		renderApp(root);
		const tile = root.querySelector('[aria-label="Domino 4-5"]')?.parentElement;
		expect(tile?.getAttribute("title")).toBe("Total: 9");
		const zero = root.querySelector('[aria-label="Domino 0-0"]')?.parentElement;
		expect(zero?.getAttribute("title")).toBe("Total: 0");
		for (const li of root.querySelectorAll(".tile"))
			expect(li.getAttribute("title")).toMatch(/^Total: \d+$/);
	});
});
