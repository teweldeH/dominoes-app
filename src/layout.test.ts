import { describe, expect, it } from "vitest";
import { chooseEasyMove } from "./bot";
import { GAP, layoutLine, MAX_HALF, MIN_HALF } from "./layout";

describe("layoutLine", () => {
	it("is empty for no items", () => {
		expect(layoutLine([], 800).rows).toEqual([]);
	});

	it("uses the biggest size in one row when there is room", () => {
		const l = layoutLine([2, 2, 1], 1000);
		expect(l.half).toBe(MAX_HALF);
		expect(l.rows).toEqual([[0, 1, 2]]);
	});

	it("shrinks to fit one straight row", () => {
		const lengths = Array.from({ length: 12 }, () => 2);
		const l = layoutLine(lengths, 800);
		expect(l.rows).toHaveLength(1);
		expect(l.half).toBeLessThan(MAX_HALF);
		expect(l.half).toBeGreaterThanOrEqual(MIN_HALF);
		expect(24 * l.half + 11 * GAP).toBeLessThanOrEqual(800);
	});

	it("stops shrinking at the floor and wraps into rows", () => {
		const lengths = Array.from({ length: 20 }, () => 2);
		const l = layoutLine(lengths, 800);
		expect(l.half).toBe(MIN_HALF);
		expect(l.rows.length).toBeGreaterThan(1);
		expect(l.rows.flat()).toEqual(lengths.map((_, i) => i));
		for (const row of l.rows) {
			const used = row.length * 2 * MIN_HALF + (row.length - 1) * GAP;
			expect(used).toBeLessThanOrEqual(800);
		}
	});
});

describe("Easy Ezana", () => {
	it("has no move when nothing fits", () => {
		expect(chooseEasyMove({ line: [[2, 2]], hand: [[3, 4]] })).toBeNull();
	});

	it("plays any playable tile at random", () => {
		const view = {
			line: [[2, 2]] as [number, number][],
			hand: [
				[3, 4],
				[2, 5],
				[2, 6],
			] as [number, number][],
		};
		const first = chooseEasyMove(view, () => 0);
		const last = chooseEasyMove(view, () => 0.999);
		expect(first?.handIndex).toBe(1);
		expect(last?.handIndex).toBe(2);
	});

	it("only ever plays legal moves", () => {
		const view = {
			line: [[1, 4]] as [number, number][],
			hand: [[4, 4]] as [number, number][],
		};
		expect(chooseEasyMove(view)).toEqual({ handIndex: 0, end: "right" });
	});
});
