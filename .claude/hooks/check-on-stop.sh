#!/usr/bin/env bash
# Runs `pnpm check` when Claude finishes a turn in which the code changed.
# Design: "Quality checks" in docs/decisions.md
#
#   check-on-stop.sh start   UserPromptSubmit: remember the tree at the start of the turn.
#   check-on-stop.sh stop    Stop: check the tree if this turn changed it.
#
# On failure it blocks once. On the retry, or on a tree it has already seen fail,
# it only warns the user, so it can never loop.

set -u
mode=${1:-stop}
input=$(cat)
cd "${CLAUDE_PROJECT_DIR:-.}" 2>/dev/null || exit 0
git rev-parse --git-dir >/dev/null 2>&1 || exit 0

state_dir=$(git rev-parse --git-path claude-check-on-stop)
mkdir -p "$state_dir" || exit 0
session=$(printf '%s' "$input" | sed -n 's/.*"session_id"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' | head -n 1)
start_file="$state_dir/start-${session:-unknown}"
last_file="$state_dir/last"

# A fingerprint of every tracked and untracked, non-ignored file: a git tree id
# built in a throwaway index, so the real index is never touched.
fingerprint() {
  local tmp_index
  tmp_index=$(mktemp) || return 1
  cp "$(git rev-parse --git-path index)" "$tmp_index" 2>/dev/null || rm -f "$tmp_index"
  GIT_INDEX_FILE="$tmp_index" git add -A >/dev/null 2>&1 &&
    GIT_INDEX_FILE="$tmp_index" git write-tree
  local status=$?
  rm -f "$tmp_index"
  return $status
}

warn() {
  printf '{"systemMessage":"%s"}\n' "$1"
  exit 0
}

current=$(fingerprint) || exit 0

if [ "$mode" = start ]; then
  printf '%s\n' "$current" >"$start_file"
  exit 0 # print nothing: UserPromptSubmit output would be added to Claude's context
fi

# Nothing changed during this turn: nothing to check.
if [ -f "$start_file" ] && [ "$(cat "$start_file")" = "$current" ]; then
  exit 0
fi

# This exact tree was already checked: never run or block twice on it.
if [ -f "$last_file" ] && [ "$(cut -d' ' -f1 "$last_file")" = "$current" ]; then
  [ "$(cut -d' ' -f2 "$last_file")" = red ] &&
    warn "pnpm check is still failing (no changes since the last run)."
  exit 0
fi

if output=$(pnpm check 2>&1); then
  printf '%s green\n' "$current" >"$last_file"
  exit 0
fi
printf '%s red\n' "$current" >"$last_file"

if printf '%s' "$input" | grep -Eq '"stop_hook_active"[[:space:]]*:[[:space:]]*true'; then
  warn "pnpm check still fails after one retry. Run it to see the errors."
fi

# Exit 2 blocks the stop and hands stderr to Claude. Stdout must not be empty:
# Claude Code treats exit 2 with empty stdout and "No such file" in stderr as a missing script.
echo "pnpm check failed"
{
  echo "pnpm check failed. Fix it before you finish. Last lines of its output:"
  printf '%s\n' "$output" | tail -n 60
} >&2
exit 2
