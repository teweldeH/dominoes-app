import { describe, expect, it } from "vitest";

const sheets = import.meta.glob("./style.css", {
	query: "?raw",
	import: "default",
	eager: true,
});

describe("style", () => {
	it("uses a green felt table", () => {
		expect(sheets["./style.css"]).toMatch(/--felt:\s*#2e6b4f;/i);
	});
});
