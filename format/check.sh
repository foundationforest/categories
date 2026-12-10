#!/usr/bin/env bash
# Checks the categories and writes the directory:
#   1. lists.json: each shared list by name, each value with its words, and each country a two-letter
#      code; the schema's types, units, ways and shared names the same as the package's
#      (src/categories.ts);
#   2. every categories/*.json against format/category.schema.json; each role's word once per
#      category; each field's roles, and the roles its several names, among the category's roles, and
#      several's among the field's; each choice that names a shared list naming one in lists.json;
#      each when naming choice fields of the same entry and values of them, never for a role the named
#      field is not for, and never in a loop; each name in preview one of the category's listing
#      fields; each icon one of the Phosphor icons in format/icons.json; and each suggestion under ask
#      well formed: each key for the type it opens, a price opening per hour only where it may be,
#      each role one of the category's, each label for one of its field's values;
#   3. each category's name equal to its file's name, which also keeps every name unique, and never
#      people, People's label; and no two categories with the same icon or the same number;
#   4. against a commit, origin/main or the one the first argument names: each shared list only
#      grows; each category live there only grows, on its rules, so whatever was posted in it still
#      fits and every profile stays what it is, and keeps its number; and a category not there starts
#      as beta and takes the next number after the highest there. With no such commit it says so and
#      compares nothing, except in CI, where it fails;
#   5. when every category passes, directory.json (People's name and words, and each category's
#      name, summary, description, status, icon, number and roles) and directory.md as the category
#      files write them, sorted by name; and labels.json, every label there has ever been: people
#      first, then main's, then each new here, each category's by number. A label on main and gone
#      here fails, but personal, People's label before it was renamed, while nothing was launched.
#      When any of the three is stale, rewrites it and fails, so the new copy gets committed. Nobody
#      edits them by hand.
# The check itself is scripts/check.ts. Needs Node 22.18 or later, npm and git; installs the locked
# packages into format/node_modules on first run. Exit 0 when everything passes, 1 when anything
# fails.
set -euo pipefail
cd "$(dirname "$0")"

if [ ! node_modules/.package-lock.json -nt package-lock.json ]; then
  npm ci --silent --no-audit --no-fund
fi

# The categories, shared lists and labels at the commit compared with, copied out of git, as check.ts
# reads them. A commit from before the rename holds markets/ and build/lists.json: each is copied to
# today's path, so numbers, shared lists and labels are still compared across the rename. Its fields
# still say piece, which nothing here reads, since no category was live there. Delete the two old
# paths in the next pull request, once main has the new layout.
against=${1:-origin/main}
main=""
if git -C .. rev-parse --verify --quiet "$against^{commit}" >/dev/null 2>&1; then
  copy=$(mktemp -d)
  trap 'rm -rf "$copy"' EXIT
  mkdir -p "$copy/categories"
  git -C .. ls-tree -r --name-only "$against" -- categories lists.json labels.json \
    markets build/lists.json |
    { grep -E '^((categories|markets)/[^/]+\.json|(build/)?lists\.json|labels\.json)$' || true; } |
    while read -r path; do
      case $path in
        markets/*) to=categories/${path#markets/} ;;
        build/lists.json) to=lists.json ;;
        *) to=$path ;;
      esac
      git -C .. show "$against:$path" >"$copy/$to"
    done
  echo "comparing live categories with $against ($(git -C .. rev-parse --short "$against^{commit}"))"
  main=$copy
elif [ -n "${CI:-}" ]; then
  echo "$against is not a commit here, and CI must compare live categories with one" >&2
  exit 1
else
  echo "$against is not a commit here: live categories are not compared"
fi

node --disable-warning=ExperimentalWarning scripts/check.ts .. ${main:+"$main"}
