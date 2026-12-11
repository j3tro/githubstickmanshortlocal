"""Align a voiceover to its script, word by word.

usage: python timing.py voice.wav script.txt --out work [--model base.en] [--fps 30]

Writes:
  work/asr.json      raw speech-to-text words with times
  work/words.json    every SCRIPT word with start/end seconds + frames
  work/phrases.json  every script sentence with start/end seconds + frames
"""
import argparse, difflib, json, os, re, sys

ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()


def num_words(n):
    """Spoken form of an integer (years read as 'eighteen seventy-six')."""
    n = int(n)
    if n < 20:
        return [ONES[n]]
    if n < 100:
        t, o = divmod(n, 10)
        return [TENS[t]] + ([ONES[o]] if o else [])
    if 1100 <= n <= 2099 and n % 100 != 0 and n // 100 != 20:
        return num_words(n // 100) + num_words(n % 100)
    if n < 1000:
        h, r = divmod(n, 100)
        return [ONES[h], "hundred"] + (num_words(r) if r else [])
    th, r = divmod(n, 1000)
    return num_words(th) + ["thousand"] + (num_words(r) if r else [])


def norm_tokens(text):
    """Lowercase tokens; hyphens split; digits expanded to words."""
    out = []
    for raw in re.findall(r"[A-Za-z0-9']+", text.replace("-", " ")):
        w = raw.lower().strip("'")
        if not w:
            continue
        if w.isdigit():
            out.extend(num_words(w))
        else:
            out.append(w.replace("neighbors", "neighbours"))
    return out


def split_sentences(script):
    text = " ".join(script.split())
    text = text.replace("Mrs.", "Mrs․")  # protect abbreviation
    parts = re.findall(r"[^.?!]+[.?!]+", text)
    return [p.strip().replace("․", ".") for p in parts if p.strip()]


def load_16k(audio):
    """Decode any audio to 16 kHz mono float32 through ffmpeg (avoids PyAV version issues)."""
    import shutil, subprocess, glob
    import numpy as np
    ff = shutil.which("ffmpeg") or next(iter(glob.glob(os.path.expandvars(
        r"%LOCALAPPDATA%\Microsoft\WinGet\Packages\Gyan.FFmpeg*\ffmpeg-*\bin\ffmpeg.exe"))), None)
    if not ff:
        sys.exit("ffmpeg not found")
    raw = subprocess.run([ff, "-v", "error", "-i", audio, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def transcribe(audio, model_name):
    from faster_whisper import WhisperModel
    model = WhisperModel(model_name, device="cpu", compute_type="int8")
    segs, _ = model.transcribe(load_16k(audio), word_timestamps=True, language="en", beam_size=5,
                               vad_filter=False, condition_on_previous_text=False)
    words = []
    for s in segs:
        for w in s.words:
            words.append({"text": w.word.strip(), "start": round(w.start, 3), "end": round(w.end, 3)})
    return words


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("audio"); ap.add_argument("script")
    ap.add_argument("--out", default="work"); ap.add_argument("--model", default="base.en")
    ap.add_argument("--fps", type=int, default=30)
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    fps = a.fps

    asr_path = os.path.join(a.out, "asr.json")
    if os.path.exists(asr_path) and os.path.getmtime(asr_path) > os.path.getmtime(a.audio):
        asr = json.load(open(asr_path, encoding="utf-8"))
    else:
        asr = transcribe(a.audio, a.model)
        json.dump(asr, open(asr_path, "w", encoding="utf-8"), indent=1)

    # expand ASR words into normalized tokens, each carrying a share of the word's time
    atoks = []
    for w in asr:
        toks = norm_tokens(w["text"])
        n = max(1, len(toks))
        for i, t in enumerate(toks):
            d = (w["end"] - w["start"]) / n
            atoks.append((t, w["start"] + i * d, w["start"] + (i + 1) * d))

    script = open(a.script, encoding="utf-8").read()
    sentences = split_sentences(script)
    stoks, owner = [], []
    for si, s in enumerate(sentences):
        for t in norm_tokens(s):
            stoks.append(t); owner.append(si)

    sm = difflib.SequenceMatcher(a=stoks, b=[t[0] for t in atoks], autojunk=False)
    times = [None] * len(stoks)
    for blk in sm.get_matching_blocks():
        for k in range(blk.size):
            _, st, en = atoks[blk.b + k]
            times[blk.a + k] = [st, en]
    matched = sum(t is not None for t in times)

    # interpolate unmatched script words between their matched neighbours
    i = 0
    while i < len(times):
        if times[i] is None:
            j = i
            while j < len(times) and times[j] is None:
                j += 1
            lo = times[i - 1][1] if i > 0 else (atoks[0][1] if atoks else 0.0)
            hi = times[j][0] if j < len(times) else (atoks[-1][2] if atoks else lo + 0.3 * (j - i))
            step = (hi - lo) / (j - i)
            for k in range(i, j):
                times[k] = [lo + (k - i) * step, lo + (k - i + 1) * step]
            i = j
        else:
            i += 1

    words = [{"w": t, "sent": owner[k], "start": round(times[k][0], 3), "end": round(times[k][1], 3),
              "f0": round(times[k][0] * fps), "f1": round(times[k][1] * fps)} for k, t in enumerate(stoks)]
    phrases = []
    for si, s in enumerate(sentences):
        ws = [w for w in words if w["sent"] == si]
        phrases.append({"i": si, "text": s, "start": ws[0]["start"], "end": ws[-1]["end"],
                        "f0": ws[0]["f0"], "f1": ws[-1]["f1"]})

    json.dump(words, open(os.path.join(a.out, "words.json"), "w", encoding="utf-8"), indent=1)
    json.dump(phrases, open(os.path.join(a.out, "phrases.json"), "w", encoding="utf-8"), indent=1)

    dur = asr[-1]["end"] if asr else 0
    print(f"script words {len(stoks)}  asr words {len(atoks)}  matched {matched} ({100*matched/len(stoks):.0f}%)")
    for p in phrases:
        print(f"{p['f0']:5d}-{p['f1']:5d}  {p['start']:6.2f}-{p['end']:6.2f}  {p['text']}")
    # report script/ASR disagreements so they can be hand-checked
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag != "equal":
            print(f"  diff {tag}: script {' '.join(stoks[i1:i2])!r}  heard {' '.join(t[0] for t in atoks[j1:j2])!r}")


if __name__ == "__main__":
    main()
