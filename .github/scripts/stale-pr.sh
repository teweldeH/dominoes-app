#!/usr/bin/env bash
# Decides what the stale PR task does to one agent PR.
#
# Usage: stale-pr.sh <now, ISO 8601> <days> < pr.json    (fetch-pr-state.sh output)
#
# Prints one line, a decision word and a reason:
#   label  no human activity for <days>, and no `stale` label yet
#   close  `stale` added <days> or more ago, and no human activity since
#   clear  a human was active after `stale` was added
#   none   nothing to do
# Exits 2 (and prints nothing) if the input can't be read, or if the PR has
# `stale` but its timeline doesn't say when it was added: a broken lookup never
# closes a PR.
#
# Human activity is the newest of: the PR's creation, commits not written by
# the factory (an Update branch click counts: a human clicked it), comments and
# reviews from OWNER, MEMBER or COLLABORATOR, and label, draft and reopen
# changes made by a user. The factory's own comments, labels and force-pushes
# come from bots, so they never count.
set -euo pipefail

now=$1
days=$2
FACTORY_EMAIL='41898282+github-actions[bot]@users.noreply.github.com'

pr=$(cat)
if ! jq -e --arg now "$now" --arg days "$days" '
	type == "object" and (.state | type == "string") and (.createdAt | type == "string")
	and (.commits.nodes | type == "array") and (.timelineItems.nodes | type == "array")
	and ($now | fromdateiso8601 | type == "number") and ($days | tonumber >= 0)' <<<"$pr" >/dev/null 2>&1; then
	echo "Cannot read the PR, the time or the number of days." >&2
	exit 2
fi

jq -r --arg now "$now" --arg days "$days" --arg email "$FACTORY_EMAIL" '
	def t: fromdateiso8601;
	($now | t) as $now
	| ($days | tonumber * 86400) as $limit
	| ([.labels.nodes[].name] | index("stale") != null) as $stale
	| ([.timelineItems.nodes[] | select(.__typename == "LabeledEvent" and .label.name == "stale") | .createdAt | t]
		| max) as $staled
	| ([.createdAt | t]
		+ [.commits.nodes[].commit | select(.author.email != $email) | .committedDate | t]
		+ [.timelineItems.nodes[]
			| select(
				((.__typename == "IssueComment" or .__typename == "PullRequestReview")
					and .author.__typename == "User"
					and (.authorAssociation | IN("OWNER", "MEMBER", "COLLABORATOR")))
				or ((.__typename | IN("LabeledEvent", "UnlabeledEvent", "ReadyForReviewEvent", "ConvertToDraftEvent", "ReopenedEvent"))
					and .actor.__typename == "User"))
			| .createdAt | t]
		| max) as $human
	| ($days + " day(s)") as $span
	| if .state != "OPEN" then "none The PR is not open."
	elif $stale and $staled == null then error("stale without a label event")
	elif $stale and $human > $staled then "clear A human was active after the PR was marked stale."
	elif $stale and ($now - $staled) >= $limit then "close No human activity in the \($span) since the PR was marked stale."
	elif $stale then "none The PR is marked stale and has time left."
	elif ($now - $human) >= $limit then "label No human activity for \($span)."
	else "none A human was active in the last \($span)."
	end' <<<"$pr" 2>/dev/null || {
	echo "The PR is marked stale, but its timeline does not say when." >&2
	exit 2
}
