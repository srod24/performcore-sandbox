#!/usr/bin/env bash
# DO NOT use this to replace performcoregroup.com.
# It force-pushes the gh-pages branch of the sandbox repo only.
# Domain cutover is a separate step and needs Sean's sign-off. Mail DNS
# records (MX, SPF, DKIM, DMARC) stay unchanged.
# Publishes ./public to the gh-pages branch of srod24/performcore-sandbox (GitHub Pages, static mode).
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
cp -r public/. "$tmp/"
touch "$tmp/.nojekyll"
cd "$tmp"
git init -q -b gh-pages
git add -A
git -c user.name="Sean Rodriguez" -c user.email="srod24@users.noreply.github.com" commit -q -m "Publish sandbox demo"
git remote add origin https://github.com/srod24/performcore-sandbox.git
git push -q -f origin gh-pages
echo "published"
