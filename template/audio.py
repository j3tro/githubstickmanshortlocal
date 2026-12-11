"""Synthesised sound effects for "The Dead Pope on Trial" (music = background music.wav).
python audio.py  ->  music.wav, sfx.wav (48 kHz, float, exact picture length)
Everything is generated from numpy; nothing is sampled. Cue frames come from PLAN.md / story.js.
"""
import numpy as np, wave, struct, os

SR = 48000
FPS = 30
TOTAL = 1719
N = int(round(TOTAL / FPS * SR))
rng = np.random.default_rng(7)
T = lambda f: f / FPS                     # frame -> seconds
S = lambda sec: int(round(sec * SR))      # seconds -> samples


def write_wav(path, x):
    x = np.clip(x, -1, 1)
    data = (x * 32767).astype("<i2")
    if data.ndim == 1:
        data = np.stack([data, data], 1)
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(data.tobytes())


def place(buf, x, t, gain=1.0, pan=0.0):
    """add stereo x (mono or Nx2) into buf at time t (s)"""
    i = S(t)
    if i >= len(buf) or i + len(x) <= 0:
        return
    if x.ndim == 1:
        l, r = np.sqrt(0.5 * (1 - pan)), np.sqrt(0.5 * (1 + pan))
        x = np.stack([x * l, x * r], 1) * 1.414
    a, b = max(0, i), min(len(buf), i + len(x))
    buf[a:b] += x[a - i:b - i] * gain


def env(n, a=0.005, d=0.2, curve=4.0):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-curve * np.maximum(0, t - a) / max(d, 1e-4))
    return e


def bandf(x, lo=None, hi=None):
    """zero-phase FFT band filter with soft edges"""
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    m = np.ones_like(f)
    if lo: m *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4)
    if hi: m *= 1 / (1 + (f / hi) ** 4)
    return np.fft.irfft(X * m, len(x))


def noise(sec):
    return rng.standard_normal(S(sec))


def sweep(f0, f1, sec, shape="sine"):
    n = S(sec); f = np.geomspace(f0, f1, n); ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) if shape == "sine" else (2 * ((ph / (2 * np.pi)) % 1) - 1)


def note_hz(n):  # midi -> hz
    return 440 * 2 ** ((n - 69) / 12)


# ---------------- instruments ----------------
def pluck(freq, dur=0.7, bright=1.0, twang=0.0):
    """banjo-ish pluck: additive harmonics, higher ones die faster, tiny pitch drop"""
    n = S(dur); t = np.arange(n) / SR
    x = np.zeros(n)
    f = freq * (1 + twang * 0.03 * np.exp(-t * 30))
    ph = 2 * np.pi * np.cumsum(f) / SR
    for h in range(1, 12):
        amp = (1 / h ** (1.1 - 0.35 * bright)) * (0.6 if h % 2 == 0 else 1)
        x += amp * np.sin(h * ph) * np.exp(-t * (4 + 2.6 * h))
    x += 0.15 * bandf(rng.standard_normal(n), 2000, 8000) * np.exp(-t * 120)  # pick noise
    return x * np.minimum(1, t / 0.002) * 0.22


def bass(freq, dur=0.45):
    n = S(dur); t = np.arange(n) / SR
    x = np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(4 * np.pi * freq * t) + 0.12 * np.sin(6 * np.pi * freq * t)
    return x * np.minimum(1, t / 0.004) * np.exp(-t * 5.5) * 0.4


def fiddle(freq, dur, vib=5.5):
    n = S(dur); t = np.arange(n) / SR
    f = freq * (1 + 0.006 * np.sin(2 * np.pi * vib * t) * np.minimum(1, t / 0.25))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum((1 / h) * np.sin(h * ph) for h in range(1, 9))
    e = np.minimum(1, t / 0.06) * np.minimum(1, (dur - t) / 0.08).clip(0)
    return bandf(x * e, 200, 5000) * 0.12


def wood(dur=0.08, f=1100):
    n = S(dur); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f * t) * np.exp(-t * 60) + 0.3 * bandf(rng.standard_normal(n), 1500, 6000) * np.exp(-t * 200)) * 0.25


def pad(freqs, dur, a=0.6, r=0.8, bright=0.3):
    n = S(dur); t = np.arange(n) / SR
    x = np.zeros(n)
    for f in freqs:
        for d in (-0.003, 0, 0.003):
            x += np.sin(2 * np.pi * f * (1 + d) * t) + bright * np.sin(4 * np.pi * f * (1 + d) * t)
    e = np.minimum(1, t / a) * np.minimum(1, (dur - t) / r).clip(0)
    return x * e / (3 * len(freqs)) * 0.25


