import { expect, it } from "vitest";
import { renderCast } from "./cast";
import { CHARACTER_IDS, MOODS } from "./characters";

it("shows every character in every mood", () => {
	const root = document.createElement("div");
	renderCast(root);
	expect(root.querySelectorAll("svg")).toHaveLength(
		CHARACTER_IDS.length * MOODS.length,
	);
});
