import { describe, expect, it } from "vitest";
import { CHARACTER_IDS, drawCharacter, MOODS } from "./characters";

describe("characters", () => {
	it("knows Kokob by her Latin id", () => {
		expect(CHARACTER_IDS).toContain("kokob");
	});

	it("knows Saba and Lula by their Latin ids", () => {
		expect(CHARACTER_IDS).toEqual(["kokob", "saba", "lula"]);
	});

	it.each(CHARACTER_IDS)(
		"draws %s in every mood as its own SVG, with no text and no gold",
		(id) => {
			const drawn = MOODS.map((mood) => drawCharacter(id, mood));
			expect(new Set(drawn).size).toBe(MOODS.length);
			for (const [i, svg] of drawn.entries()) {
				expect(svg).toContain(`data-character="${id}"`);
				expect(svg).toContain(`data-mood="${MOODS[i]}"`);
				expect(svg).not.toMatch(/<(text|title|desc)/);
				const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
				expect(doc.querySelector("parsererror")).toBeNull();
				for (const hex of svg.match(/#[0-9a-f]{6}/gi) ?? []) {
					const [r, g, b] = [1, 3, 5].map((k) =>
						Number.parseInt(hex.slice(k, k + 2), 16),
					);
					// Gold is a strong yellow-orange: red and green high, blue low.
					expect(
						(r as number) > 200 &&
							(g as number) > 150 &&
							(b as number) < 110 &&
							(g as number) > (b as number) + 80,
					).toBe(false);
				}
			}
		},
	);
});
