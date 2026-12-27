import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let started = 0;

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
	state = "running";
	currentTime = 0;
	destination = new FakeNode();
	resume = vi.fn(() => Promise.resolve());
	createGain = () => new FakeNode();
	createOscillator = () => new FakeNode();
}

let stopSound: (() => void) | undefined;

beforeEach(() => {
	vi.resetModules();
	started = 0;
	localStorage.clear();
	document.body.replaceChildren();
	vi.useFakeTimers();
	vi.stubGlobal("AudioContext", FakeContext);
});

afterEach(() => {
	stopSound?.();
	stopSound = undefined;
	vi.useRealTimers();
	vi.unstubAllGlobals();
	vi.doUnmock("./settings");
});

const load = () => import("./sound");

describe("the rest of the effects", () => {
	it("has gentle your-turn, win, great-game and plant effects", async () => {
		const { EFFECTS } = await load();
		for (const name of ["yourturn", "win", "greatgame", "plant"] as const) {
			expect(EFFECTS[name].length).toBeGreaterThan(0);
			for (const note of EFFECTS[name]) {
				expect(note.volume).toBeLessThanOrEqual(0.25);
			}
		}
	});

	it("rises for a win and falls for great game", async () => {
		const { EFFECTS } = await load();
		const win = EFFECTS.win.map((n) => n.freq);
		expect(win).toEqual([...win].sort((a, b) => a - b));
		const first = EFFECTS.greatgame[0];
		const second = EFFECTS.greatgame[1];
		expect(first?.to ?? 0).toBeLessThan(first?.freq ?? 0);
		expect(second?.freq ?? 0).toBeLessThan(first?.freq ?? 0);
	});

	it("plays each new effect once awake", async () => {
		const sound = await load();
		stopSound = sound.mountSound(document.body);
		document.body.click();
		for (const name of ["yourturn", "win", "greatgame", "plant"] as const) {
			started = 0;
			sound.playEffect(name);
			expect(started).toBe(sound.EFFECTS[name].length);
		}
	});
});

describe("the music box", () => {
	it("uses a five-note scale", async () => {
		const { SCALE, TUNE } = await load();
		expect(SCALE).toHaveLength(5);
		for (const i of TUNE) expect(SCALE[i]).toBeDefined();
	});

	it("loops while on, and stops", async () => {
		const sound = await load();
		stopSound = sound.mountSound(document.body);
		document.body.click();
		sound.startMusic();
		expect(sound.isMusicPlaying()).toBe(true);
		expect(started).toBe(1);
		vi.advanceTimersByTime(sound.BEAT_MS * 3);
		expect(started).toBe(4);
		sound.stopMusic();
		vi.advanceTimersByTime(sound.BEAT_MS * 3);
		expect(started).toBe(4);
		expect(sound.isMusicPlaying()).toBe(false);
	});

	it("is silent when the sound button has muted", async () => {
		const sound = await load();
		stopSound = sound.mountSound(document.body);
		document.querySelector<HTMLElement>(".sound-button")?.click();
		started = 0;
		sound.startMusic();
		vi.advanceTimersByTime(sound.BEAT_MS * 3);
		expect(started).toBe(0);
	});

	it("stays off when the music setting is off, while effects play", async () => {
		vi.doMock("./settings", () => ({
			hintsOn: () => true,
			musicOn: () => false,
		}));
		const sound = await load();
		stopSound = sound.mountSound(document.body);
		document.body.click();
		sound.startMusic();
		expect(sound.isMusicPlaying()).toBe(false);
		sound.playEffect("tap");
		expect(started).toBe(1);
	});

	it("defaults to on", async () => {
		const { musicOn } = await import("./settings");
		expect(musicOn()).toBe(true);
	});

	it("plays during a game and not on the menu", async () => {
		const root = document.createElement("div");
		document.body.append(root);
		const sound = await load();
		const { renderApp } = await import("./app");
		const stop = renderApp(root, { rng: () => 0 });
		expect(sound.isMusicPlaying()).toBe(false);
		root.querySelector<HTMLElement>("[data-mode=bot]")?.click();
		expect(sound.isMusicPlaying()).toBe(false);
		root.querySelector<HTMLElement>("[data-action=go]")?.click();
		expect(sound.isMusicPlaying()).toBe(true);
		stop();
		expect(sound.isMusicPlaying()).toBe(false);
	});
});
