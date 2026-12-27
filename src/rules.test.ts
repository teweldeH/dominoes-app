import { describe, expect, it } from "vitest";
import {
	BOT,
	CHILD,
	draw,
	endsFor,
	type Game,
	generateTiles,
	legalMoves,
	newGame,
	orient,
	pass,
	play,
	type Tile,
} from "./rules";

function game(parts: Partial<Game>): Game {
	return {
		line: [],
		hands: [[], []],
		boneyard: [],
		turn: CHILD,
		outcome: null,
		...parts,
	};
}

describe("generateTiles", () => {
	it("makes 28 unique tiles in order", () => {
		const tiles = generateTiles();
		expect(tiles).toHaveLength(28);
		expect(new Set(tiles.map(([a, b]) => `${a}-${b}`)).size).toBe(28);
		expect(tiles[0]).toEqual([0, 0]);
		expect(tiles[27]).toEqual([6, 6]);
	});
});

describe("newGame", () => {
	it("deals 7 each, 14 to the boneyard, and the child goes first", () => {
		const g = newGame(() => 0.3);
		expect(g.hands[CHILD]).toHaveLength(7);
		expect(g.hands[BOT]).toHaveLength(7);
		expect(g.boneyard).toHaveLength(14);
		expect(g.line).toEqual([]);
		expect(g.turn).toBe(CHILD);
		expect(g.outcome).toBeNull();
		const all = [...g.hands[0], ...g.hands[1], ...g.boneyard];
		expect(new Set(all.map(([a, b]) => `${a}-${b}`)).size).toBe(28);
	});

	it("lets the child play any tile first", () => {
		const g = newGame();
		expect(legalMoves(g)).toHaveLength(7);
	});
});

describe("legal moves", () => {
	it("matches either end of the line", () => {
		const line: Tile[] = [
			[2, 3],
			[3, 5],
		];
		expect(endsFor(line, [2, 6])).toEqual(["left"]);
		expect(endsFor(line, [5, 1])).toEqual(["right"]);
		expect(endsFor(line, [2, 5])).toEqual(["left", "right"]);
		expect(endsFor(line, [0, 1])).toEqual([]);
	});

	it("lists a move per tile and end", () => {
		const g = game({
			line: [[4, 4]],
			hands: [
				[
					[4, 1],
					[0, 0],
				],
				[],
			],
		});
		expect(legalMoves(g)).toEqual([
			{ handIndex: 0, end: "left" },
			{ handIndex: 0, end: "right" },
		]);
	});
});

describe("playing", () => {
	it("puts the first tile in the line and passes the turn", () => {
		const g = game({
			hands: [
				[
					[1, 2],
					[3, 3],
				],
				[[0, 0]],
			],
		});
		const next = play(g, { handIndex: 0, end: "right" });
		expect(next.line).toEqual([[1, 2]]);
		expect(next.hands[CHILD]).toEqual([[3, 3]]);
		expect(next.turn).toBe(BOT);
	});

	it("turns a tile to match when played to the right", () => {
		expect(orient([[1, 2]], [3, 2], "right")).toEqual([2, 3]);
		expect(orient([[1, 2]], [2, 3], "right")).toEqual([2, 3]);
	});

	it("turns a tile to match when played to the left", () => {
		expect(orient([[1, 2]], [1, 5], "left")).toEqual([5, 1]);
		expect(orient([[1, 2]], [5, 1], "left")).toEqual([5, 1]);
	});

	it("grows the line both ways", () => {
		const g = game({
			line: [[2, 2]],
			hands: [
				[
					[2, 5],
					[2, 6],
				],
				[[1, 1]],
			],
		});
		const a = play(g, { handIndex: 0, end: "left" });
		expect(a.line).toEqual([
			[5, 2],
			[2, 2],
		]);
		const b = play({ ...a, turn: CHILD }, { handIndex: 0, end: "right" });
		expect(b.line).toEqual([
			[5, 2],
			[2, 2],
			[2, 6],
		]);
	});

	it("rejects a tile that does not fit", () => {
		const g = game({
			line: [[2, 2]],
			hands: [[[3, 4]], [[1, 1]]],
		});
		expect(() => play(g, { handIndex: 0, end: "left" })).toThrow();
	});
});

