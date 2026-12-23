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
  -r requirements-media.lock.txt

# imageio-ffmpeg publishes manylinux wheels, but the embedded FFmpeg binary
# is static. Extract just that binary on Abasthan's musl-based runtime.
if [[ "$(uname -m)" != x86_64 ]]; then
  echo "The Abasthan FFmpeg build requires Linux x86_64." >&2
  exit 1
fi
curl --fail --silent --show-error --location --retry 2 \
  https://files.pythonhosted.org/packages/a0/2d/43c8522a2038e9d0e7dbdf3a61195ecc31ca576fb1527a528c877e87d973/imageio_ffmpeg-0.6.0-py3-none-manylinux2014_x86_64.whl \
  --output "$installer"
"$python" - "$installer" "$runtime/bin/ffmpeg" <<'PY'
import hashlib
import shutil
import sys
from pathlib import Path
from zipfile import ZipFile

wheel, binary = map(Path, sys.argv[1:])
with wheel.open("rb") as source:
    digest = hashlib.file_digest(source, "sha256").hexdigest()
if digest != "c7e46fcec401dd990405049d2e2f475e2b397779df2519b544b8aab515195282":
    sys.exit("FFmpeg archive checksum mismatch")
with ZipFile(wheel) as archive:
    members = [name for name in archive.namelist()
               if name.startswith("imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-")]
    if len(members) != 1:
        sys.exit("Expected one FFmpeg binary in the archive")
    with archive.open(members[0]) as source, binary.open("wb") as output:
        shutil.copyfileobj(source, output)
binary.chmod(0o755)
PY

"$python" -m yt_dlp --version
"$runtime/bin/ffmpeg" -version
npm ci --omit=dev
echo "Abasthan media dependencies installed."
