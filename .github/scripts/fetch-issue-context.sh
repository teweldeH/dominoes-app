#!/usr/bin/env bash
# Writes an issue's trusted text as Markdown (see render-issue-context.sh).
# Usage: fetch-issue-context.sh <owner/repo> <issue number> > issue.md
# Exit 3: the issue's text can't be trusted; hand it to a human.
set -euo pipefail

repo=$1
number=$2
here=$(dirname "$0")

# shellcheck disable=SC2016 # GraphQL variables, not shell ones.
gh api graphql -F owner="${repo%%/*}" -F name="${repo#*/}" -F number="$number" -f query='
query($owner: String!, $name: String!, $number: Int!) {
  repository(owner: $owner, name: $name) {
    issue(number: $number) {
      number title body lastEditedAt authorAssociation
      author { login }
      comments(first: 100) { nodes { author { login } authorAssociation body createdAt } }
      timelineItems(last: 100, itemTypes: [LABELED_EVENT, RENAMED_TITLE_EVENT]) {
        nodes {
          __typename
          ... on LabeledEvent { createdAt label { name } }
          ... on RenamedTitleEvent { createdAt }
        }
      }
    }
  }
}' | "$here/render-issue-context.sh"
