/** What a character is showing at a moment of play. */
export type Mood =
	"idle" | "your-turn" | "nice-move" | "thinking" | "cheer" | "good-sport";

export const MOODS: readonly Mood[] = [
	"idle",
	"your-turn",
	"nice-move",
	"cheer",
	"good-sport",
];

/** A character's id is its Latin name. */
export type CharacterId = "kokob" | "saba" | "lula" | "hawi" | "ezana";

export const CHARACTER_IDS: readonly CharacterId[] = [
	"kokob",
	"saba",
	"lula",
	"hawi",
	"ezana",
];

/** The moods a character can show: Ezana alone also thinks. */
export function moodsFor(id: CharacterId): readonly Mood[] {
	return id === "ezana" ? [...MOODS, "thinking"] : MOODS;
}

/** How a character is drawn, beyond its mood. */
export interface DrawOptions {
	/** Small round glasses (Ezana only; used later for Clever). */
	glasses?: boolean;
}

type Art = (mood: Mood, options: DrawOptions) => string;

const INK = "#4a2f5e";
const PEARL = "#fdf3fb";
const RAINBOW = ["#ff6f91", "#ff9f5a", "#7bd88f", "#5cc8f2", "#a98bf0"];

function eyes(mood: Mood): string {
	const iris = (x: number, r: number, dx = 0, dy = 0) =>
		`<circle cx="${x + dx}" cy="${54 + dy}" r="${r}" fill="${INK}"/><circle cx="${x + dx + r * 0.35}" cy="${54 + dy - r * 0.35}" r="${r * 0.3}" fill="#fff"/>`;
	switch (mood) {
		case "thinking":
			return iris(38, 5, 3, -3) + iris(62, 5, 3, -3);
		case "nice-move":
		case "cheer":
			return [38, 62]
				.map(
					(x) =>
						`<path d="M${x - 6} 55Q${x} 46 ${x + 6} 55" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
				)
				.join("");
		case "good-sport":
			return [38, 62]
				.map(
					(x) =>
						`<path d="M${x - 6} 52Q${x} 59 ${x + 6} 52" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
				)
				.join("");
		case "your-turn":
			return iris(38, 6.5) + iris(62, 6.5);
		default:
			return iris(38, 5) + iris(62, 5);
	}
}

function mouth(mood: Mood): string {
	switch (mood) {
		case "cheer":
			return `<path d="M42 67Q50 82 58 67Z" fill="#c2456b" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
		case "nice-move":
			return `<path d="M42 67Q50 76 58 67" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
		case "good-sport":
			return `<path d="M44 68Q50 73 56 68" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
		case "your-turn":
			return `<ellipse cx="50" cy="68" rx="3.5" ry="3" fill="#c2456b"/>`;
		default:
			return `<path d="M44 67Q50 71 56 67" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
	}
}

function extras(mood: Mood): string {
	const star = (x: number, y: number, s: number, fill: string) =>
		`<path d="M${x} ${y - s}L${x + s * 0.3} ${y - s * 0.3}L${x + s} ${y}L${x + s * 0.3} ${y + s * 0.3}L${x} ${y + s}L${x - s * 0.3} ${y + s * 0.3}L${x - s} ${y}L${x - s * 0.3} ${y - s * 0.3}Z" fill="${fill}"/>`;
	switch (mood) {
		case "your-turn":
			return star(14, 18, 6, "#5cc8f2") + star(88, 26, 5, "#ff6f91");
		case "nice-move":
			return star(86, 20, 6, "#7bd88f");
		case "cheer":
			return (
				star(12, 16, 7, "#ff6f91") +
				star(90, 14, 7, "#5cc8f2") +
				star(8, 46, 4, "#a98bf0") +
				star(94, 44, 4, "#7bd88f")
			);
		case "thinking":
			// A bubble with three dots that fade in turn (style.css).
			return (
				`<rect class="think-bubble" x="66" y="2" width="32" height="18" rx="9" fill="#fff" stroke="${INK}" stroke-width="2"/>` +
				[74, 82, 90]
					.map(
						(x, i) =>
							`<circle class="think-dot" style="--i:${i}" cx="${x}" cy="11" r="2.4" fill="${INK}"/>`,
					)
					.join("")
			);
		case "good-sport":
			return `<ellipse cx="30" cy="63" rx="6" ry="3.5" fill="#ffb3c7"/><ellipse cx="70" cy="63" rx="6" ry="3.5" fill="#ffb3c7"/>`;
		default:
			return "";
	}
}

