# Stickman history shorts — cloud runner

This repo makes one narrated stickman history YouTube Short per run, fully unattended (it runs from a schedule,
nobody is there to answer). **Never ask a question. Never stop to wait for approval.** Make every choice yourself.

The full pipeline is the skill in `.claude/skills/stickman-short/SKILL.md` (read it first). The skill was written on the
owner's Windows PC; on this Linux machine apply the overrides below. Where they conflict, this file wins.

## Owner's standing rules (always)
1. **Topic:** pick a random true-history story (funny / ironic / unbelievable) that has not been done. Up to 3 runs a day
   share this repo, so first run `git fetch origin` and treat as taken every title in `done_topics.txt` on `origin/main`
   AND every `videos/*/` folder on any `origin/video/*` branch (`git branch -r` + `git ls-tree -d --name-only <branch> videos/`).
   Write a shortlist of ~10 candidates, pick one with python `random.choice`, then fact-check it with a web search.
2. **Format:** 9:16, 1080×1920, 30 fps, about 1 minute (~140–150 words). Don't ask.
3. **Script:** open with a gripping hook (the shocking fact first, reveal held back), then setting → escalation →
   "You see," pivot → ironic twist as the last line. Keep it honest: legends get "reportedly" or a question mark.
4. **Voice:** Edge TTS, Andrew: `edge-tts --voice en-US-AndrewNeural --rate=-8% --file script.txt --write-media voice_tts.mp3`,
   then `ffmpeg -i voice_tts.mp3 -af apad=pad_dur=1.0 -ar 48000 -ac 1 voice.wav`, then `python3 timing.py voice.wav script.txt --out work`.
5. **Music:** always the owner's track `assets/background music.wav`, 15 dB under the voice (`MUSIC_DB=-15`),
   cut with a 0.8 s fade at the twist line ("You see,").
6. **Look:** enhanced realistic look, mixed transitions (never plain hard cuts except the twist), word-by-word captions.
7. **Quality gates:** overflow check (`node overflow.mjs 6`) until "0 to fix"; a look-check contact sheet that you
   actually look at and fix; then verify frames pulled from the finished mp4 itself.
8. **Thumbnails:** make the 4 options (shock face, big number, dark mystery, twist), then pick one with
   `random.choice` and copy it to `out/thumbnail.jpg`.
9. **UPLOAD.md:** title, 3 alternative titles, description (with sources + what is unconfirmed), 15–20 tags, 3 hashtags.
10. **No Google Drive.** Don't upload anywhere except this GitHub repo (see Delivery).

## Linux overrides
- Run `bash setup.sh` first (installs ffmpeg, fonts, python packages, Playwright Chromium). It is safe to re-run.
- Use `python3` where the skill says `python`. ffmpeg/ffprobe are on PATH (ignore the WinGet paths in the skill).
- Make the project in `shorts/<slug>/` (git-ignored). Start it from `template/`:
  `mkdir -p shorts/<slug> && cp -r template/. shorts/<slug>/`. node_modules sits at the repo root and is found from there.
  The template is the last finished video ("The Day Rabbits Beat Napoleon"): rewrite `web/sets.js`, `work/_shots.js`,
  the outfits in `web/cast.js`, the cards in `work/_body.js` `make()`, `audio.py build_sfx()`, `work/thumbs_make.py`
  text/frames, `NUMS` in `work/captions.py`, and every `TOTAL` (story head, `work/tx2.py`, `mix.py`, `audio.py`).
- Music path from inside a project: `../../assets/background music.wav`.
- Rendering uses software WebGL (SwiftShader), so it is slower than on the PC: always render full frames in the
  background and keep working on sound/transitions meanwhile. Use `SCALE=1` for finals; frames named `f_0XXXX.jpg`.
- Fonts: Impact → Anton, Segoe UI → Noto Sans (setup.sh). Check the look-check for text that overflows its card.

## Delivery (the owner's PC may be off)
1. Encode with `CRF=20 FRAMES=work/cap2 bash finish.sh "<Title>"`. If the mp4 is over 95 MB, re-encode with CRF 22
   (GitHub rejects files over 100 MB).
2. Copy to `videos/<slug>/`: the mp4, `thumbnail.jpg`, all 4 thumbnail options (`thumbs/`), `UPLOAD.md`, `script.txt`.
3. Add the title as a new line in `done_topics.txt`.
4. Commit ("Add short: <Title>"). Push to `main` (`git pull --rebase origin main` then `git push origin HEAD:main`);
   if pushing to main is refused, push to a branch named `video/<slug>` instead. If `gh auth status` works, also run
   `gh release create <slug> videos/<slug>/*.mp4 videos/<slug>/thumbnail.jpg videos/<slug>/UPLOAD.md --title "<Title>" --notes-file videos/<slug>/UPLOAD.md`.
5. Finish with a short report: topic, title, length, which thumbnail was picked, QA results, anything unconfirmed.
