#!/usr/bin/env bash
# Prints what the conflict check, the rebuild claim and the stale PR task need
# to know about one PR, as the `pullRequest` object of pr-state.graphql.
# Usage: fetch-pr-state.sh <owner/repo> <PR number> > pr.json
set -euo pipefail

repo=$1
number=$2
here=$(dirname "$0")

gh api graphql -F owner="${repo%%/*}" -F name="${repo#*/}" -F number="$number" \
	-F query=@"$here/pr-state.graphql" --jq '.data.repository.pullRequest'
