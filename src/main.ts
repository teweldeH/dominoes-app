import "./style.css";
import { renderApp } from "./app";

const root = document.querySelector<HTMLElement>("#app");
if (!root) throw new Error("#app element missing from index.html");
renderApp(root);