# ---------------- music ----------------
BPM = 112
BEAT = 60 / BPM
G, C, D, Em, Am, B7 = [55, 59, 62], [48, 52, 55], [50, 54, 57], [52, 55, 59], [45, 48, 52], [47, 51, 54]
PROG = [G, G, C, G, G, D, G, G]
MELODY = [  # (beat offset in 8-bar loop, midi, beats)
    (0, 74, 1), (1, 71, 0.5), (1.5, 74, 0.5), (2, 76, 1), (3, 74, 1),
    (4, 71, 1), (5, 69, 1), (6, 67, 2),
    (8, 72, 1), (9, 76, 1), (10, 79, 1), (11, 76, 1), (12, 74, 2), (14, 71, 2),
    (16, 74, 1), (17, 71, 0.5), (17.5, 74, 0.5), (18, 76, 1), (19, 79, 1),
    (20, 78, 1), (21, 76, 1), (22, 74, 2),
    (24, 71, 1), (25, 74, 1), (26, 69, 1), (27, 71, 1), (28, 67, 3),
]


def folk(buf, t0, t1, energy=1.0, melody=True, tempo_k=1.0):
    beat = BEAT / tempo_k
    nbeats = int((t1 - t0) / beat)
    roll = [0, 1, 2, 3, 2, 1, 3, 2]      # forward-backward roll over chord tones
    for b in range(nbeats):
        t = t0 + b * beat
        bar = (b // 4) % 8
        ch = PROG[bar]
        tones = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[0] + 24]
        for k in range(2):                 # eighth-note banjo roll
            idx = roll[(b % 4) * 2 + k]
            place(buf, pluck(note_hz(tones[idx]), 0.55, 1.0, twang=0.4), t + k * beat / 2, 0.75 * energy, pan=0.25)
        # boom-chick bass
        if b % 2 == 0:
            root = ch[0] - 12 if (b // 2) % 2 == 0 else ch[2] - 24
            place(buf, bass(note_hz(root), beat * 0.9), t, 0.9 * energy, pan=-0.1)
        else:
            for nn in ch:
                place(buf, pluck(note_hz(nn), 0.12, 0.5), t + 0.005, 0.35 * energy, pan=-0.3)
        if energy > 0.6:
            place(buf, wood(), t + beat / 2 if b % 2 else t, 0.35 * energy, pan=0.4)
    if melody:
        loop_beats = 32
        for loop in range(int(np.ceil(nbeats / loop_beats))):
            for (ob, m, ln) in MELODY:
                bb = loop * loop_beats + ob
                if bb + ln > nbeats: continue
                place(buf, fiddle(note_hz(m), ln * beat * 0.95), t0 + bb * beat, 0.8 * energy, pan=-0.2)


def mystery(buf, t0, t1, k=1.0):
    n = S(t1 - t0); t = np.arange(n) / SR
    drone = (np.sin(2 * np.pi * 41.2 * t) + 0.5 * np.sin(2 * np.pi * 82.4 * t) + 0.25 * np.sin(2 * np.pi * 123.5 * t)) * (0.8 + 0.2 * np.sin(2 * np.pi * 0.25 * t))
    drone *= np.minimum(1, t / 1.0) * np.minimum(1, (t1 - t0 - t) / 0.4).clip(0) * 0.10 * k
    place(buf, drone, t0)
    beat = BEAT * 1.0
    pat = [40, None, 43, None, 47, 45, None, 43]
    for i in range(int((t1 - t0) / (beat / 2))):
        m = pat[i % 8]
        if m: place(buf, pluck(note_hz(m + 12), 0.5, 0.4), t0 + i * beat / 2, 0.55 * k, pan=(-0.3 if i % 2 else 0.3))
    for i in range(int((t1 - t0) / (beat * 4))):
        place(buf, pluck(note_hz(83), 1.5, 0.2) * 0.6, t0 + i * beat * 4 + beat * 1.5, 0.35 * k, pan=0.5)


def build_music():
    m = np.zeros((N, 2))
    folk(m, 0.0, T(1372), 1.0)                                   # farm
    folk(m, T(1372), T(1452), 1.15, melody=True, tempo_k=1.12)   # town: newspapers go wild
    # dramatic imagined theories: tremolo strings on D, rising
    t0, t1 = T(1452), T(1600)
    n = S(t1 - t0); t = np.arange(n) / SR
    trem = (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t)) * np.minimum(1, t / 0.3)
    for f in (73.4, 146.8, 220.0, 293.7):
        place(m, sweep(f, f * 1.06, t1 - t0) * trem * 0.05, t0)
    for i in range(int((t1 - t0) / BEAT)):
        place(m, bass(note_hz(38), BEAT * 0.8), t0 + i * BEAT, 0.9)
    mystery(m, T(1600), T(1741), 0.9)                             # lab
    mystery(m, T(1741), T(2154), 1.1)                             # the answer / vultures
    folk(m, T(2160), T(2338), 0.85, melody=False, tempo_k=1.05)   # school bus
    folk(m, T(2338), T(2538), 0.6, melody=True)                   # golden
    place(m, pad([196, 247, 294, 392], T(2538) - T(2338), 0.8, 0.3, 0.2), T(2338), 1.0)
    # twist: music stops dead at 2538; low drone continues to the end
    cut = S(T(2538))
    m[cut:] = 0
    m[cut - 240:cut] *= np.linspace(1, 0, 240)[:, None]
    n = N - cut; t = np.arange(n) / SR
    drone = (np.sin(2 * np.pi * 49 * t) + 0.4 * np.sin(2 * np.pi * 98 * t)) * np.minimum(1, t / 0.15) * 0.12
    drone *= np.minimum(1, (n / SR - t) / 0.35).clip(0)
    place(m, drone, T(2538))
    # gentle fade at the very start
    m[:S(0.05)] *= np.linspace(0, 1, S(0.05))[:, None]
    return m


