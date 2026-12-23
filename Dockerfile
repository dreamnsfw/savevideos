FROM node:24-bookworm-slim

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    RUNTIME_DIR=/tmp/savevideos \
    YTDLP_ENABLED=true \
    INSTAGRAM_ENABLED=false \
    TIKTOK_ENABLED=false \
    YTDLP_PYTHON=/opt/savevideos-python/bin/python \
    YTDLP_PACKAGE_DIR=/opt/savevideos-yt-dlp \
    YTDLP_PACKAGE_PATH=/opt/savevideos-yt-dlp/yt_dlp/__init__.py \
    YOUTUBE_MAX_DOWNLOAD_BYTES=104857600 \
    FFMPEG_PATH=/usr/bin/ffmpeg

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
      ca-certificates \
      ffmpeg \
      python3 \
      python3-venv \
    && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY requirements-media.lock.txt ./
RUN python3 -m venv /opt/savevideos-python \
    && /opt/savevideos-python/bin/pip install --no-cache-dir \
      --target "$YTDLP_PACKAGE_DIR" -r requirements-media.lock.txt

COPY server ./server
COPY public ./public
COPY tools/ytdlp_entry.py ./tools/ytdlp_entry.py

# Fail the build if the actual isolated launcher or media tools cannot run.
RUN "$YTDLP_PYTHON" -I tools/ytdlp_entry.py --version \
    && "$FFMPEG_PATH" -version \
    && node --input-type=module -e "import { youtubeEnabled } from './server/youtube.js'; import { mergeEnabled } from './server/merge.js'; if (!youtubeEnabled || !mergeEnabled) throw new Error('Missing media runtime')"

EXPOSE 3000
CMD ["node", "server/index.js"]
