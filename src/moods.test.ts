import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderApp } from "./app";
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

function start(mode: "bot" | "pass", initial: Game): void {
	stop = renderApp(root, {
		mode,
		initial,
		rng: () => 0,
		botDelayMs: 100,
		childDelayMs: 50,
	});
}

const mood = (selector: string) =>
	root.querySelector<HTMLElement>(`${selector} svg`)?.dataset.mood;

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

describe("Kokob at the table", () => {
	const midGame = game({
		line: [[1, 2]],
		hands: [
			[
				[2, 3],
				[5, 5],
			],
			[
				[1, 4],
				[6, 6],
			],
		],
	});

	it("sits in the child's seat, and Ezana takes the bot's seat", () => {
		start("bot", midGame);
		expect(
			root.querySelector('.seat.left [data-character="kokob"]'),
		).not.toBeNull();
		expect(
			root.querySelector('.seat.right [data-character="ezana"]'),
		).not.toBeNull();
		expect(root.querySelector("[data-glasses]")).toBeNull();
	});

	it("shows Ezana thinking while she chooses, then idle", () => {
		start("bot", { ...midGame, turn: BOT });
		expect(mood(".seat.right")).toBe("thinking");
		vi.advanceTimersByTime(100);
		expect(mood(".seat.right")).toBe("nice-move");
		vi.advanceTimersByTime(2000);
		expect(mood(".seat.right")).toBe("idle");
	});

	it("shows Ezana idle while the child has the turn", () => {
		start("bot", midGame);
		expect(mood(".seat.right")).toBe("idle");
	});

	it("draws a character in both seats in pass-and-play", () => {
		start("pass", midGame);
		expect(root.querySelector(".seat.left .character svg")).not.toBeNull();
		expect(root.querySelector(".seat.right .character svg")).not.toBeNull();
	});

	it("shows your-turn when lit, nice-move after a tile, then idle", () => {
		start("bot", midGame);
		expect(mood(".seat.left")).toBe("your-turn");
		root.querySelector<HTMLElement>('[data-tile="2-3"]')?.click();
		expect(mood(".seat.left")).toBe("nice-move");
		vi.advanceTimersByTime(50);
		expect(mood(".seat.left")).toBe("nice-move");
		vi.advanceTimersByTime(2000);
		expect(mood(".seat.left")).toBe("idle");
	});

	it("shows idle while Ezana has the turn", () => {
		start("bot", { ...midGame, turn: BOT });
		expect(mood(".seat.left")).toBe("idle");
	});
});

describe("the result card", () => {
	it("cheers for a winner", () => {
		start("bot", game({ line: [[2, 2]], hands: [[[2, 3]], [[4, 4]]] }));
		root.querySelector<HTMLElement>('[data-tile="2-3"]')?.click();
		root.querySelector<HTMLElement>("[data-end=left]")?.click();
		expect(mood(".winner .character")).toBe("cheer");
		expect(root.querySelector(".loser")).toBeNull();
	});

	it("shows good-sport for a child who lost", () => {
		start(
			"bot",
			game({ line: [[2, 2]], hands: [[[5, 6]], [[2, 3]]], turn: BOT }),
		);
		vi.advanceTimersByTime(100);
		expect(root.querySelector(".result")).not.toBeNull();
		expect(mood(".loser")).toBe("good-sport");
		expect(mood(".winner .character")).toBe("cheer");
		expect(
			root.querySelector('.winner [data-character="ezana"]'),
		).not.toBeNull();
	});
});
