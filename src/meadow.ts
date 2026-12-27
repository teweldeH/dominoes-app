/**
 * The meadow (spec §3): one shared patch of the garden for the device. Its
 * things are kept in order in local storage and drawn left to right, newest on
 * the right. Later issues add things to THINGS and plant them with `plant`.
 * No gold anywhere: gold means "playable" only.
 */

import { CHARACTER_IDS, type CharacterId, drawCharacter } from "./characters";

export interface Thing {
	id: string;
	/** Markup in a 64 x 96 box. */
	svg: string;
}

const MEADOW_KEY = "dominoes.meadow";

/** A flower on a stem: five petals round a cream heart. */
function flower(id: string, petal: string, edge: string): Thing {
	const petals = [
		[32, 20],
		[44, 28],
		[39.5, 42],
		[24.5, 42],
		[20, 28],
	]
		.map(
			([x, y]) =>
				`<circle cx="${x}" cy="${y}" r="10" fill="${petal}" stroke="${edge}" stroke-width="1.5"/>`,
		)
		.join("");
	return {
		id: `flower-${id}`,
		svg: `<svg viewBox="0 0 64 96" aria-hidden="true"><path d="M32 36C31 54 34 72 32 92" fill="none" stroke="#2f8f46" stroke-width="4" stroke-linecap="round"/><path d="M32 74C20 72 14 64 12 56C24 56 31 62 32 74Z" fill="#4cbf5f"/><path d="M33 64C44 62 50 54 52 46C41 46 34 53 33 64Z" fill="#3fa34d"/>${petals}<circle cx="32" cy="32" r="7" fill="#fffaf0" stroke="${edge}" stroke-width="1.5"/></svg>`,
	};
}

/** A toadstool on a stalk: a domed cap with cream spots. */
function mushroom(id: string, cap: string, edge: string, scale: number): Thing {
	const w = 26 * scale;
	const top = 92 - 48 * scale;
	const neck = top + 16 * scale;
	return {
		id: `mushroom-${id}`,
		svg: `<svg viewBox="0 0 64 96" aria-hidden="true"><path d="M${32 - 8 * scale} 92C${32 - 6 * scale} 80 ${32 - 5 * scale} 74 ${32 - 5 * scale} ${neck}L${32 + 5 * scale} ${neck}C${32 + 5 * scale} 74 ${32 + 6 * scale} 80 ${32 + 8 * scale} 92Z" fill="#fff4dc" stroke="#d9c7a3" stroke-width="1.5"/><path d="M${32 - w} ${top + 18 * scale}C${32 - w} ${top - 8 * scale} ${32 + w} ${top - 8 * scale} ${32 + w} ${top + 18 * scale}Z" fill="${cap}" stroke="${edge}" stroke-width="1.5"/><circle cx="${32 - 10 * scale}" cy="${top + 10 * scale}" r="${3 * scale}" fill="#fffaf0"/><circle cx="${32 + 6 * scale}" cy="${top + 5 * scale}" r="${3.5 * scale}" fill="#fffaf0"/><circle cx="${32 + 14 * scale}" cy="${top + 13 * scale}" r="${2.5 * scale}" fill="#fffaf0"/></svg>`,
	};
}

/** A butterfly resting on a stem: two pairs of wings and curled feelers. */
function butterfly(id: string, wing: string, edge: string): Thing {
	const wings = [
		"M32 52C18 28 6 36 10 50C12 58 24 58 32 52Z",
		"M32 52C46 28 58 36 54 50C52 58 40 58 32 52Z",
		"M32 52C20 54 14 66 20 70C26 74 32 64 32 52Z",
		"M32 52C44 54 50 66 44 70C38 74 32 64 32 52Z",
	]
		.map(
			(d) =>
				`<path d="${d}" fill="${wing}" stroke="${edge}" stroke-width="1.5"/>`,
		)
		.join("");
	return {
		id: `butterfly-${id}`,
		svg: `<svg viewBox="0 0 64 96" aria-hidden="true"><path d="M32 92C31 80 33 70 32 60" fill="none" stroke="#2f8f46" stroke-width="4" stroke-linecap="round"/>${wings}<circle cx="19" cy="45" r="4" fill="#fffaf0"/><circle cx="45" cy="45" r="4" fill="#fffaf0"/><ellipse cx="32" cy="50" rx="3" ry="11" fill="#5a3b6e"/><path d="M31 40C28 32 24 30 22 31M33 40C36 32 40 30 42 31" fill="none" stroke="#5a3b6e" stroke-width="1.5" stroke-linecap="round"/></svg>`,
	};
}