# ---------------- sound effects ----------------
def splat(size=1.0):
    d = 0.32 + 0.1 * size; n = S(d); t = np.arange(n) / SR
    thump = np.sin(2 * np.pi * np.cumsum(np.geomspace(150, 45, n)) / SR) * np.exp(-t * 18) * 0.8
    wet = bandf(rng.standard_normal(n), 300, 3500) * np.exp(-t * 14) * (0.6 + 0.4 * np.sin(2 * np.pi * 38 * t))
    sq = bandf(rng.standard_normal(n), 900, 2600) * np.exp(-((t - 0.05) ** 2) / 0.0009) * 0.6
    return (thump * size + wet * 0.55 + sq) * 0.6


def whoosh(d=0.6, lo=300, hi=2500):
    n = S(d); t = np.arange(n) / SR
    x = rng.standard_normal(n)
    e = np.sin(np.pi * t / d) ** 2
    x = bandf(x, lo, hi) * e
    return x * 0.5


def thunk(f=90):
    n = S(0.35); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * np.cumsum(np.geomspace(f * 2, f, n)) / SR) * np.exp(-t * 14) + 0.4 * bandf(rng.standard_normal(n), 200, 1500) * np.exp(-t * 40)) * 0.7


def tick():
    n = S(0.06); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 3200 * t) + 0.5 * np.sin(2 * np.pi * 5100 * t)) * np.exp(-t * 90) * 0.4


def plop():
    n = S(0.25); t = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(np.geomspace(300, 900, n)) / SR) * np.exp(-t * 22) * 0.5 + bandf(rng.standard_normal(n), 500, 4000) * np.exp(-t * 30) * 0.2


def croak():
    n = S(0.35); t = np.arange(n) / SR
    saw = sweep(110, 95, 0.35, "saw") * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 28 * t)))
    return bandf(saw, 200, 1800) * env(n, 0.02, 0.3, 2.5) * 0.4


def cluck():
    n = S(0.12); t = np.arange(n) / SR
    return bandf(sweep(900, 600, 0.12, "saw"), 500, 3000) * env(n, 0.005, 0.08, 6) * 0.25


def step():
    n = S(0.09); t = np.arange(n) / SR
    return bandf(rng.standard_normal(n), 150, 1500) * np.exp(-t * 45) * 0.35


def chomp():
    n = S(0.18); t = np.arange(n) / SR
    return (bandf(rng.standard_normal(n), 400, 3000) * np.exp(-t * 35) + np.sin(2 * np.pi * 140 * t) * np.exp(-t * 30) * 0.4) * 0.5


def chew_s():
    n = S(0.16); t = np.arange(n) / SR
    return bandf(rng.standard_normal(n), 300, 1800) * np.sin(np.pi * t / 0.16) ** 2 * 0.18


def baa():
    n = S(0.55); t = np.arange(n) / SR
    f = 330 * (1 + 0.05 * np.sign(np.sin(2 * np.pi * 7 * t)))
    x = sum(np.sin(2 * np.pi * h * np.cumsum(f) / SR) / h for h in range(1, 10))
    return bandf(x, 300, 3000) * env(n, 0.03, 0.5, 2) * 0.22