const kokob: Art = (mood) => {
	const mane = RAINBOW.map(
		(color, i) =>
			`<circle cx="${22 - i * 1}" cy="${30 + i * 11}" r="${11 - i * 0.6}" fill="${color}"/>`,
	).join("");
	const fringe = RAINBOW.slice(0, 4)
		.map(
			(color, i) =>
				`<circle cx="${30 + i * 8}" cy="30" r="8" fill="${color}"/>`,
		)
		.join("");
	// Horn: pearl with a rainbow spiral.
	const horn =
		`<path d="M50 2L41 32H59Z" fill="${PEARL}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>` +
		`<path d="M47.5 10L44 22" stroke="${RAINBOW[0]}" stroke-width="3" stroke-linecap="round"/>` +
		`<path d="M52.5 14L46 28" stroke="${RAINBOW[3]}" stroke-width="3" stroke-linecap="round"/>` +
		`<path d="M54.5 22L50 31" stroke="${RAINBOW[4]}" stroke-width="3" stroke-linecap="round"/>` +
		`<circle cx="50" cy="3.5" r="3.5" fill="${PEARL}" stroke="${INK}" stroke-width="1.5"/>`;
	// The nod: good-sport tips the head a little.
	const tilt = mood === "good-sport" ? ' transform="rotate(-5 50 70)"' : "";
	const lift = mood === "your-turn" ? ' transform="translate(0 -2)"' : "";
	return (
		extras(mood) +
		`<g${tilt}${lift}>` +
		mane +
		`<path d="M30 36Q50 24 70 36L76 62Q76 88 50 90Q24 88 24 62Z" fill="${PEARL}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>` +
		`<path d="M31 40L28 14L45 30Z" fill="${PEARL}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>` +
		`<path d="M69 40L72 14L55 30Z" fill="${PEARL}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>` +
		`<path d="M32 22L31 32L39 28Z" fill="#ffb3c7"/><path d="M68 22L69 32L61 28Z" fill="#ffb3c7"/>` +
		fringe +
		horn +
		eyes(mood) +
		`<circle cx="45" cy="74" r="1.6" fill="${INK}" opacity=".5"/><circle cx="55" cy="74" r="1.6" fill="${INK}" opacity=".5"/>` +
		mouth(mood) +
		"</g>"
	);
};

const SILVER = "#dfe5ee";
const SILVER_EDGE = "#9aa6ba";

/** The face the people of the cast share: same size and features as Kokob. */
function face(skin: string, mood: Mood): string {
	return (
		`<path d="M28 44Q50 30 72 44L76 62Q76 88 50 90Q24 88 24 62Z" fill="${skin}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>` +
		eyes(mood) +
		`<circle cx="45" cy="74" r="1.6" fill="${INK}" opacity=".5"/><circle cx="55" cy="74" r="1.6" fill="${INK}" opacity=".5"/>` +
		mouth(mood)
	);
}

function pose(mood: Mood, body: string): string {
	const tilt = mood === "good-sport" ? ' transform="rotate(-5 50 70)"' : "";
	const lift = mood === "your-turn" ? ' transform="translate(0 -2)"' : "";
	return `${extras(mood)}<g class="pose"${tilt}${lift}>${body}</g>`;
}

function blobs(points: number[][], fill: string): string {
	return points
		.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="${fill}"/>`)
		.join("");
}

const saba: Art = (mood) => {
	const skin = "#b87850";
	const hair = "#4a2f5e";
	const curls = blobs(
		[
			[20, 46],
			[17, 60],
			[21, 74],
			[80, 46],
			[83, 60],
			[79, 74],
			[28, 34],
			[72, 34],
		],
		hair,
	);
	const top = `<path d="M24 50Q22 22 50 20Q78 22 76 50Q70 36 50 34Q30 36 24 50Z" fill="${hair}"/>`;
	// Silver crown with pink gems.
	const crown =
		`<path d="M32 30L34 10L42 20L50 6L58 20L66 10L68 30Q50 36 32 30Z" fill="${SILVER}" stroke="${SILVER_EDGE}" stroke-width="2.5" stroke-linejoin="round"/>` +
		`<circle cx="50" cy="24" r="3.5" fill="#ff6f91" stroke="${INK}" stroke-width="1.2"/>` +
		`<circle cx="39" cy="27" r="2.4" fill="#ffb3c7"/><circle cx="61" cy="27" r="2.4" fill="#ffb3c7"/>` +
		`<circle cx="34" cy="10" r="2.5" fill="#ff6f91"/><circle cx="66" cy="10" r="2.5" fill="#ff6f91"/><circle cx="50" cy="6" r="2.5" fill="#ff6f91"/>`;
	return pose(mood, curls + top + face(skin, mood) + crown);
};

const lula: Art = (mood) => {
	const skin = "#d29a76";
	const hair = "#3fc1b0";
	const waves = blobs(
		[
			[18, 44],
			[15, 58],
			[19, 72],
			[23, 84],
			[82, 44],
			[85, 58],
			[81, 72],
			[77, 84],
		],
		hair,
	);
	const top = `<path d="M24 52Q22 24 50 22Q78 24 76 52Q68 38 50 36Q32 38 24 52Z" fill="${hair}"/>`;
	// A seashell and a pearl in her hair, fins for ears.
	const shell =
		`<path d="M36 26Q50 6 64 26Z" fill="#ffb3c7" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>` +
		`<path d="M50 24L50 12M43 24L40 15M57 24L60 15" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>` +
		`<circle cx="50" cy="29" r="3.5" fill="${PEARL}" stroke="${INK}" stroke-width="1.5"/>`;
	const fins =
		`<path d="M25 56L10 50L14 64L25 66Z" fill="#5cc8f2" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>` +
		`<path d="M75 56L90 50L86 64L75 66Z" fill="#5cc8f2" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
	return pose(mood, waves + fins + top + face(skin, mood) + shell);
};

