#!/usr/bin/env bash
set -euo pipefail

repo="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
failures=0
checked=0
shared='href="/assets/library-design.css"'
css="$repo/assets/library-design.css"

while IFS= read -r -d '' page; do
  checked=$((checked + 1))
  if grep -Fq "$shared" "$page"; then
    if [[ "$page" == "$repo/blog/index.html" ]]; then
      expected='class="blog-list"'
    else
      expected='class="lib-reading"'
    fi
    if ! grep -Fq "$expected" "$page" || ! grep -Fq '<main class="library ' "$page" ||
       ! grep -Fq 'href="/assets/tara-shell.css"' "$page"; then
      printf 'Blog layout check FAIL: incomplete shared layout in %s.\n' "${page#"$repo"/}"
      failures=$((failures + 1))
    fi
    continue
  fi
  if ! grep -qF '/* tara-blog-layout-v2:start */' "$page"; then
    printf 'Blog layout check FAIL: %s is missing the v2 layout contract.\n' "${page#"$repo"/}"
    failures=$((failures + 1))
  fi
  if ! grep -Eq 'margin-left:[[:space:]]*auto;' "$page" || \
     ! grep -Eq 'grid-template-columns:[[:space:]]*repeat\(2,[[:space:]]*minmax\(0,[[:space:]]*1fr\)\);' "$page"; then
    printf 'Blog layout check FAIL: %s is missing centered reading or two-column library rules.\n' "${page#"$repo"/}"
    failures=$((failures + 1))
  fi
done < <(find "$repo/blog" -mindepth 1 -maxdepth 2 -name index.html -print0)

if grep -Fq "$shared" "$repo/blog/index.html"; then
  if ! cmp -s "$repo/blog.html" "$repo/blog/index.html" ||
     ! grep -Fq 'margin: 0 var(--th-pad,5%)' "$css" ||
     ! grep -Fq '.blog-list, .lib-directory { display: grid; grid-template-columns: repeat(2,minmax(0,1fr))' "$css" ||
     ! grep -Fq 'grid-template-columns: minmax(215px,24%) minmax(0,770px)' "$css" ||
     ! grep -Fq '.lib-reading, .article-hero { grid-template-columns: minmax(0,1fr)' "$css"; then
    echo 'Blog layout check FAIL: archive alias, two-column library, or responsive reading layout.'
    failures=$((failures + 1))
  fi
fi

for page in "$repo/blog.html" "$repo/blog/index.html"; do
  [[ -f "$page" ]] || continue
  if grep -Fq "$shared" "$page"; then
    continue
  fi
  if ! grep -qF '/* tara-blog-layout-v2:start */' "$page"; then
    printf 'Blog layout check FAIL: %s is missing the v2 layout contract.\n' "${page#"$repo"/}"
    failures=$((failures + 1))
  fi
done

if (( failures > 0 )); then
  exit 1
fi

printf 'Blog layout check PASS: %d article and index pages checked.\n' "$checked"
