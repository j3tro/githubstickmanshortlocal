"""python mix.py voice.wav music.wav sfx.wav -> mix.wav (48 kHz stereo, picture length)
Music gated RMS = voice gated RMS - 6 dB; SFX gated RMS = voice - 6 dB with peaks capped at 0.7x voice peak."""
import sys, subprocess, glob, os, numpy as np, wave
SR, N = 48000, int(round(1719 / 30 * 48000))
import shutil
FF = shutil.which("ffmpeg") or glob.glob(os.path.expandvars(r"%LOCALAPPDATA%\Microsoft\WinGet\Packages\Gyan.FFmpeg*\ffmpeg-*\bin\ffmpeg.exe"))[0]
def load(p):
    raw = subprocess.run([FF, "-v", "error", "-i", p, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
    out = np.zeros((N, 2)); out[:min(N, len(x))] = x[:N]; return out
def gated_rms(x, gate_db=-45):
    m = x.mean(1); w = 4800; k = len(m) // w
    blocks = np.sqrt((m[:k * w].reshape(k, w) ** 2).mean(1) + 1e-12)
    g = blocks[20 * np.log10(blocks) > gate_db + 20 * np.log10(np.abs(m).max() + 1e-12)]
    return np.sqrt((g ** 2).mean())
def db(x): return 20 * np.log10(x)
v, m, s = (load(p) for p in sys.argv[1:4])
rv = gated_rms(v)
MDB = float(os.environ.get("MUSIC_DB", "-6"))
m *= (rv * 10 ** (MDB / 20)) / gated_rms(m)
s *= (rv * 10 ** (-6 / 20)) / gated_rms(s)
vp = np.abs(v).max()
sp = np.abs(s).max()
if sp > 0.7 * vp:                      # soft-cap SFX peaks at 0.7x the voice peak
    lim = 0.7 * vp
    s = np.sign(s) * np.where(np.abs(s) > lim * 0.8, lim * 0.8 + (lim * 0.2) * np.tanh((np.abs(s) - lim * 0.8) / (lim * 0.2)), np.abs(s))
mix = v + m + s
pk = np.abs(mix).max()
if pk > 0.98: mix *= 0.98 / pk
print(f"voice gated {db(rv):.1f} dBFS | music {db(gated_rms(m)) - db(rv):+.1f} dB | sfx {db(gated_rms(s)) - db(rv):+.1f} dB | sfx peak {np.abs(s).max() / vp:.2f}x voice peak")
d = (np.clip(mix, -1, 1) * 32767).astype("<i2")
with wave.open("mix.wav", "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(d.tobytes())
print("mix.wav", N / SR, "s")
