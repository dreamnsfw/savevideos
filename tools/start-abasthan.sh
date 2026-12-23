#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

runtime="$PWD/.runtime"
export YTDLP_PYTHON="$runtime/media-env/bin/python"
if [[ ! -x "$YTDLP_PYTHON" ]]; then
  echo "Media runtime is missing. Run bash tools/build-abasthan.sh as the build command." >&2
  exit 1
fi

export YTDLP_PACKAGE_DIR="$("$YTDLP_PYTHON" -c 'import sysconfig; print(sysconfig.get_path("purelib"))')"
export YTDLP_PACKAGE_PATH="$YTDLP_PACKAGE_DIR/yt_dlp/__init__.py"
export FFMPEG_PATH="$("$YTDLP_PYTHON" -c 'from imageio_ffmpeg import get_ffmpeg_exe; print(get_ffmpeg_exe())')"
test -f "$YTDLP_PACKAGE_PATH" && test -x "$FFMPEG_PATH"
export HOST=0.0.0.0
export NODE_ENV=production
export INDEXABLE=false
export YTDLP_ENABLED=true
export INSTAGRAM_ENABLED=false
export TIKTOK_ENABLED=false
export YOUTUBE_MAX_DOWNLOAD_BYTES=104857600
exec node server/index.js
