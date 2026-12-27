/**
 * Every sound in the game, made with the Web Audio API (spec §7): no audio
 * files and no voice. Audio wakes on the first tap; before that, and while
 * muted, nothing plays.
 */

export type Effect = "tap" | "place" | "draw" | "nofit";

const MUTED_KEY = "dominoes.muted";

/** One soft note: a sine wave with a quick fade in and a gentle fade out. */
interface Note {
	/** Pitch in hertz, and where it glides to by the end (optional). */
	freq: number;
	to?: number;
	/** Seconds after the effect starts. */
	at: number;
	/** Length in seconds. */
	length: number;
	/** Loudness, 0 to 1. Kept low: every effect is gentle. */
	volume: number;
	wave?: OscillatorType;
}

export const EFFECTS: Record<Effect, readonly Note[]> = {
	tap: [{ freq: 660, at: 0, length: 0.07, volume: 0.12 }],
	place: [
		{ freq: 330, to: 220, at: 0, length: 0.12, volume: 0.2, wave: "triangle" },
		{ freq: 523, at: 0.05, length: 0.1, volume: 0.1 },
	],
	draw: [
		{ freq: 392, at: 0, length: 0.09, volume: 0.12 },
		{ freq: 494, at: 0.08, length: 0.09, volume: 0.12 },
		{ freq: 587, at: 0.16, length: 0.12, volume: 0.12 },
	],
	nofit: [
		{ freq: 220, to: 180, at: 0, length: 0.18, volume: 0.12, wave: "triangle" },
	],
};

let context: AudioContext | null = null;
let master: GainNode | null = null;
let muted = loadMuted();
const listeners = new Set<(muted: boolean) => void>();

function loadMuted(): boolean {
	try {
		return localStorage.getItem(MUTED_KEY) === "1";
	} catch {
		return false;
	}
}

export function isMuted(): boolean {
	return muted;
}

export function setMuted(value: boolean): void {
	muted = value;
	try {
		localStorage.setItem(MUTED_KEY, value ? "1" : "0");
	} catch {
		// Storage may be blocked; the mute still holds for this visit.
	}
	if (master && context) master.gain.value = value ? 0 : 1;
	for (const listener of listeners) listener(value);
}

/** Wake the audio on a tap. Safe to call again; does nothing without Web Audio. */
export function wake(): void {
	if (!context) {
		const Ctor = globalThis.AudioContext;
		if (!Ctor) return;
		try {
			context = new Ctor();
		} catch {
			return;
		}
		master = context.createGain();
		master.gain.value = muted ? 0 : 1;
		master.connect(context.destination);
	}
	if (context.state === "suspended") void context.resume();
}

export function isAwake(): boolean {
	return context !== null;
}

/** Play an effect. Silent until awake and while muted. */
export function playEffect(effect: Effect): void {
	if (!context || !master || muted) return;
	const start = context.currentTime;
	for (const note of EFFECTS[effect]) {
		const osc = context.createOscillator();
		const gain = context.createGain();
		const from = start + note.at;
		const end = from + note.length;
		osc.type = note.wave ?? "sine";
		osc.frequency.setValueAtTime(note.freq, from);
		if (note.to) osc.frequency.linearRampToValueAtTime(note.to, end);
		gain.gain.setValueAtTime(0.0001, from);
		gain.gain.linearRampToValueAtTime(note.volume, from + 0.01);
		gain.gain.exponentialRampToValueAtTime(0.0001, end);
		osc.connect(gain).connect(master);
		osc.start(from);
		osc.stop(end + 0.02);
	}
}

const SPEAKER_ON =
	'<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 18H14L24 9V39L14 30H6Z" fill="currentColor"/><path d="M31 17Q36 24 31 31M36 12Q44 24 36 36" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>';
const SPEAKER_OFF =
	'<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 18H14L24 9V39L14 30H6Z" fill="currentColor"/><path d="M32 18L44 30M44 18L32 30" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>';

/**
 * Put the sound button in a fixed corner of `parent` (outside the app, so every
 * screen has it) and wake the audio on the first tap. Returns a stop function.
 */
export function mountSound(parent: HTMLElement): () => void {
	const button = document.createElement("button");
	button.type = "button";
	button.className = "sound-button";
	button.dataset.action = "sound";
	const show = (): void => {
		button.innerHTML = muted ? SPEAKER_OFF : SPEAKER_ON;
		button.setAttribute("aria-label", muted ? "Sound off" : "Sound on");
		button.setAttribute("aria-pressed", String(!muted));
	};
	const onTap = (event: Event): void => {
		wake();
		if (
			event.target instanceof Element &&
			event.target.closest(".sound-button")
		) {
			setMuted(!muted);
			if (!muted) playEffect("tap");
		}
	};
	listeners.add(show);
	show();
	parent.append(button);
	// Capture, so the wake comes before the app's own tap handlers run.
	document.addEventListener("pointerdown", wake, true);
	document.addEventListener("click", onTap, true);
	return () => {
		listeners.delete(show);
		document.removeEventListener("pointerdown", wake, true);
		document.removeEventListener("click", onTap, true);
		button.remove();
	};
}
