/** Motion timings and the ease (spec §6). Later motion slices add theirs here. */

/** Quick glide: quiet ease-out, no bounce. */
export const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
/** A tile slides from the hand to its place, and a ring fades where it lands. */
export const PLACE_MS = 260;
/** The other tiles slide to their new places at the same time. */
export const MAKE_ROOM_MS = 220;
/** Reduced motion: a placed tile fades in where it lands. */
export const REDUCED_FADE_MS = 160;

/** A drawn tile slides out of the basket into the hand, growing and fading in. */
export const DRAW_MS = 280;
/** Each further drawn tile starts this long after the one before. */
export const DRAW_STAGGER_MS = 110;
/** A tile that doesn't fit shakes side to side. */
export const SHAKE_MS = 220;
/** An open end's ring grows in (style.css uses the same), then keeps its slow pulse. */
export const END_GROW_MS = 180;

/** Ezana thinks (head tilts, three dots fade in turn), then she plays. */
export const THINK_MS = 900;
/** A whole move against Ezana: she thinks, then the tile travels. About this long. */
export const BOT_MOVE_MS = 1200;
/** The seat whose turn it is breathes in a slow swell, looping. */
export const BREATHE_MS = 1800;
/** A child who does nothing this long sees the playable tiles pulse. */
export const HINT_AFTER_MS = 8000;
/** Each playable tile swells once. */
export const HINT_MS = 600;

/** The result card grows in. */
export const CARD_GROW_MS = 400;
/** The winner jumps twice. */
export const WIN_JUMP_MS = 700;
/** The six pip symbols fly out and pop in one by one, all done in this long. */
export const WIN_MS = 1400;
/** One symbol's own pop. */
export const WIN_POP_MS = 400;
/** Reduced motion: the burst of symbols fades in. */
export const WIN_REDUCED_MS = 600;
/** "Great game!": the child fades up and gives a small nod. */
export const GREAT_MS = 700;
/** Reduced motion: "Great game!" only fades in. */
export const GREAT_REDUCED_MS = 400;
/** Ezana's small, kind hop. */
export const HOP_MS = 500;

/** How long until the last of `count` drawn tiles has landed. */
export function drawTotalMs(count: number, reduced: boolean): number {
	const each = reduced ? REDUCED_FADE_MS : DRAW_MS;
	return Math.max(count - 1, 0) * DRAW_STAGGER_MS + each;
}

/** Whether the device asks for no travelling or looping motion. */
export function prefersReducedMotion(): boolean {
	return (
		typeof window.matchMedia === "function" &&
		window.matchMedia("(prefers-reduced-motion: reduce)").matches
	);
}

function run(
	node: HTMLElement,
	keyframes: Keyframe[],
	duration: number,
	easing: string = EASE,
	delay = 0,
): void {
	// No Web Animations (old browsers, jsdom): the tile simply appears.
	if (typeof node.animate !== "function") return;
	node.animate(keyframes, { duration, easing, delay, fill: "backwards" });
}

/** Slide a tile that stayed on the table from where it was to where it is. */
export function slideFrom(node: HTMLElement, from: DOMRect): void {
	const to = node.getBoundingClientRect();
	const dx = from.left - to.left;
	const dy = from.top - to.top;
	if (dx === 0 && dy === 0) return;
	run(
		node,
		[
			{ transform: `translate(${dx}px, ${dy}px)` },
			{ transform: "translate(0, 0)" },
		],
		MAKE_ROOM_MS,
	);
}

/**
 * Send a placed tile from its spot in the hand into its place in the line,
 * turning and shrinking, with a soft white ring fading where it lands.
 * With reduced motion nothing travels: the tile fades in with a glow instead.
 */
