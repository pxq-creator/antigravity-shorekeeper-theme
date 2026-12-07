"""
Compose the 5.0-second Soaring Shorekeeper Boot Sound v2 ("高昂版守岸人开机音 · 管弦电影母带版")
Calibrated directly to Music 2's ("漂泊的终点") real pearl-pure concert piano spectrum
(H1=1.0, H2~0.24, H3~0.07) while elevating its iconic D5->E5->F#5->A5->D6 motif into
a dynamic, breathable, truly SOARING cinematic orchestral theme:
  - 0.00s - 0.88s : Intimate Pearl-Pure Concert Piano + subtle cello breath (M2 opening motif)
  - 0.88s - 2.15s : Rising Harp Glissando + Soaring Legato Portamento Violin Climb (D6 -> E6 -> F#6)
                    + Swelling Cellos & Warm Cinematic Riser (zero organ buzz, huge dynamic lift!)
  - 2.18s - 3.65s : GRAND TRIUMPHANT Dmaj9 CLIMAX (Concert Piano Power Chord + Deep Sub-Boom
                    + Silky Cymbal Wash + Soaring Violins + Angelic Breathy Choir + Butterfly Bells)
  - 3.65s - 5.00s : Luminous Black Shores Cathedral Shimmer-Reverb Resolution
"""

import os
import subprocess
import numpy as np
from scipy import signal
import soundfile as sf

SR = 48000
DUR = 5.15
N = int(SR * DUR)
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT_DIR = os.path.join(ROOT, 'exports', 'audio')
os.makedirs(OUT_DIR, exist_ok=True)

NOTE_OFFSETS = {
    'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3,
    'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8,
    'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11,
}


def note_hz(name: str) -> float:
    if len(name) >= 2 and name[1] in ('#', 'b'):
        pitch, octv = name[:2], int(name[2:])
    else:
        pitch, octv = name[0], int(name[1:])
    midi = 12 * (octv + 1) + NOTE_OFFSETS[pitch]
    return 440.0 * (2.0 ** ((midi - 69) / 12.0))


def pan_gains(pan: float):
    theta = (np.clip(pan, -1.0, 1.0) + 1.0) * 0.25 * np.pi
    return float(np.cos(theta)), float(np.sin(theta))


def add_stereo(bus: np.ndarray, mono: np.ndarray, start_s: float, pan: float = 0.0, gain: float = 1.0):
    i0 = int(round(start_s * SR))
    if i0 >= N:
        return
    i1 = min(N, i0 + len(mono))
    seg = mono[: i1 - i0] * gain
    gL, gR = pan_gains(pan)
    bus[i0:i1, 0] += seg * gL
    bus[i0:i1, 1] += seg * gR


def add_stereo_pair(bus: np.ndarray, sig_lr: np.ndarray, start_s: float, gain: float = 1.0):
    i0 = int(round(start_s * SR))
    if i0 >= N:
        return
    i1 = min(N, i0 + sig_lr.shape[0])
    bus[i0:i1] += sig_lr[: i1 - i0] * gain


def biquad_peak(sr, f0, q, gain_db):
    a = 10.0 ** (gain_db / 40.0)
    w0 = 2.0 * np.pi * f0 / sr
    alpha = np.sin(w0) / (2.0 * q)
    b0 = 1.0 + alpha * a
    b1 = -2.0 * np.cos(w0)
    b2 = 1.0 - alpha * a
    a0 = 1.0 + alpha / a
    a1 = -2.0 * np.cos(w0)
    a2 = 1.0 - alpha / a
    return np.array([b0 / a0, b1 / a0, b2 / a0]), np.array([1.0, a1 / a0, a2 / a0])


def biquad_bp(sr, f0, q):
    w0 = 2.0 * np.pi * f0 / sr
    alpha = np.sin(w0) / (2.0 * q)
    b = np.array([alpha, 0.0, -alpha])
    a = np.array([1.0 + alpha, -2.0 * np.cos(w0), 1.0 - alpha])
    return b / a[0], a / a[0]


