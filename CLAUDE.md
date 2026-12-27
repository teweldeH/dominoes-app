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

## Agent skills

### Issue tracker

Issues live in GitHub Issues on `teweldeH/dominoes-app`, worked with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default triage labels, each named after its role (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
