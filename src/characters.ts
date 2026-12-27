/** What a character is showing at a moment of play. */
export type Mood = "idle" | "your-turn" | "nice-move" | "cheer" | "good-sport";

export const MOODS: readonly Mood[] = [
	"idle",
	"your-turn",
	"nice-move",
	"cheer",
	"good-sport",
];

/** A character's id is its Latin name. The others join in later issues. */
export type CharacterId = "kokob";

export const CHARACTER_IDS: readonly CharacterId[] = ["kokob"];

type Art = (mood: Mood) => string;

const INK = "#4a2f5e";
const PEARL = "#fdf3fb";
const RAINBOW = ["#ff6f91", "#ff9f5a", "#7bd88f", "#5cc8f2", "#a98bf0"];

function eyes(mood: Mood): string {
	const iris = (x: number, r: number) =>
		`<circle cx="${x}" cy="54" r="${r}" fill="${INK}"/><circle cx="${x + r * 0.35}" cy="${54 - r * 0.35}" r="${r * 0.3}" fill="#fff"/>`;
	switch (mood) {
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

const ART: Record<CharacterId, Art> = { kokob };

/** A character drawn in a mood, as the markup of one SVG (no text in it). */
export function drawCharacter(id: CharacterId, mood: Mood): string {
	return `<svg viewBox="0 0 100 100" aria-hidden="true" data-character="${id}" data-mood="${mood}">${ART[id](mood)}</svg>`;
}
