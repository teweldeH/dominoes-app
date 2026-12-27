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

	it("grows an open end's ring in for 180 ms, then pulses slowly", () => {
		const css = String(sheets["./style.css"]);
		expect(css).toMatch(/end-grow 180ms cubic-bezier\(0\.16, 1, 0\.3, 1\)/);
		expect(css).toMatch(/end-pulse [\d.]+s [^;]*infinite/);
	});

	it("does not loop the open-end pulse with reduced motion", () => {
		const css = String(sheets["./style.css"]);
		const reduced = css.slice(css.indexOf("prefers-reduced-motion"));
		expect(reduced).toMatch(/\.end\.open\s*\{\s*animation: end-fade/);
		expect(reduced).not.toMatch(/infinite/);
	});
});
