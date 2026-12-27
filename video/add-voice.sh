#!/bin/bash
# Lays a voice recording under the finished cut. The picture is not changed.
#
#   bash video/add-voice.sh my-read.m4a                 one recording of all 7 captions, starts at 0 seconds
#   bash video/add-voice.sh 1.m4a 2.m4a ... 7.m4a       one recording per scene (easiest): each starts with its scene
#
# Makes video/nineteen-wires-demo-voice.mp4. The silent video stays as it is. Any sound format works.
#
# If a read is longer than its scene, this says which one and by how much. To fix it:
#   1. In video/timeline.json, make that scene's "seconds" bigger (and move its captions' "at" times if needed).
#   2. node video/cut.mjs      (about a minute. If the footage runs out, the last picture is held)
#   3. Run this again.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
video="$here/nineteen-wires-demo.mp4"
out="$here/nineteen-wires-demo-voice.mp4"
length() { ffprobe -v error -show_entries format=duration -of csv=p=0 "$1"; }
scenes=(); while read -r s; do scenes+=("$s"); done < <(node -e 'for (const s of JSON.parse(require("fs").readFileSync(process.argv[1])).scenes) console.log(s.seconds)' "$here/timeline.json")
if [ $# -ne 1 ] && [ $# -ne ${#scenes[@]} ]; then echo "Give 1 recording, or ${#scenes[@]} (one per scene)."; exit 1; fi
for f in "$@"; do [ -f "$f" ] || { echo "No such file: $f"; exit 1; }; done
total=$(length "$video")
inputs=(); graph=""; mix=""; start=0; i=0
for f in "$@"; do
  room=$total; [ $# -gt 1 ] && room=${scenes[$i]}
  long=$(length "$f")
  awk -v n=$((i + 1)) -v a="$long" -v b="$room" 'BEGIN { if (a > b + 0.05) printf "Recording %d is %.1f s but has %.1f s. It runs %.1f s too long.\n", n, a, b, a - b }'
  inputs+=(-i "$f")
  ms=$(awk -v s="$start" 'BEGIN { printf "%d", s * 1000 }')
  # Cut low rumble, even out the loudness, start at the right moment.
  graph+="[$((i + 1)):a]aresample=48000,aformat=channel_layouts=stereo,highpass=f=80,adelay=$ms:all=1[a$i];"
  mix+="[a$i]"
  start=$(awk -v a="$start" -v b="$room" 'BEGIN { print a + b }')
  i=$((i + 1))
done
graph+="${mix}amix=inputs=$i:normalize=0:duration=longest,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000,apad[a]"
ffmpeg -v error -y -i "$video" "${inputs[@]}" -filter_complex "$graph" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -t "$total" -movflags +faststart "$out"
echo "Made $out ($(length "$out") s)"
