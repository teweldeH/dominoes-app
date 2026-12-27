#!/usr/bin/env bash
# Renders the explore run's triage as the issue comment, and picks the label.
#
# Explore only recommends: every category ends on a human. An easy call gets
# `ready-for-human` with a recommendation to add `ready-for-agent`; nothing here
# starts the implementer.
#
# The comment is posted by github-actions, so render-issue-context.sh drops it:
# the implementer never sees it. It is advice for the human only.
#
# "Code run" comes from commands.json (explore-commands.sh, read from the
# run's transcript), not from the agent's own report.
#
# Usage: render-explore.sh <run url> <commands.json> < triage.json > comment.md
# An empty or unreadable commands.json renders as "unknown".
# Prints the label to set on stderr as `label=NAME`.
# Exit 2: the input is not explore's structured output.
set -euo pipefail

run_url=$1
commands_file=$2

triage=$(jq -e 'select((.category | type == "string") and (.evidence | type == "array"))' -) || {
	echo "Explore produced no structured output." >&2
	exit 2
}

case "$(jq -r '.category' <<<"$triage")" in
agent-ready)
	label=ready-for-human
	headline="Looks ready for an agent"
	rec="**Recommendation:** add \`ready-for-agent\` to build it. The implementer reads only the issue and collaborators' comments, not this one: copy any of the plan you want followed into the issue, or into a comment of your own, first."
	;;
needs-human)
	label=ready-for-human
	headline="Needs a human decision"
	rec="**Recommendation:** decide the open points below, then add \`ready-for-agent\` or close the issue."
	;;
needs-info)
	label=needs-info
	headline="Needs more information"
	rec="**Recommendation:** answer the questions below, then add \`needs-triage\` to triage it again."
	;;
not-a-problem)
	label=ready-for-human
	headline="Probably not a problem"
	rec="**Recommendation:** close it as \`wontfix\` if you agree."
	;;
*)
	echo "Explore returned an unknown category." >&2
	exit 2
	;;
esac

echo "<!-- explore -->"
echo "## Explore: $headline"
echo
echo "$rec"
echo
echo "This is triage advice from an agent that read the issue and the code. A human decides."
echo
jq -r '.summary // ""' <<<"$triage"
echo
"$(dirname "$0")/render-commands.sh" "Code run during triage" "$commands_file"
echo
echo "### Evidence"
jq -r '.evidence[] | "- \(.)"' <<<"$triage"
if jq -e '(.questions // []) | length > 0' >/dev/null <<<"$triage"; then
	echo
	echo "### Questions"
	jq -r '.questions[] | "- \(.)"' <<<"$triage"
fi
if jq -e '(.plan // []) | length > 0' >/dev/null <<<"$triage"; then
	echo
	echo "### Plan"
	jq -r '.plan | to_entries[] | "\(.key + 1). \(.value)"' <<<"$triage"
fi
echo
echo "<sub>[Explore run]($run_url)</sub>"

echo "label=$label" >&2