def synth_pearl_piano(freq: float, dur: float, vel: float = 0.85, brilliance: float = 1.0, rng=None) -> np.ndarray:
    """
    Pearl-pure concert grand piano calibrated directly to Music 2 ("漂泊的终点"):
    Luminous pure fundamental, warm 2nd harmonic (~0.24), delicate sparkling attack partials
    that decay rapidly so every keystroke shines like liquid starlight (zero organ sustain!).
    """
    if rng is None:
        rng = np.random.default_rng(42)
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float64) / SR
    out = np.zeros(n, dtype=np.float64)

    # Pitch-dependent string inharmonicity (authentic Steinway grand character)
    B = min(0.0006, 0.00012 * ((freq / 261.63) ** 0.72))

    # Bass notes have richer overtones; high treble notes are pearl-pure (matching M2!)
    is_low = freq < 240.0
    if is_low:
        weights = [1.00, 0.62, 0.34, 0.19, 0.11, 0.06, 0.032, 0.016]
    elif freq < 520.0:
        weights = [1.00, 0.36, 0.14, 0.055, 0.022, 0.009]
    else:
        # Calibrated directly to M2 D5/D6 spectrum: ultra-clean, crystalline, luminous!
        weights = [1.00, 0.24 * brilliance, 0.065 * brilliance, 0.022 * brilliance, 0.007 * brilliance]

    # 3 subtle detuned unison strings for living acoustic beat
    detunes = [1.0, 2.0 ** (0.65 / 1200.0), 2.0 ** (-0.55 / 1200.0)]
    u_w = [0.50, 0.26, 0.24]

    base_tau = np.clip(2.6 * ((440.0 / max(freq, 65.0)) ** 0.48), 0.75, 4.4)
    atk = np.minimum(1.0, t / 0.0028)

    for idx, w_k in enumerate(weights):
        k = idx + 1
        fk = k * freq * np.sqrt(1.0 + B * k * k)
        if fk > 16500.0:
            break
        # Fast initial attack drop + warm resonant tail (true acoustic piano envelope!)
        tau_fast = (base_tau * 0.22) / (k ** 1.35)
        tau_slow = base_tau / (k ** 1.55)
        env = 0.68 * np.exp(-t / max(tau_fast, 0.03)) + 0.32 * np.exp(-t / max(tau_slow, 0.08))
        amp = (vel ** (0.85 + 0.18 * idx)) * w_k
        for det, uw in zip(detunes, u_w):
            ph = rng.uniform(0, 2 * np.pi)
            out += (amp * uw) * atk * env * np.sin(2.0 * np.pi * fk * det * t + ph)

    # Soft acoustic felt hammer strike transient (warm wood + delicate ivory click)
    h_n = min(n, int(0.022 * SR))
    noise = rng.standard_normal(h_n)
    sos_felt = signal.butter(2, [min(freq * 1.4, 3800), min(freq * 4.2, 8500)], btype='bandpass', fs=SR, output='sos')
    felt = signal.sosfilt(sos_felt, noise) * np.exp(-np.arange(h_n) / (0.0032 * SR))
    out[:h_n] += felt * 0.095 * (vel ** 1.5)

    rel = min(n, int(0.16 * SR))
    out[-rel:] *= np.linspace(1.0, 0.0, rel)
    return out


def synth_crystal_bell(freq: float, dur: float, vel: float = 0.7, rng=None) -> np.ndarray:
    """Delicate Black Shores crystal-butterfly glass harmonic bell."""
    if rng is None:
        rng = np.random.default_rng(17)
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float64) / SR
    ratios = [1.0, 2.0, 3.002, 4.01]
    amps = [1.0, 0.28, 0.09, 0.04]
    taus = [1.35, 0.68, 0.32, 0.16]
    out = np.zeros(n, dtype=np.float64)
    atk = np.minimum(1.0, t / 0.002)
    for r, a, tau in zip(ratios, amps, taus):
        f = freq * r
        if f > 17500:
            continue
        out += a * vel * atk * np.exp(-t / tau) * np.sin(2.0 * np.pi * f * t + rng.uniform(0, 2 * np.pi))
    rel = min(n, int(0.1 * SR))
    out[-rel:] *= np.linspace(1.0, 0.0, rel)
    return out


def synth_harp_pluck(freq: float, dur: float, vel: float = 0.75, rng=None) -> np.ndarray:
    """Silky concert harp pluck (warm, glassy, zero buzz)."""
    if rng is None:
        rng = np.random.default_rng(23)
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float64) / SR
    out = np.zeros(n, dtype=np.float64)
    atk = np.minimum(1.0, t / 0.0035)
    weights = [1.0, 0.42, 0.16, 0.05, 0.025]
    for i, w in enumerate(weights):
        k = i + 1
        if freq * k > 15000:
            break
        tau = (1.8 / (k ** 1.6)) * ((440.0 / max(freq, 100.0)) ** 0.3)
        out += vel * w * atk * np.exp(-t / tau) * np.sin(2.0 * np.pi * freq * k * t + rng.uniform(0, 2 * np.pi))
    rel = min(n, int(0.1 * SR))
    out[-rel:] *= np.linspace(1.0, 0.0, rel)
    return out


