#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p build web/audio
(cd tools/music_gen && blood build --release -o ../../build/music_gen)
./build/music_gen
ffmpeg -y -hide_banner -loglevel error -i build/soundtrack.wav -codec:a libmp3lame -b:a 160k -ac 2 -ar 44100 web/audio/soundtrack.mp3
chmod 644 web/audio/soundtrack.mp3
ls -lh build/soundtrack.wav web/audio/soundtrack.mp3
