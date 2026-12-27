export type Tile = readonly [number, number];

export function generateTiles(max = 6): Tile[] {
	const tiles: Tile[] = [];
	for (let a = 0; a <= max; a++) {
		for (let b = a; b <= max; b++) {
			tiles.push([a, b]);
		}
	}
	return tiles;
}

function renderTile([a, b]: Tile): HTMLElement {
	const tile = document.createElement("li");
	tile.className = a === b ? "tile double" : "tile";
	tile.title = `Total: ${a + b}`;
	const face = document.createElement("span");
	face.className = "tile-face";
	face.setAttribute("role", "img");
	face.setAttribute("aria-label", `Domino ${a}-${b}`);
	const left = document.createElement("span");
	left.textContent = String(a);
	const divider = document.createElement("span");
	divider.className = "divider";
	divider.textContent = "|";
	const right = document.createElement("span");
	right.textContent = String(b);
	face.append(left, divider, right);
	tile.append(face);
	return tile;
}

export function renderApp(root: HTMLElement): void {
	root.innerHTML = "";
	const heading = document.createElement("h1");
	heading.textContent = "Dominoes";
	const intro = document.createElement("p");
	const issueLink = document.createElement("a");
	issueLink.href = "https://github.com/teweldeH/dominoes-app/issues/new";
	issueLink.textContent = "File an issue";
	intro.append(
		"Built by a software factory. ",
		issueLink,
		" to add a feature.",
	);
	const grid = document.createElement("ul");
	grid.className = "tile-grid";
	const tiles = generateTiles();
	grid.append(...tiles.map(renderTile));
	const count = document.createElement("p");
	count.className = "tile-count";
	const doubles = tiles.filter(([a, b]) => a === b).length;
	count.textContent = `${tiles.length} tiles, ${doubles} doubles`;
	const footer = document.createElement("footer");
	const link = document.createElement("a");
	link.href = "https://github.com/teweldeH/dominoes-app";
	link.textContent = "Source on GitHub";
	footer.append(link);
	root.append(heading, intro, grid, count, footer);
}
