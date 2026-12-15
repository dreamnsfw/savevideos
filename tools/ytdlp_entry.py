"""Run the project-local extractor; ignore global Python/user configuration."""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / '.runtime' / 'yt-dlp'))
import yt_dlp

if __name__ == '__main__':
    yt_dlp.main(sys.argv[1:])
