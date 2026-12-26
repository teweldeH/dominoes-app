#!/usr/bin/env bash
# Renders the automated review's findings as the PR comment, for a human.
#
# The review is advice, not a gate: it reads text the PR's author wrote (the
# diff, the PR body), so a line in a code comment can steer it either way. A
# blocking finding is therefore reported, never turned into a failed check.
#
# Usage: render-review.sh <head sha> <run url> < findings.json > review.md
# Prints the number of blocking findings on stderr as `blocking=N`.
# Exit 2: the input is not the review's structured output.
set -euo pipefail

sha=$1
run_url=$2

findings=$(jq -e 'select(.findings | type == "array")' -) || {
	echo "The review produced no structured output." >&2
	exit 2
}

blocking=$(jq '[.findings[] | select(.severity == "blocking")] | length' <<<"$findings")

echo "<!-- automated-review sha=$sha -->"
if [ "$blocking" -gt 0 ]; then
	echo "## Automated review: $blocking blocking finding(s) to check"
else
	echo "## Automated review: no blocking findings"
fi
echo
echo "Reviewed commit \`${sha:0:7}\`. [Run]($run_url)"
echo
echo "This is advice for the human reviewer, not an approval. The reviewer reads the PR's own diff and description, so text in them can steer it either way."
echo
jq -r '.summary // ""' <<<"$findings"
echo
jq -r '.findings | sort_by(.severity) | .[] |
	"- **\(.severity)** `\(.file)\(if .line then ":\(.line)" else "" end)`: \(.issue)"' <<<"$findings"

echo "blocking=$blocking" >&2
