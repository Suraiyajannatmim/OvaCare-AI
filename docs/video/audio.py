"""Original ambient score + voice mix with ducking. No third-party music is used.

Usage: python3 audio.py <work_dir>   (needs timing.json from narrate.py)
Writes <work>/music.wav and <work>/mix.wav (48 kHz stereo).
"""
import json, os, sys
import numpy as np, soundfile as sf
from scipy.signal import fftconvolve, resample_poly, lfilter

SR = 48000
rng = np.random.default_rng(7)

def midi(n): return 440.0 * 2 ** ((n - 69) / 12)

# D major colour: Dmaj9 – Bm9 – Gmaj9 – A6sus (voicings in MIDI numbers)
CHORDS = [[50, 57, 62, 66, 69, 73, 76], [47, 54, 62, 66, 69, 73], [43, 55, 59, 62, 66, 69], [45, 52, 57, 62, 64, 66]]
BAR = 60 / 68 * 4  # 68 bpm, 4/4

def pad(total):
    n = int(total * SR); t = np.arange(n) / SR
    out = np.zeros((n, 2))
    chord_len = BAR * 2
    for ci in range(int(total / chord_len) + 2):
        notes = CHORDS[ci % 4]
        s0 = ci * chord_len - 1.2
        a, b = max(0, int(s0 * SR)), min(n, int((s0 + chord_len + 2.4) * SR))
        if a >= b: continue
        tt = t[a:b] - s0
        env = np.clip(tt / 1.6, 0, 1) * np.clip((chord_len + 2.4 - tt) / 1.6, 0, 1)
        env = env ** 1.5
        for k, m in enumerate(notes):
            f = midi(m)
            for ch, det in enumerate((0.9985, 1.0015)):
                ph = rng.uniform(0, 2 * np.pi)
                lfo = 1 + 0.12 * np.sin(2 * np.pi * (0.07 + 0.01 * k) * tt + ph)
                w = np.sin(2 * np.pi * f * det * tt + ph) + 0.25 * np.sin(4 * np.pi * f * det * tt + ph) + 0.06 * np.sin(6 * np.pi * f * det * tt)
                out[a:b, ch] += w * env * lfo * (0.9 if m < 52 else 0.55) / len(notes)
    return out

def plucks(total):
    n = int(total * SR); out = np.zeros((n, 2))
    step = BAR / 8
    pattern = [0, 2, 4, 3, 5, 4, 2, 3]
    i = 0
    while i * step < total - 1:
        ci = int(i * step / (BAR * 2)) % 4
        tones = sorted(CHORDS[ci])[2:]
        m = tones[pattern[i % 8] % len(tones)] + 12
        a = int(i * step * SR); L = int(1.4 * SR)
        tt = np.arange(L) / SR
        f = midi(m)
        w = (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(4 * np.pi * f * tt) * np.exp(-tt * 9)) * np.exp(-tt * 3.2) * (1 - np.exp(-tt * 400))
        vel = 0.16 * (0.75 + 0.25 * rng.random()) * (1.0 if i % 2 == 0 else 0.7)
        pan = 0.5 + 0.25 * np.sin(i * 0.7)
        seg = slice(a, min(n, a + L)); w = w[: seg.stop - a]
        out[seg, 0] += w * vel * (1 - pan) * 2
        out[seg, 1] += w * vel * pan * 2
        i += 1
    # soft feedback echo
    d = int(step * 3 * SR)
    for k in range(1, 4):
        out[d * k:] += out[: -d * k] * (0.28 ** k) if d * k < n else 0
    return out

def reverb(x, secs=3.2):
    L = int(secs * SR); t = np.arange(L) / SR
    ir = rng.standard_normal((L, 2)) * np.exp(-t * 2.3)[:, None]
    ir[:, 0] = lfilter([0.25], [1, -0.75], ir[:, 0]); ir[:, 1] = lfilter([0.25], [1, -0.75], ir[:, 1])
    ir /= np.sqrt((ir ** 2).sum(0))
    wet = np.stack([fftconvolve(x[:, c], ir[:, c])[: len(x)] for c in range(2)], 1)
    return 0.62 * x + 0.5 * wet

def lowpass(x, cutoff=3800):
    a = np.exp(-2 * np.pi * cutoff / SR)
    return lfilter([1 - a], [1, -a], x, axis=0)

def music(total):
    m = pad(total) + plucks(total)
    m = reverb(lowpass(m))
    t = np.arange(len(m)) / SR
    fade = np.clip(t / 2.5, 0, 1) * np.clip((total - t) / 4.0, 0, 1)
    m *= fade[:, None]
    return m / np.abs(m).max() * 0.5

def db(x): return 10 ** (x / 20)

def main(work):
    T = json.load(open(os.path.join(work, 'timing.json')))
    total = T['total'] + 0.5
    n = int(total * SR)
    voice = np.zeros(n)
    for sc in T['scenes']:
        for s in sc['sentences']:
            a, sr = sf.read(s['file'])
            a = resample_poly(a, SR, sr)
            i = int(s['start'] * SR); voice[i:i + len(a)] += a[: n - i]
    # gentle voice polish: high-pass rumble, slight presence, normalise
    voice = lfilter([1, -1], [1, -0.995], voice)
    voice = voice / np.sqrt(np.mean(voice[np.abs(voice) > 0.003] ** 2)) * db(-19)
    voice = np.tanh(voice * 1.15) / 1.15
    m = music(total)
    sf.write(os.path.join(work, 'music.wav'), m.astype(np.float32), SR)
    # ducking envelope from voice activity
    env = np.sqrt(np.convolve(voice ** 2, np.ones(2400) / 2400, 'same'))
    ds = 48  # envelope follower at 1 kHz, then interpolated back
    active = (env[::ds] > db(-40)).astype(float)
    att, rel = np.exp(-1 / (0.12 * SR / ds)), np.exp(-1 / (0.6 * SR / ds))
    sm_ds = np.empty_like(active); v = 0.0
    for i, x in enumerate(active):  # one-pole attack/release
        c = att if x > v else rel
        v = c * v + (1 - c) * x
        sm_ds[i] = v
    sm = np.interp(np.arange(n), np.arange(len(sm_ds)) * ds, sm_ds)
    gain = db(-12) * (1 - sm) + db(-20.5) * sm  # music ~-29 LUFS alone, ~-38 LUFS under narration
    mix = m * gain[:, None] + voice[:, None]
    peak = np.abs(mix).max()
    if peak > 0.95: mix *= 0.95 / peak
    sf.write(os.path.join(work, 'mix.wav'), mix.astype(np.float32), SR)
    print('mix', round(total, 2), 's peak', round(float(np.abs(mix).max()), 3))

if __name__ == '__main__':
    main(sys.argv[1])
