---
name: stickman-short
description: Make OR edit a narrated stickman cartoon history short (white-head stickmen in a toon-shaded three.js world) with the local pipeline in shorts/. Use when the user asks to make another video, a new short, "like the meat shower / beer flood video", picks a story idea, or asks to edit / re-edit / fix / update an existing short (e.g. "edit number 3", "edit dancing plague").
---

# Stickman history short

Pipeline: three.js rendered frame-by-frame through Playwright, sound synthesised with numpy, mixed and encoded with ffmpeg.
Finished examples to copy from:
- `shorts/project/` — "The Afternoon It Rained Meat in Kentucky" (farm, town, lab, bus, vultures)
- `shorts/beerflood/` — "The Day London Drowned in Beer" (street, brewery with vats, inquest, Parliament, deforming beer wave)
- `shorts/greatstink/` — "The Great Stink of 1858" — **the reference for transitions + captions** (Thames, Parliament, Commons, toilet room, sewer)

## Two modes — pick one first
- **CREATE** a new short → follow **Steps** (1–12) below.
- **EDIT** an existing short (`shorts/<name>/`) → follow **Editing an existing short** (after Steps). Always reuse its `script.txt`, `voice.wav`, `work/words.json` and `work/frames`; only re-render what changes.
- The most up-to-date pipeline files live in the **newest** project folder (check dates in `shorts/*/out/`). Copy scripts from there, never from an old project.
- **Both modes end with the same checks:** rule 6 transitions, rule 7 captions, rule 2 music level, rule 8 four thumbnails, and **step 10b: verify the finished .mp4 itself** (not the frame folders).

Tools on this PC: Python `C:\Users\Andy\AppData\Local\Programs\Python\Python312\python.exe` (numpy, Pillow, faster-whisper);
ffmpeg is the winget Gyan.FFmpeg build (not on PATH — scripts find it under `%LOCALAPPDATA%\Microsoft\WinGet\Packages\Gyan.FFmpeg*`).

