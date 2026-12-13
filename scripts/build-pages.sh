#!/usr/bin/env bash
# Assembles the GitHub Pages folder _site/ at the repo root:
#   _site/        the Next.js website (website/out), built for the /PillarPoint.ai base path
#   _site/app/    the eval app (node build.mjs output)
# Used by both CI (Website QC job) and CD (deploy.yml), so a PR builds exactly
# what main will deploy. Assumes `npm ci` already ran in website/.
# Usage (from anywhere): bash scripts/build-pages.sh
set -euo pipefail

# Project site URL is https://varvermaa.github.io/PillarPoint.ai/, so every
# website URL needs this prefix.
BASE_PATH="/PillarPoint.ai"

# Run from the repo root regardless of the caller's working directory.
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
SITE="$ROOT/_site"

echo "==> Cleaning $SITE"
rm -rf "$SITE"
mkdir -p "$SITE"

echo "==> Building the website with base path $BASE_PATH"
(cd website && PAGES_BASE_PATH="$BASE_PATH" npm run build)
cp -R website/out/. "$SITE/"

echo "==> Building the eval app into _site/app"
# build.mjs takes an output folder relative to the repo root.
node build.mjs _site/app

# Without this file GitHub Pages runs Jekyll, which drops folders starting
# with "_" such as Next's _next/ (all JS and CSS).
touch "$SITE/.nojekyll"

echo "==> Checking required files"
for f in index.html app/index.html .nojekyll; do
  if [ ! -f "$SITE/$f" ]; then
    echo "ERROR: _site/$f is missing" >&2
    exit 1
  fi
done

echo "==> Done: $SITE"