def pop():
    n = S(0.1); t = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(np.geomspace(500, 1400, n)) / SR) * np.exp(-t * 40) * 0.4


def ting(f=1760):
    n = S(1.2); t = np.arange(n) / SR
    return sum(np.sin(2 * np.pi * f * k * t) * np.exp(-t * (3 + 2 * k)) / k for k in (1, 2.76, 5.4)) * 0.25


def shimmer(d=2.2):
    n = S(d); t = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f * t + rng.random() * 6) for f in (1568, 1976, 2349, 3136)) * (0.5 + 0.5 * np.sin(2 * np.pi * 6 * t))
    return x * env(n, 0.4, d, 1.6) * 0.06


def wind(d, lo=200, hi=1200, gain=0.25):
    n = S(d); t = np.arange(n) / SR
    x = bandf(rng.standard_normal(n), lo, hi)
    lfo = 0.6 + 0.4 * np.sin(2 * np.pi * 0.18 * t + 1) * np.sin(2 * np.pi * 0.07 * t)
    e = np.minimum(1, t / 0.5) * np.minimum(1, (d - t) / 0.5).clip(0)
    return x * lfo * e * gain


def crackle(d):
    n = S(d); x = np.zeros(n)
    idx = rng.integers(0, n, int(d * 40))
    for i in idx:
        L = min(400, n - i); x[i:i + L] += rng.standard_normal(L) * np.exp(-np.arange(L) / 40) * rng.uniform(0.2, 1)
    return bandf(x, 800, 7000) * 0.12 + bandf(rng.standard_normal(n), 100, 600) * 0.03


def bubbling(d):
    n = S(d); x = np.zeros(n)
    for _ in range(int(d * 14)):
        i = rng.integers(0, n - S(0.12)); f0 = rng.uniform(250, 600)
        b = np.sin(2 * np.pi * np.cumsum(np.geomspace(f0, f0 * 2.2, S(0.12))) / SR) * np.exp(-np.arange(S(0.12)) / SR * 30)
        x[i:i + len(b)] += b * 0.2
    return x


def birds(d):
    n = S(d); x = np.zeros(n)
    for _ in range(int(d * 1.2)):
        i = rng.integers(0, n - S(0.4)); f0 = rng.uniform(2500, 4200)
        for k in range(rng.integers(2, 5)):
            L = S(0.07); seg = np.sin(2 * np.pi * np.cumsum(np.linspace(f0, f0 * rng.uniform(0.7, 1.3), L)) / SR) * np.sin(np.pi * np.arange(L) / L)
            j = i + k * S(0.09)
            if j + L < n: x[j:j + L] += seg * 0.05
    return x


def murmur(d):
    n = S(d); t = np.arange(n) / SR
    x = bandf(rng.standard_normal(n), 250, 1100) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 3.3 * t) * np.sin(2 * np.pi * 1.7 * t + 1)))
    return x * np.minimum(1, t / 0.4) * np.minimum(1, (d - t) / 0.4).clip(0) * 0.12


def rustle():
    n = S(0.25); t = np.arange(n) / SR
    return bandf(rng.standard_normal(n), 2000, 9000) * np.sin(np.pi * t / 0.25) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 40 * t))) * 0.15


def rumble(d, gain=0.35):
    n = S(d); t = np.arange(n) / SR
    return bandf(rng.standard_normal(n), 25, 140) * np.minimum(1, t / 0.2) * np.minimum(1, (d - t) / 0.3).clip(0) * gain


def flap():
    n = S(0.16); t = np.arange(n) / SR
    return bandf(rng.standard_normal(n), 120, 900) * np.sin(np.pi * t / 0.16) ** 3 * 0.3


def caw():
    n = S(0.4); t = np.arange(n) / SR
    x = sweep(520, 380, 0.4, "saw") * (0.6 + 0.4 * np.sin(2 * np.pi * 45 * t))
    return bandf(x, 400, 3000) * env(n, 0.02, 0.35, 2.5) * 0.3


def squawk():
    n = S(0.3); t = np.arange(n) / SR
    return bandf(sweep(700, 1300, 0.3, "saw"), 500, 4000) * env(n, 0.005, 0.25, 3) * 0.35


def hurl():
    n = S(0.9); t = np.arange(n) / SR
    gurg = bandf(rng.standard_normal(n), 150, 1200) * (0.5 + 0.5 * np.sin(2 * np.pi * 22 * t)) * env(n, 0.15, 0.7, 2)
    voice = bandf(sweep(180, 110, 0.9, "saw"), 150, 1500) * env(n, 0.05, 0.6, 2.5) * 0.6
    return (gurg + voice) * 0.5


