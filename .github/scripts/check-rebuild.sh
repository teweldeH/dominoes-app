#!/usr/bin/env bash
# Decides whether an agent PR that conflicts with main may be rebuilt: the
# implementer builds its issue again from main and force-pushes over the PR.
#
# Usage: check-rebuild.sh < pr.json    (fetch-pr-state.sh output)
#
# Prints one line, a decision word and a reason:
#   rebuild <issue>  conflicts, and nothing a rebuild would destroy
#   human <reason>   conflicts, but a rebuild would lose work or pass the cap
#   wait <reason>    GitHub hasn't computed mergeability yet; ask again
#   skip <reason>    nothing to do (closed, clean, not an agent PR, labelled)
# Exits 2 (and prints nothing) if the input can't be read, so a broken lookup
# never rebuilds.
#
# Commits the factory writes carry github-actions[bot] as author. A merge
# commit GitHub made (committer "GitHub", from an Update branch click) only
# brings main in, so a rebuild loses nothing from it. Any other commit is a
# human's. Every force-push in the PR's timeline counts against the cap,
# whoever made it: the factory's rebuilds are the only force-pushes it makes
# to an open PR, and a human's force-push is a reason to stop anyway.
set -euo pipefail

MAX_REBUILD=${MAX_REBUILD:-1}
FACTORY_EMAIL='41898282+github-actions[bot]@users.noreply.github.com'

pr=$(cat)
if ! jq -e 'type == "object" and (.state | type == "string") and (.commits.nodes | type == "array")
	and (.forcePushes.filteredCount | type == "number")' <<<"$pr" >/dev/null 2>&1; then
	echo "Cannot read the PR." >&2
	exit 2
fi

jq -r --arg email "$FACTORY_EMAIL" --argjson max "$MAX_REBUILD" '
	((.headRefName | capture("^agent/issue-(?<n>[0-9]+)$").n) // null) as $issue
	| [.labels.nodes[].name] as $labels
	| [.commits.nodes[].commit
		| select(.author.email != $email)
		| select((.parents.totalCount == 2 and .committer.name == "GitHub") | not)
		| .oid[0:7]] as $human
	| if .state != "OPEN" then "skip The PR is not open."
	elif .isCrossRepository then "skip The PR is from a fork."
	elif $issue == null then "skip \(.headRefName) is not an agent branch."
	elif ($labels | index("needs-rebuild")) then "skip A rebuild is already queued."
	elif ($labels | index("ready-for-human")) then "skip The PR is waiting for a human."
	elif .mergeable == "UNKNOWN" then "wait GitHub has not computed whether the PR merges yet."
	elif .mergeable != "CONFLICTING" then "skip The PR merges cleanly."
	elif .commits.totalCount > (.commits.nodes | length) then
		"human The PR has more commits than this check reads (\(.commits.totalCount)), so it cannot tell whose they are."
	elif ($human | length) > 0 then
		"human A rebuild would throw away commits not written by the factory: \($human | join(", "))."
	elif .forcePushes.filteredCount >= $max then
		"human The PR has been force-pushed \(.forcePushes.filteredCount) time(s), and the factory rebuilds a PR at most \($max) time(s)."
	else "rebuild \($issue)"
	end' <<<"$pr"