export function placeFrom(
	node: HTMLElement,
	from: DOMRect,
	reduced: boolean,
): void {
	const landing = node.getBoundingClientRect();
	if (reduced) {
		run(
			node,
			[
				{ opacity: 0, boxShadow: "0 0 0 0 rgb(255 255 255 / 0)" },
				{
					opacity: 1,
					boxShadow: "0 0 18px 6px rgb(255 255 255 / 0.9)",
					offset: 0.5,
				},
				{ opacity: 1, boxShadow: "0 0 0 0 rgb(255 255 255 / 0)" },
			],
			REDUCED_FADE_MS,
			"ease-out",
		);
		return;
	}
	const lying = landing.width > landing.height;
	const small = Math.min(from.width, from.height);
	const scale = small / (Math.min(landing.width, landing.height) || small);
	const dx = from.left + from.width / 2 - (landing.left + landing.width / 2);
	const dy = from.top + from.height / 2 - (landing.top + landing.height / 2);
	const turn = lying ? "rotate(90deg)" : "rotate(0deg)";
	run(
		node,
		[
			{ transform: `translate(${dx}px, ${dy}px) ${turn} scale(${scale})` },
			{ transform: "translate(0, 0) rotate(0deg) scale(1)" },
		],
		PLACE_MS,
	);
	const ring = document.createElement("span");
	ring.className = "ring";
	ring.setAttribute("aria-hidden", "true");
	node.append(ring);
	if (typeof ring.animate !== "function") {
		ring.remove();
		return;
	}
	const fade = ring.animate([{ opacity: 1 }, { opacity: 0 }], {
		duration: PLACE_MS,
		easing: EASE,
		fill: "forwards",
	});
	fade.onfinish = () => ring.remove();
}

/**
 * Bring a drawn tile from the basket into the hand, growing and fading in.
 * `order` is its place among the tiles drawn together. With reduced motion
 * it fades in where it lands instead of travelling.
 */
export function drawFrom(
	node: HTMLElement,
	from: DOMRect,
	order: number,
	reduced: boolean,
): void {
	const delay = order * DRAW_STAGGER_MS;
	if (reduced) {
		run(
			node,
			[{ opacity: 0 }, { opacity: 1 }],
			REDUCED_FADE_MS,
			"ease-out",
			delay,
		);
		return;
	}
	const to = node.getBoundingClientRect();
	const dx = from.left + from.width / 2 - (to.left + to.width / 2);
	const dy = from.top + from.height / 2 - (to.top + to.height / 2);
	run(
		node,
		[
			{ opacity: 0, transform: `translate(${dx}px, ${dy}px) scale(0.3)` },
			{ opacity: 1, transform: "translate(0, 0) scale(1)" },
		],
		DRAW_MS,
		EASE,
		delay,
	);
}

/**
 * A tile that doesn't fit: a small side-to-side shake. With reduced motion
 * nothing moves; the tile blinks with a glow instead.
 */
export function shake(node: HTMLElement, reduced: boolean): void {
	if (reduced) {
		run(
			node,
			[
				{ boxShadow: "0 0 0 0 rgb(255 255 255 / 0)" },
				{ boxShadow: "0 0 18px 6px rgb(255 255 255 / 0.9)", offset: 0.5 },
				{ boxShadow: "0 0 0 0 rgb(255 255 255 / 0)" },
			],
			SHAKE_MS,
			"ease-in-out",
		);
		return;
	}
	run(
		node,
		[
			{ transform: "translateX(0)" },
			{ transform: "translateX(-6px)", offset: 0.25 },
			{ transform: "translateX(6px)", offset: 0.5 },
			{ transform: "translateX(-4px)", offset: 0.75 },
			{ transform: "translateX(0)" },
		],
		SHAKE_MS,
		"ease-in-out",
	);
}

/**
 * The 8-second hint: a playable tile swells once. With reduced motion it
 * glows instead, so the hint never rests on movement alone.
 */
