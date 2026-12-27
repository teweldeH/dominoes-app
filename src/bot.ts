import {
	legalMovesFor,
	type Move,
	openEnds,
	orient,
	type Rng,
	type Tile,
} from "./rules";

/**
 * Everything Ezana may look at: her own hand, the line, and the numbers the
 * child has had to draw on. Never the child's hand or the boneyard.
 */
export interface BotView {
	line: readonly Tile[];
	hand: readonly Tile[];
	/** Numbers that showed at an open end when the child had to draw. */
	childDrewOn?: readonly number[];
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

function compare(a: readonly number[], b: readonly number[]): number {
	for (let i = 0; i < a.length; i++) {
		const d = (a[i] as number) - (b[i] as number);
		if (d !== 0) return d;
	}
	return 0;
}

/**
 * Clever Ezana: heaviest tiles and doubles first, keeps a mix of numbers in
 * hand, and where she can leaves an open end showing a number the child has
 * had to draw on. She always plays a legal tile when she has one.
 */
export function chooseCleverMove(
	view: BotView,
	rng: Rng = Math.random,
): Move | null {
	const moves = legalMovesFor(view.line, view.hand);
	if (moves.length === 0) return null;
	const drewOn = new Set(view.childDrewOn ?? []);
	const scored = moves.map((move) => {
		const tile = view.hand[move.handIndex] as Tile;
		const rest = view.hand.filter((_, i) => i !== move.handIndex);
		const mix = new Set(rest.flatMap((t) => [t[0], t[1]])).size;
		let shown: [number, number] | null = [tile[0], tile[1]];
		if (view.line.length > 0) {
			const placed = orient(view.line, tile, move.end);
			shown = openEnds(
				move.end === "left" ? [placed, ...view.line] : [...view.line, placed],
			);
		}
		const trap = shown ? shown.filter((n) => drewOn.has(n)).length : 0;
		const double = tile[0] === tile[1] ? 1 : 0;
		return { move, score: [double, tile[0] + tile[1], mix, trap] };
	});
	// Doubles, then weight, then the mix kept, then the trap; ties are random.
	let best = [scored[0] as (typeof scored)[number]];
	for (const entry of scored.slice(1)) {
		const cmp = compare(entry.score, (best[0] as (typeof best)[number]).score);
		if (cmp > 0) best = [entry];
		else if (cmp === 0) best.push(entry);
	}
	return best[Math.floor(rng() * best.length)]?.move ?? null;
}
