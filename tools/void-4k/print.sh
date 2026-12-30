#!/bin/sh
set -eu
font=/usr/share/fonts/truetype/artifacts/montserrat/Montserrat_400Regular.ttf
convert -size 1254x1254 xc:black -fill none -stroke white -strokewidth 6 -draw "path 'M 550,332 Q 627,391 704,332 L 783,367 859,459 791,516 751,476 751,701 Q 627,710 503,701 L 503,476 463,516 395,459 471,367 Z M 550,332 C 566,424 688,424 704,332'" -strokewidth 2 -draw "path 'M 503,684 Q 627,693 751,684 M 405,447 L 474,504 M 849,447 L 780,504'" -stroke none -fill white -font "$font" -gravity center -pointsize 45 -kerning 6 -annotate +0+187 'PLAIN BLACK T-SHIRT' -pointsize 27 -kerning 9 -annotate +0+262 'ONE PIECE' -depth 8 gray:back.gray
convert -size 1254x1254 xc:black -fill white -font "$font" -gravity center -pointsize 57 -kerning 26 -annotate +0+0 'VOID' -depth 8 gray:mark.gray
