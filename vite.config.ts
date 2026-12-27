import { defineConfig } from "vitest/config";

export default defineConfig({
	// Served from https://<user>.github.io/dominoes-app/
	base: "/dominoes-app/",
	test: {
		environment: "jsdom",
		// Keep stylesheet contents so tests can read them with ?raw.
		css: { include: [/.+/] },
	},
});
