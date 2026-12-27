/** Motion timings and the ease (spec §6). Later motion slices add theirs here. */

/** Quick glide: quiet ease-out, no bounce. */
export const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
/** A tile slides from the hand to its place, and a ring fades where it lands. */
export const PLACE_MS = 260;
/** The other tiles slide to their new places at the same time. */
export const MAKE_ROOM_MS = 220;
/** Reduced motion: a placed tile fades in where it lands. */
export const REDUCED_FADE_MS = 160;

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
): void {
	// No Web Animations (old browsers, jsdom): the tile simply appears.
	if (typeof node.animate !== "function") return;
	node.animate(keyframes, { duration, easing, fill: "backwards" });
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
