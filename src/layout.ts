/** Where the line of play goes. Sizes are in CSS px; no DOM here. */

export const MAX_HALF = 44;
export const MIN_HALF = 30;
export const GAP = 4;

export interface LineLayout {
	/** Side of one half-tile square. */
	half: number;
	/** Item indexes per row, in order. One row unless the line had to wrap. */
	rows: number[][];
}

/**
 * Lay items in one straight row, shrinking to fit; below MIN_HALF the size stops
 * shrinking and the row wraps. `lengths` is each item's length along the line
 * in halves (2 for a tile lying lengthwise, 1 for a double lying crosswise).
 */
export function layoutLine(
	lengths: readonly number[],
	width: number,
): LineLayout {
	if (lengths.length === 0) return { half: MAX_HALF, rows: [] };
	const all = lengths.map((_, i) => i);
	const units = lengths.reduce((a, b) => a + b, 0);
	const fit = (width - (lengths.length - 1) * GAP) / units;
	if (fit >= MIN_HALF) return { half: Math.min(MAX_HALF, fit), rows: [all] };

	const half = MIN_HALF;
	const rows: number[][] = [[]];
	let used = 0;
	for (const i of all) {
		const size = (lengths[i] ?? 0) * half;
		const row = rows[rows.length - 1] ?? [];
		const needed = row.length === 0 ? size : used + GAP + size;
		if (row.length > 0 && needed > width) {
			rows.push([i]);
			used = size;
		} else {
			row.push(i);
			used = needed;
		}
	}
	return { half, rows };
}
