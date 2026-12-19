#!/usr/bin/env bash
set -euo pipefail

# Encode an AI-generated video for fast website delivery (MP4 + WebM + Poster).
# Usage: bash encode-web-video.sh <input> <out_dir> [name] [mode: loop|scrub] [max_width] [poster_time_sec]

INPUT="${1:?Usage: encode-web-video.sh <input> <out_dir> [name] [mode] [max_width] [poster_time_sec]}"
OUT_DIR="${2:?Usage: encode-web-video.sh <input> <out_dir> [name] [mode] [max_width] [poster_time_sec]}"
NAME="${3:-hero}"
MODE="${4:-loop}"
MAX_WIDTH="${5:-1920}"
POSTER_TIME="${6:-0}"

if [[ ! -f "$INPUT" ]]; then
  echo "Input file not found: $INPUT" >&2
  exit 1
fi
if [[ "$MODE" != "loop" && "$MODE" != "scrub" ]]; then
  echo "Invalid mode '$MODE'. Expected 'loop' or 'scrub'." >&2
  exit 1
fi
if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "ffmpeg not found in PATH. Install with 'brew install ffmpeg' or 'sudo apt install ffmpeg'." >&2
  exit 1
fi

mkdir -p "$OUT_DIR"

# Guarantee even width/height for yuv420p even when source width is odd and < MAX_WIDTH.
SCALE_FILTER="scale='trunc(min(${MAX_WIDTH},iw)/2)*2':-2,fps=30"

if [[ "$MODE" == "scrub" ]]; then
  GOP_ARGS=(-g 15 -keyint_min 15 -sc_threshold 0)
  VP9_GOP=(-g 15)
else
  GOP_ARGS=(-g 60)
  VP9_GOP=(-g 60)
fi

echo "Encoding MP4 (H.264, faststart, mode=${MODE})..."
ffmpeg -y -i "$INPUT" -an \
  -vf "$SCALE_FILTER" \
  -c:v libx264 -preset slow -crf 23 -pix_fmt yuv420p \
  "${GOP_ARGS[@]}" \
  -movflags +faststart \
  "${OUT_DIR}/${NAME}.mp4"

echo "Encoding WebM (VP9, mode=${MODE})..."
ffmpeg -y -i "$INPUT" -an \
  -vf "$SCALE_FILTER" \
  -c:v libvpx-vp9 -crf 34 -b:v 0 -row-mt 1 -cpu-used 2 \
  "${VP9_GOP[@]}" \
  "${OUT_DIR}/${NAME}.webm"

echo "Extracting poster frame at ${POSTER_TIME}s..."
ffmpeg -y -ss "$POSTER_TIME" -i "${OUT_DIR}/${NAME}.mp4" -frames:v 1 -q:v 3 "${OUT_DIR}/${NAME}-poster.jpg"

echo "Done:"
ls -lh "${OUT_DIR}/${NAME}.mp4" "${OUT_DIR}/${NAME}.webm" "${OUT_DIR}/${NAME}-poster.jpg"
