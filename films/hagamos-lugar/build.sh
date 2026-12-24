#!/bin/sh
# Reconstruye la película completa. Necesita Node 20+, ffmpeg 7+ y la biblioteca instalada (setup.sh deps voice music).
set -e
HERE=$(cd "$(dirname "$0")" && pwd); LIB=${LIB:-$(cd "$HERE/../.." && pwd)}; export LIB; PY="$LIB/.venv/bin/python"
cd "$LIB"; export LEMO_ANGLE=${LEMO_ANGLE:-swiftshader}   # sin GPU; en macOS: LEMO_ANGLE=metal
"$PY" core/audio/sampler.py --need "$HERE/mix.py"
node "$HERE/tiempos.mjs"
"$PY" core/tts/tts.py "$HERE/lines.json" "$HERE/voices"
"$PY" "$HERE/mix.py"                              # out/mix.wav y cues.json (subtítulos)
"$PY" core/render/srt.py "$HERE/cues.json" "$HERE/subtitles_es.srt"
node core/render/video.mjs "$HERE" --fps 30 --workers 4 --out "$HERE/out/video.mp4"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/hagamos-lugar.mp4" 30 1
