# CLAUDE.md

A small Vite + TypeScript web app, deployed to GitHub Pages. Bun is the package
manager and script runner.

## Commands

- `bun run check`: typecheck, lint, test, build. Must pass before work is done.
- `bun run format`: apply Biome formatting and safe fixes.

## Standards

- Source in `src/`, tests next to the code as `*.test.ts` (vitest, jsdom).
- Every behaviour change comes with a test.
- No new runtime dependencies without the issue asking for one.
- Keep changes to what the issue asks; note follow-ups instead of doing them.