def synth_legato_violin_line(keyframes, total_dur: float, rng=None) -> np.ndarray:
    """
    Expressive Hollywood-style soaring legato violin section!
    Instead of static organ chords, renders a continuous pitch-gliding (portamento)
    sweeping high-string melody with delayed expressive vibrato, real dynamic bow swell,
    and airy bow-silk overtones (6 players spread across stereo stage).

    keyframes: list of (time_s, note_name, amp_level)
    """
    if rng is None:
        rng = np.random.default_rng(77)
    n = int(SR * total_dur)
    t = np.arange(n, dtype=np.float64) / SR

    # Build smooth portamento pitch & dynamic bow-expression curves
    f_curve = np.zeros(n, dtype=np.float64)
    amp_curve = np.zeros(n, dtype=np.float64)

    for i in range(len(keyframes)):
        t_cur, nm_cur, a_cur = keyframes[i]
        hz_cur = note_hz(nm_cur)
        i_start = int(round(t_cur * SR))
        i_end = int(round(keyframes[i + 1][0] * SR)) if i + 1 < len(keyframes) else n
        i_start = np.clip(i_start, 0, n)
        i_end = np.clip(i_end, 0, n)
        if i_end <= i_start:
            continue

        f_curve[i_start:i_end] = hz_cur
        # Smoothly glide from previous note over first 75ms (authentic string portamento!)
        if i > 0:
            hz_prev = note_hz(keyframes[i - 1][1])
            glide_n = min(i_end - i_start, int(0.075 * SR))
            u = np.linspace(0.0, 1.0, glide_n)
            s = 0.5 * (1.0 - np.cos(np.pi * u))
            f_curve[i_start : i_start + glide_n] = hz_prev * ((hz_cur / hz_prev) ** s)

    # Interpolate expressive dynamic swell smoothly
    kt = [kf[0] for kf in keyframes] + [total_dur]
    ka = [kf[2] for kf in keyframes] + [0.0]
    amp_curve = np.interp(t, kt, ka)
    # Smooth envelope with zero-phase Savitzky/moving-average feel via LPF at 5 Hz
    sos_env = signal.butter(2, 6.0, btype='lowpass', fs=SR, output='sos')
    amp_curve = np.maximum(0.0, signal.sosfiltfilt(sos_env, amp_curve))

    lr = np.zeros((n, 2), dtype=np.float64)
    n_players = 6
    # Pure silky violin harmonic profile (warm fundamental + smooth 2nd/3rd/4th, NO harsh buzz!)
    harm_w = [1.0, 0.44, 0.20, 0.085, 0.032, 0.012]

    for p in range(n_players):
        pan = np.linspace(-0.68, 0.68, n_players)[p] + rng.uniform(-0.07, 0.07)
        gL, gR = pan_gains(pan)
        det = 2.0 ** (rng.uniform(-7.0, 7.0) / 1200.0)
        vib_r = rng.uniform(5.0, 5.8)
        vib_ph = rng.uniform(0, 2 * np.pi)
        # Expressive vibrato blooms dynamically with loudness!
        vib = (0.003 + 0.0055 * amp_curve) * np.sin(2.0 * np.pi * vib_r * t + vib_ph)
        inst_f = f_curve * det * (1.0 + vib)
        ph = 2.0 * np.pi * np.cumsum(inst_f) / SR

        v = np.zeros(n, dtype=np.float64)
        for idx, hw in enumerate(harm_w):
            k = idx + 1
            # Independent random starting phase per harmonic kills electric-organ phase locking!
            h_ph = rng.uniform(0, 2 * np.pi)
            # Slow organic bow timbre modulation per harmonic
            mod = 0.86 + 0.14 * np.sin(2.0 * np.pi * rng.uniform(0.6, 1.4) * t + rng.uniform(0, 2 * np.pi))
            v += hw * mod * np.sin(k * ph + h_ph)

        # Delicate silky bow air (narrow-band 2.2-6.5 kHz)
        sos_bow = signal.butter(2, [2200.0, 6800.0], btype='bandpass', fs=SR, output='sos')
        bow_air = signal.sosfilt(sos_bow, rng.standard_normal(n)) * 0.055 * (amp_curve ** 0.7)

        voice = (v + bow_air) * amp_curve
        lr[:, 0] += voice * gL
        lr[:, 1] += voice * gR

    lr /= np.sqrt(n_players)
    # Silky violin body resonance & warm treble air
    sos_lp = signal.butter(2, 6800.0, btype='lowpass', fs=SR, output='sos')
    b_silk, a_silk = biquad_peak(SR, 3200.0, 1.2, 2.5)
    b_scoop, a_scoop = biquad_peak(SR, 750.0, 1.0, -3.0)
    for ch in range(2):
        x = signal.sosfilt(sos_lp, lr[:, ch])
        x = signal.lfilter(b_scoop, a_scoop, x)
        x = signal.lfilter(b_silk, a_silk, x)
        lr[:, ch] = x * 0.26
    return lr


def synth_warm_cello_swell(freq: float, dur: float, attack: float = 0.45, release: float = 0.9, vel: float = 0.75, rng=None) -> np.ndarray:
    """Velvety, deep, warm orchestral cello/bass pad (LPF 950 Hz -> rich foundation, zero mud!)."""
    if rng is None:
        rng = np.random.default_rng(88)
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float64) / SR
    lr = np.zeros((n, 2), dtype=np.float64)

    env = np.ones(n, dtype=np.float64)
    a_n = max(1, int(attack * SR))
    r_n = max(1, int(release * SR))
    if a_n < n:
        env[:a_n] = (0.5 * (1.0 - np.cos(np.pi * np.linspace(0, 1, a_n)))) ** 1.3
    if r_n < n:
        env[-r_n:] *= 0.5 * (1.0 + np.cos(np.pi * np.linspace(0, 1, r_n)))

    harm_w = [1.0, 0.52, 0.26, 0.12, 0.05]
    for p in range(5):
        pan = np.linspace(-0.48, 0.48, 5)[p]
        gL, gR = pan_gains(pan)
        det = 2.0 ** (rng.uniform(-6.0, 6.0) / 1200.0)
        vib = 0.0025 * np.sin(2.0 * np.pi * rng.uniform(4.4, 5.2) * t + rng.uniform(0, 2 * np.pi))
        ph = 2.0 * np.pi * np.cumsum(freq * det * (1.0 + vib)) / SR
        v = np.zeros(n, dtype=np.float64)
        for idx, hw in enumerate(harm_w):
            v += hw * np.sin((idx + 1) * ph + rng.uniform(0, 2 * np.pi))
        lr[:, 0] += v * gL
        lr[:, 1] += v * gR

    sos = signal.butter(2, 1100.0, btype='lowpass', fs=SR, output='sos')
    for ch in range(2):
        lr[:, ch] = signal.sosfilt(sos, lr[:, ch]) * env * vel * 0.24
    return lr


