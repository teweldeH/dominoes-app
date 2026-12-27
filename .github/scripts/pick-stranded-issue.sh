#!/usr/bin/env bash
# Picks the one `ready-for-agent` issue the sweep should dispatch to the
# implementer, or nothing.
#
# Usage: pick-stranded-issue.sh <runs.json> <issues.json>
#   runs.json    `gh run list --workflow implementer.yml --json status`
#   issues.json  `gh issue list --label ready-for-agent --state open --json number`
#
# Prints the lowest-numbered issue only when no Implementer run is unfinished:
# a run that is queued, pending, waiting or in progress holds the slot, and its
# completion fires the sweep again. Prints nothing when there is nothing to do.
# Exits 2 (and prints nothing) if either input can't be read, so a broken
# lookup never dispatches.
set -euo pipefail

runs=$1
issues=$2

if ! active=$(jq -e 'if type == "array" then [.[] | select(.status != "completed")] | length else error end' "$runs" 2>/dev/null); then
	echo "Cannot read the Implementer runs." >&2
	exit 2
fi
if ! next=$(jq -e -r 'if type == "array" then ([.[].number] | min // "") else error end' "$issues" 2>/dev/null); then
	echo "Cannot read the ready-for-agent issues." >&2
	exit 2
fi

if [ "$active" -gt 0 ]; then
	echo "An Implementer run is unfinished ($active); its completion will sweep again." >&2
	exit 0
fi
if [ -z "$next" ]; then
	echo "No open issue has ready-for-agent." >&2
	exit 0
fi
echo "$next"
