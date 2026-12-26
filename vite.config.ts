import { defineConfig } from "vitest/config";

export default defineConfig({
	// Served from https://<user>.github.io/dominoes-app/
	base: "/dominoes-app/",
	test: {
		environment: "jsdom",
	},
});
