import { CHARACTER_IDS, drawCharacter, moodsFor } from "./characters";

/** Dev-only view (open the app with ?cast): each character in every mood. */
export function renderCast(root: HTMLElement): void {
	const rows = CHARACTER_IDS.map((id) => {
		const looks = moodsFor(id).map((mood) => ({ mood, glasses: false }));
		if (id === "ezana") {
			looks.push(...looks.map(({ mood }) => ({ mood, glasses: true })));
		}
		const cells = looks
			.map(
				({ mood, glasses }) =>
					`<div class="character" style="width:120px;height:120px">${drawCharacter(id, mood, { glasses })}</div>`,
			)
			.join("");
		return `<div style="display:flex;gap:12px">${cells}</div>`;
	}).join("");
	root.innerHTML = `<div class="cast" style="display:grid;gap:12px;padding:12px">${rows}</div>`;
}