export function hintPulse(node: HTMLElement, reduced: boolean): void {
	if (reduced) {
		run(
			node,
			[
				{ boxShadow: "0 0 0 3px #ffb800, 0 0 14px 4px #ffb800" },
				{
					boxShadow: "0 0 0 5px #ffb800, 0 0 30px 12px #ffb800",
					offset: 0.5,
				},
				{ boxShadow: "0 0 0 3px #ffb800, 0 0 14px 4px #ffb800" },
			],
			HINT_MS,
			"ease-in-out",
		);
		return;
	}
	run(
		node,
		[
			{ transform: "scale(1)" },
			{ transform: "scale(1.18)", offset: 0.5 },
			{ transform: "scale(1)" },
		],
		HINT_MS,
		"ease-in-out",
	);
}

/** The result card grows in (reduced motion: it fades in). */
export function cardGrow(card: HTMLElement, reduced: boolean): void {
	if (reduced) {
		run(card, [{ opacity: 0 }, { opacity: 1 }], REDUCED_FADE_MS, "ease-out");
		return;
	}
	run(
		card,
		[
			{ opacity: 0, transform: "scale(0.85)" },
			{ opacity: 1, transform: "scale(1)" },
		],
		CARD_GROW_MS,
	);
}

/**
 * A child's win: the winner jumps twice and the six pip symbols fly out from
 * them, popping in one by one over 1.4 s. With reduced motion nothing travels:
 * the symbols fade in together.
 */
export function celebrate(winner: HTMLElement, reduced: boolean): void {
	const symbols = [...winner.querySelectorAll<HTMLElement>(".pip-symbol")];
	if (reduced) {
		for (const symbol of symbols) {
			run(symbol, [{ opacity: 0 }, { opacity: 1 }], WIN_REDUCED_MS, "ease-out");
		}
		return;
	}
	const figure = winner.querySelector<HTMLElement>(".character");
	if (figure) {
		run(
			figure,
			[
				{ transform: "translateY(0)" },
				{ transform: "translateY(-26px)", offset: 0.25 },
				{ transform: "translateY(0)", offset: 0.5 },
				{ transform: "translateY(-26px)", offset: 0.75 },
				{ transform: "translateY(0)" },
			],
			WIN_JUMP_MS,
		);
	}
	const gap = (WIN_MS - WIN_POP_MS) / Math.max(symbols.length - 1, 1);
	symbols.forEach((symbol, order) => {
		const turn = (order * Math.PI) / 3;
		// The symbol starts at the winner and flies out to its place on the ring.
		const x = -Math.sin(turn) * 100;
		const y = Math.cos(turn) * 100;
		run(
			symbol,
			[
				{ opacity: 0, scale: "0.2", translate: `${x}px ${y}px` },
				{ opacity: 1, scale: "1", translate: "0 0" },
			],
			WIN_POP_MS,
			EASE,
			order * gap,
		);
	});
}

/** Ezana wins: a small, kind hop, no burst. With reduced motion she stays put. */
export function hop(winner: HTMLElement, reduced: boolean): void {
	if (reduced) return;
	const figure = winner.querySelector<HTMLElement>(".character");
	if (!figure) return;
	run(
		figure,
		[
			{ transform: "translateY(0)" },
			{ transform: "translateY(-14px)", offset: 0.5 },
			{ transform: "translateY(0)" },
		],
		HOP_MS,
	);
}

/**
 * "Great game!": the child fades up and gives a small nod; no confetti and no
 * words. With reduced motion it is a fade alone.
 */
export function greatGame(loser: HTMLElement, reduced: boolean): void {
	if (reduced) {
		run(loser, [{ opacity: 0 }, { opacity: 1 }], GREAT_REDUCED_MS, "ease-out");
		return;
	}
	run(
		loser,
		[
			{ opacity: 0, transform: "translateY(16px)" },
			{ opacity: 1, transform: "translateY(0)" },
		],
		GREAT_MS,
	);
	const figure = loser.querySelector<HTMLElement>(".character");
	if (!figure) return;
	run(
		figure,
		[
			{ transform: "rotate(0deg)" },
			{ transform: "rotate(7deg) translateY(4px)", offset: 0.5 },
			{ transform: "rotate(0deg)" },
		],
		GREAT_MS,
		"ease-in-out",
	);
}
