/** Tile art: ivory tiles, classic pips drawn as one symbol and color per number. */

const SVG_NS = "http://www.w3.org/2000/svg";

interface Symbol24 {
	name: string;
	color: string;
	/** Markup in a 24 x 24 box; paints with currentColor. */
	markup: string;
}

const petals = [
	[12, 5.5],
	[18.2, 10],
	[15.8, 17.3],
	[8.2, 17.3],
	[5.8, 10],
]
	.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.4"/>`)
	.join("");

export const SYMBOLS: readonly Symbol24[] = [
	{
		name: "sparkle",
		color: "#9a90c4",
		markup:
			'<path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" d="M12 2C12.8 8 16 11.2 22 12C16 12.8 12.8 16 12 22C11.2 16 8 12.8 2 12C8 11.2 11.2 8 12 2Z"/>',
	},
	{
		name: "heart",
		color: "#e0405a",
		markup:
			'<path d="M12 21C5 15.5 2 12 2 8.2C2 5.2 4.3 3 7 3C9 3 10.9 4.1 12 6C13.1 4.1 15 3 17 3C19.7 3 22 5.2 22 8.2C22 12 19 15.5 12 21Z"/>',
	},
	{
		name: "star",
		color: "#f08a24",
		markup:
			'<path d="M12 2.5L14.9 8.8L21.7 9.5L16.6 14.1L18.1 20.9L12 17.4L5.9 20.9L7.4 14.1L2.3 9.5L9.1 8.8Z"/>',
	},
	{
		name: "moon",
		color: "#e8c515",
		markup: '<path d="M15 2.5A9.5 9.5 0 1 0 21.5 16A7.5 7.5 0 0 1 15 2.5Z"/>',
	},
	{
		name: "leaf",
		color: "#3fa34d",
		markup:
			'<path d="M3.5 20.5C3.5 10 9.5 3.5 20.5 3.5C20.5 14.5 14 20.5 3.5 20.5Z"/><path fill="none" stroke="#fffaf0" stroke-width="1.3" stroke-linecap="round" d="M5 19C9 14 12.5 11 16 8.5"/>',
	},
	{
		name: "gem",
		color: "#3b82d6",
		markup:
			'<path d="M7 3.5H17L22 9.5L12 21L2 9.5Z"/><path fill="none" stroke="#fffaf0" stroke-width="1.2" stroke-linejoin="round" d="M2 9.5H22M9.5 3.5L8 9.5L12 21L16 9.5L14.5 3.5"/>',
	},
	{
		name: "flower",
		color: "#8e4fc9",
		markup: `${petals}<circle cx="12" cy="12" r="3.2" fill="#fffaf0"/>`,
	},
];

/** Pip centres on a 100 x 100 half, in the classic pattern. */
const A = 25;
const B = 50;
const C = 75;
const PIPS: readonly (readonly (readonly [number, number])[])[] = [
	[[B, B]],
	[[B, B]],
	[
		[A, A],
		[C, C],
	],
	[
		[A, A],
		[B, B],
		[C, C],
	],
	[
		[A, A],
		[C, A],
		[A, C],
		[C, C],
	],
	[
		[A, A],
		[C, A],
		[B, B],
		[A, C],
		[C, C],
	],
	[
		[A, A],
		[C, A],
		[A, B],
		[C, B],
		[A, C],
		[C, C],
	],
];

export function symbolColor(n: number): string {
	return SYMBOLS[n]?.color ?? "";
}

/** One half of a tile showing n; symbols stay upright whatever the tile does. */
export function renderHalf(n: number): SVGSVGElement {
	const symbol = SYMBOLS[n];
	const svg = document.createElementNS(SVG_NS, "svg");
	svg.setAttribute("viewBox", "0 0 100 100");
	svg.setAttribute("class", "half");
	svg.setAttribute("data-value", String(n));
	svg.setAttribute("aria-hidden", "true");
	if (!symbol) return svg;
	const size = n <= 1 ? 40 : 28;
	const pips = PIPS[n] ?? [];
	const inner = pips
		.map(([x, y]) => {
			const shift = `translate(${x - size / 2} ${y - size / 2}) scale(${size / 24})`;
			return `<g class="pip" transform="${shift}">${symbol.markup}</g>`;
		})
		.join("");
	svg.setAttribute("style", `color: ${symbol.color}; fill: ${symbol.color}`);
	svg.innerHTML = inner;
	return svg;
}

/** A tile's two halves, in the order given: top to bottom or left to right. */
export function renderTileFace(a: number, b: number): HTMLElement {
	const face = document.createElement("span");
	face.className = "face";
	face.append(renderHalf(a), renderHalf(b));
	return face;
}
