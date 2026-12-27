import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Game } from "./rules";
import { CHILD } from "./rules";

let started = 0;
let created = 0;

class FakeParam {
	value = 0;
	setValueAtTime = vi.fn();
	linearRampToValueAtTime = vi.fn();
	exponentialRampToValueAtTime = vi.fn();
}
class FakeNode {
	gain = new FakeParam();
	frequency = new FakeParam();
	type = "sine";
	connect(next: unknown) {
		return next;
	}
	start() {
		started++;
	}
	stop() {}
}
class FakeContext {
	state = "suspended";
	currentTime = 0;
	destination = new FakeNode();
	constructor() {
		created++;
	}
	resume = vi.fn(() => {
		this.state = "running";
		return Promise.resolve();
	});
	createGain = () => new FakeNode();
	createOscillator = () => new FakeNode();
}

let stopSound: (() => void) | undefined;

beforeEach(() => {
	vi.resetModules();
	started = 0;
	created = 0;
	localStorage.clear();
	document.body.replaceChildren();
});

afterEach(() => {
	stopSound?.();
	stopSound = undefined;
	vi.unstubAllGlobals();
	vi.doUnmock("./sound");
});

/** A fresh copy of the module, so the audio starts asleep. */
const load = () => import("./sound");

describe("effects", () => {
	it("has a short, gentle effect for tap, place, draw and no-fit", async () => {
		const { EFFECTS } = await load();
		for (const name of ["tap", "place", "draw", "nofit"] as const) {
			expect(EFFECTS[name].length).toBeGreaterThan(0);
			for (const note of EFFECTS[name]) {
				expect(note.volume).toBeLessThanOrEqual(0.25);
				expect(note.at + note.length).toBeLessThan(0.5);
			}
		}
	});
});

describe("waking", () => {
	it("makes no audio context and no sound before the first tap", async () => {
		vi.stubGlobal("AudioContext", FakeContext);
		const sound = await load();
		stopSound = sound.mountSound(document.body);
		sound.playEffect("tap");
		expect(created).toBe(0);
		expect(started).toBe(0);
		expect(sound.isAwake()).toBe(false);
	});

	it("wakes on the first tap, once, then plays", async () => {
		vi.stubGlobal("AudioContext", FakeContext);
		const sound = await load();
		stopSound = sound.mountSound(document.body);
		document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
		expect(created).toBe(1);
		expect(sound.isAwake()).toBe(true);
		sound.playEffect("place");
		expect(started).toBe(sound.EFFECTS.place.length);
		document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
		expect(created).toBe(1);
	});

	it("does not throw where Web Audio is missing", async () => {
		vi.stubGlobal("AudioContext", undefined);
		const sound = await load();
		stopSound = sound.mountSound(document.body);
		document.body.click();
		expect(() => sound.playEffect("tap")).not.toThrow();
	});
});

describe("the sound button", () => {
	it("is a speaker picture outside the app, with sound on at first", async () => {
		const sound = await load();
		stopSound = sound.mountSound(document.body);
		const button = document.querySelector<HTMLElement>(".sound-button");
		expect(button?.querySelector("svg")).not.toBeNull();
		expect(button?.getAttribute("aria-label")).toBe("Sound on");
		expect(sound.isMuted()).toBe(false);
	});

	it("mutes and unmutes everything", async () => {
		vi.stubGlobal("AudioContext", FakeContext);
		const sound = await load();
		stopSound = sound.mountSound(document.body);
		const button = document.querySelector<HTMLElement>(".sound-button");
		button?.click();
		expect(sound.isMuted()).toBe(true);
		expect(button?.getAttribute("aria-label")).toBe("Sound off");
		started = 0;
		sound.playEffect("tap");
		expect(started).toBe(0);
		button?.click();
		expect(sound.isMuted()).toBe(false);
		expect(button?.getAttribute("aria-label")).toBe("Sound on");
		sound.playEffect("tap");
		expect(started).toBeGreaterThan(0);
	});

	it("saves the mute state, and the saved state wins next visit", async () => {
		const first = await load();
		stopSound = first.mountSound(document.body);
		document.querySelector<HTMLElement>(".sound-button")?.click();
		expect(localStorage.getItem("dominoes.muted")).toBe("1");
		stopSound();
		vi.resetModules();
		const second = await load();
		expect(second.isMuted()).toBe(true);
		stopSound = second.mountSound(document.body);
		expect(
			document.querySelector(".sound-button")?.getAttribute("aria-label"),
		).toBe("Sound off");
	});
});

describe("effects in the game", () => {
	let root: HTMLElement;
	let stop: (() => void) | undefined;
	const played: string[] = [];

	const game = (parts: Partial<Game>): Game => ({
		line: [],
		hands: [[], []],
		boneyard: [],
		turn: CHILD,
		outcome: null,
		...parts,
	});

	beforeEach(() => {
		root = document.createElement("div");
		document.body.append(root);
		played.length = 0;
	});
	afterEach(() => {
		stop?.();
		vi.useRealTimers();
	});

	async function begin(initial: Game) {
		vi.doMock("./sound", async () => ({
			...(await vi.importActual<object>("./sound")),
			playEffect: (name: string) => played.push(name),
		}));
		const { renderApp } = await import("./app");
		stop = renderApp(root, {
			mode: "bot",
			initial,
			rng: () => 0,
			botDelayMs: 100,
			childDelayMs: 50,
		});
	}

	it("sounds no-fit, then place", async () => {
		await begin(
			game({
				line: [[3, 4]],
				hands: [
					[
						[4, 5],
						[1, 2],
					],
					[[5, 5]],
				],
				boneyard: [[6, 6]],
			}),
		);
		root.querySelector<HTMLElement>('[data-tile="1-2"]')?.click();
		expect(played).toEqual(["nofit"]);
		root.querySelector<HTMLElement>('[data-tile="4-5"]')?.click();
		expect(played).toEqual(["nofit", "place"]);
	});

	it("sounds a draw when a child with no move draws", async () => {
		vi.useFakeTimers();
		await begin(
			game({
				line: [[3, 3]],
				hands: [[[1, 2]], [[5, 5]]],
				boneyard: [[6, 6]],
			}),
		);
		vi.advanceTimersByTime(60);
		expect(played).toEqual(["draw"]);
	});

	it("sounds a tap on a menu button", async () => {
		vi.doMock("./sound", async () => ({
			...(await vi.importActual<object>("./sound")),
			playEffect: (name: string) => played.push(name),
		}));
		const { renderApp } = await import("./app");
		stop = renderApp(root, { rng: () => 0 });
		root.querySelector<HTMLElement>("[data-mode=bot]")?.click();
		expect(played).toEqual(["tap"]);
	});
});