describe("drawing and passing", () => {
	const stuck = game({
		line: [[2, 2]],
		hands: [[[3, 4]], [[2, 1]]],
		boneyard: [
			[0, 5],
			[2, 6],
		],
	});

	it("draws from the boneyard when nothing plays", () => {
		const next = draw(stuck);
		expect(next.hands[CHILD]).toEqual([
			[3, 4],
			[0, 5],
		]);
		expect(next.boneyard).toEqual([[2, 6]]);
		expect(next.turn).toBe(CHILD);
	});

	it("keeps drawing until a tile plays", () => {
		const next = draw(draw(stuck));
		expect(legalMoves(next)).toHaveLength(2);
		expect(next.boneyard).toHaveLength(0);
	});

	it("will not draw when a tile plays", () => {
		const g = { ...stuck, hands: [[[2, 4]], [[2, 1]]] as Game["hands"] };
		expect(() => draw(g)).toThrow();
	});

	it("passes when the boneyard is empty", () => {
		const g = game({
			line: [[2, 2]],
			hands: [[[3, 4]], [[2, 1]]],
		});
		const next = pass(g);
		expect(next.turn).toBe(BOT);
		expect(next.outcome).toBeNull();
	});

	it("will not pass while the boneyard has tiles or a tile plays", () => {
		expect(() => pass(stuck)).toThrow();
		const g = game({ line: [[2, 2]], hands: [[[2, 4]], [[1, 1]]] });
		expect(() => pass(g)).toThrow();
	});
});

describe("the end of a game", () => {
	it("is won by the first to empty their hand (child)", () => {
		const g = game({
			line: [[2, 2]],
			hands: [[[2, 4]], [[1, 1]]],
			boneyard: [[0, 0]],
		});
		const next = play(g, { handIndex: 0, end: "left" });
		expect(next.outcome).toEqual({ winners: [CHILD], reason: "emptied" });
		expect(() => draw(next)).toThrow();
	});

	it("is won by the first to empty their hand (bot)", () => {
		const g = game({
			turn: BOT,
			line: [[2, 2]],
			hands: [[[1, 1]], [[2, 4]]],
		});
		const next = play(g, { handIndex: 0, end: "right" });
		expect(next.outcome).toEqual({ winners: [BOT], reason: "emptied" });
	});

	it("is blocked when the boneyard is empty and nobody can play: fewer tiles win", () => {
		const g = game({
			line: [[2, 2]],
			hands: [
				[
					[2, 4],
					[1, 1],
				],
				[
					[3, 3],
					[5, 5],
					[6, 6],
				],
			],
		});
		const next = play(g, { handIndex: 0, end: "left" });
		expect(next.outcome).toEqual({ winners: [CHILD], reason: "blocked" });
	});

	it("is blocked and won by the bot when she holds fewer", () => {
		const g = game({
			line: [[2, 2]],
			hands: [
				[
					[3, 3],
					[4, 4],
					[5, 5],
				],
				[[1, 1]],
			],
			boneyard: [[0, 3]],
		});
		// The child draws a tile that cannot play, emptying the boneyard.
		expect(draw(g).outcome).toEqual({ winners: [BOT], reason: "blocked" });
	});

	it("ends in a tie, both winning, on equal counts", () => {
		const g = game({
			line: [[2, 2]],
			hands: [
				[[3, 3]],
				[
					[4, 4],
					[5, 5],
				],
			],
			boneyard: [[1, 1]],
		});
		expect(draw(g).outcome).toEqual({
			winners: [CHILD, BOT],
			reason: "blocked",
		});
	});

	it("is not blocked while the other player can still play", () => {
		const g = game({
			line: [[2, 2]],
			hands: [[[3, 4]], [[2, 1]]],
		});
		expect(pass(g).outcome).toBeNull();
	});
});
