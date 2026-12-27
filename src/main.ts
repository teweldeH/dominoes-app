import "./style.css";
import { renderApp } from "./app";
import { mountSound } from "./sound";

const root = document.querySelector<HTMLElement>("#app");
if (!root) throw new Error("#app element missing from index.html");
mountSound(document.body);
if (import.meta.env.DEV && location.search.includes("cast")) {
	// Dev-only: every character in every mood, until the character pick exists.
	void import("./cast").then(({ renderCast }) => renderCast(root));
} else {
	renderApp(root);
}
