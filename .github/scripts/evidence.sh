#!/usr/bin/env bash
# The implementer's evidence of work, for the PR a human reviews: the agent's
# before and after screenshots, the commands it ran (from the transcript) and
# the clean-checkout check.
#
# The screenshots are files the agent wrote, so they are untrusted: `pick`
# keeps only before.png and after.png, and only if each is a real PNG under
# the size cap. Nothing else the agent left in the folder is used.
#
# Usage:
#   evidence.sh pick <agent's dir> <out dir>
#     Copies the images that pass into <out dir>; writes <out dir>/notes.md,
#     one line per image that was missing or dropped.
#   evidence.sh render <out dir> <commands.json> <changed files> <image base url>
#     Prints the PR's "Evidence" section. <changed files> lists the patch's
#     paths, one a line. An empty base url means the images could not be
#     published, and says so.
set -euo pipefail

max_bytes=$((2 * 1024 * 1024))
png_magic=89504e470d0a1a0a

pick() {
	local in=$1 out=$2 name file
	mkdir -p "$out"
	: >"$out/notes.md"
	for name in before after; do
		file="$in/$name.png"
		if [ -L "$file" ] || { [ -e "$file" ] && [ ! -f "$file" ]; }; then
			echo "- \`$name.png\` was dropped: not a regular file." >>"$out/notes.md"
		elif [ ! -f "$file" ]; then
			echo "- No \`$name.png\`: the agent did not take it." >>"$out/notes.md"
		elif [ "$(wc -c <"$file")" -gt "$max_bytes" ]; then
			echo "- \`$name.png\` was dropped: larger than 2 MiB." >>"$out/notes.md"
		elif [ "$(head -c 8 "$file" | od -An -tx1 | tr -d ' \n')" != "$png_magic" ]; then
			echo "- \`$name.png\` was dropped: not a PNG." >>"$out/notes.md"
		else
			cp "$file" "$out/$name.png"
		fi
	done
}

# Any change outside tests and docs can change what the page shows or does.
visible_files() {
	grep -E '^(index\.html|public/|src/)' "$1" | grep -vE '\.test\.ts$|\.md$' || true
}

render() {
	local dir=$1 commands=$2 changed=$3 base=$4 here visible name
	here=$(cd "$(dirname "$0")" && pwd)
	visible=$(visible_files "$changed")

	echo "## Evidence"
	echo
	if [ -f "$dir/before.png" ] || [ -f "$dir/after.png" ]; then
		if [ -n "$base" ]; then
			echo "| Before (main) | After (this PR) |"
			echo "| --- | --- |"
			local cells=()
			for name in before after; do
				if [ -f "$dir/$name.png" ]; then
					cells+=("<img src=\"$base/$name.png\" alt=\"$name\" width=\"400\">")
				else
					cells+=("none")
				fi
			done
			echo "| ${cells[0]} | ${cells[1]} |"
		else
			echo "Screenshots were taken but could not be published: see the \`evidence\` artifact of the run."
		fi
		if [ -f "$dir/before.png" ] && [ -f "$dir/after.png" ] && cmp -s "$dir/before.png" "$dir/after.png"; then
			echo
			echo "**The before and after screenshots are identical.**"
		fi
		echo
	fi
	if [ -s "$dir/notes.md" ]; then
		cat "$dir/notes.md"
		echo
	fi
	if [ -n "$visible" ] && { [ ! -f "$dir/before.png" ] || [ ! -f "$dir/after.png" ]; }; then
		echo "> [!WARNING]"
		echo "> No before and after screenshots, though this change touches what the page shows or does:"
		# Paths are agent-chosen: a backtick could break out of the code span.
		sed "s/\`/'/g; s/^/> \`/; s/\$/\`/" <<<"$visible"
		echo "> Check it in a browser before you mark it ready."
		echo
	elif [ -z "$visible" ] && [ ! -f "$dir/before.png" ] && [ ! -f "$dir/after.png" ]; then
		echo "No screenshots: the change touches no page code."
		echo
	fi
	echo "\`bun run check\` passed on a clean checkout with only this change (the run's verify job)."
	echo
	"$here/render-commands.sh" "Commands the agent ran" "$commands"
}

case "${1:-}" in
pick) pick "$2" "$3" ;;
render) render "$2" "$3" "$4" "$5" ;;
*)
	echo "usage: evidence.sh pick|render ..." >&2
	exit 2
	;;
esac
