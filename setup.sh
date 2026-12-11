#!/bin/bash
# One-time (per cloud machine) setup for the stickman-short pipeline on Linux. Safe to re-run.
set -e
cd "$(dirname "$0")"
SUDO=""; [ "$(id -u)" != "0" ] && command -v sudo >/dev/null && SUDO="sudo"
if ! command -v ffmpeg >/dev/null || ! fc-list | grep -qi "Noto Sans"; then
  $SUDO apt-get update -qq
  $SUDO apt-get install -y -qq ffmpeg fontconfig fonts-noto-core fonts-dejavu-core >/dev/null
fi
python3 -m pip install -q --upgrade numpy pillow faster-whisper edge-tts
[ -d node_modules/playwright ] || npm install --silent --no-audit --no-fund
npx playwright install --with-deps chromium >/dev/null
# open-licence stand-ins for the Windows fonts the pipeline was designed with (Impact, Segoe UI, Georgia)
mkdir -p ~/.local/share/fonts ~/.config/fontconfig
[ -f ~/.local/share/fonts/Anton-Regular.ttf ] || curl -sfL -o ~/.local/share/fonts/Anton-Regular.ttf https://github.com/google/fonts/raw/main/ofl/anton/Anton-Regular.ttf
cat > ~/.config/fontconfig/fonts.conf <<'XML'
<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd">
<fontconfig>
  <alias><family>Impact</family><prefer><family>Anton</family></prefer></alias>
  <alias><family>Arial Black</family><prefer><family>Anton</family></prefer></alias>
  <alias><family>Segoe UI</family><prefer><family>Noto Sans</family></prefer></alias>
  <alias><family>Georgia</family><prefer><family>DejaVu Serif</family></prefer></alias>
</fontconfig>
XML
fc-cache -f >/dev/null
echo "setup ok: $(ffmpeg -version | head -1 | cut -c1-40) | node $(node -v) | edge-tts $(python3 -m pip show edge-tts | grep Version)"
