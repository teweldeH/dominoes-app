import { describe, expect, it } from "vitest";
import { CHARACTER_IDS, drawCharacter, MOODS, moodsFor } from "./characters";

describe("characters", () => {
	it("knows Kokob by her Latin id", () => {
		expect(CHARACTER_IDS).toContain("kokob");
	});

	it("knows every character by its Latin id", () => {
		expect(CHARACTER_IDS).toEqual(["kokob", "saba", "lula", "hawi", "ezana"]);
	});

	it("gives every character the five moods, and Ezana alone thinking", () => {
		for (const id of CHARACTER_IDS) {
			expect(moodsFor(id)).toEqual(
				id === "ezana" ? [...MOODS, "thinking"] : MOODS,
			);
		}
	});

	it("draws Ezana with small round glasses only when asked", () => {
		const plain = drawCharacter("ezana", "idle");
		const glasses = drawCharacter("ezana", "idle", { glasses: true });
		expect(plain).not.toContain("data-glasses");
		expect(glasses).toContain('data-glasses="true"');
		expect(glasses).not.toBe(plain);
		for (const mood of moodsFor("ezana")) {
			const svg = drawCharacter("ezana", mood, { glasses: true });
			const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
			expect(doc.querySelector("parsererror")).toBeNull();
		}
	});

	it("keeps glasses for Ezana alone", () => {
		expect(drawCharacter("hawi", "idle", { glasses: true })).toBe(
			drawCharacter("hawi", "idle"),
		);
	});

	it.each(CHARACTER_IDS)(
		"draws %s in every mood as its own SVG, with no text and no gold",
		(id) => {
			const moods = moodsFor(id);
			const drawn = moods.map((mood) => drawCharacter(id, mood));
			expect(new Set(drawn).size).toBe(moods.length);
			for (const [i, svg] of drawn.entries()) {
				expect(svg).toContain(`data-character="${id}"`);
				expect(svg).toContain(`data-mood="${moods[i]}"`);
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