def ew():
    n = S(0.4); t = np.arange(n) / SR
    return bandf(sweep(600, 900, 0.4, "saw"), 400, 3500) * env(n, 0.02, 0.35, 2) * 0.25


def honk():
    n = S(0.5); t = np.arange(n) / SR
    x = sweep(330, 320, 0.5, "saw") + sweep(415, 405, 0.5, "saw")
    return bandf(x, 250, 3000) * env(n, 0.01, 0.45, 1.5) * 0.25


def low_hit():
    n = S(2.2); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * np.cumsum(np.geomspace(70, 32, n)) / SR) * np.exp(-t * 2.2) + bandf(rng.standard_normal(n), 30, 200) * np.exp(-t * 5) * 0.5) * 0.9


def sting():
    n = S(1.6); t = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f * t) for f in (98, 138.6, 196, 277.2))  # dim chord over G
    return x * env(n, 0.01, 1.4, 2.2) * 0.12


def flash_whoosh():
    return whoosh(0.5, 800, 7000) * 0.9 + np.concatenate([np.zeros(S(0.15)), ting(2637)[:S(0.6)] * 0.5])[:S(0.5)]


# story-matching chunk landing frames (same hash as story.js)
def h(n):
    x = np.sin(n * 127.1 + 311.7) * 43758.5453
    return x - np.floor(x)


def creak(d=0.8, f0=90):
    n = S(d); t = np.arange(n) / SR
    f = f0 * (1 + 0.3 * np.sin(2 * np.pi * 1.3 * t)) * (1 + 0.15 * rng.standard_normal(n).cumsum() / np.sqrt(n))
    x = sweep(f0, f0 * 1.4, d, "saw") * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 31 * t)))
    return bandf(x, 200, 2500) * env(n, 0.1, d, 1.5) * 0.3


def clang():
    n = S(1.6); t = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * (2.5 + k)) / (k + 1) for k, f in enumerate((420, 1130, 1870, 2760, 3500)))
    return (x + bandf(rng.standard_normal(n), 1000, 6000) * np.exp(-t * 40) * 0.5) * 0.35


def boom(d=2.5):
    n = S(d); t = np.arange(n) / SR
    body = np.sin(2 * np.pi * np.cumsum(np.geomspace(90, 30, n)) / SR) * np.exp(-t * 2.5)
    crack = bandf(rng.standard_normal(n), 400, 6000) * np.exp(-t * 9)
    wood = sum(bandf(rng.standard_normal(n), 200, 2000) * np.exp(-np.maximum(0, t - dt) * 25) * (t > dt) for dt in (0.03, 0.09, 0.16, 0.25))
    return (body * 0.9 + crack * 0.5 + wood * 0.3) * 0.8


def roar(d, gain=0.4):
    n = S(d); t = np.arange(n) / SR
    x = bandf(rng.standard_normal(n), 60, 900) + 0.5 * bandf(rng.standard_normal(n), 900, 3500) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.7 * t))
    return x * np.minimum(1, t / 0.25) * np.minimum(1, (d - t) / 0.6).clip(0) * gain


def slosh(d=1.2):
    n = S(d); t = np.arange(n) / SR
    return bandf(rng.standard_normal(n), 150, 1800) * (0.5 + 0.5 * np.sin(2 * np.pi * 2.2 * t)) ** 2 * env(n, 0.1, d, 2) * 0.5


def crash(d=1.4):
    n = S(d); t = np.arange(n) / SR
    debris = np.zeros(n)
    for _ in range(40):
        i = rng.integers(0, int(n * 0.8)); L = min(S(0.06), n - i)
        debris[i:i + L] += bandf(rng.standard_normal(L), 300, 5000) * np.exp(-np.arange(L) / SR * 60) * rng.uniform(0.2, 1)
    thump = np.sin(2 * np.pi * np.cumsum(np.geomspace(110, 40, n)) / SR) * np.exp(-t * 6)
    return (debris * 0.6 * np.exp(-t * 1.5) + thump * 0.7) * 0.7


def glass():
    n = S(0.9); t = np.arange(n) / SR
    x = np.zeros(n)
    for _ in range(25):
        i = rng.integers(0, int(n * 0.6)); f0 = rng.uniform(2500, 6000); L = min(S(0.25), n - i)
        x[i:i + L] += np.sin(2 * np.pi * f0 * np.arange(L) / SR) * np.exp(-np.arange(L) / SR * 25) * rng.uniform(0.1, 0.5)
    return (x + bandf(rng.standard_normal(n), 3000, 9000) * np.exp(-t * 12) * 0.4) * 0.3