def synth_angelic_choir_bloom(freq: float, dur: float, attack: float = 0.45, release: float = 1.25, vel: float = 0.72, rng=None) -> np.ndarray:
    """Whisper-soft, ethereal angelic 'Oo/Ah' vocal halo (pure silky harmonics, zero nasal organ!)."""
    if rng is None:
        rng = np.random.default_rng(309)
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float64) / SR
    lr = np.zeros((n, 2), dtype=np.float64)

    env = np.ones(n, dtype=np.float64)
    a_n = max(1, int(attack * SR))
    r_n = max(1, int(release * SR))
    if a_n < n:
        env[:a_n] = (0.5 * (1.0 - np.cos(np.pi * np.linspace(0, 1, a_n)))) ** 1.4
    if r_n < n:
        env[-r_n:] *= 0.5 * (1.0 + np.cos(np.pi * np.linspace(0, 1, r_n)))

    # Pure ethereal vocal partials (smooth & breathy like Music 1 soprano!)
    harm_w = [1.0, 0.34, 0.14, 0.045]
    for s in range(6):
        pan = np.linspace(-0.78, 0.78, 6)[s]
        gL, gR = pan_gains(pan)
        det = 2.0 ** (rng.uniform(-7.5, 7.5) / 1200.0)
        vib = 0.0058 * np.clip((t - 0.12) / 0.35, 0.0, 1.0) * np.sin(2.0 * np.pi * rng.uniform(5.1, 5.9) * t + rng.uniform(0, 2 * np.pi))
        ph = 2.0 * np.pi * np.cumsum(freq * det * (1.0 + vib)) / SR
        v = np.zeros(n, dtype=np.float64)
        for idx, hw in enumerate(harm_w):
            v += hw * np.sin((idx + 1) * ph + rng.uniform(0, 2 * np.pi))
        # Angelic breath halo
        sos_br = signal.butter(2, [1400.0, 5200.0], btype='bandpass', fs=SR, output='sos')
        breath = signal.sosfilt(sos_br, rng.standard_normal(n)) * 0.075
        lr[:, 0] += (v + breath) * gL
        lr[:, 1] += (v + breath) * gR

    # Gentle warm soprano formant sheen
    b1, a1 = biquad_peak(SR, 680.0, 1.8, 3.2)
    b2, a2 = biquad_peak(SR, 2750.0, 2.2, 4.0)
    sos_lp = signal.butter(2, 5400.0, btype='lowpass', fs=SR, output='sos')
    for ch in range(2):
        x = signal.sosfilt(sos_lp, lr[:, ch])
        x = signal.lfilter(b1, a1, x)
        x = signal.lfilter(b2, a2, x)
        lr[:, ch] = x * env * vel * 0.18
    return lr


def synth_cinematic_impact(dur: float = 2.4, sub_hz: float = 36.71, punch: float = 1.0, with_cymbal: bool = True, rng=None) -> np.ndarray:
    """Clean IMAX-style orchestral bass drum + D1 resonant sub bloom + silky suspended cymbal wash."""
    if rng is None:
        rng = np.random.default_rng(412)
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float64) / SR
    lr = np.zeros((n, 2), dtype=np.float64)

    # Tight musical sub-drop locked to key root (D1=36.71Hz, D2=73.42Hz)
    f_inst = sub_hz + 68.0 * np.exp(-t / 0.055)
    ph = 2.0 * np.pi * np.cumsum(f_inst) / SR
    sub = np.sin(ph) * np.minimum(1.0, t / 0.008) * np.exp(-t / 0.85)
    sub2 = 0.42 * np.sin(2.0 * np.pi * (sub_hz * 2.0) * t) * np.minimum(1.0, t / 0.014) * np.exp(-t / 1.25)

    # Soft wool mallet concert bass drum thump (48-165 Hz)
    sos_b = signal.butter(2, [45.0, 165.0], btype='bandpass', fs=SR, output='sos')
    body = signal.sosfilt(sos_b, rng.standard_normal(n)) * np.exp(-t / 0.13) * 0.72

    mono_low = (sub * 0.90 + sub2 * 0.42 + body) * punch
    lr[:, 0] = mono_low
    lr[:, 1] = mono_low

    if with_cymbal:
        # Silky shimmering orchestral cymbal wash (4.2-13 kHz)
        sos_c = signal.butter(2, [4200.0, 13000.0], btype='bandpass', fs=SR, output='sos')
        cL = signal.sosfilt(sos_c, rng.standard_normal(n))
        cR = signal.sosfilt(sos_c, rng.standard_normal(n))
        c_env = np.minimum(1.0, t / 0.032) * np.exp(-t / 1.05) * 0.15 * punch
        lr[:, 0] += cL * c_env
        lr[:, 1] += cR * c_env
    return lr


