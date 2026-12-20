#!/usr/bin/env bash
# Usage: check-tag-on-main.sh <tag> <commit>
# Fails unless <commit> is in the history of origin/main.
set -euo pipefail

tag="${1:?tag required}"
commit="${2:?commit required}"

if ! git rev-parse --verify --quiet origin/main > /dev/null; then
  echo "Cannot find origin/main, so cannot tell if tag $tag is on main. Fetch full history." >&2
  exit 1
fi

if ! git merge-base --is-ancestor "$commit" origin/main; then
  echo "Tag $tag points at $commit, which is not on main. Tag the merge commit on main." >&2
  exit 1
fi
