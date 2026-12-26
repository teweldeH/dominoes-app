export function renderApp(root: HTMLElement): void {
	root.innerHTML = "";
	const heading = document.createElement("h1");
	heading.textContent = "Dominoes";
	const intro = document.createElement("p");
	intro.textContent =
		"Built by a software factory. File an issue to add a feature.";
	root.append(heading, intro);
}
