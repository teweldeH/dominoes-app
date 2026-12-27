// The Draw game, double-six set. No DOM here.

export type Tile = readonly [number, number];
export type Seat = 0 | 1;
export type End = "left" | "right";
export type Rng = () => number;

/** Seat 0 is the child, seat 1 is the bot. */
export const CHILD: Seat = 0;
export const BOT: Seat = 1;
export const HAND_SIZE = 7;

export interface Move {
	/** Index of the tile in the mover's hand. */
	handIndex: number;
	end: End;
}

export interface Outcome {
	winners: Seat[];
	reason: "emptied" | "blocked";
}

export interface Game {
	/** Tiles in line order, each oriented as laid: [left value, right value]. */
	line: Tile[];
	hands: [Tile[], Tile[]];
	boneyard: Tile[];
	turn: Seat;
	outcome: Outcome | null;
}

export function generateTiles(max = 6): Tile[] {
	const tiles: Tile[] = [];
	for (let a = 0; a <= max; a++) {
		for (let b = a; b <= max; b++) tiles.push([a, b]);
	}
	return tiles;
}

export function shuffle<T>(items: readonly T[], rng: Rng): T[] {
	const out = [...items];
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(rng() * (i + 1));
		[out[i], out[j]] = [out[j] as T, out[i] as T];
	}
	return out;
}

/** Deal 7 tiles each; `first` (the child by default) goes first and may play any tile. */
export function newGame(rng: Rng = Math.random, first: Seat = CHILD): Game {
	const tiles = shuffle(generateTiles(), rng);
	const byValue = (a: Tile, b: Tile) => a[0] - b[0] || a[1] - b[1];
	return {
		line: [],
		hands: [
			tiles.slice(0, HAND_SIZE).sort(byValue),
			tiles.slice(HAND_SIZE, 2 * HAND_SIZE).sort(byValue),
		],
		boneyard: tiles.slice(2 * HAND_SIZE),
		turn: first,
		outcome: null,
	};
}

/** The numbers showing at the two open ends, or null before the first tile. */
export function openEnds(line: readonly Tile[]): [number, number] | null {
	const first = line[0];
	const last = line[line.length - 1];
	if (!first || !last) return null;
	return [first[0], last[1]];
}

/** The ends of the line a tile may be played to. */
export function endsFor(line: readonly Tile[], tile: Tile): End[] {
	const ends = openEnds(line);
	// The first tile goes in the centre; "right" is as good as any end.
	if (!ends) return ["right"];
	const out: End[] = [];
	if (tile[0] === ends[0] || tile[1] === ends[0]) out.push("left");
	if (tile[0] === ends[1] || tile[1] === ends[1]) out.push("right");
	return out;
}

export function legalMovesFor(
	line: readonly Tile[],
	hand: readonly Tile[],
): Move[] {
	return hand.flatMap((tile, handIndex) =>
		endsFor(line, tile).map((end): Move => ({ handIndex, end })),
	);
}

export function legalMoves(game: Game, seat: Seat = game.turn): Move[] {
	return legalMovesFor(game.line, game.hands[seat]);
}

/** The tile as it lies in the line when played to an end. */
export function orient(line: readonly Tile[], tile: Tile, end: End): Tile {
	const ends = openEnds(line);
	if (!ends) return tile;
	if (end === "right") return tile[0] === ends[1] ? tile : [tile[1], tile[0]];
	return tile[1] === ends[0] ? tile : [tile[1], tile[0]];
}

function other(seat: Seat): Seat {
	return seat === CHILD ? BOT : CHILD;
}

function withHand(game: Game, seat: Seat, hand: Tile[]): [Tile[], Tile[]] {
	return seat === CHILD ? [hand, game.hands[1]] : [game.hands[0], hand];
}

/** Decide whether the game has ended. */
function settle(game: Game): Game {
	for (const seat of [CHILD, BOT] as const) {
		if (game.hands[seat].length === 0) {
			return { ...game, outcome: { winners: [seat], reason: "emptied" } };
		}
	}
	if (
		game.boneyard.length === 0 &&
		legalMoves(game, CHILD).length === 0 &&
		legalMoves(game, BOT).length === 0
	) {
		const c = game.hands[CHILD].length;
		const b = game.hands[BOT].length;
		const winners: Seat[] = c < b ? [CHILD] : b < c ? [BOT] : [CHILD, BOT];
		return { ...game, outcome: { winners, reason: "blocked" } };
	}
	return game;
}

function assertOpen(game: Game): void {
	if (game.outcome) throw new Error("The game is over");
}

/** The player on turn plays a tile from their hand to an end. */
export function play(game: Game, move: Move): Game {
	assertOpen(game);
	const seat = game.turn;
	const tile = game.hands[seat][move.handIndex];
	if (!tile || !endsFor(game.line, tile).includes(move.end)) {
		throw new Error("Illegal move");
	}
	const placed = orient(game.line, tile, move.end);
	const hand = game.hands[seat].filter((_, i) => i !== move.handIndex);
	return settle({
		...game,
		line: move.end === "left" ? [placed, ...game.line] : [...game.line, placed],
		hands: withHand(game, seat, hand),
		turn: other(seat),
	});
}

/** The player on turn, who cannot play, takes the top tile of the boneyard. */
export function draw(game: Game): Game {
	assertOpen(game);
	const [tile, ...rest] = game.boneyard;
	if (!tile || legalMoves(game).length > 0) throw new Error("Cannot draw");
	const seat = game.turn;
	return settle({
		...game,
		boneyard: rest,
		hands: withHand(game, seat, [...game.hands[seat], tile]),
	});
}

/** The player on turn, who cannot play and cannot draw, passes. */
export function pass(game: Game): Game {
	assertOpen(game);
	if (game.boneyard.length > 0 || legalMoves(game).length > 0) {
		throw new Error("Cannot pass");
	}
	return settle({ ...game, turn: other(game.turn) });
}