/** A bee over a stem: striped body, soft wings. Bodies are pale, never gold. */
function bee(id: string, body: string, stripe: string): Thing {
	return {
		id: `bee-${id}`,
		svg: `<svg viewBox="0 0 64 96" aria-hidden="true"><path d="M32 92C33 80 31 70 32 58" fill="none" stroke="#2f8f46" stroke-width="4" stroke-linecap="round"/><ellipse cx="24" cy="32" rx="9" ry="14" transform="rotate(-25 24 32)" fill="#dff1ff" stroke="#8fbfe8" stroke-width="1.5"/><ellipse cx="40" cy="32" rx="9" ry="14" transform="rotate(25 40 32)" fill="#dff1ff" stroke="#8fbfe8" stroke-width="1.5"/><ellipse cx="32" cy="46" rx="14" ry="11" fill="${body}" stroke="${stripe}" stroke-width="1.5"/><path d="M27 36V56M34 36V56M41 38V54" stroke="${stripe}" stroke-width="3.5" fill="none"/><circle cx="19" cy="44" r="6" fill="${stripe}"/><circle cx="17" cy="42" r="1.5" fill="#fffaf0"/></svg>`,
	};
}

/** A ladybird on a leaf: a domed shell with pips. */
function ladybird(
	id: string,
	shell: string,
	edge: string,
	size: number,
): Thing {
	const r = 14 * size;
	const cy = 74 - 6 * size;
	const pips = [
		[-0.45, -0.2, 0.2],
		[0.45, -0.2, 0.2],
		[-0.3, 0.45, 0.17],
		[0.3, 0.45, 0.17],
	]
		.map(
			([dx, dy, pr]) =>
				`<circle cx="${32 + (dx as number) * r}" cy="${cy + (dy as number) * r}" r="${(pr as number) * r}" fill="#3a2a4a"/>`,
		)
		.join("");
	return {
		id: `ladybird-${id}`,
		svg: `<svg viewBox="0 0 64 96" aria-hidden="true"><path d="M32 92C31 84 33 80 32 74" fill="none" stroke="#2f8f46" stroke-width="4" stroke-linecap="round"/><path d="M6 90C14 78 30 76 36 82C30 90 16 94 6 90Z" fill="#4cbf5f"/><circle cx="32" cy="${cy - r * 0.9}" r="${r * 0.45}" fill="#3a2a4a"/><ellipse cx="32" cy="${cy}" rx="${r}" ry="${r * 0.9}" fill="${shell}" stroke="${edge}" stroke-width="1.5"/><path d="M32 ${cy - r * 0.9}V${cy + r * 0.9}" stroke="${edge}" stroke-width="1.5"/>${pips}</svg>`,
	};
}

