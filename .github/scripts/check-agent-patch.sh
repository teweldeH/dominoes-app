#!/usr/bin/env bash
# Refuses an agent's patch that touches files which change how later runs,
# agents or installs behave: workflows, agent instructions and settings, git
# attributes, and install configuration. A refused patch goes to a human.
#
# Run it in a checkout where the patch is staged (`git apply --index`), from a
# copy of this script taken before the patch was applied.
# Prints one line per refused path and exits 1 if there is any.
set -euo pipefail

reason() {
	local path=$1 mode=$2
	case "$mode" in
	120000) echo "symlink" && return ;;
	160000) echo "submodule" && return ;;
	esac
	case "$path" in
	.github/*) echo "workflows and their scripts" && return ;;
	.claude/*) echo "agent settings and hooks" && return ;;
	.agent/* | .rework/*) echo "the run's own input files" && return ;;
	esac
	case "${path##*/}" in
	CLAUDE.md | CLAUDE.local.md | AGENTS.md) echo "instructions agents load" ;;
	.mcp.json) echo "MCP servers agents load" ;;
	.gitattributes | .gitmodules) echo "git attributes" ;;
	package.json | bun.lock | bun.lockb | bunfig.toml | .npmrc) echo "install config: scripts, dependencies, registries" ;;
	esac
}

changes=$(mktemp)
trap 'rm -f "$changes"' EXIT
# One record per path: ":<src mode> <dst mode> <src sha> <dst sha> <status>\0<path>\0".
git diff --cached --raw -z --no-renames HEAD >"$changes"

refused=0
while IFS= read -r -d '' meta && IFS= read -r -d '' path; do
	read -r _ dst_mode _ <<<"${meta#:}"
	why=$(reason "$path" "$dst_mode")
	if [ -n "$why" ]; then
		echo "refused: $path ($why)"
		refused=1
	fi
done <"$changes"
exit "$refused"
