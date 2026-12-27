import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { renderApp } from "./app";

let root: HTMLElement;
let stop: (() => void) | undefined;

function click(selector: string): void {
	const node = root.querySelector<HTMLElement>(selector);
	if (!node) throw new Error(`No ${selector}`);
	node.click();
}

function open(): void {
	stop = renderApp(root, { rng: () => 0 });
}

const choices = () =>
	[...root.querySelectorAll<HTMLButtonElement>("[data-pick]")].map(
		(n) => n.dataset.pick,
	);
const selected = () =>
	root.querySelector<HTMLElement>(".choice.selected")?.dataset.pick;
const seatFigure = (seat: "left" | "right") =>
	root.querySelector<HTMLElement>(`.seat.${seat} .character`)?.dataset
		.character;

beforeEach(() => {
	localStorage.clear();
	root = document.createElement("div");
	document.body.append(root);
});

afterEach(() => {
	stop?.();
	root.remove();
	localStorage.clear();
});

describe("the character pick", () => {
	it("follows the mode, shows the four characters and no words", () => {
		open();
		click("[data-mode=bot]");
		expect(root.querySelector(".table")).toBeNull();
		expect(choices()).toEqual(["kokob", "saba", "lula", "hawi"]);
		expect(root.querySelectorAll("[data-action=go] svg")).toHaveLength(1);
		expect(root.textContent?.trim()).toBe("");
	});

	it("against Ezana: one pick, then the table shows it beside Ezana", () => {
		open();
		click("[data-mode=bot]");
		expect(selected()).toBe("kokob");
		click("[data-pick=lula]");
		expect(selected()).toBe("lula");
		click("[data-action=go]");
		expect(seatFigure("left")).toBe("lula");
		expect(seatFigure("right")).toBe("ezana");
	});

	it("remembers last time's pick", () => {
		open();
		click("[data-mode=bot]");
		click("[data-pick=hawi]");
		stop?.();
		open();
		click("[data-mode=bot]");
		expect(selected()).toBe("hawi");
		expect(JSON.parse(localStorage.getItem("dominoes.picks") ?? "[]")[0]).toBe(
			"hawi",
		);
	});

	it("in pass-and-play picks the left seat first, then the right", () => {
		open();
		click("[data-mode=pass]");
		click("[data-pick=saba]");
		click("[data-action=go]");
		expect(root.querySelector(".table")).toBeNull();
		click("[data-pick=hawi]");
		click("[data-action=go]");
		expect(seatFigure("left")).toBe("saba");
		expect(seatFigure("right")).toBe("hawi");
	});

	it("greys out the first pick for the second and refuses it", () => {
		open();
		click("[data-mode=pass]");
		click("[data-pick=kokob]");
		click("[data-action=go]");
		const taken = root.querySelector<HTMLButtonElement>("[data-pick=kokob]");
		expect(taken?.disabled).toBe(true);
		click("[data-pick=kokob]");
		expect(selected()).not.toBe("kokob");
		click("[data-action=go]");
		expect(seatFigure("left")).toBe("kokob");
		expect(seatFigure("right")).not.toBe("kokob");
	});

	it("moves the second seat off a saved pick the first now takes", () => {
		localStorage.setItem("dominoes.picks", JSON.stringify(["kokob", "lula"]));
		open();
		click("[data-mode=pass]");
		click("[data-pick=lula]");
		click("[data-action=go]");
		expect(selected()).not.toBe("lula");
		expect(
			root.querySelector<HTMLButtonElement>("[data-pick=lula]")?.disabled,
		).toBe(true);
	});

	it("ignores bad saved data", () => {
		localStorage.setItem("dominoes.picks", "{nonsense");
		open();
		click("[data-mode=bot]");
		expect(selected()).toBe("kokob");
	});

	it("leaves no placeholder circles at the table", () => {
		open();
		click("[data-mode=pass]");
		click("[data-action=go]");
		click("[data-action=go]");
		const figures = root.querySelectorAll(".seat .character");
		expect(figures).toHaveLength(2);
		for (const f of figures) expect(f.querySelector("svg")).not.toBeNull();
	});
});
