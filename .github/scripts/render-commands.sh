#!/usr/bin/env bash
# Renders the shell commands an agent ran (explore-commands.sh's list, read
# from the run's transcript) as Markdown, for a comment or a PR body.
#
# Commands are agent-written text: shown in a fence, with backtick runs that
# could close it broken up, and long lists or commands cut short.
#
# Usage: render-commands.sh <label> <commands.json>
# An empty or unreadable commands.json renders as "unknown".
set -euo pipefail

label=$1
commands_file=$2
max_commands=20
max_length=200

if commands=$(jq -ce 'select(type == "array" and all(.[]; (.command | type == "string") and (.error | type == "boolean")))' "$commands_file" 2>/dev/null); then
	count=$(jq 'length' <<<"$commands")
	if [ "$count" -eq 0 ]; then
		echo "**$label:** none."
	else
		echo "**$label** (from the run's transcript, not the agent's report):"
		echo
		echo '```text'
		# A run of three or more backticks could close the fence: break it up.
		jq -r --argjson n "$max_commands" --argjson len "$max_length" '
			.[:$n][]
			| (.command | gsub("\n"; " ⏎ ") | gsub("`(?=``)"; "` ")) as $c
			| (if ($c | length) > $len then $c[:$len] + "…" else $c end)
			  + (if .error then "   [error]" else "" end)
			| "$ " + .' <<<"$commands"
		echo '```'
		if [ "$count" -gt "$max_commands" ]; then
			echo
			echo "…and $((count - max_commands)) more. See the run."
		fi
	fi
else
	echo "**$label:** unknown (no transcript)."
fi
