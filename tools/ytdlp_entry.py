"""Run the project-local extractor; ignore global Python/user configuration."""
from pathlib import Path
import os
import sys

package_dir = os.environ.get('YTDLP_PACKAGE_DIR')
if not package_dir:
    package_dir = Path(__file__).resolve().parents[1] / '.runtime' / 'yt-dlp'
sys.path.insert(0, str(package_dir))
import yt_dlp

if __name__ == '__main__':
    yt_dlp.main(sys.argv[1:])
