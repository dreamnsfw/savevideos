#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

if [[ "$(uname -s)" != Linux ]]; then
  echo "The Abasthan build requires Linux." >&2
  exit 1
fi

runtime="$PWD/.runtime"
mkdir -p "$runtime/bin"
installer="$(mktemp)"
trap 'rm -f "$installer"' EXIT
curl --fail --silent --show-error --location --retry 2 \
  https://astral.sh/uv/0.9.28/install.sh --output "$installer"
UV_UNMANAGED_INSTALL="$runtime/bin" sh "$installer"
uv="$runtime/bin/uv"

export UV_PYTHON_INSTALL_DIR="$runtime/python"
"$uv" python install 3.12
"$uv" venv --clear --managed-python --python 3.12 "$runtime/media-env"
python="$runtime/media-env/bin/python"
"$uv" pip install --python "$python" --only-binary :all: --no-cache \
  -r requirements-media.lock.txt -r requirements-processing.txt

"$python" -m yt_dlp --version
ffmpeg="$("$python" -c 'from imageio_ffmpeg import get_ffmpeg_exe; print(get_ffmpeg_exe())')"
"$ffmpeg" -version
npm ci --omit=dev
echo "Abasthan media dependencies installed."