const hawi: Art = (mood) => {
	const green = "#7bd88f";
	const deep = "#4fb56a";
	const belly = "#d9f7e0";
	// Soft pink back spikes behind the head, little pearl horns, round ears.
	const spikes = [28, 40, 50, 60, 72]
		.map(
			(x, i) =>
				`<path d="M${x - 6} 34L${x} ${i === 2 ? 8 : 14}L${x + 6} 34Z" fill="#ff8fab" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`,
		)
		.join("");
	const ears =
		`<path d="M22 58L8 48L12 68L24 70Z" fill="${deep}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>` +
		`<path d="M78 58L92 48L88 68L76 70Z" fill="${deep}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
	const horns =
		`<path d="M34 38L26 18L44 32Z" fill="${PEARL}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>` +
		`<path d="M66 38L74 18L56 32Z" fill="${PEARL}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;
	const head = `<path d="M26 46Q50 28 74 46L78 64Q78 90 50 90Q22 90 22 64Z" fill="${green}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;
	const snout = `<ellipse cx="50" cy="73" rx="17" ry="12" fill="${belly}"/>`;
	const dots = `<circle cx="36" cy="40" r="2.2" fill="${deep}"/><circle cx="50" cy="37" r="2.2" fill="${deep}"/><circle cx="64" cy="40" r="2.2" fill="${deep}"/>`;
	return pose(
		mood,
		spikes +
			ears +
			head +
			horns +
			dots +
			snout +
			eyes(mood) +
			`<circle cx="44" cy="73" r="1.6" fill="${INK}" opacity=".5"/><circle cx="56" cy="73" r="1.6" fill="${INK}" opacity=".5"/>` +
			mouth(mood),
	);
};

const ezana: Art = (mood, options) => {
	const feather = "#a98bf0";
	const light = "#d9cbfa";
	const beak = "#ff7a6b";
	const tufts =
		`<path d="M26 44L20 14L46 32Z" fill="${feather}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>` +
		`<path d="M74 44L80 14L54 32Z" fill="${feather}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;
	const wings =
		`<path d="M24 62Q8 66 10 86Q22 90 28 80Z" fill="${feather}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>` +
		`<path d="M76 62Q92 66 90 86Q78 90 72 80Z" fill="${feather}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;
	const body = `<path d="M24 50Q24 28 50 28Q76 28 76 50L78 68Q78 92 50 92Q22 92 22 68Z" fill="${feather}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;
	const tummy = `<ellipse cx="50" cy="82" rx="16" ry="8" fill="${light}"/>`;
	const discs = [38, 62]
		.map(
			(x) =>
				`<circle cx="${x}" cy="54" r="13" fill="#fff" stroke="${INK}" stroke-width="2"/>`,
		)
		.join("");
	const nose = `<path d="M44 64L56 64L50 74Z" fill="${beak}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
	const glasses = options.glasses
		? [38, 62]
				.map(
					(x) =>
						`<circle cx="${x}" cy="54" r="15" fill="none" stroke="${INK}" stroke-width="2.5"/>`,
				)
				.join("") +
			`<path d="M53 53Q50 50 47 53" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`
		: "";
	const art =
		tufts + wings + body + tummy + discs + eyes(mood) + nose + glasses;
	// Her cheer stays small and kind: one little star, no big burst.
	if (mood === "cheer") {
		return `<path d="M88 22L90 28L96 30L90 32L88 38L86 32L80 30L86 28Z" fill="#ff6f91"/><g>${art}</g>`;
	}
	return pose(mood, art);
};

const ART: Record<CharacterId, Art> = { kokob, saba, lula, hawi, ezana };

/** A character drawn in a mood, as the markup of one SVG (no text in it). */
export function drawCharacter(
	id: CharacterId,
	mood: Mood,
	options: DrawOptions = {},
): string {
	const glasses =
		id === "ezana" && options.glasses ? ' data-glasses="true"' : "";
	return `<svg viewBox="0 0 100 100" aria-hidden="true" data-character="${id}" data-mood="${mood}"${glasses}>${ART[id](mood, options)}</svg>`;
}
