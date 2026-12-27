#!/usr/bin/env bash
# Lists the shell commands an explore run's agent ran, from the transcript
# claude-code-action writes (its `execution_file` output), so the comment can
# say what was run instead of trusting the agent's own report.
#
# Each Bash tool call becomes {command, error}. `error` is the tool result's
# is_error flag: a non-zero exit or a denied command. A missing result counts
# as an error. Only the commands are kept, never their output: the output
# could hold anything the agent's code printed, and the list is uploaded.
#
# The action writes the transcript after the agent finishes. Code the agent
# started could still outlive it and rewrite the file, so the list is good
# evidence for a human, not a security boundary.
#
# Usage: explore-commands.sh < execution.json > commands.json
# Exit 2: the input is not a transcript.
set -euo pipefail

jq -e '
	if type != "array" then error("not a transcript") else . end
	| ([.[] | select(.type == "user") | .message.content
	    | if type == "array" then .[] else empty end
	    | select(type == "object" and .type == "tool_result")
	    | {key: .tool_use_id, value: (.is_error == true)}] | from_entries) as $error
	| [.[] | select(.type == "assistant") | .message.content
	    | if type == "array" then .[] else empty end
	    | select(type == "object" and .type == "tool_use" and .name == "Bash")
	    | .id as $id
	    | {command: (.input.command // "" | tostring),
	       error: (if $error | has($id // "") then $error[$id] else true end)}]
' 2>/dev/null || {
	echo "The input is not a Claude Code transcript." >&2
	exit 2
}