/** A small pond: sky-blue water with reeds, a lily pad and a lily. */
function pond(): Thing {
	return {
		id: "pond",
		svg: '<svg viewBox="0 0 64 96" aria-hidden="true"><ellipse cx="32" cy="80" rx="30" ry="13" fill="#6cc27a" stroke="#4cbf5f" stroke-width="1.5"/><ellipse cx="32" cy="80" rx="25" ry="9.5" fill="#7cc8f2" stroke="#3b9ad6" stroke-width="1.5"/><path d="M18 80Q26 77 34 80M30 84Q38 82 44 84" fill="none" stroke="#dff1ff" stroke-width="1.5" stroke-linecap="round"/><ellipse cx="42" cy="78" rx="6" ry="3" fill="#4cbf5f" stroke="#2b7a37" stroke-width="1"/><circle cx="42" cy="76.5" r="2" fill="#fdf3fb" stroke="#ff9fc0" stroke-width="1"/><ellipse cx="22" cy="83" rx="4.5" ry="2.2" fill="#3fa34d" stroke="#2b7a37" stroke-width="1"/><path d="M8 78C7 66 8 58 7 50M13 80C14 68 12 62 14 54" fill="none" stroke="#2f8f46" stroke-width="3" stroke-linecap="round"/><ellipse cx="7" cy="48" rx="2.5" ry="6" fill="#8a5a3a"/><ellipse cx="14" cy="52" rx="2.5" ry="6" fill="#8a5a3a"/></svg>',
	};
}

/** A character's cameo: their table art, small, on a tuft of grass. */
function cameo(id: CharacterId): Thing {
	return {
		id: `cameo-${id}`,
		svg: `<svg viewBox="0 0 64 96" aria-hidden="true"><path d="M4 94C8 84 10 80 12 76C16 84 18 90 20 94ZM16 94C20 82 26 76 32 72C38 82 42 88 48 94ZM44 94C48 86 52 82 58 78C58 86 56 90 56 94Z" fill="#4cbf5f"/><g transform="translate(0 28) scale(0.64)">${drawCharacter(id, "idle")}</g></svg>`,
	};
}

/** Everything the meadow can grow, in the pip colors first. */
export const THINGS: readonly Thing[] = [
	flower("red", "#e0405a", "#b32a42"),
	flower("orange", "#f08a24", "#c06512"),
	flower("yellow", "#e8c515", "#b89a0a"),
	flower("green", "#3fa34d", "#2b7a37"),
	flower("blue", "#3b82d6", "#2561a8"),
	flower("purple", "#8e4fc9", "#6c35a0"),
	mushroom("red", "#e0405a", "#b32a42", 1),
	mushroom("purple", "#8e4fc9", "#6c35a0", 0.7),
	mushroom("blue", "#3b82d6", "#2561a8", 0.85),
	butterfly("blue", "#7db5f0", "#2561a8"),
	butterfly("purple", "#b98ae6", "#6c35a0"),
	butterfly("orange", "#f6a85a", "#c06512"),
	bee("green", "#bfe8b0", "#2b7a37"),
	bee("blue", "#cfe4fa", "#2561a8"),
	ladybird("red", "#e0405a", "#b32a42", 1),
	ladybird("orange", "#f08a24", "#c06512", 0.8),
	ladybird("blue", "#3b82d6", "#2561a8", 0.9),
	pond(),
	...CHARACTER_IDS.map(cameo),
];

function isThingId(value: unknown): value is string {
	return THINGS.some((thing) => thing.id === value);
}

/** What has grown so far, oldest first. Anything unreadable or unknown is skipped. */
export function loadMeadow(): string[] {
	try {
		const saved: unknown = JSON.parse(localStorage.getItem(MEADOW_KEY) ?? "[]");
		return Array.isArray(saved) ? saved.filter(isThingId) : [];
	} catch {
		return [];
	}
}

/** Plant a thing in the next free spot, after everything already grown. */
export function plant(id: string): void {
	if (!isThingId(id)) return;
	try {
		localStorage.setItem(MEADOW_KEY, JSON.stringify([...loadMeadow(), id]));
	} catch {
		// Storage may be full or blocked; the meadow just stays as it was.
	}
}

const SEEDS_KEY = "dominoes.seeds";

/** Start a new meadow: clear what has grown and any pending seed pick, nothing else. */
export function clearMeadow(): void {
	try {
		localStorage.removeItem(MEADOW_KEY);
		localStorage.removeItem(SEEDS_KEY);
	} catch {
		// Storage may be blocked; the meadow just stays as it was.
	}
}

/**
 * The seats that pick a seed, in order. Against Ezana only the child (seat 0)
 * picks. In pass-and-play the child who didn't win picks first; if both won,
 * the one who went first does.
 */
