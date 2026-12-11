#!/bin/bash
# Build work/preview.mp4 from the frames rendered so far (half size, with the voice). Usage: bash preview.sh
cd "$(dirname "$0")"
FF=$(command -v ffmpeg || echo "$(ls -d /c/Users/*/AppData/Local/Microsoft/WinGet/Packages/Gyan.FFmpeg*/ffmpeg-*/bin | head -1)/ffmpeg.exe")
N=$(ls work/frames/f_*.jpg 2>/dev/null | wc -l)
# use the longest unbroken run from frame 0
n=0; while [ -f "work/frames/f_$(printf %05d $n).jpg" ]; do n=$((n+1)); done
echo "frames on disk: $N, contiguous from 0: $n"
[ $n -lt 10 ] && exit 0
"$FF" -v error -y -framerate 30 -i work/frames/f_%05d.jpg -i voice.wav -frames:v $n -vf scale=540:960 -c:v libx264 -crf 23 -preset veryfast -pix_fmt yuv420p -c:a aac -shortest work/preview.mp4 && echo "wrote work/preview.mp4 ($(awk "BEGIN{printf \"%.1f\", $n/30}") s)"
