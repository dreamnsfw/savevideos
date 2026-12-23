@echo off
setlocal
cd /d "%~dp0"
set "HOST=127.0.0.1"
set "PORT=3000"
echo Open http://127.0.0.1:3000/youtube-video-downloader/ in your browser.
echo Keep this window open while using SaveVideos.
node --env-file-if-exists=.env server/index.js
if errorlevel 1 pause