def clink():
    n = S(0.5); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 2900 * t) + 0.5 * np.sin(2 * np.pi * 4300 * t)) * np.exp(-t * 18) * 0.25


def gavel():
    n = S(0.6); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * np.cumsum(np.geomspace(260, 160, n)) / SR) * np.exp(-t * 22) + bandf(rng.standard_normal(n), 400, 3000) * np.exp(-t * 60) * 0.6) * 0.9


def coins(d=1.4):
    n = S(d); x = np.zeros(n)
    for _ in range(int(d * 18)):
        i = rng.integers(0, n - S(0.2)); f0 = rng.uniform(3000, 5500)
        x[i:i + S(0.2)] += np.sin(2 * np.pi * f0 * np.arange(S(0.2)) / SR) * np.exp(-np.arange(S(0.2)) / SR * 30) * rng.uniform(0.1, 0.4)
    return x * 0.5


def cheer(d):
    n = S(d); t = np.arange(n) / SR
    x = bandf(rng.standard_normal(n), 300, 2500) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 2.5 * t)))
    for _ in range(int(d * 3)):
        i = rng.integers(0, n - S(0.4)); f0 = rng.uniform(250, 500)
        x[i:i + S(0.4)] += bandf(sweep(f0, f0 * 1.5, 0.4, "saw"), 200, 3000) * env(S(0.4), 0.03, 0.3, 2) * 0.6
    return x * np.minimum(1, t / 0.3) * np.minimum(1, (d - t) / 0.4).clip(0) * 0.18


def hush():
    n = S(1.0); t = np.arange(n) / SR
    return bandf(rng.standard_normal(n), 2500, 8000) * np.sin(np.pi * t / 1.0) ** 2 * 0.25


def hooves(d):
    n = S(d); x = np.zeros(n)
    k = 0
    while True:
        tt = k * 0.32 + (0.08 if k % 2 else 0); i = S(tt)
        if i + S(0.08) >= n: break
        x[i:i + S(0.08)] += wood(0.08, 600 + 80 * (k % 2))[:S(0.08)] * 1.5; k += 1
    return x


def drips(d):
    n = S(d); x = np.zeros(n)
    for _ in range(int(d * 2.5)):
        i = rng.integers(0, n - S(0.1)); f0 = rng.uniform(900, 1600)
        x[i:i + S(0.1)] += np.sin(2 * np.pi * np.cumsum(np.geomspace(f0, f0 * 1.8, S(0.1))) / SR) * np.exp(-np.arange(S(0.1)) / SR * 40) * 0.2
    return x


def tap():
    n = S(0.12); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 300 * t) * np.exp(-t * 50) + bandf(rng.standard_normal(n), 500, 3000) * np.exp(-t * 80) * 0.4) * 0.25


def waves(d, gain=0.12):
    n = S(d); t = np.arange(n) / SR
    x = bandf(rng.standard_normal(n), 100, 1200) * (0.55 + 0.45 * np.sin(2 * np.pi * 0.16 * t) ** 2)
    return x * np.minimum(1, t / 0.5) * np.minimum(1, (d - t) / 0.5).clip(0) * gain


def cannon():
    n = S(2.0); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * np.cumsum(np.geomspace(80, 30, n)) / SR) * np.exp(-t * 3) + bandf(rng.standard_normal(n), 60, 3000) * np.exp(-t * 6) * 0.7) * 0.9


def creak(d=0.8, f0=90):
    n = S(d); t = np.arange(n) / SR
    x = sweep(f0, f0 * 1.4, d, "saw") * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 31 * t)))
    return bandf(x, 200, 2500) * env(n, 0.1, d, 1.5) * 0.3


def gush(d=1.5):
    n = S(d); t = np.arange(n) / SR
    return bandf(rng.standard_normal(n), 200, 3000) * (0.6 + 0.4 * np.sin(2 * np.pi * 3 * t)) * env(n, 0.1, d, 1.2) * 0.4


def bubbles(d):
    n = S(d); x = np.zeros(n)
    for _ in range(int(d * 10)):
        i = rng.integers(0, n - S(0.15)); f0 = rng.uniform(200, 500)
        x[i:i + S(0.15)] += np.sin(2 * np.pi * np.cumsum(np.geomspace(f0, f0 * 2.5, S(0.15))) / SR) * np.exp(-np.arange(S(0.15)) / SR * 25) * 0.25
    return x