def synth_starlight_riser(dur: float = 1.25, gain: float = 0.32, rng=None) -> np.ndarray:
    """Airy reverse-cymbal + rising starlight shimmer swell."""
    if rng is None:
        rng = np.random.default_rng(515)
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float64) / SR
    u = t / dur
    rawL, rawR = rng.standard_normal(n), rng.standard_normal(n)
    sos_mid = signal.butter(2, [450.0, 2800.0], btype='bandpass', fs=SR, output='sos')
    sos_hi = signal.butter(2, [2400.0, 11500.0], btype='bandpass', fs=SR, output='sos')
    wL = (1.0 - u) * signal.sosfilt(sos_mid, rawL) * 0.6 + (u ** 1.3) * signal.sosfilt(sos_hi, rawL)
    wR = (1.0 - u) * signal.sosfilt(sos_mid, rawR) * 0.6 + (u ** 1.3) * signal.sosfilt(sos_hi, rawR)
    env = (u ** 2.6) * np.minimum(1.0, (dur - t) / 0.025)
    return np.stack([wL * env, wR * env], axis=1) * gain


def build_cathedral_ir(ir_dur: float = 3.0, rng=None) -> np.ndarray:
    """Lush concert-hall / Black Shores ocean-cathedral stereo impulse response."""
    if rng is None:
        rng = np.random.default_rng(999)
    n = int(SR * ir_dur)
    t = np.arange(n, dtype=np.float64) / SR
    ir = np.zeros((n, 2), dtype=np.float64)

    early = [(0.019, 0.30, -0.55), (0.032, 0.24, 0.58), (0.048, 0.19, -0.35), (0.067, 0.14, 0.42)]
    for dt_s, amp, pan in early:
        gL, gR = pan_gains(pan)
        ir[int(dt_s * SR), 0] += amp * gL
        ir[int(dt_s * SR), 1] += amp * gR

    for ch in range(2):
        noise = rng.standard_normal(n)
        sos_low = signal.butter(2, 1600.0, btype='lowpass', fs=SR, output='sos')
        sos_hi = signal.butter(2, [1600.0, 9000.0], btype='bandpass', fs=SR, output='sos')
        low_t = signal.sosfilt(sos_low, noise) * np.exp(-t / 1.05)
        hi_t = signal.sosfilt(sos_hi, noise) * np.exp(-t / 0.48)
        fade_in = np.minimum(1.0, t / 0.05)
        ir[:, ch] += (low_t * 0.72 + hi_t * 0.48) * fade_in * 0.18

    rms = np.sqrt(np.mean(ir ** 2))
    ir /= max(rms * 26.0, 1e-6)
    return ir


def apply_reverb(sig: np.ndarray, ir: np.ndarray, wet: float = 0.42, shimmer: float = 0.0) -> np.ndarray:
    n = sig.shape[0]
    rev = np.zeros_like(sig)
    for ch in range(2):
        rev[:, ch] = signal.fftconvolve(sig[:, ch], ir[:, ch], mode='full')[:n]

    if shimmer > 0.0:
        sos_sh = signal.butter(2, [420.0, 4400.0], btype='bandpass', fs=SR, output='sos')
        sh_out = np.zeros_like(sig)
        hop = int(0.045 * SR)
        win_len = hop * 2
        win = np.hanning(win_len)
        for ch in range(2):
            x = signal.sosfilt(sos_sh, rev[:, ch])
            y = np.zeros(n, dtype=np.float64)
            for pos in range(0, n - win_len, hop):
                seg = x[pos : min(n, pos + win_len * 2)][::2]
                if len(seg) < win_len:
                    seg = np.pad(seg, (0, win_len - len(seg)))
                y[pos : pos + win_len] += seg[:win_len] * win
            sh_out[:, ch] = signal.fftconvolve(y, ir[:, 1 - ch], mode='full')[:n]
        rev += sh_out * shimmer

    return sig * (1.0 - wet * 0.22) + rev * wet


