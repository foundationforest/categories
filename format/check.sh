#!/usr/bin/env bash
# Checks the markets and writes the directory:
#   1. lists.json: each shared list by name, each value with its words, and each country a two-letter
#      code; the schema's types, units, ways and shared names the same as the package's
#      (src/shapes.ts);
#   2. every markets/*.json against format/market.schema.json; each role's word once per
#      market; each field's roles, and the roles its several names, among the market's roles, and
#      several's among the field's; each choice that names a shared list naming one in lists.json;
#      each when naming choice fields of the same listing and values of them, never for a role the
#      named field is not for, and never in a loop; each name in preview one of the market's listing
#      fields; each icon one of the Phosphor icons in format/icons.json; and each suggestion under ask
#      well formed: each key for the type it opens, a price opening per hour only where it may be,
#      each role one of the market's, each label for one of its field's values;
#   3. each market's name equal to its file's name, which also keeps every name unique, and never
#      people, People's label; and no two markets with the same icon;
#   4. against a commit, origin/main or the one the first argument names: each shared list only
#      grows; each market live there only grows, on its rules, so whatever was posted in it still
#      fits and every profile stays what it is; and a market not there starts as beta. With no such
#      commit it says so and compares nothing, except in CI, where it fails; a commit that lacks
#      markets/, lists.json or labels.json fails;
#   5. when every market passes, directory.json (People's name and words, and each market's
#      name, summary, description, status, icon and roles) and directory.md as the market files
#      write them, sorted by name; and labels.json, every label there has ever been: people first,
#      then main's in main's order, then each new here, by market name, A to Z, each market's
#      roles in file order. A label on main and gone here fails. When any of the three is stale,
#      rewrites it and fails, so the new copy gets committed. Nobody edits them by hand.
# The check itself is scripts/check.ts. Needs Node 22.18 or later, npm, git and tar; installs the
# locked packages into format/node_modules on first run. Exit 0 when everything passes, 1 when
# anything fails.
set -euo pipefail
cd "$(dirname "$0")"

if [ ! node_modules/.package-lock.json -nt package-lock.json ]; then
  npm ci --silent --no-audit --no-fund
fi

# The markets, shared lists and labels at the commit compared with, copied out of git in one
# archive, as check.ts reads them. git archive fails on a path the commit lacks, so a missing one
# stops the check rather than leaving it to compare nothing.
against=${1:-origin/main}
main=""
if git -C .. rev-parse --verify --quiet "$against^{commit}" >/dev/null 2>&1; then
  copy=$(mktemp -d)
  trap 'rm -rf "$copy"' EXIT
  # A commit from before the rename to markets holds categories/, not markets/: read it, and write it
  # to markets/, so live markets are still compared across the rename. Delete this in the next pull
  # request, once main has markets/.
  folder=markets
  if ! git -C .. cat-file -e "$against:markets" 2>/dev/null && git -C .. cat-file -e "$against:categories" 2>/dev/null; then folder=categories; fi
  git -C .. archive --format=tar "$against" -- "$folder" lists.json labels.json | tar -x -C "$copy" || {
    echo "$against lacks markets/, lists.json or labels.json: live markets cannot be compared with it" >&2
    exit 1
  }
  [ "$folder" = markets ] || { mv "$copy/categories" "$copy/markets"; echo "$against holds categories/, from before the rename: read as markets/"; }
  echo "comparing live markets with $against ($(git -C .. rev-parse --short "$against^{commit}"))"
  main=$copy
elif [ -n "${CI:-}" ]; then
  echo "$against is not a commit here, and CI must compare live markets with one" >&2
  exit 1
else
  echo "$against is not a commit here: live markets are not compared"
fi

node --disable-warning=ExperimentalWarning scripts/check.ts .. ${main:+"$main"}
