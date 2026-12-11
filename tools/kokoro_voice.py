"""Offline fallback voice (used when Edge TTS's speech.platform.bing.com is blocked by the network policy).
Kokoro-82M (Apache-2.0) q8 ONNX weights from the npm package kokoro-q8-shards, voices from npm kokoro-js.
  python3 kokoro_voice.py script.txt voice_tts.wav work/asr.json [voice=am_michael] [speed=0.92]
Synthesises sentence by sentence, joins them with fixed pauses and writes word timings as work/asr.json in the
format timing.py reads (so timing.py skips Whisper, whose model download is blocked too).
Setup (once): bash tools/kokoro_setup.sh
"""
import sys, re, json, os, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
HOME = os.path.expanduser("~/.cache/kokoro")
txt, out_wav, out_json = sys.argv[1:4]
voice = sys.argv[4] if len(sys.argv) > 4 else "am_michael"
speed = float(sys.argv[5]) if len(sys.argv) > 5 else 0.92
k = Kokoro(f"{HOME}/kokoro-q8.onnx", f"{HOME}/voices.npz")
SR = 24000
script = open(txt, encoding="utf-8").read().strip()
# sentences (keep "..." as a dramatic pause inside the sentence)
sents = []
for para in script.split("\n"):
    para = para.strip()
    if not para: continue
    for s in re.split(r"(?<=[.!?])(?<!\.\.\.)\s+", para): sents.append((s.strip(), s is not None))
ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()
def two(n): return ONES[n] if n < 20 else TENS[n // 10] + ("-" + ONES[n % 10] if n % 10 else "")
def year(m):
    n = int(m.group(0))
    if 1100 <= n <= 1999: return two(n // 100) + " " + (two(n % 100) if n % 100 >= 10 else ("hundred" if n % 100 == 0 else "oh " + ONES[n % 100]))
    return m.group(0)
spell = lambda t: re.sub(r"\b1[1-9]\d\d\b", year, t)
def rms_env(a, w=240):
    n = len(a) // w; return np.sqrt((a[:n * w].reshape(n, w) ** 2).mean(1) + 1e-12), w
audio, words, t = [np.zeros(int(0.15 * SR))], [], 0.15
for si, (s, _) in enumerate(sents):
    a, sr = k.create(spell(s), voice=voice, speed=speed, lang="en-us"); assert sr == SR
    e, w = rms_env(a); thr = e.max() * 0.03; on = np.where(e > thr)[0]
    a = a[max(0, on[0] * w - 480): min(len(a), (on[-1] + 1) * w + 960)]
    e, w = rms_env(a); thr = e.max() * 0.03
    # internal pauses (>= 110 ms of near-silence) -> assign to commas / ellipses in order
    quiet = e < thr; gaps = []; i = 0
    while i < len(quiet):
        if quiet[i]:
            j = i
            while j < len(quiet) and quiet[j]: j += 1
            if (j - i) * w / SR >= 0.11 and i > 2 and j < len(quiet) - 2: gaps.append((i * w / SR, j * w / SR))
            i = j
        else: i += 1
    toks = re.findall(r"[A-Za-z0-9'\-]+[,.!?;:…]*\.*", s)
    brk = [bool(re.search(r"[,;:]|\.\.\.$", tk)) for tk in toks]
    nb = sum(brk[:-1])
    use_gaps = gaps if len(gaps) == nb else []
    # word weights = phoneme count
    wts = [max(2, len(k.tokenizer.phonemize(spell(re.sub(r"[^A-Za-z0-9' -]", "", tk)), "en-us").replace(" ", ""))) for tk in toks]
    # segments between used gaps
    segs, cur, bounds = [], [], []
    for ti in range(len(toks)):
        cur.append(ti)
        if brk[ti] and ti < len(toks) - 1 and use_gaps: segs.append(cur); cur = []
    segs.append(cur)
    dur = len(a) / SR; edges = [0.03] + [x for g in use_gaps for x in g] + [dur - 0.05]
    for gi, seg in enumerate(segs):
        s0, s1 = edges[2 * gi], edges[2 * gi + 1]; tot = sum(wts[x] for x in seg); acc = s0
        for x in seg:
            d = (s1 - s0) * wts[x] / tot
            words.append({"text": re.sub(r"[,.!?;:…]+$", "", toks[x]), "start": round(t + acc, 3), "end": round(t + acc + d, 3)}); acc += d
    audio.append(a); t += dur
    last = si == len(sents) - 1
    pause = 0.0 if last else (0.62 if s.endswith("...") else 0.5)
    audio.append(np.zeros(int(pause * SR))); t += pause
    print(f"{si:2d} {dur:5.2f}s gaps {len(gaps)}/{nb} {s[:60]}")
y = np.concatenate(audio).astype(np.float32); y *= 0.9 / np.abs(y).max()
sf.write(out_wav, y, SR); os.makedirs(os.path.dirname(out_json) or ".", exist_ok=True)
json.dump(words, open(out_json, "w"), indent=1)
print(f"{out_wav}: {len(y) / SR:.2f} s, {len(words)} words, {len(words) / (len(y) / SR):.2f} w/s")
