#!/usr/bin/env bash
# Renders an issue as Markdown for an agent, keeping only text that a person
# with write access wrote or vetted. Anyone can comment on a public issue, and
# an issue's author can edit it after a collaborator adds `ready-for-agent`, so
# both are prompt-injection routes into an agent.
#
# - Title and body: kept if the issue's author has write access, or if neither
#   changed since the vetting label (VET_LABEL, default `ready-for-agent`) was
#   last added. Otherwise exit 3.
# - Comments: only those from people with write access.
#
# Usage: render-issue-context.sh < issue.json > issue.md, where issue.json is
# the GraphQL response from fetch-issue-context.sh.
set -euo pipefail

vet_label=${VET_LABEL:-ready-for-agent}

issue=$(jq -e '.data.repository.issue' -) || {
	echo "No issue in the input." >&2
	exit 2
}

trusted='["OWNER", "MEMBER", "COLLABORATOR"]'

verdict=$(jq -r --argjson t "$trusted" --arg vet "$vet_label" '
	([.timelineItems.nodes[] | select(.__typename == "LabeledEvent" and .label.name == $vet) | .createdAt] | max) as $vetted
	| ([.lastEditedAt // empty] + [.timelineItems.nodes[] | select(.__typename == "RenamedTitleEvent") | .createdAt] | max) as $changed
	| if (.authorAssociation | IN($t[])) then "ok"
	  elif $vetted == null then "never vetted: `\($vet)` was never added"
	  elif $changed != null and $changed > $vetted then "the title or body changed after `\($vet)` was added"
	  else "ok" end' <<<"$issue")

if [ "$verdict" != ok ]; then
	echo "Issue text not trusted: $verdict." >&2
	exit 3
fi

jq -r --argjson t "$trusted" '
	"# Issue #\(.number): \(.title)",
	"",
	"Opened by @\(.author.login // "ghost").",
	"",
	(.body // ""),
	"",
	"## Comments from collaborators",
	"",
	([.comments.nodes[] | select(.authorAssociation | IN($t[]))] as $kept
	 | (([.comments.nodes[]] | length) - ($kept | length)) as $dropped
	 | (if ($kept | length) == 0 then "None." else empty end),
	   ($kept[] | "### @\(.author.login // "ghost"), \(.createdAt)\n\n\(.body)\n"),
	   (if $dropped > 0 then "(\($dropped) comment(s) from people without write access were left out.)" else empty end))
' <<<"$issue"
