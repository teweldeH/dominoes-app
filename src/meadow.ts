/**
 * The meadow (spec §3): one shared patch of the garden for the device. Its
 * things are kept in order in local storage and drawn left to right, newest on
 * the right. Later issues add things to THINGS and plant them with `plant`.
 * No gold anywhere: gold means "playable" only.
 */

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

/** Everything the meadow can grow, in the pip colors first. */
export const THINGS: readonly Thing[] = [
	flower("red", "#e0405a", "#b32a42"),
	flower("orange", "#f08a24", "#c06512"),
	flower("yellow", "#e8c515", "#b89a0a"),
	flower("green", "#3fa34d", "#2b7a37"),
	flower("blue", "#3b82d6", "#2561a8"),
	flower("purple", "#8e4fc9", "#6c35a0"),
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
