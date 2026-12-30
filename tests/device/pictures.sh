#!/bin/bash
# Small copies of the pictures in the log, for whoever can read the log but not download the files.
n=0; for f in $(ls -tr out/*.png | awk '/untapped/{if(u++>2)next}{print}' | head -${1:-24}); do t=/tmp/small.jpg
if command -v sips > /dev/null; then sips -s format jpeg -s formatOptions 45 -Z 700 "$f" --out $t > /dev/null; else ffmpeg -loglevel error -y -i "$f" -vf "scale='if(gt(iw,ih),700,-2)':'if(gt(iw,ih),-2,700)'" -q:v 9 $t < /dev/null || convert "$f" -resize 700x700 -quality 45 $t; fi
echo "PICTURE $(basename "$f") $(base64 < $t | tr -d '\n')"; done
