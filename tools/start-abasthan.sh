#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

youtube_max_bytes="${YOUTUBE_MAX_DOWNLOAD_BYTES:-104857600}"
if [[ ! "$youtube_max_bytes" =~ ^[1-9][0-9]{0,9}$ ]] ||
    (( youtube_max_bytes < 16 || youtube_max_bytes > 1073741824 )); then
  echo "YOUTUBE_MAX_DOWNLOAD_BYTES must be an integer between 16 and 1073741824." >&2
  exit 1
fi
export YOUTUBE_MAX_DOWNLOAD_BYTES="$youtube_max_bytes"

runtime="$PWD/.runtime"
export YTDLP_PYTHON="$runtime/media-env/bin/python"
if [[ ! -x "$YTDLP_PYTHON" ]]; then
  echo "Media runtime is missing. Run bash tools/build-abasthan.sh as the build command." >&2
  exit 1
fi

export YTDLP_PACKAGE_DIR="$("$YTDLP_PYTHON" -c 'import sysconfig; print(sysconfig.get_path("purelib"))')"
export YTDLP_PACKAGE_PATH="$YTDLP_PACKAGE_DIR/yt_dlp/__init__.py"
export FFMPEG_PATH="$runtime/bin/ffmpeg"
test -f "$YTDLP_PACKAGE_PATH" && test -x "$FFMPEG_PATH"
export HOST=0.0.0.0
export NODE_ENV=production
export INDEXABLE=false
export YTDLP_ENABLED=true
export INSTAGRAM_ENABLED=false
export TIKTOK_ENABLED=false
export MEDIA_RESOLVE_TIMEOUT_MS=40000
export MEDIA_EXTRACT_TIMEOUT_MS=28000
export MEDIA_EXTRACT_DIAGNOSTICS=true
exec node server/index.js
