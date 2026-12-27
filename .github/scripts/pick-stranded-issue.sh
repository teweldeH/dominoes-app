#!/usr/bin/env bash
# Picks the one piece of work the sweep should dispatch to the implementer, or
# nothing.
#
# Usage: pick-stranded-issue.sh <runs.json> <issues.json> <rebuilds.json>
#   runs.json     `gh run list --workflow implementer.yml --json status`
#   issues.json   `gh issue list --label ready-for-agent --state open --json number`
#   rebuilds.json `gh pr list --label needs-rebuild --state open --json number,headRefName,isCrossRepository`
#
# Prints `rebuild <issue>` or `build <issue>`, only when no Implementer run is
# unfinished: a run that is queued, pending, waiting or in progress holds the
# slot, and its completion fires the sweep again. Rebuilds come first, lowest PR
# number first, so work already in flight finishes before new work starts.
# Then the lowest-numbered `ready-for-agent` issue. Prints nothing when there
# is nothing to do. Exits 2 (and prints nothing) if any input can't be read,
# so a broken lookup never dispatches.
set -euo pipefail

runs=$1
issues=$2
rebuilds=$3

if ! active=$(jq -e 'if type == "array" then [.[] | select(.status != "completed")] | length else error end' "$runs" 2>/dev/null); then
	echo "Cannot read the Implementer runs." >&2
	exit 2
fi
if ! next=$(jq -e -r 'if type == "array" then ([.[].number] | min // "") else error end' "$issues" 2>/dev/null); then
	echo "Cannot read the ready-for-agent issues." >&2
	exit 2
fi
# Only same-repo agent branches; the issue number comes from the branch name.
if ! rebuild=$(jq -e -r 'if type == "array" then
		([.[] | select(.isCrossRepository == false)
			| {number, issue: ((.headRefName | capture("^agent/issue-(?<n>[0-9]+)$").n) // null)}
			| select(.issue != null)]
		| min_by(.number) | .issue // "")
	else error end' "$rebuilds" 2>/dev/null); then
	echo "Cannot read the needs-rebuild PRs." >&2
	exit 2
fi

if [ "$active" -gt 0 ]; then
	echo "An Implementer run is unfinished ($active); its completion will sweep again." >&2
	exit 0
fi
if [ -n "$rebuild" ]; then
	echo "rebuild $rebuild"
	exit 0
fi
if [ -z "$next" ]; then
	echo "No open issue has ready-for-agent, and no PR needs a rebuild." >&2
	exit 0
fi
echo "build $next"