def splashsfx():
    n = S(0.8); t = np.arange(n) / SR
    return bandf(rng.standard_normal(n), 400, 5000) * np.exp(-t * 6) * 0.4


def city(d, gain=0.1):
    n = S(d); t = np.arange(n) / SR
    x = bandf(rng.standard_normal(n), 120, 1400) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.2 * t))
    return x * np.minimum(1, t / 0.4) * np.minimum(1, (d - t) / 0.4).clip(0) * gain


def chuff(d):
    n = S(d); x = np.zeros(n)
    for k in range(int(d * 3)):
        i = S(k / 3 * (1 - 0.3 * k / (d * 3)))
        if i + S(0.2) >= n: break
        x[i:i + S(0.2)] += bandf(rng.standard_normal(S(0.2)), 200, 3000) * np.exp(-np.arange(S(0.2)) / SR * 15) * 0.5
    return x


def whistle():
    n = S(1.2); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 740 * t) + 0.6 * np.sin(2 * np.pi * 932 * t)) * env(n, 0.05, 1.1, 1.2) * 0.2


def flush():
    n = S(1.6); t = np.arange(n) / SR
    return bandf(rng.standard_normal(n), 300, 4000) * env(n, 0.05, 1.5, 1.6) * 0.5


def typing(d):
    n = S(d); x = np.zeros(n); k = 0
    while True:
        i = S(k * 0.09 + 0.03 * np.sin(k * 1.7))
        if i + S(0.03) >= n: break
        x[i:i + S(0.03)] += bandf(rng.standard_normal(S(0.03)), 1500, 6000) * np.exp(-np.arange(S(0.03)) / SR * 160) * 0.35
        k += 1
    return x


def bell(f0=220, d=3.0):
    t = np.arange(S(d)) / SR
    x = sum(np.sin(2 * np.pi * f0 * k * t) * a for k, a in ((1, 1), (2.01, 0.5), (2.76, 0.3), (5.4, 0.15)))
    return x * np.exp(-t / 1.1) * 0.3


def choir(d, gain=0.05):
    t = np.arange(S(d)) / SR
    x = sum(np.sin(2 * np.pi * f * t + np.sin(2 * np.pi * 5 * t) * 0.3) for f in (196, 247, 294, 392))
    return x * gain * np.clip(np.minimum(t / 1.5, (d - t) / 1.5), 0, 1)


def scrape(d=1.3):
    return bandf(noise(d), 200, 1600)[:S(d)] * (0.5 + 0.5 * np.sin(np.arange(S(d)) / SR * 2 * np.pi * 9)) * 0.35


def snip():
    out = np.zeros(S(0.3))
    for k in (0, 0.12):
        c = bandf(noise(0.03), 2000, 9000) * env(S(0.03), 0.001, 0.02, 6)
        j = S(k); out[j:j + len(c)] += c
    return out


def crickets(d, gain=0.05):
    t = np.arange(S(d)) / SR
    am = (np.sin(2 * np.pi * 14 * t) > 0.6) * (np.sin(2 * np.pi * 0.7 * t) > -0.2)
    return np.sin(2 * np.pi * 4300 * t) * am * gain


def giggle(d, f0=420, rate=6.5, seed=0):
    r = np.random.default_rng(seed); n = S(d); t = np.arange(n) / SR
    out = np.zeros(n); k = 0.0
    while k < d - 0.12:
        L = S(0.1); i = S(k); f = f0 * r.uniform(0.9, 1.15)
        tt = np.arange(L) / SR; ph = 2 * np.pi * np.cumsum(np.full(L, f) * (1 - 0.25 * tt / 0.1)) / SR
        v = sum(np.sin(ph * h) / h for h in range(1, 7))
        v = bandf(v, 500, 3200) * np.sin(np.pi * tt / 0.1) ** 2
        out[i:i + L] += v[:max(0, min(L, n - i))]; k += 1 / rate * r.uniform(0.8, 1.25)
    return out * 0.35 * np.minimum(1, t / 0.1) * np.minimum(1, (d - t) / 0.2).clip(0)


def crowd_laugh(d, n=5, seed=1):
    return sum(giggle(d, 320 + 90 * i, 5.5 + i * 0.6, seed + i) * (0.6 + 0.1 * i) for i in range(n)) / n * 1.6


def rattle(d):
    n = S(d); t = np.arange(n) / SR
    return bandf(rng.standard_normal(n), 1500, 6000) * (0.5 + 0.5 * (np.sin(2 * np.pi * 13 * t) > 0.3)) * 0.12 * np.minimum(1, t / 0.1) * np.minimum(1, (d - t) / 0.2).clip(0)


