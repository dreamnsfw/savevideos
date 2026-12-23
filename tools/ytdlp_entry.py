"""Run the project-local extractor; ignore global Python/user configuration."""
from pathlib import Path
import os
import sys

package_dir = os.environ.get('YTDLP_PACKAGE_DIR')
if not package_dir:
    package_dir = Path(__file__).resolve().parents[1] / '.runtime' / 'yt-dlp'
sys.path.insert(0, str(package_dir))

def mark_stage(stage):
    if os.environ.get('MEDIA_EXTRACT_DIAGNOSTICS') == 'true':
        print(f'[savevideos-stage] {stage}', file=sys.stderr, flush=True)

mark_stage('python-started')
import yt_dlp
mark_stage('extractor-imported')

if __name__ == '__main__':
    mark_stage('extractor-running')
    yt_dlp.main(sys.argv[1:])
