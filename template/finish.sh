#!/bin/bash
# bash finish.sh "Video Title"  -> out/<title>.mp4 (loudness -14 LUFS, limiter -1 dBFS, H.264 CRF 17 + AAC) + QA report
cd "$(dirname "$0")"
TITLE="${1:-short}"; SAFE=$(echo "$TITLE" | tr -cd '[:alnum:] _-' | tr ' ' '_')
if command -v ffmpeg >/dev/null; then FF=ffmpeg; FP=ffprobe; else BIN=$(ls -d /c/Users/*/AppData/Local/Microsoft/WinGet/Packages/Gyan.FFmpeg*/ffmpeg-*/bin | head -1); FF="$BIN/ffmpeg.exe"; FP="$BIN/ffprobe.exe"; fi; mkdir -p out
# 1) two-pass loudness normalisation
J=$("$FF" -hide_banner -i mix.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
gv() { echo "$J" | grep "\"$1\"" | sed 's/.*: "\(.*\)".*/\1/'; }
AF="loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(gv input_i):measured_TP=$(gv input_tp):measured_LRA=$(gv input_lra):measured_thresh=$(gv input_thresh):offset=$(gv target_offset):linear=true,alimiter=limit=0.891:level=false,aresample=48000"
"$FF" -v error -y -i mix.wav -af "$AF" -ar 48000 work/master.wav || exit 1
# 2) encode
"$FF" -v error -y -framerate 30 -i ${FRAMES:-work/frames}/f_%05d.jpg -i work/master.wav -map 0:v:0 -map 1:a:0 \
  -c:v libx264 -crf ${CRF:-17} -preset slow -pix_fmt yuv420p -profile:v high -movflags +faststart -c:a aac -b:a 256k -shortest "out/$SAFE.mp4" || exit 1
# 3) QA
echo "== QA: out/$SAFE.mp4"
"$FP" -v error -show_entries format=duration:stream=codec_name,width,height,r_frame_rate -of compact "out/$SAFE.mp4"
"$FF" -hide_banner -i "out/$SAFE.mp4" -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I:|True peak:|Peak:)" | tail -3
"$FF" -hide_banner -i "out/$SAFE.mp4" -vf "freezedetect=n=-60dB:d=0.4,blackdetect=d=0.05:pix_th=0.06" -an -f null - 2>&1 | grep -E "freeze_(start|duration)|black_start" > work/qa.txt
if [ -s work/qa.txt ]; then echo "QA ISSUES:"; cat work/qa.txt; else echo "QA: no frozen spans >= 0.4 s, no black frames"; fi
