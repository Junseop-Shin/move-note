#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
target=${1:---zip}
case "$target" in
  --zip|--pages) ;;
  *) echo "Usage: sh tools/package-preview.sh [--zip|--pages]" >&2; exit 1 ;;
esac
node tools/build-knowledge.cjs
if [ "$target" = --zip ] && [ -f assets/anatomy.glb ]; then
  node tools/build-surface.cjs --details
fi
stage=$(mktemp -d "$PWD/.package.XXXXXXXX")
trap 'rm -rf "$stage"' EXIT
site="$stage/site"
mkdir -p "$site/assets"
home=index.html
atlas=anatomy.html
if [ "$target" = --pages ]; then
  home=./
  atlas=anatomy
fi
sed -e 's@</head>@<script defer src="install.js"></script></head>@' -e "s@href=\"anatomy.html\"@href=\"$atlas\"@" share.html > "$site/index.html"
sed -e "s@href=\"share.html\"@href=\"$home\"@" -e '/href="assets\/anatomy.glb"/,/<\/a>/d' anatomy.html > "$site/anatomy.html"
sed "s@\"./index.html\"@\"$home\"@" app.webmanifest > "$site/app.webmanifest"
cp tools/site-install.js "$site/install.js"
cp screen.css flow.js sharing.js body-map.js surface.js viewer.js notes.js mesh-loader.js anatomy.css anatomy.js anatomy-labels.js "$site/"
cp assets/app-*.png assets/THREE-LICENSE.txt assets/three.min.js assets/model.js assets/knowledge.js \
  assets/surface-data.js assets/skin-*.js assets/detail-*.js assets/anatomy-data.js assets/atlas-*.js "$site/assets/"
node tools/build-worker.cjs "$site" "$home" "$atlas"
node --check "$site/offline.js"
if [ "$target" = --pages ]; then
  cp tools/_headers "$site/_headers"
  printf '%s\n' '<!doctype html><html lang="ko"><meta charset="utf-8"><title>무브노트</title><p>페이지를 찾을 수 없어요. <a href="/">무브노트로 돌아가기</a></p></html>' > "$site/404.html"
  if [ -d dist ] && [ -f dist/offline.js ] && [ ! -L dist ]; then mv dist "$stage/previous"; fi
  if [ -e dist ] || [ -L dist ]; then echo "Unexpected dist directory" >&2; exit 1; fi
  mv "$site" dist
else
  (cd "$site" && zip -q -r "$stage/move-note.zip" .)
  mv "$stage/move-note.zip" ./
fi
