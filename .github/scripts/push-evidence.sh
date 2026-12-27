#!/usr/bin/env bash
# Pushes evidence images to the `factory-evidence` branch, which holds only
# screenshots (an orphan: no code, never merged), so a PR body can show them.
# Each run gets its own folder, and the PR links the images by commit, so
# later pushes never change what a PR shows.
#
# Runs no code from any checkout: it works in a fresh temp repository.
# Retries when another run pushed first.
#
# Usage: push-evidence.sh <remote> <folder> <file>...
# Prints the commit the images are at.
set -euo pipefail

remote=$1
folder=$2
shift 2
branch=factory-evidence

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
git -C "$work" init -q
git -C "$work" config user.name "github-actions[bot]"
git -C "$work" config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git -C "$work" config core.hooksPath /dev/null

for _ in 1 2 3; do
	if git -C "$work" fetch -q --depth 1 "$remote" "refs/heads/$branch" 2>/dev/null; then
		git -C "$work" checkout -q -f --detach FETCH_HEAD
	else
		git -C "$work" checkout -q -f --orphan "new-$RANDOM"
		git -C "$work" rm -rqf --ignore-unmatch .
		printf '%s\n' "# Factory evidence" "" \
			"Screenshots from implementer runs, shown in their PRs. Not code; never merged." >"$work/README.md"
	fi
	mkdir -p "$work/$folder"
	cp "$@" "$work/$folder/"
	git -C "$work" add -A
	git -C "$work" commit -qm "evidence: $folder"
	if git -C "$work" push -q "$remote" "HEAD:refs/heads/$branch" 2>/dev/null; then
		git -C "$work" rev-parse HEAD
		exit 0
	fi
	sleep 2
done
echo "Could not push to $branch." >&2
exit 1
