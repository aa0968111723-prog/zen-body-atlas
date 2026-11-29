#!/usr/bin/env bash
# Regenerate docs/screenshots from a running `npm run preview` (http://localhost:4173/).
set -e
U=${1:-http://localhost:4173/}
O=docs/screenshots
mkdir -p $O
S="node tools/shot.mjs"
$S $U $O/01-atlas-desktop.png 1440 900 "wait:500"
$S $U $O/02-meridians-12.png 1440 900 "click:[data-testid=layer-m12];click:[data-testid=layer-chakras];wait:1500"
$S $U $O/03-back-12-8.png 1440 900 "click:[data-testid=layer-m12];click:[data-testid=layer-m8];click:[data-testid=layer-chakras];click:[data-testid=view-back];wait:2500"
$S $U $O/04-side.png 1440 900 "click:[data-testid=layer-m12];click:[data-testid=layer-chakras];click:[data-testid=view-left];wait:2500"
$S $U $O/05-meridian-ST.png 1440 900 "click:[data-testid=list-tab-meridian];wait:300;click:[data-testid=meridian-ST];wait:2500"
$S $U $O/06-organ-heart.png 1440 900 "click:[data-testid=organ-heart];wait:2500"
$S $U $O/07-chakra-mingse.png 1440 900 "click:[data-testid=chakra-label-mingse];wait:2500"
$S $U $O/08-chakra-fayan.png 1440 900 "click:[data-testid=chakra-label-fayan];wait:2500"
$S $U $O/09-sanjiao.png 1440 900 "click:[data-testid=layer-sanjiao];click:[data-testid=layer-chakras];wait:1500"
$S $U $O/10-meditation.png 1440 900 "click:[data-testid=mode-meditate];wait:1500;click:[data-testid=med-start];wait:3000"
for z in 0 1 2 3 4 5 6 7 8 9 9.7; do
  $S $U $O/11-micro-$z.png 1440 900 "click:[data-testid=mode-micro];wait:2000;eval:window.__atlas.store.getState().setMicro({microZ:$z});wait:3500"
done
$S $U $O/12-about.png 1440 900 "click:[data-testid=about-open];wait:800"
$S $U $O/20-mobile-atlas.png 390 844 "wait:500"
$S $U $O/21-mobile-chakra-card.png 390 844 "click:[data-testid=chakra-label-mingxin];wait:2500"
$S $U $O/22-mobile-panel.png 390 844 "click:.sheet-handle;wait:800"
$S $U $O/23-mobile-meditation.png 390 844 "click:[data-testid=mode-meditate];wait:1500;click:[data-testid=med-start];wait:3000"
$S $U $O/24-mobile-micro.png 390 844 "click:[data-testid=mode-micro];wait:2000;eval:window.__atlas.store.getState().setMicro({microZ:9.7});wait:3500"
