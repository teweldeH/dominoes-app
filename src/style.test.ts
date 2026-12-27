import { describe, expect, it } from "vitest";

const sheets = import.meta.glob("./style.css", {
	query: "?raw",
	import: "default",
	eager: true,
});

describe("style", () => {
	it("uses a plum felt table", () => {
		expect(sheets["./style.css"]).toMatch(/--felt:\s*#5c2a4d;/i);
	});
});