def compose():
    rng = np.random.default_rng(20261206)

    bus_piano = np.zeros((N, 2), dtype=np.float64)
    bus_violin = np.zeros((N, 2), dtype=np.float64)
    bus_cello = np.zeros((N, 2), dtype=np.float64)
    bus_choir = np.zeros((N, 2), dtype=np.float64)
    bus_perc = np.zeros((N, 2), dtype=np.float64)

    # =========================================================================
    # 1. PEARL-PURE CONCERT GRAND PIANO (Exact M2 Motif -> Soaring Climb!)
    #    Phase 1 (0.04s - 0.94s) uses expressive human micro-rubato for emotional lift!
    # =========================================================================
    melody = [
        # --- Phase 1: Pure Music 2 Opening Call (D5 -> E5 -> F#5 -> A5 -> D6) ---
        (0.04, 'D5',  2.0, 0.84, -0.24, 0.22, False),
        (0.24, 'E5',  1.9, 0.86, -0.10, 0.24, False),
        (0.44, 'F#5', 2.0, 0.91,  0.04, 0.28, False),
        (0.68, 'A5',  2.1, 0.96,  0.16, 0.34, False),
        # Starlight Burst Ignition #1!
        (0.94, 'D6',  2.4, 1.00,  0.22, 0.44, True),

        # --- Phase 2: Soaring Upward Lift ("高昂"升华变奏, 1.30s - 1.98s) ---
        (1.30, 'C#6', 1.4, 0.88,  0.06, 0.26, False),
        (1.50, 'D6',  1.6, 0.94,  0.14, 0.34, True),
        (1.72, 'E6',  1.8, 0.98,  0.22, 0.40, True),
        (1.96, 'F#6', 2.2, 1.00,  0.26, 0.46, True),

        # --- Phase 3: GRAND TRIUMPHANT APEX (2.22s -> ANTIGRAVITY绽放!) ---
        (2.22, 'A6',  2.6, 0.84,  0.18, 0.44, True),
        (2.22, 'D6',  2.8, 1.00, -0.18, 0.38, True),
        (2.23, 'F#5', 2.7, 0.94,  0.00, 0.22, True),

        # --- Phase 4: Delicate Crystalline Butterfly Echo (3.44s - 4.88s) ---
        (3.44, 'F#6', 1.5, 0.52,  0.34, 0.32, False),
        (3.70, 'E6',  1.3, 0.46, -0.28, 0.30, False),
        (3.98, 'D6',  1.1, 0.44,  0.06, 0.36, False),
    ]

    for t0, nm, d, vel, pan, bell_g, oct_dbl in melody:
        hz = note_hz(nm)
        p = synth_pearl_piano(hz, d, vel=vel, brilliance=1.15, rng=rng)
        add_stereo(bus_piano, p, t0, pan=pan, gain=0.64)
        if oct_dbl:
            p_lo = synth_pearl_piano(hz * 0.5, d, vel=vel * 0.80, brilliance=1.0, rng=rng)
            add_stereo(bus_piano, p_lo, t0, pan=-pan * 0.45, gain=0.38)
        if bell_g > 0:
            c = synth_crystal_bell(hz, min(d, 1.9), vel=vel * 0.85, rng=rng)
            add_stereo(bus_piano, c, t0 + 0.003, pan=pan * 1.15, gain=bell_g * 0.24)

    # Grand Piano Left-Hand Arpeggiated Power Anchors (clean, percussive, zero mud!)
    lh_chords = [
        (0.04, [('D3', -0.45, 0.55), ('A3', -0.25, 0.48)], 1.3),
        (0.94, [('G2', -0.50, 0.80), ('D3', -0.32, 0.72), ('B3', -0.15, 0.64), ('F#4', 0.05, 0.58)], 1.5),
        (1.70, [('A2', -0.50, 0.86), ('E3', -0.30, 0.78), ('C#4', -0.10, 0.70), ('E4', 0.10, 0.65)], 1.2),
        (2.22, [('D2', -0.45, 1.00), ('A2', -0.28, 0.92), ('D3', -0.12, 0.88), ('A3', 0.08, 0.78), ('E4', 0.22, 0.68)], 2.8),
    ]
    for t0, notes, d in lh_chords:
        for i, (nm, pan, vel) in enumerate(notes):
            pn = synth_pearl_piano(note_hz(nm), d, vel=vel, brilliance=0.92, rng=rng)
            add_stereo(bus_piano, pn, t0 + i * 0.016, pan=pan, gain=0.32)

    # =========================================================================
    # 2. SPARKLING CONCERT HARP GLISSANDOS & BUTTERFLY STARLIGHT BELLS
    # =========================================================================
    gliss1 = ['D4', 'E4', 'F#4', 'A4', 'B4', 'D5', 'E5', 'F#5', 'A5', 'B5', 'D6']
    for i, nm in enumerate(gliss1):
        t_g = 0.40 + i * (0.48 / len(gliss1))
        pan = -0.78 + 1.56 * (i / (len(gliss1) - 1))
        add_stereo(bus_piano, synth_harp_pluck(note_hz(nm), 1.6, vel=0.55 + 0.38 * (i / len(gliss1)), rng=rng), t_g, pan=pan, gain=0.28)

    gliss2 = ['A3', 'B3', 'C#4', 'E4', 'F#4', 'A4', 'B4', 'C#5', 'E5', 'F#5', 'A5', 'B5', 'D6', 'E6', 'F#6', 'A6']
    for i, nm in enumerate(gliss2):
        t_g = 1.64 + i * (0.56 / len(gliss2))
        pan = -0.84 + 1.68 * (i / (len(gliss2) - 1))
        add_stereo(bus_piano, synth_harp_pluck(note_hz(nm), 1.9, vel=0.62 + 0.38 * (i / len(gliss2)), rng=rng), t_g, pan=pan, gain=0.32)

    # Twinkling crystal butterfly cascade right after apex (2.48s - 3.30s)
    twinkle = ['D6', 'E6', 'F#6', 'A6', 'D7', 'A6', 'F#6']
    for i, nm in enumerate(twinkle):
        pan = -0.70 + 1.40 * ((i % 4) / 3.0)
        add_stereo(bus_piano, synth_crystal_bell(note_hz(nm), 1.4, vel=0.60 - i * 0.05, rng=rng), 2.48 + i * 0.11, pan=pan, gain=0.18)

    # =========================================================================
    # 3. SOARING LEGATO PORTAMENTO VIOLIN SECTION (THE HEART OF "高昂"!)
    #    Glides smoothly upward in octaves above the sparkling piano & harp!
    # =========================================================================
    # High Violin I: silent during intimate opening, swells in at 0.90s and SOARS to F#6/A6!
    v1_frames = [
        (0.00, 'D5',  0.00),
        (0.82, 'D5',  0.00),
        (0.96, 'D6',  0.48),
        (1.30, 'C#6', 0.56),
        (1.50, 'D6',  0.72),
        (1.72, 'E6',  0.88),
        (1.96, 'F#6', 0.98),
        (2.22, 'A6',  0.88),
        (2.98, 'A6',  0.66),
        (3.48, 'F#6', 0.38),
        (4.15, 'F#6', 0.10),
        (4.85, 'F#6', 0.00),
    ]
    # Violin II Harmony Counter-line (warm radiant 3rds/6ths + lush octave anchor!)
    v2_frames = [
        (0.00, 'A4',  0.00),
        (0.86, 'A4',  0.00),
        (1.00, 'F#5', 0.46),
        (1.50, 'A5',  0.62),
        (1.72, 'B5',  0.80),
        (1.96, 'C#6', 0.94),
        (2.22, 'D6',  1.05),
        (3.05, 'D6',  0.78),
        (3.70, 'D6',  0.30),
        (4.78, 'D6',  0.00),
    ]
    add_stereo_pair(bus_violin, synth_legato_violin_line(v1_frames, DUR, rng=rng), 0.0, gain=0.84)
    add_stereo_pair(bus_violin, synth_legato_violin_line(v2_frames, DUR, rng=rng), 0.0, gain=0.82)

    # =========================================================================
    # 4. VELVETY DEEP CELLO & CONTRABASS FOUNDATION (Rich majestic cinema power!)
    # =========================================================================
    add_stereo_pair(bus_cello, synth_warm_cello_swell(note_hz('D2'), 1.05, attack=0.45, release=0.35, vel=0.38, rng=rng), 0.05, gain=0.80)
    add_stereo_pair(bus_cello, synth_warm_cello_swell(note_hz('G2'), 1.05, attack=0.22, release=0.35, vel=0.80, rng=rng), 0.90, gain=1.05)
    add_stereo_pair(bus_cello, synth_warm_cello_swell(note_hz('D3'), 1.05, attack=0.24, release=0.35, vel=0.62, rng=rng), 0.90, gain=0.82)
    add_stereo_pair(bus_cello, synth_warm_cello_swell(note_hz('A2'), 0.88, attack=0.18, release=0.28, vel=0.92, rng=rng), 1.64, gain=1.12)
    add_stereo_pair(bus_cello, synth_warm_cello_swell(note_hz('E3'), 0.88, attack=0.20, release=0.28, vel=0.74, rng=rng), 1.64, gain=0.88)
    # Grand Dmaj9 rich velvety bass foundation (2.20s)
    add_stereo_pair(bus_cello, synth_warm_cello_swell(note_hz('D2'), 2.65, attack=0.16, release=1.45, vel=1.00, rng=rng), 2.20, gain=1.42)
    add_stereo_pair(bus_cello, synth_warm_cello_swell(note_hz('A2'), 2.60, attack=0.20, release=1.40, vel=0.88, rng=rng), 2.21, gain=1.08)
    add_stereo_pair(bus_cello, synth_warm_cello_swell(note_hz('D3'), 2.50, attack=0.24, release=1.35, vel=0.72, rng=rng), 2.22, gain=0.84)
    add_stereo_pair(bus_cello, synth_warm_cello_swell(note_hz('F#3'), 2.45, attack=0.28, release=1.30, vel=0.58, rng=rng), 2.22, gain=0.64)

    # =========================================================================
    # 5. ETHEREAL ANGELIC CHOIR HALO (Only enters on Climax — pure goosebumps!)
    # =========================================================================
    for nm, g in [('A5', 0.56), ('F#5', 0.56), ('D5', 0.52)]:
        add_stereo_pair(bus_choir, synth_angelic_choir_bloom(note_hz(nm), 2.50, attack=0.38, release=1.40, vel=0.88, rng=rng), 2.14, gain=g)

    # =========================================================================
    # 6. CINEMATIC RISERS, TIMPANI ROLL, WARM BASS DRUM & SILKY CYMBAL WASH
    # =========================================================================
    add_stereo_pair(bus_perc, synth_starlight_riser(0.80, gain=0.24, rng=rng), 0.14)
    add_stereo_pair(bus_perc, synth_cinematic_impact(1.35, sub_hz=49.00, punch=0.50, with_cymbal=False, rng=rng), 0.94)

    # Rising heroic orchestral timpani roll (A2=110Hz -> crescendo into 2.22s!)
    for idx in range(7):
        t_r = 1.66 + idx * 0.078
        vel_r = 0.14 + 0.34 * ((idx / 6.0) ** 1.5)
        add_stereo_pair(bus_perc, synth_cinematic_impact(0.45, sub_hz=55.0, punch=vel_r, with_cymbal=False, rng=rng), t_r)

    add_stereo_pair(bus_perc, synth_starlight_riser(1.16, gain=0.44, rng=rng), 1.08)
    add_stereo_pair(bus_perc, synth_cinematic_impact(2.65, sub_hz=36.71, punch=1.18, with_cymbal=True, rng=rng), 2.22)

    # =========================================================================
    # 7. STUDIO CATHEDRAL + BLACK SHORES OCTAVE-SHIMMER REVERB
    # =========================================================================
    ir = build_cathedral_ir(3.0, rng=rng)

    piano_wet = apply_reverb(bus_piano, ir, wet=0.42, shimmer=0.24)
    violin_wet = apply_reverb(bus_violin, ir, wet=0.48, shimmer=0.14)
    cello_wet = apply_reverb(bus_cello, ir, wet=0.28, shimmer=0.0)
    choir_wet = apply_reverb(bus_choir, ir, wet=0.58, shimmer=0.30)
    perc_wet = apply_reverb(bus_perc, ir, wet=0.24, shimmer=0.0)

    mix = piano_wet * 1.18 + violin_wet * 0.92 + cello_wet * 0.95 + choir_wet * 0.72 + perc_wet * 0.90

    # =========================================================================
    # 8. MASTERING (Clean 5.00s, Wide Cinema Air, Tight Mono Sub, -14 LUFS)
    # =========================================================================
    N_FINAL = SR * 5
    mix = mix[:N_FINAL]

    sos_hp = signal.butter(2, 28.0, btype='highpass', fs=SR, output='sos')
    for ch in range(2):
        mix[:, ch] = signal.sosfilt(sos_hp, mix[:, ch])

    # Mastering EQ: slight clean scoop at 550Hz (removes any boxiness), silky air at 6.5kHz
    b_cut, a_cut = biquad_peak(SR, 550.0, 0.9, -2.2)
    b_air, a_air = biquad_peak(SR, 6500.0, 0.75, 2.8)
    for ch in range(2):
        mix[:, ch] = signal.lfilter(b_cut, a_cut, mix[:, ch])
        mix[:, ch] = signal.lfilter(b_air, a_air, mix[:, ch])

    # Mid-side widening (+20% side width above 180 Hz, keep sub dead-center)
    sos_lo = signal.butter(2, 160.0, btype='lowpass', fs=SR, output='sos')
    lo_mono = 0.5 * (signal.sosfilt(sos_lo, mix[:, 0]) + signal.sosfilt(sos_lo, mix[:, 1]))
    hi_L = mix[:, 0] - signal.sosfilt(sos_lo, mix[:, 0])
    hi_R = mix[:, 1] - signal.sosfilt(sos_lo, mix[:, 1])
    mid = 0.5 * (hi_L + hi_R)
    side = 0.5 * (hi_L - hi_R) * 1.22
    mix[:, 0] = lo_mono + mid + side
    mix[:, 1] = lo_mono + mid - side

    # Clean 12ms fade-in + graceful 0.85s starlight tail fade-out
    fi = int(0.012 * SR)
    mix[:fi] *= np.linspace(0.0, 1.0, fi)[:, None]
    fo = int(0.85 * SR)
    mix[-fo:] *= (0.5 * (1.0 + np.cos(np.pi * np.linspace(0.0, 1.0, fo))))[:, None]

    peak = np.max(np.abs(mix))
    mix = mix / max(peak, 1e-6) * 0.92
    mix = np.tanh(mix * 1.12) / np.tanh(1.12) * 0.91

    raw_wav = os.path.join(OUT_DIR, '_boot_raw.wav')
    final_wav = os.path.join(OUT_DIR, 'shorekeeper_boot_soaring.wav')
    final_mp3 = os.path.join(OUT_DIR, 'shorekeeper_boot_soaring.mp3')

    sf.write(raw_wav, mix.astype(np.float32), SR, subtype='PCM_24')
    subprocess.run([
        'ffmpeg', '-y', '-hide_banner', '-loglevel', 'error',
        '-i', raw_wav,
        '-af', 'loudnorm=I=-14:TP=-1.0:LRA=10:linear=true',
        '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', final_wav,
    ], check=True)
    subprocess.run([
        'ffmpeg', '-y', '-hide_banner', '-loglevel', 'error',
        '-i', final_wav,
        '-c:a', 'libmp3lame', '-b:a', '192k', final_mp3,
    ], check=True)
    os.remove(raw_wav)

    print(f'Rendered v2 soaring boot sound:\n  WAV: {final_wav}\n  MP3: {final_mp3}')


if __name__ == '__main__':
    compose()
