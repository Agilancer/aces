#!/bin/bash
# The 60 s portrait trailer, from nothing to an MP4:  tools/trailer/make.sh /path/to/vectorclad [work folder]
# Every stage that already has its output in the work folder (default dist/trailer, ignored by git) is skipped;
# delete a stage's output to make it again (cap/<clip>, hdcards, sfx, audio/beats.json, audio/music_edit.wav, site/lords.json).
set -e
R=$(cd "$(dirname "$0")/../.." && pwd); T=$R/tools/trailer
VC=$(cd "${1:?usage: make.sh /path/to/vectorclad [work folder]}" && pwd)
WK=${2:-$R/dist/trailer}; mkdir -p "$WK"; WK=$(cd "$WK" && pwd); cd "$WK"

# 1. the deck in HD: the card kit's export at 3x, from the painted parts (the game's own cards are 280 wide)
if [ ! -d hdcards ]; then
  rm -rf kitcopy && cp -r "$R/tools/cardkit/kit" kitcopy && rm -rf kitcopy/deck kitcopy/previews kitcopy/templates
  find kitcopy/parts kitcopy/overrides -maxdepth 1 -type f \( -name '*.png' -o -name '*.webp' -o -name '*.jpg' \) -delete 2>/dev/null || true
  cp "$R/tools/cardkit/painted/parts/"* kitcopy/parts/
  (cd kitcopy && python3 cardkit.py export "$WK/hdcards" --width=840 --board=540)
fi

# 2. the compositor's site: its page and script, the game's art, the painted parts, the fonts, the captures, the HD deck
mkdir -p site cap
ln -sfn "$T/compositor/index.html" site/index.html; ln -sfn "$T/compositor/trailer.js" site/trailer.js
ln -sfn "$R/assets" site/assets; ln -sfn "$R/tools/cardkit/painted/parts" site/parts; ln -sfn "$R/tools/cardkit/kit/fonts" site/fonts
ln -sfn ../cap site/cap; ln -sfn ../hdcards site/hd

# 3. the game on :8200 and the compositor on :8300 (left alone if something already answers there)
PIDS=()
up() { curl -s -o /dev/null "http://localhost:$1/"; }
up 8200 || { python3 -m http.server 8200 --directory "$R" >/dev/null 2>&1 & PIDS+=($!); }
up 8300 || { python3 -m http.server 8300 --directory "$WK/site" >/dev/null 2>&1 & PIDS+=($!); }
trap '[ ${#PIDS[@]} -gt 0 ] && kill ${PIDS[@]} 2>/dev/null' EXIT
sleep 1

# 4. the gameplay: every clip the edit names, captured frame-exact; the five lords' names and sprites
MISSING=(); for c in title tut hook drop five leech freeze burn rend foeturn spoil markprey bloodlust double m1 m2 m3 m4 royal road0 road1 road2 road3 road4; do
  [ -f "cap/$c/meta.json" ] || MISSING+=("$c"); done
[ ${#MISSING[@]} -eq 0 ] || node "$T/capture.cjs" "${MISSING[@]}"
[ -f site/lords.json ] || node "$T/lords.cjs"

# 5. the sound's sources: the song's beat grid and its 60 s edit, the game's foley
mkdir -p audio
[ -f audio/beats.json ] || python3 "$T/beats.py" "$VC/audio/music" oh-no-robot-insects.mp3
[ -f audio/music_edit.wav ] || python3 "$T/music_edit.py" "$VC"
[ -d sfx ] || node "$T/sfx.mjs"

# 6. 1800 frames, the cues, the mix, the MP4
rm -rf frames && node "$T/render.cjs" frames 0 1800 4 1 1 | tail -1
node "$T/cues.cjs" cues.json
python3 "$T/audio_mix.py" cues.json audio/mix.wav
ffmpeg -y -v error -framerate 30 -i frames/%05d.png -i audio/mix_ln.wav -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p \
  -profile:v high -level 4.2 -movflags +faststart -c:a aac -b:a 256k -ar 48000 -shortest trailer.mp4
ffprobe -v error -show_entries format=duration:stream=width,height,r_frame_rate,codec_name -of compact trailer.mp4
echo "$WK/trailer.mp4"
