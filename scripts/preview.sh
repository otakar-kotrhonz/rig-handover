#!/usr/bin/env bash
# Plan morning-digest § 3/§ 4 · ADR 0003. One HTML file on a public link, and back off again.
#   scripts/preview.sh save <path> [out]   save a page of the running rig (default :8787) as one file under var/preview/
#   scripts/preview.sh put  <file>         upload it to GitHub Pages (over the same link if it is there)
#   scripts/preview.sh down                take the whole Pages site down
set -euo pipefail
repo=$(gh repo view --json nameWithOwner -q .nameWithOwner)
case "${1:-}" in
  save)
    path=${2:?path, e.g. /digest/2026-10-28}
    out=${3:-var/preview/$(echo "${path#/}" | tr '/' '-').html}
    mkdir -p "$(dirname "$out")"
    curl -fsS "http://localhost:${PORT:-8787}$path" -o "$out"
    echo "$out"
    ;;
  put)
    file=${2:?file}
    name=$(basename "$file")
    gh api "repos/$repo/pages" >/dev/null 2>&1 || gh api -X POST "repos/$repo/pages" -f build_type=workflow >/dev/null
    gh workflow run preview.yml -f name="$name" -f page="$(gzip -9c "$file" | base64 | tr -d '\n')"
    sleep 5
    run=$(gh run list --workflow preview.yml --limit 1 --json databaseId -q '.[0].databaseId')
    gh run watch "$run" --exit-status >/dev/null
    base=$(gh api "repos/$repo/pages" -q .html_url)
    echo "${base%/}/$name"
    ;;
  down)
    gh api -X DELETE "repos/$repo/pages"
    echo "Pages site removed"
    ;;
  *) sed -n 2,6p "$0"; exit 2 ;;
esac
