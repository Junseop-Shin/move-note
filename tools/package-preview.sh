#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
target=${1:---zip}
case "$target" in
  --zip|--pages) ;;
  *) echo "Usage: sh tools/package-preview.sh [--zip|--pages]" >&2; exit 1 ;;
esac
node tools/build-knowledge.cjs
node tools/build-wrist.cjs
if [ "$target" = --zip ] && [ -f assets/anatomy.glb ]; then
  node tools/build-surface.cjs --details
fi
node tools/build-body.cjs
node tools/build-coach.cjs
stage=$(mktemp -d "$PWD/.package.XXXXXXXX")
trap 'rm -rf "$stage"' EXIT
site="$stage/site"
mkdir -p "$site/assets"
home=index.html
atlas=anatomy.html
motions=motions.html
principles=principles.html
if [ "$target" = --pages ]; then
  home=./
  atlas=anatomy
  motions=motions
  principles=principles
fi
sed -e 's@</head>@<script defer src="install.js"></script></head>@' -e "s@href=\"anatomy.html\"@href=\"$atlas\"@" -e "s@href=\"motions.html\"@href=\"$motions\"@" -e "s@href=\"principles.html\"@href=\"$principles\"@" share.html > "$site/index.html"
sed -e "s@href=\"share.html\"@href=\"$home\"@" -e '/href="assets\/anatomy.glb"/,/<\/a>/d' anatomy.html > "$site/anatomy.html"
sed "s@\"./index.html\"@\"$home\"@" app.webmanifest > "$site/app.webmanifest"
sed -e "s@href=\"share.html\"@href=\"$home\"@g" motions.html > "$site/motions.html"
sed -e "s@href=\"share.html@href=\"$home@g" -e "s@href=\"motions.html@href=\"$motions@g" -e 's@docs/move-note-principles.pdf@move-note-principles.pdf@' principles.html > "$site/principles.html"
cp principles.css principles.js docs/move-note-principles.pdf "$site/"
cp assets/principles.jpg assets/principles.mp4 "$site/assets/"
cp motions.js motions.css motion-poses.js motion-pair.js "$site/"
cp tools/site-install.js "$site/install.js"
cp coach.js motion-study.js body-poses.js body-visual.js body-coach.js activity-guide.js screen.css studio.css studio.js flow.js wrist.js wrist-body.js wrist-cues.js wrist-model.js sharing.js body-map.js surface.js viewer.js notes.js mesh-loader.js anatomy.css anatomy.js anatomy-labels.js "$site/"
cp assets/MODEL-CREDITS.txt assets/app-*.png assets/THREE-LICENSE.txt assets/three.min.js assets/gnm-motion.js assets/GNM-LICENSE.txt assets/knowledge.js \
  assets/coach-guide.js assets/body-guide.js assets/surface-data.js assets/wrist-*.js assets/skin-*.js assets/detail-*.js assets/anatomy-data.js assets/atlas-*.js "$site/assets/"
if [ "$target" = --pages ]; then
  for file in index.html anatomy.html motions.html principles.html; do
    sed -e "s@script-src 'self';@script-src 'self' https://static.cloudflareinsights.com/beacon.min.js https://static.cloudflareinsights.com/beacon.min.js/;@" \
        -e "s@connect-src 'none';@connect-src https://move.xyle.co.kr/cdn-cgi/rum https://move.xyle.co.kr/cdn-cgi/rum/ https://move.xyle.co.kr/metrics/;@" \
        "$site/$file" > "$stage/html"
    mv "$stage/html" "$site/$file"
  done
fi
node tools/stamp-assets.cjs "$site"
node tools/build-worker.cjs "$site" "$home" "$atlas" "$motions" "$principles"
node --check "$site/offline.js"
if [ "$target" = --pages ]; then
  cp tools/_headers "$site/_headers"
  mkdir "$site/metrics"
  for event in begin complete home result; do
    printf 'ok\n' > "$site/metrics/$event.txt"
  done
  printf '%s\n' '<!doctype html><html lang="ko"><meta charset="utf-8"><title>무브노트</title><p>페이지를 찾을 수 없어요. <a href="/">무브노트로 돌아가기</a></p></html>' > "$site/404.html"
  if [ -d dist ] && [ -f dist/offline.js ] && [ ! -L dist ]; then mv dist "$stage/previous"; fi
  if [ -e dist ] || [ -L dist ]; then echo "Unexpected dist directory" >&2; exit 1; fi
  mv "$site" dist
else
  (cd "$site" && zip -q -r "$stage/move-note.zip" .)
  mv "$stage/move-note.zip" ./
fi
