import { legalMovesFor, type Move, type Rng, type Tile } from "./rules";

/** Everything Ezana may look at: her own hand and the line. */
export interface BotView {
	line: readonly Tile[];
	hand: readonly Tile[];
}

/** Easy Ezana plays any playable tile at random. */
export function chooseEasyMove(
	view: BotView,
	rng: Rng = Math.random,
): Move | null {
	const moves = legalMovesFor(view.line, view.hand);
	if (moves.length === 0) return null;
	return moves[Math.floor(rng() * moves.length)] ?? null;
}
