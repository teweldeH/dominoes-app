import { expect, it } from "vitest";
import { renderCast } from "./cast";
import { CHARACTER_IDS, moodsFor } from "./characters";

it("shows every character in every mood", () => {
	const root = document.createElement("div");
	renderCast(root);
	// Ezana has thinking too, and a second row with her glasses on.
	const looks = CHARACTER_IDS.reduce((sum, id) => {
		const count = moodsFor(id).length;
		return sum + (id === "ezana" ? count * 2 : count);
	}, 0);
	expect(root.querySelectorAll("svg")).toHaveLength(looks);
	expect(root.querySelectorAll('[data-glasses="true"]')).toHaveLength(
		moodsFor("ezana").length,
	);
});
