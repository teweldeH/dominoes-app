import { describe, expect, it } from "vitest";
import { renderApp } from "./app";

describe("renderApp", () => {
	it("shows the app heading", () => {
		const root = document.createElement("div");
		renderApp(root);
		expect(root.querySelector("h1")?.textContent).toBe("Dominoes");
	});
});
