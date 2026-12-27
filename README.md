# dominoes-app

A simple web app built by a GitHub-based software factory, deployed to
https://teweldeh.github.io/dominoes-app/.

## Develop

```sh
bun install
bun run dev      # local dev server
bun run check    # typecheck, lint, test, build: the gate every PR must pass
bun run format   # apply Biome fixes
```

## How work gets done

File an issue. An explore run triages it against the code and comments its
findings with a recommendation (add `needs-triage` to triage it again). A
collaborator adds the `ready-for-agent` label, an agent builds it and opens a
draft PR. An automated review (a required check) reads every push cold;
when it fails an agent PR, a rework run fixes what it blocked on, at most twice.
A human reviews and merges. See labels below.

Before finishing, the implementer and rework agents look at their change in a
real browser with [agent-browser](https://github.com/vercel-labs/agent-browser)
against the dev server, and fix what they see (`.claude/skills/check-in-browser`).
To do the same locally: `npm install -g agent-browser && agent-browser install`.

Agents see only issue text a collaborator wrote or vetted: comments from people
without write access are left out, and an issue edited after `ready-for-agent` was
added goes back to a human. An agent's change that touches `.github/`, `.claude/`,
`CLAUDE.md`, `package.json` or `bun.lock` is refused and handed to a human too.

| Label               | Meaning                                               |
| ------------------- | ----------------------------------------------------- |
| `ready-for-agent`   | Ready to build; adding it starts an implementer run   |
| `agent-in-progress` | An implementer run is working on it                   |
| `ready-for-human`   | Needs a human: a run gave up, or a decision is needed |
| `needs-triage`      | Not yet looked at                                     |
| `needs-info`        | Waiting on the reporter                               |
| `wontfix`           | Will not be done                                      |
| `review-passed`     | Automated review found no blocking problems (advice)  |
| `review-failed`     | Automated review found blocking problems (advice)     |