## User rules (always)
1. **Background music — always the user's own track** (user rule, Dec 2026): reuse `shorts/_shared/background music.wav` without asking. (Old rule kept for reference: **Background music — always ask.** Before the mix, ask: *"Do you want different background music, or reuse `background music.wav`?"* Never assume. If they give a new file, copy it into the project and use it; if they say reuse, use the shared copy `shorts/_shared/background music.wav` directly (don't copy it into the project).)
2. **Background music always sits under the voice.** Never mix it at a level that competes with the narration. Default: **15 dB under the voice** (gated RMS) — `MUSIC_DB=-15 python mix.py voice.wav work/bgm_fit.wav sfx.wav`. If the user says it's still loud, go lower (-18, -20). Check the mix.py report line (`music -15.0 dB`).
3. The user records their own voice as `voice.wav`. They speak slowly: about **2.4 words per second**, so 1 minute ≈ 150 words (not 220).
4. Music stops on the twist line (fade the fitted music to zero there); the low hit + sting stay in the SFX.
5. **Let the user pick the topic, aspect ratio and duration** (ask; don't assume). Check `shorts/*/out/` first so you never offer a topic that's already done.
6. **Transitions — always the "mix" style, never plain hard cuts.** The voice is NEVER faded/crossfaded: only the picture transitions, every new shot still starts exactly on its line. Pick per cut to fit the moment:
   - **camera whip** (12 frames) between shots in the *same set*: the 3D camera flies A→B with a tanh S-curve (slow–whip–land), small arc lift, +10° FOV and ~6° roll at mid-move.
   - **push-in / pull-out** (14 frames) between *different sets*: rush into A's subject (easeIn, FOV+14, roll), hard switch, pull back out of B's subject.
   - **whip-pan** (8–10 frames, 2D, horizontal motion blur) for fast lists / beats ("Dead animals. Factory waste. Raw sewage.").
   - **dissolve** (10–14) for mood/time changes; **zoom-through** (8–10) for reveals; **slide up** (10) for paper/page reveals; **circle opening** (14, ink ring) for entering a new place.
   - **dip to black** (16–18) between chapters.
   - **hard cut** only for the twist line and punch hits (e.g. a stamped red X).
   - Real motion blur: frames inside camera moves are rendered as 7 sub-frames averaged in the browser (`blurAt` in story.js + accumulation in app.js `grab`).
   - Every transition gets a whoosh in the SFX (whip/move = bright whoosh, push/zoom/circle = whoosh + ting, black = low swoosh, dissolve = soft).
7. **Captions — always word-by-word, burned in.** Lowercase, white Segoe UI Bold (`C:/Windows/Fonts/segoeuib.ttf`) 96 px on 1080 wide, dark outline (stroke 9, `#1a1020`), centred at 66% of the height; each word pops in at 1.18× and settles over 3 frames; words of ≤3 letters pair with the next word; numbers show as digits ("1858"); timing from `work/words.json`.
8. **Thumbnails — click-grabbers, always 4 options for the user to pick from** (reference: `shorts/beerflood/stills/thumb_test/`, script `thumbgen.py` next to this file). Never a plain frame. Make one of each:
   1. **Shock face** — custom close-up render of the main character's biggest reaction with the danger behind; character cut out and given a yellow glow + white outline; 2-line title ("BEER / TSUNAMI!").
   2. **Big number** — the most unbelievable number on a red banner ("1,000,000 / LITRES OF BEER / HIT LONDON") over a wide shot of the event.
   3. **Dark mystery** — desaturated, darkened, red-tinted background, character with a red glow, a question title ("KILLED / BY... BEER?"), year badge.
   4. **Twist question** — the story's ironic/odd moment with a red circle on the key object and a "?!" title ("THEY DRANK / THE FLOOD?!"). Use a question mark when the claim is a legend so it stays honest.
   Style for all: Impact 200–290 px, thick dark outline (stroke 12–14) + drop shadow, max 2–4 words of title, white/yellow (#ffd23a)/red (#ff3b30), saturation ×1.4–1.5, contrast ×1.15, vignette, one red arrow or circle pointing at the "look here" thing. Keep text inside the frame (check the right edge).
   How: add a `?thumb={"front":..,"cam":{pos,look,fov},"noCards":true}` override in story.js `update()` to render a custom camera/scene; render it twice (with cards and with `noCards`) — the pixel difference is the character mask for the cut-out glow (threshold 10, remove specks, close gaps 21 px, flood-fill holes). Send a side-by-side sheet + the 4 full-size files; the pick becomes `out/thumbnail.jpg`.

## Steps
1. Ask aspect ratio + duration. Present at least 20 story ideas (user rule — never fewer) (title, hook, twist, visuals, true/legend). Verify facts with a web search; say which facts are unconfirmed.
2. Script (~150 words per minute at their pace), hook → setting → escalation → "You see," pivot → ironic twist. **The hook must always be interesting** (user rule): open on the most dramatic number/image or a withheld reveal ("…He was a bear."), never a flat "In <year>, X happened" summary. Save `script.txt` in a new folder `shorts/<name>/`. Get approval.
3. Copy the pipeline from the latest project: `web/*.js`, `web/index.html`, `web/lib/three.module.js`, `render.mjs timing.py sheet.py audio.py mix.py finish.sh serve.mjs preview.sh package.json`, and `work/{tx2.py,captions.py,thumbgen.py}`. **Do NOT copy `node_modules/`** — there is one shared copy in `shorts/node_modules` (Node finds it from any `shorts/<name>/` folder). If it's ever missing: `cd shorts; npm install playwright@1.65.1 three@0.160.0; npx playwright install chromium`.
4. **Voice = Edge TTS (user rule, Dec 2026):** `edge-tts --voice en-US-AndrewNeural --rate=-8% --file script.txt --write-media voice_tts.mp3`, send the mp3 to the user to listen FIRST and wait for OK, then `ffmpeg -i voice_tts.mp3 -ar 48000 -ac 1 voice.wav` and continue (TTS pace is ~2.7 words/s, so ~160 words per minute). (Legacy:  — the user drops new recordings in `D:/YOUTUBECLAUDE/voice/` (take the newest .wav there and copy it into the project as `voice.wav`). Run `python timing.py voice.wav script.txt --out work`; hand-fix boundaries the aligner interpolated (check `ffmpeg silencedetect`). TOTAL = round(duration × 30).)
5. Write `PLAN.md` (one row per shot, ≤ 90 frames, no repeated consecutive angle).
6. Cast: extend `OUTFITS` in `web/cast.js` (bodies: dress/regency, overalls, flannel, frock/robe/stout, vest, tshirt; hats: bonnet, straw, felt, top, cap, wig; props in `drawProp`). Sets: new builder file (see `beerflood/web/sets.js`). Story: `web/story.js` with `S(a, b, light, sets, fn)` shots returning `{cam, dof, kicks, flash, lightOpts}`.
7. **Overflow check first:** `node overflow.mjs 6` until "0 to fix" (see "Overflow / clipping fix (v3)"). Then look-check: `node render.mjs stills/check "<mid frames>"` + `python sheet.py stills/check stills/contact_sheet.jpg 8`. Watch for: cameras inside walls/vats/water, characters cut off at frame edges (9:16 is narrow — keep two-shots ~0.6–1 m apart), mirrored text (use two back-to-back FrontSide planes for hanging signs), interior shells casting shadows (story build() disables castShadow on big shells).
8. Full render: `node render.mjs frames "0-<TOTAL-1>"` in the background (~0.05–0.1 s/frame). Live preview: preview server "preview" (`serve.mjs`, port 5173) and `bash preview.sh`.
9. Sound: write the SFX cue table in `audio.py` `build_sfx()` (frame-accurate). Then **ask rule 1**, fit the music (trim to length, 0.3 s fade-in, cut at the twist frame) into `work/bgm_fit.wav`, and mix per **rule 2**.
9b. Transitions + captions (copy from `shorts/greatstink/`; backup copies of `tx2.py`, `captions.py`, `tx.json`, `tx3.json` sit next to this SKILL.md):
   - In `web/story.js`: `MOVES = [[cutFrame, frames], [cutFrame, frames, "push"], ...]` (camera whips/pushes, active with `?moves=1`), `blurAt`, the `?prev=1` mode (renders the previous shot past its end); `web/app.js` sub-frame `grab`; `render.mjs` passes `QS`.
   - `work/tx.json` = full list `[cut, kind, frames]` (kinds: move, push, whip, fade, zoom, slideup, circle, black) — audio.py reads it for the whooshes; `work/tx3.json` = only the 2D kinds.
   - Render: `QS="&prev=1" SCALE=1 node render.mjs work/ext "<cut..cut+d-1 for 2D cuts>"`; `QS="&moves=1" SCALE=1 node render.mjs work/mvfull "<t-d/2-1..t+d/2 for move cuts>"`; `python work/tx2.py 0 <TOTAL-1>` → writes only the blended frames to `work/mix` (no `work/base`, no full copies); `python work/captions.py auto work/cap2 0 <TOTAL-1> x` (the `auto` source reads each frame from work/mix → work/mvfull → work/frames).
   - Remix (`python audio.py` + mix.py) then `FRAMES=work/cap2 bash finish.sh "<Title>"`. Dip-to-black frames show up as short `black_start` QA lines — those are intended.
   - Before applying to a new film, a 30 s sample (`ffmpeg -start_number <a> ... -ss <a/30> -t 30 -i mix.wav`) is a good check if the user wants to see it.
10. `bash finish.sh "<Title>"` → `out/<Title>.mp4` (-14 LUFS, limiter, H.264 CRF 17, QA for frozen ≥ 0.4 s / black frames). Fix any QA hits (usually a hold with no motion) and re-render just those frames.
10b. **Verify the real output, not the intermediates.** Pull 8 frames from `out/<Title>.mp4` itself (`ffmpeg -ss <t> -i out/<Title>.mp4 -frames:v 1 ...`, pick times on caption words, inside a whip-pan and inside a camera move) and look at them: captions must be burned in and transitions visible. A contact sheet of `work/cap2` proves nothing if `finish.sh` encoded another folder. `finish.sh` must contain `${FRAMES:-work/frames}` — old projects have a hard-coded `work/frames` (copy the new finish.sh in).
11. Deliver: send a half-size copy (`work/final_small.mp4`) — the full file is over the 30 MB send limit. Make the 4 thumbnail options per **rule 8**, copy the user's pick to `out/thumbnail.jpg`, write `UPLOAD.md` (title, 3 alternatives, description, 15–20 tags, 3 hashtags).
12. Clean up once the user has picked the thumbnail: `rm -rf work/mix work/cap2` (≈1 GB per video). Keep `work/frames`, `work/mvfull`, `work/ext` so the video can be re-edited; `cap2` rebuilds in about a minute with the two commands in 9b. Use `MUSIC_DB=-15 python mix.py voice.wav work/bgm_fit.wav sfx.wav` with `bgm_fit.wav` cut from `../_shared/background music.wav`.

## Gotchas learned
- Card geometry is offset `h * (sole - 0.5)`; cards stay upright and only tilt toward the camera for steep top-down shots.
- twoTone shade adds a blue lift: very dark materials (beer) need `twoTone(mat, 0.12)` or they turn lavender in shadow.
- Low golden sun in narrow streets puts everything in shade — use a brighter "afternoon" preset.
- 9:16 is narrow: benches/rows of characters at ±3 m fall out of frame — shoot them diagonally from the aisle. Interior cameras must stay inside the room walls (check room size).
- Signs/cards with `sole: 0.99` stand on `pos` (set y = 0), otherwise they float off the top of frame.
- Pools of cards: guard `take()` with a dummy so a busy frame (two shots evaluated during a camera move) can't crash the render.

## Editing an existing short
Use this when the user asks to edit / re-edit / fix an old video. Default goal (if they don't say what): bring it up to the current rules — mixed transitions, word captions, music 15 dB under the voice, four thumbnails. Ask only if they name something specific you can't infer.
1. **Inspect** `shorts/<name>/`: `script.txt`, `voice.wav`, `PLAN.md`, `work/words.json`, `work/frames` (frame count = TOTAL in `web/story.js`), `out/`. Check what's missing: does `web/story.js` have `MOVES/blurAt/PREV/THUMB`? Is there `work/tx.json`, `work/cap2`? Does `finish.sh` use `${FRAMES:-work/frames}`? Old-format projects (no transitions/captions): `project` (meat rain), `eiffel`. Already upgraded: `dancingplague`, `vasa`.
2. **Back up** before touching anything: `mkdir work/orig` and copy `web/story.js web/app.js render.mjs audio.py mix.py finish.sh out/*.mp4 out/thumbnail.jpg` into it.
3. **Bring in the current pipeline** from the newest project: `web/app.js` (sub-frame blur `grab`), `render.mjs` (passes `QS`), `finish.sh` (FRAMES env), `work/{tx2.py,captions.py,thumbgen.py}`. Set `TOTAL` in tx2.py/captions.py to the project's frame count and write its `NUMS` (spoken numbers → digits) in captions.py. Do NOT copy `node_modules` (shared in `shorts/`).
4. **Patch `web/story.js`**: add the `_Q/THUMB/MOVES_ON/PREV/MOVES/setMoves/blurAt` block under `D2R`, and replace `update(f)` with the current one (clearAll, `PREV` shot pick, MOVES camera interpolation with push/whip, THUMB override, `shotLight`) — keep the project's own per-frame setup (e.g. Vasa's ship pose / water offset) inside it. Shots, cast and sets stay as they are, so existing `work/frames` remain valid.
5. **Pick transitions per cut** (rule 6) from the shot list + `PLAN.md`; write `work/tx.json`, `work/tx3.json`, `work/extspec.txt`, `work/mvspec.txt`; keep `MOVES` in story.js in sync with the move/push entries. Render mid-move frames with `QS="&moves=1" node render.mjs stills/mv "<cut frames>"` and swap any move that flies through geometry (hulls, walls) for a 2D zoom/whip.
6. **Render only the new frames:** `work/ext` (2D cuts, `QS="&prev=1"`) and `work/mvfull` (moves, `QS="&moves=1"`). Never re-render all of `work/frames` unless shots changed.
7. **Sound:** add the `tx.json` whoosh loop at the top of `build_sfx()` in the project's `audio.py` (copy it from the newest project), `python audio.py`, **ask rule 1 (music)**, refit `work/bgm_fit.wav` from `../_shared/background music.wav` (fade out at the twist frame), `MUSIC_DB=-15 python mix.py voice.wav work/bgm_fit.wav sfx.wav`. Old projects defaulted to `-6` — always pass `MUSIC_DB=-15`.
8. **Composite + encode:** `python work/tx2.py 0 <TOTAL-1>`, `python work/captions.py auto work/cap2 0 <TOTAL-1> x`, `FRAMES=work/cap2 bash finish.sh "<same title>"` (overwrites `out/<Title>.mp4`; the original is in `work/orig`).
9. **Step 10b verification** on the new mp4, then send `work/final_small.mp4`.
10. **Thumbnails (rule 8)**: four new options from custom `?thumb=` renders of the existing scenes; user picks → `out/thumbnail.jpg` (old one stays in `work/orig`). Update `UPLOAD.md` (video line, thumbnail line, keep title/tags unless asked).
11. **Clean up** (step 12): `rm -rf work/mix work/cap2`.


## Enhanced graphics (light fx + realistic look) — always use
The renderer (`web/main.js`) has a light-fx and realism pass. Master copy: `engine/main.js` next to this file (copy it in if a project's main.js lacks `uAO`/`uBloom`). Driven per frame from `view` in story.js `update()`, per shot via `r.fx`:
- **Realistic look (default ON):** `view.ao = 0.55` (screen-space ambient occlusion), `view.grain = 0.022` (film grain), `view.split = 0.5` (cool shadows / warm highlights), `view.inkK = 0.6` (thinner world outlines). After `applyLight(...)` set softer shading: `TONE.uLambert.value = 0.85; TONE.uTerm.value = 0.6; TONE.uSideK.value = 0.78` (import `TONE` from shade.js). Use slightly desaturated presets (grade sat ~0.9-0.96, contrast ~1.06) and humid fog.
- **Light fx — keep SUBTLE (user asked to reduce reflections):** `view.bloom` 0.15 default; `view.rays` 0.2-0.3 only for sun/window shafts (`fx: { rays, sunW: [x,y,z] }` → projected with `lightUV`); `view.flare = 0` and `view.leak = 0` unless the user asks for them. Emissive things (lamps, neon, fire) use HDR `MeshBasicMaterial({ color: new THREE.Color(1.6, 1.3, 0.9) })` so bloom catches them; keep values ≤ ~2.
- Card glow: `card.glow = k` multiplies a card's colour (HDR sparkles); use sparingly.
- **Foliage / scenery:** `engine/sets_jungle_foliage.js` has alpha-cut leaf materials with correct shadows and aux masks (`leafMat`, `foliageMesh`, `scatter`, `palm`, `nipaHut`) — reuse them for any outdoor set; keep shooting paths in the `clear` list so bushes don't block the camera.
- `engine/story_onoda_example.js` = full example of a realistic-look story (presets, fx per shot, update()).
- Characters always stay the hand-drawn stickman cards (master prompt rule: never photorealistic characters).

## Enhanced realism + camera (v2, Kamikaze short Nov 2026) — always use
Master file: `engine/sea_storm_camera.js` (copy to `web/sea.js`; working example: `shorts/kamikaze/`).
- **Handheld camera on every shot:** in story `update()` after the MOVES block: `cam = handheld(cam, fr, THUMB ? 0 : (r.hand ?? 0.8));` — noise drift of position/look/roll. Per shot `hand`: 0.4 for card walls, 0.8 default, 1.2–1.6 on boats, 2.5–4 in storms. Thumbnails use 0.
- **Real camera moves, not just glides:** `orbitCam(f, a, b, target, {r0, r1, a0, a1, y0, y1, fov, look1})` for hero reveals/fleets/throne rooms; crane shots by lerping pos.y and look from a deck/ground target up to the vista (e.g. deck → armada); dollies along a line of characters with shallow `dof`. Prefer one orbit/crane per chapter opener.
- **Living water:** `makeOcean(G, {w, h, seg, cx, cz, deep, crest, foam})` = CPU-animated swell mesh with vertex-colour foam on crests + flat far plane. Call `seaFrame(f / 30, r.sea ?? 0.35)` every frame; per shot `sea` = wave amplitude (0.3 calm, 0.45 choppy, 1.4 storm, 2.0–2.3 typhoon). Keep cameras above ~7 m in typhoon shots (waves reach ~4 m).
- **Floating objects:** `float(group, {x, z, ph, yaw, y0, k, rollK})` → heave/pitch/roll on the real wave surface. Shots may set `fl.sink` (0..) / `fl.tilt` (rad) / `fl.x,z`; reset them each frame in `resetProps` (floats store `x0/z0`). Put characters on decks with a `deck(fl, lx, lz, f, amp, dy)` helper (see kamikaze `_shots.js`).
- **Weather:** `makeRain()` once in buildSets, `rainFrame(f / 30, r.rain || 0, r.wind ?? 0.6)` every frame (streaks around the camera, kept 4 m clear of the lens, opacity 0.32). Lightning = a tall bolt card + `flash` 0.9/0.5/0.25 over 3 frames + thunder in the SFX. Storm preset: dark grey-green fog (near 15, far 220), sat 0.78, contrast 1.12.
- **Splashes / impacts:** splash card = rising column + droplets (not an arc of blobs); explosions = radial flash card + smoke puff + camera kick + 2-frame flash.
- **Underwater:** blue fog preset (near 5, far 40), lit cool, rays on (`sunW` above), bubble puffs; keep character `lean` ≤ 10 (bigger leans push the head out of the card).
- Story checklist for realism: every shot gets `hand`, outdoor shots get `fx.rays` only when the sun is in frame, night shots switch on emissive lanterns/torches (`r.night`), and set toggles (walls, landing boats) come from the shot result instead of being hard-coded.

## Gotchas (v2)
- `render.mjs` pads 5 digits only when the out dir is literally `frames` → when rendering into `work/frames` rename to `f_0XXXX.jpg` afterwards (or render to `frames`) and ALWAYS pass `SCALE=1` for final frames (default is half size; tx2.py fails with a 1920 vs 960 shape error).
- `mix.py` has the frame count hard-coded (`round(N / 30 * 48000)`) — update it with TOTAL, same for `audio.py`, `work/tx2.py`.
- If Playwright says the headless shell revision is missing (e.g. wants 1255, 1254 installed), link the folders instead of downloading: `New-Item -ItemType Junction -Path $env:LOCALAPPDATA\ms-playwright\chromium_headless_shell-1255 -Target ...-1254` (same for `chromium-`).
- Zero-length SFX beds (`wind(T(0))`) crash numpy's FFT — skip empty ranges.
- **Black sky after a set jump:** `worldFrame()` centres the sky dome on the camera *before* the shot moves the camera, so the first frame in a far-away set (and every still render) can show a black sky. In `update()` call `worldFrame(f, sets);` again right after `camera.updateMatrixWorld();`.

## Overflow / clipping fix (v3, Ghost Army short Nov 2026) — always use
User rule: **no object may overflow** — no label cut off by the frame edge, no character hidden inside or behind scenery, no camera inside an object, no text spilling out of its card. Working example: `shorts/ghostarmy/`.
- **Files:** `engine/overflow.js` → `web/overflow.js`, `engine/overflow.mjs` → project root. In `web/cast.js` the Card constructor stores `this.sole = sole;`. In `web/app.js` add `window.overflow = (f) => { mod.update(f); return mod.overflowReport ? mod.overflowReport(f) : []; };`. In the story head `import { overflowReport as OFR, keepInFrame } from "./overflow.js";`, and at the end of `update()` after the cards' `sync`: `keepInFrame(ALL);`, then `export const overflowReport = (f) => OFR(ALL, f); window.SHOTLIST = () => SHOTS.map((s) => ({ a: s.a, b: s.b }));`.
- **Tag cards when you make them:** title/name/number/bubble/paper cards → `c.label = true; c.box = [x0, y0, x1, y1]` (content rectangle in 600×1000 design units, e.g. drawName `[20,400,580,620]`, drawBig `[30,340,570,660]`, drawCal `[80,160,520,800]`, bubble `[30,200,570,730]`). Effects (rings, flashes, puffs, masks) → `c.decor = true`. Characters keep the default stickman box. **Never `add()` a card twice** (e.g. `pool()` + a helper that also calls `add`) — the checker shows it as a label overlapping itself.
- **Auto-fit at render time:** `keepInFrame(ALL)` shrinks and slides every visible label card back inside 94 % of the frame (along the camera's right/up axes). Characters are never moved — fix those in the shot.
- **Text never spills out of a card:** `txt()` shrinks the font until the string fits 540 design units.
- **Run the checker after the story is assembled and before the full render:** `node overflow.mjs 6` (every 6th frame + every shot's middle). It prints `FIX` lines (labels cut/clipped, hidden characters, labels covering heads, **CAMERA inside** an object, **CAMERA blocked** by something within 2.5 m of the lens) and `warn` lines (characters cut ≥12 % at the sides/top, partial clipping). Fix every FIX: move characters out from behind tables/tanks, pull cameras out of trees/vehicles/walls, push labels in front of geometry; then re-run until "0 to fix". Warnings are OK for intentional close-ups and dollies.
- Also still do the visual look-check: the checker cannot see wrong-scale masks, mirrored prop text (props on cards with `facing -1` mirror; use facing 1 for text props), bad lean (≤ 12) or dark lighting.