def insects(d, gain=0.05):
    t = np.arange(S(d)) / SR
    return bandf(rng.standard_normal(S(d)), 3500, 7500) * (0.6 + 0.4 * np.sin(2 * np.pi * 23 * t)) * gain


def rainfall(d, gain=0.12):
    t = np.arange(S(d)) / SR
    return bandf(rng.standard_normal(S(d)), 600, 6000) * gain * np.minimum(1, t / 0.5) * np.minimum(1, (d - t) / 0.5).clip(0)


def drone(d, f0=90, gain=0.2):
    t = np.arange(S(d)) / SR
    x = sum(np.sin(2 * np.pi * f0 * k * t + np.sin(2 * np.pi * 0.7 * t) * 0.3) / k for k in (1, 2, 3))
    return x * gain * np.minimum(1, t / 1.0) * np.minimum(1, (d - t) / 1.0).clip(0)


def oink():
    t = np.arange(S(0.3)) / SR
    x = np.sin(2 * np.pi * (220 + 60 * np.sin(2 * np.pi * 9 * t)) * t) + 0.5 * bandf(rng.standard_normal(S(0.3)), 200, 1500)
    return bandf(x, 150, 2500) * np.sin(np.pi * t / 0.3) * 0.45


def drumroll(d, gain=0.25):
    t = np.arange(S(d)) / SR
    return bandf(rng.standard_normal(S(d)), 150, 1200) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 4 * t))) * gain


def surf(d, gain=0.25):
    x = bandf(noise(d), 120, 1400); n = len(x); t = np.arange(n) / SR
    return x * (0.55 + 0.45 * np.sin(2 * np.pi * t / 6.5) ** 2) * gain

def rainn(d, gain=0.3):
    return bandf(noise(d), 1200, 9000) * gain

def thunder(d=3.0):
    return boom(d) * 0.9

def build_sfx():
    s = np.zeros((N, 2))
    P = lambda x, f, g=1.0, pan=0.0: place(s, x, T(f), g, pan)
    import json
    for f, k, d in json.load(open("work/tx.json")):
        if k in ("whip", "slideup", "move"): P(whoosh(0.45, 400, 3200), f - 4, 0.5, pan=float(h(f) - 0.5))
        elif k in ("zoom", "circle", "push"): P(whoosh(0.6, 250, 2200), f - 6, 0.45); P(ting(1760) * 0.3, f + d // 2, 0.25)
        elif k == "black": P(whoosh(0.9, 120, 900), f - 10, 0.4)
        elif k == "fade": P(whoosh(0.7, 200, 1400), f - 6, 0.2, pan=float(h(f) - 0.5))
    for a0, b0 in ((0, 155), (245, 381), (519, 1394), (1502, 1719)): P(wind(T(b0 - a0), 300, 1800, 0.04), a0, 0.25)
    P(pop(), 16, 0.35)
    for f in (166, 188, 210): P(thunk(90), f, 0.5)
    for f in range(250, 340, 9): P(step(), f, 0.3)
    P(low_hit()[:S(0.5)] * 0.5, 345, 0.5); P(pop(), 350, 0.3)
    P(pop(), 545, 0.35)
    for f in range(688, 712, 2): P(thunk(140), f, 0.25)
    for f in (745, 750, 755, 760): P(clink(), f, 0.25)
    for f in range(852, 1000, 3): P(step() * 0.6, f, 0.18, pan=float(h(f) - 0.5))
    P(murmur(T(60)) * 0.6, 990, 0.3)
    for f in range(1040, 1090, 8): P(whoosh(0.25, 600, 3000), f, 0.3, pan=float(h(f) - 0.5))
    for f in (1102, 1120, 1138): P(crash(0.25), f, 0.5)
    for f in range(1190, 1250, 7): P(step(), f, 0.35)
    for f in range(1255, 1390, 3): P(step() * 0.5, f, 0.15, pan=float(h(f) - 0.5))
    for f in (1336, 1342, 1348): P(thunk(220), f, 0.3)
    P(low_hit(), 1394, 0.7); P(sting(), 1397, 0.5); P(crash(0.3), 1440, 0.4)
    P(pop(), 1517, 0.35); P(pop(), 1642, 0.4)
    return s


if __name__ == "__main__":
    x = build_sfx()
    write_wav("sfx.wav", x / max(1e-9, np.abs(x).max()) * 0.9)
    print("sfx.wav", N / SR, "s")