export function pickOrder(
	passAndPlay: boolean,
	winners: readonly number[],
	opener: number,
): number[] {
	if (!passAndPlay) return [0];
	const lost = [0, 1].find((seat) => !winners.includes(seat));
	const first = lost ?? opener;
	return first === 0 ? [0, 1] : [1, 0];
}

/** Three things drawn at random from the meadow's things, repeats allowed. */
export function drawOffer(rng: () => number): string[] {
	return [0, 1, 2].map((): string => {
		const index = Math.min(
			THINGS.length - 1,
			Math.floor(rng() * THINGS.length),
		);
		return (THINGS[index] as Thing).id;
	});
}

/** Seed picks not yet made, in the order they are picked; each is three thing ids. */
export function loadPending(): string[][] {
	try {
		const saved: unknown = JSON.parse(localStorage.getItem(SEEDS_KEY) ?? "[]");
		if (!Array.isArray(saved)) return [];
		return saved.filter(
			(offer): offer is string[] =>
				Array.isArray(offer) && offer.length === 3 && offer.every(isThingId),
		);
	} catch {
		return [];
	}
}

export function savePending(offers: readonly string[][]): void {
	try {
		if (offers.length === 0) localStorage.removeItem(SEEDS_KEY);
		else localStorage.setItem(SEEDS_KEY, JSON.stringify(offers));
	} catch {
		// Storage may be full or blocked; the offer is simply not kept.
	}
}

/** Plant the picked thing and finish the first pending offer. */
export function pickSeed(id: string): void {
	const [offer, ...rest] = loadPending();
	if (!offer?.includes(id)) return;
	plant(id);
	savePending(rest);
}

/** One offer's three things, face up, as buttons. */
export function renderOffer(offer: readonly string[]): HTMLElement {
	const row = document.createElement("div");
	row.className = "seed-choices";
	for (const id of offer) {
		const thing = THINGS.find((t) => t.id === id);
		if (!thing) continue;
		const button = document.createElement("button");
		button.type = "button";
		button.className = "seed-choice";
		button.dataset.seed = id;
		button.setAttribute("aria-label", id);
		button.innerHTML = thing.svg;
		row.append(button);
	}
	return row;
}

const HILLS =
	'<svg class="hills" viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 100V55C60 30 120 30 200 52C280 74 340 70 400 46V100Z" fill="#8fd694"/><path d="M0 100V72C80 54 150 56 220 70C290 84 350 78 400 66V100Z" fill="#6cc27a"/></svg>';

const TUFT =
	'<svg viewBox="0 0 64 48" aria-hidden="true"><path d="M8 46C10 30 12 22 14 14C20 26 22 36 22 46Z M24 46C26 26 30 14 34 6C38 18 40 34 40 46Z M42 46C44 34 48 26 54 20C54 30 52 38 52 46Z" fill="#4cbf5f"/></svg>';

/** The meadow's scrolling strip: grass, then each grown thing in order. */
export function renderMeadow(): HTMLElement {
	const scroll = document.createElement("div");
	scroll.className = "meadow";
	const strip = document.createElement("div");
	strip.className = "meadow-strip";
	strip.innerHTML = HILLS;
	const grown = loadMeadow();
	grown.forEach((id, index) => {
		const thing = THINGS.find((t) => t.id === id);
		if (!thing) return;
		const spot = document.createElement("div");
		spot.className = "meadow-thing";
		spot.dataset.thing = id;
		spot.dataset.order = String(index);
		spot.innerHTML = thing.svg;
		strip.append(spot);
	});
	// An empty meadow is still a pleasant place: a little grass and room to grow.
	if (grown.length === 0) {
		const tuft = document.createElement("div");
		tuft.className = "meadow-tuft";
		tuft.innerHTML = TUFT;
		strip.append(tuft);
	}
	scroll.append(strip);
	return scroll;
}

/** Show the newest part: scroll to the far right end. */
export function showNewest(scroll: HTMLElement): void {
	scroll.scrollLeft = scroll.scrollWidth;
}
