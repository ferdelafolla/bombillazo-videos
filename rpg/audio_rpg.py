"""Banda sonora chiptune para Chispazo Pixel RPG (todo síntesis original, sin muestras):
- música: pulso 12,5/25/50 %, triángulo de 4 bits, ruido LFSR; la "fidelidad" sigue a la época del vídeo
  (1720 = 4 tonos → mono, volumen a pasos y 11 kHz; 2000 = 8-bit mono; hoy = 16-bit estéreo con eco);
- efectos: cada transición tiene SU sonido (pasos, barrido de bits, remolino, puerta, iris, miniatura…),
  más cursor, seleccionar, fanfarria, golpes, dibujo, destellos y guardado;
- voz encima y música con ducking (~-8 dB bajo la voz).
Uso: python3 audio_rpg.py page/data/<ID>.json <render>.ev.json <carpeta_voces> salida.wav
"""
import json, os, subprocess, sys, wave
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.ndimage import uniform_filter1d

SR = 48000
rng = np.random.default_rng(5)

def lp(x, f): return sosfilt(butter(2, f, 'low', fs=SR, output='sos'), x)
def hp(x, f): return sosfilt(butter(2, f, 'high', fs=SR, output='sos'), x)
def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def mi(n): return NOTE[n[0]] + (1 if '#' in n else 0) + 12 * (int(n[-1]) + 1)

def pulse(f, d, duty=.25, vol=1.):
    n = int(d * SR); t = np.arange(n) / SR
    x = np.where((t * f) % 1 < duty, 1., -1.)
    env = np.minimum(1, t / .004) * np.exp(-t * 2.2) * .85 + .15 * np.minimum(1, t / .004)
    env[-min(n, 240):] *= np.linspace(1, 0, min(n, 240))
    return x * env * vol
def tri(f, d, vol=1.):
    n = int(d * SR); t = np.arange(n) / SR
    x = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
    x = np.round(x * 7.5) / 7.5   # 4 bits
    env = np.ones(n); env[-min(n, 240):] = np.linspace(1, 0, min(n, 240))
    return x * env * vol
_lfsr = None
def noise(d, short=False):
    global _lfsr
    n = int(d * SR)
    if _lfsr is None:
        r = 1; bits = []
        for _ in range(32767): b = ((r >> 0) ^ (r >> (6 if short else 1))) & 1; r = (r >> 1) | (b << 14); bits.append(r & 1)
        _lfsr = np.array(bits, float) * 2 - 1
    idx = (np.arange(n) * 0.35).astype(int) % len(_lfsr)
    return _lfsr[idx]
def add(buf, x, t, g=1.):
    s = int(t * SR)
    if s >= len(buf) or s + len(x) <= 0: return
    if s < 0: x = x[-s:]; s = 0
    e = min(len(buf), s + len(x)); buf[s:e] += x[:e - s] * g

# ——————————————— música ———————————————
BPM = 88; BEAT = 60 / BPM; BAR = BEAT * 4
PROG = [('C', ['C4', 'E4', 'G4']), ('A', ['A3', 'C4', 'E4']), ('F', ['F3', 'A3', 'C4']), ('G', ['G3', 'B3', 'D4'])]
# motivo original (8 corcheas por compás, -1 = silencio)
MOTIF = [['E5', 'G5', 'C6', -1, 'B5', 'G5', 'A5', -1], ['A5', -1, 'G5', 'E5', 'C5', -1, 'E5', -1],
         ['F5', 'A5', 'C6', -1, 'A5', -1, 'G5', 'F5'], ['G5', -1, 'B5', 'D6', 'B5', -1, 'G5', -1]]
def musica(dur):
    n = int(dur * SR) + SR
    lead = np.zeros(n); harm = np.zeros(n); bass = np.zeros(n); drum = np.zeros(n)
    t = 0.; b = 0
    while t < dur + BAR:
        root, ch = PROG[b % 4]; mot = MOTIF[b % 4]
        var = (b // 8) % 3
        for i, m in enumerate(mot):
            if m == -1 or (var == 1 and i % 2): continue
            add(lead, pulse(hz(mi(m) - (12 if var == 2 else 0)), BEAT * .45, .125 if var else .25, .5), t + i * BEAT / 2)
        for i in range(8):   # arpegio de acompañamiento
            add(harm, pulse(hz(mi(ch[i % 3]) + 12), BEAT * .22, .5, .22), t + i * BEAT / 2)
        for i in range(4):
            add(bass, tri(hz(mi(root + '2') if i % 2 == 0 else mi(root + '2') + 7), BEAT * .9, .55), t + i * BEAT)
        for i in range(8):
            if i % 4 == 0: k = lp(noise(.12), 900) * np.exp(-np.arange(int(.12 * SR)) / SR * 30) * .9
            elif i % 4 == 2: k = hp(noise(.1, True), 1500) * np.exp(-np.arange(int(.1 * SR)) / SR * 35) * .5
            else: k = hp(noise(.04), 6000) * np.exp(-np.arange(int(.04 * SR)) / SR * 80) * .25
            add(drum, k, t + i * BEAT / 2)
        t += BAR; b += 1
    return lead[:n], harm[:n], bass[:n], drum[:n]

def eco(x, taps=((.19, .4), (.37, .25)), fb=.35):
    y = x.copy()
    for d, g in taps:
        s = int(d * SR); z = np.zeros_like(x); z[s:] = x[:-s] * g; y += lp(z, 3500)
    s = int(.45 * SR); w = y.copy()
    for k in range(1, 4): z = np.zeros_like(y); z[s * k:] = y[:-s * k] * fb ** k; w += lp(z, 2500)
    return w

# ——————————————— efectos ———————————————
def sweep(f0, f1, d, duty=.5, vol=.5, steps=None):
    n = int(d * SR); t = np.arange(n) / SR
    f = f0 * (f1 / f0) ** (t / d)
    if steps: f = np.round(f / steps) * steps
    ph = np.cumsum(f) / SR
    return np.where(ph % 1 < duty, 1., -1.) * np.exp(-t * 2) * vol * np.minimum(1, t / .003)
def arp(notes, step, d, duty=.25, vol=.45):
    out = np.zeros(int((len(notes) * step + d) * SR))
    for i, m in enumerate(notes): add(out, pulse(hz(m), d, duty, vol), i * step)
    return out
def nburst(d, f=3000, vol=.5, dec=20):
    x = noise(d); x = lp(x, f) if f < 20000 else x
    return x * np.exp(-np.arange(len(x)) / SR * dec) * vol
SFX = {
    'cursor': lambda: pulse(1760, .035, .5, .35),
    'open': lambda: arp([72, 76, 79], .03, .05, .25, .3),
    'select': lambda: arp([84, 91], .05, .08, .5, .4),
    'fanfare': lambda: arp([72, 76, 79, 84, 79, 84, 88], .08, .14, .25, .4),
    'sparkle': lambda: arp([96, 100, 103, 108, 103], .04, .06, .125, .22),
    'draw': lambda: nburst(.5, 5000, .12, 2) * (1 + np.sin(np.arange(int(.5 * SR)) / SR * 70)),
    'battle': lambda: np.concatenate([arp([60, 63, 66, 69, 72, 75], .03, .05, .5, .35)]),
    'hit': lambda: nburst(.2, 2500, .6, 18) + sweep(300, 60, .2, .5, .35),
    'save': lambda: np.concatenate([np.concatenate([pulse(2093, .02, .5, .25), np.zeros(int(.05 * SR))]) for _ in range(8)] + [arp([84, 88, 91, 96], .06, .2, .25, .35)]),
    'step': lambda: lp(noise(.05), 1500) * np.exp(-np.arange(int(.05 * SR)) / SR * 60) * .35,
    # transiciones: cada una suena distinta
    'tr_walk': lambda: arp([67, 72], .12, .05, .5, .18),
    'tr_mosaic': lambda: sweep(1600, 200, .55, .5, .3, steps=80),
    'tr_slide': lambda: lp(noise(.45), 2500) * np.sin(np.linspace(0, np.pi, int(.45 * SR))) * .35,
    'tr_iris': lambda: sweep(220, 1400, .5, .25, .3),
    'tr_thumb': lambda: arp([79, 84, 88], .05, .1, .125, .3),
    'tr_door': lambda: np.concatenate([lp(noise(.3), 300) * .5, sweep(110, 50, .25, .5, .6)]),
    'tr_swirl': lambda: arp(list(range(60, 96, 3)), .025, .05, .5, .35) + np.pad(nburst(.3, 8000, .3, 6), (int(.3 * SR), 0))[:int((12 * .025 + .05) * SR)],
    'tr_whip': lambda: hp(noise(.3), 2000) * np.sin(np.linspace(0, np.pi, int(.3 * SR))) ** 2 * .5,
    'rise': lambda: sweep(300, 1200, .4, .25, .28, steps=16),
    'letters': lambda e=None: np.concatenate([np.concatenate([pulse(hz(84 + (i % 3) * 2), .02, .5, .22), np.zeros(int(.01 * SR))]) for i in range((e or {}).get('n', 8))]),
    'slots': lambda e=None: np.concatenate([np.concatenate([pulse(hz(88 + (i % 2) * 5), .015, .5, .2), np.zeros(int(.03 * SR))]) for i in range(max(3, int((e or {}).get('d', .5) / .045)))]),
    'whoosh': lambda: lp(noise(.25), 3500) * np.sin(np.linspace(0, np.pi, int(.25 * SR))) ** 2 * .4,
    'flash': lambda: np.concatenate([nburst(.08, 7000, .4, 40), arp([91, 96], .04, .06, .5, .2)]),
    'tr_zoomin': lambda: sweep(200, 2400, .6, .5, .3, steps=40) + np.pad(lp(noise(.2), 1200) * .3, (int(.4 * SR), 0))[:int(.6 * SR)],
    'tr_zoomout': lambda: sweep(2000, 180, .6, .25, .3, steps=40),
    'tr_minimo': lambda: sweep(180, 2600, 1.0, .5, .28, steps=60) + np.pad(arp([96, 100, 103], .05, .08, .125, .25), (int(.85 * SR), 0))[:int(1.0 * SR)],
    'tr_maximo': lambda: sweep(2400, 140, 1.0, .25, .28, steps=60) + np.pad(lp(noise(.3), 600) * .4, (int(.7 * SR), 0))[:int(1.0 * SR)],
    'tr_micro': lambda: np.concatenate([sweep(150, 1800, 0.7, .5, .26, steps=40), np.concatenate([np.concatenate([pulse(hz(96 + (i % 2) * 7), .02, .5, .16), np.zeros(int(.09 * SR))]) for i in range(12)]), sweep(1800, 200, .6, .25, .22, steps=30)]),
    'tr_micro_agua': lambda: np.concatenate([sweep(150, 1800, 0.7, .5, .26, steps=40), lp(noise(1.3), 900) * np.sin(np.linspace(0, np.pi, int(1.3 * SR))) * .35, sweep(1800, 200, .6, .25, .22, steps=30)]),
    'tr_era': lambda: np.concatenate([pulse(hz(m), .1, .5, .35) for m in (84, 79, 76, 72)]),
}

_env = lambda d, dec: np.exp(-np.arange(int(d * SR)) / SR * dec)
FX2 = {
    'chisporroteo': lambda: hp(noise(.7), 3000) * (np.random.default_rng(3).random(int(.7 * SR)) > .93) * _env(.7, 3) * .9 + hp(noise(.7), 5000) * _env(.7, 5) * .15,
    'golpe': lambda: lp(noise(.18), 900) * _env(.18, 22) * .9 + sweep(180, 60, .18, .5, .5),
    'zoom': lambda: sweep(180, 2200, .55, .5, .25, steps=40) + lp(noise(.55), 2500) * np.sin(np.linspace(0, np.pi, int(.55 * SR))) ** 2 * .35,
    'zoom_out': lambda: sweep(2200, 180, .55, .5, .25, steps=40) + lp(noise(.55), 2500) * np.sin(np.linspace(0, np.pi, int(.55 * SR))) ** 2 * .35,
    'tic': lambda: np.concatenate([pulse(1568, .05, .5, .35), np.zeros(int(.04 * SR)), pulse(2093, .08, .5, .3)]),
    'latido': lambda: np.concatenate([lp(noise(.09), 200) * _env(.09, 30) * 1.2 + tri(55, .09, .6), np.zeros(int(.12 * SR)), lp(noise(.08), 200) * _env(.08, 35) + tri(50, .08, .5)]),
    'no': lambda: np.concatenate([pulse(220, .09, .5, .35), np.zeros(int(.03 * SR)), pulse(165, .16, .5, .35)]),
    'grifo': lambda: lp(hp(noise(2.2), 700), 5000) * np.minimum(1, np.arange(int(2.2 * SR)) / SR * 6) * np.minimum(1, (2.2 - np.arange(int(2.2 * SR)) / SR) * 3) * .45,
    'pelar': lambda: hp(noise(.45), 2000) * (np.random.default_rng(7).random(int(.45 * SR)) > .7) * np.sin(np.linspace(0, np.pi, int(.45 * SR))) * .5,
    'pop': lambda: sweep(500, 1400, .07, .5, .4) * _env(.07, 20),
    'grrr': lambda: lp(noise(.75) * .5 + sum(tri(f, .75, .5) for f in (62, 83, 97)), 420) * (.55 + .45 * np.sin(np.arange(int(.75 * SR)) / SR * 2 * np.pi * 23)) * np.sin(np.linspace(0, np.pi, int(.75 * SR))) ** .7 * 1.3,   # tripa que ruge
    'brillo': lambda: arp([84, 88, 91, 96, 100], .05, .25, .125, .25),
}

# 27/12/2026: música y efectos del estilo HD (rpg.viral): bajo hondo, marimba traviesa, chasquidos y platillo suave
def musica_hd(dur):
    n = int((dur + 2) * SR); L = np.zeros(n); R = np.zeros(n); compases = max(1, round(dur * 112 / 240)); bt = dur / (compases * 4)   # compases enteros: el bucle no se nota
    T = lambda d: np.arange(int(d * SR)) / SR
    def marimba(m, v): t = T(.5); f = hz(m); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 9) + .35 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 28)) * v
    def bajo(m, d): t = T(d); f = hz(m); return np.tanh(1.8 * np.sin(2 * np.pi * f * t) + .3 * np.sin(4 * np.pi * f * t)) * np.minimum(1, t * 150) * np.minimum(1, (d - t) * 40) * .5
    def bombo(): t = T(.28); return np.sin(2 * np.pi * (48 * t + 90 * (1 - np.exp(-t * 32)) / 32)) * np.exp(-t * 13) * .95
    def chasquido(): t = T(.16); return hp(lp(noise(.16), 5200), 1300)[:len(t)] * np.exp(-t * 34) * .7
    def plato(v): t = T(.05); return hp(noise(.05), 7500)[:len(t)] * np.exp(-t * 90) * v
    ac = [(45, [69, 72, 76]), (41, [69, 72, 77]), (38, [69, 74, 77]), (40, [68, 71, 76])]; pat = [0, None, 1, None, 2, 1, None, 0, None, 2, None, 1, 0, None, 1, None]
    for c in range(compases):
        r, no = ac[c % 4]; t0 = c * 4 * bt
        for q, d in ((0, .75), (1.5, .4), (2.5, .7)): x = bajo(r - 0, d * bt); add(L, x, t0 + q * bt); add(R, x, t0 + q * bt)
        for q in (0, 1.75, 2): x = bombo(); add(L, x, t0 + q * bt); add(R, x, t0 + q * bt)
        for q in (1, 3): x = chasquido(); add(L, x, t0 + q * bt, .8); add(R, x, t0 + q * bt)
        for i in range(8): x = plato(.22 if i % 2 else .1); add(L, x, t0 + i * bt / 2); add(R, x, t0 + i * bt / 2, .7)
        for i, k in enumerate(pat):
            if k is not None: x = marimba(no[k], .34); g = .5 + .4 * np.sin(i * 1.7); add(L, x, t0 + i * bt / 4, g); add(R, x, t0 + i * bt / 4, 1 - g)
    return L, R
def _boom(): t = np.arange(int(.7 * SR)) / SR; return np.sin(2 * np.pi * (40 * t + 70 * (1 - np.exp(-t * 18)) / 18)) * np.exp(-t * 6) + lp(noise(.7), 1500)[:len(t)] * np.exp(-t * 30) * .7
def _aire(sube=True):
    n = int(.5 * SR); x = noise(.5)[:n]; u = np.linspace(0, 1, n); k = u if sube else 1 - u; return (lp(x, 900) * (1 - k) + hp(lp(x, 6000), 1200) * k) * np.sin(np.pi * u) ** 2 * .7
def _plop(): t = np.arange(int(.13 * SR)) / SR; return np.sin(2 * np.pi * (320 * t + 2600 * t * t)) * np.exp(-t * 22) * .8
def _campana(): t = np.arange(int(.8 * SR)) / SR; return sum(np.sin(2 * np.pi * f * t) * np.exp(-t * d) * v for f, d, v in ((1568, 6, .3), (2349, 8, .22), (3136, 11, .14)))
def _silbato(): t = np.arange(int(.45 * SR)) / SR; f = 2900 + 120 * np.sin(2 * np.pi * 38 * t); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t * 60) * np.minimum(1, (.45 - t) * 30) * .32
def _mazo(): t = np.arange(int(.35 * SR)) / SR; return (np.sin(2 * np.pi * 180 * t) * np.exp(-t * 30) + lp(noise(.35), 2500)[:len(t)] * np.exp(-t * 45) * .8) * .9
FXHD = {'silbato': _silbato, 'mazo': _mazo, 'golpe': _boom, 'zoom': lambda: _aire(True), 'zoom_out': lambda: _aire(False), 'pop': _plop, 'brillo': _campana}

# 30/12/2026: campanas del reloj (ensayo de las uvas)
def _bell(f0, d, v=.5, parc=((.5, .9, 1.0), (1, 1.0, .9), (1.19, .6, 1.3), (1.5, .45, 1.6), (2.0, .4, 2.0), (2.52, .25, 2.6), (3.0, .18, 3.2))):
    t = np.arange(int(d * SR)) / SR; x = sum(np.sin(2 * np.pi * f0 * r * t + r) * a * np.exp(-t * k / d * 2.2) for r, a, k in parc); x[:int(.004 * SR)] *= np.linspace(0, 1, int(.004 * SR)); return x * v / 2.5
def _campanada(): return _bell(196, 2.9, .9) + np.pad(lp(noise(.05), 2500) * .3, (0, int(2.85 * SR)))[:int(2.9 * SR)]
def _cuarto(): a = _bell(523, 1.6, .55); b = _bell(440, 1.8, .55); n = int(.85 * SR); y = np.zeros(n + len(b)); y[:len(a)] += a; y[n:] += b; return y
def _carillon():
    notas = [88, 86, 84, 81, 84, 86, 88, 91, 88, 86, 84, 83, 81, 79, 81, 84, 86, 84, 81, 79, 76, 79, 81, 84, 81, 79, 76, 72, 76, 79, 81]; dt = 7.8 / len(notas); y = np.zeros(int(9.5 * SR))
    for i, m in enumerate(notas): b = _bell(hz(m), 1.2, .28, ((1, 1.0, 1.0), (2.0, .35, 2.0), (3.01, .15, 3.0))); a = int(i * dt * SR); y[a:a + len(b)] += b[:len(y) - a]
    return y
FXHD.update({'campanada': _campanada, 'cuarto': _cuarto, 'carillon': _carillon})
# 31/12/2026: tic de reloj (relojería)
def _tic(): t = np.arange(int(.09 * SR)) / SR; return (np.sin(2 * np.pi * 2400 * t) * np.exp(-t * 90) + hp(noise(.09), 3000)[:len(t)] * np.exp(-t * 120) * .5) * .5
FXHD['tic'] = _tic

def mp3(path):
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'])
    return np.frombuffer(raw, np.float32).astype(np.float64)

def main(tl_path, ev_path, vdir, salida):
    tl = json.load(open(tl_path)); evj = json.load(open(ev_path))
    dur = tl['dur']; n = int(dur * SR)
    # voz
    voz = np.zeros(n); cache = {}
    for s in tl['segs']:
        if s['voz'] not in cache: cache[s['voz']] = mp3(f"{vdir}/{s['voz']}.mp3")
        x = cache[s['voz']][int(s['vozDesde'] * SR): int((s['vozDesde'] + s['vozDur']) * SR)].copy()
        k = min(len(x), 480); x[:k] *= np.linspace(0, 1, k); x[-k:] *= np.linspace(1, 0, k)
        add(voz, x, s['start'])
    # música por época
    lead, harm, bass, drum = musica(dur)
    def crush(x, sr=11025, bits=4):
        hold = int(SR / sr); y = np.repeat(x[::hold], hold)[:len(x)]
        return np.round(y * (2 ** (bits - 1))) / (2 ** (bits - 1))
    mono_gb = crush(lead * .9 + bass * .8)
    mono_nes = lead + harm * .8 + bass + drum
    L = eco(lead * .9 + harm * .6 + bass + drum); R = eco(lead * .6 + harm * .9 + bass + drum, taps=((.23, .4), (.41, .25)))
    eras = {'gb': np.zeros(n + SR), 'nes': np.zeros(n + SR), 'snes': np.zeros(n + SR)}
    for e in evj['eras']:
        a, b = int(e['t0'] * SR), int(e['t1'] * SR); eras[e['era']][a:b] = 1
    for k in eras: eras[k] = uniform_filter1d(eras[k], int(.15 * SR))[:n]
    musL = (mono_gb[:n] * eras['gb'] + mono_nes[:n] * eras['nes'] + L[:n] * eras['snes']) * .09
    musR = (mono_gb[:n] * eras['gb'] + mono_nes[:n] * eras['nes'] + R[:n] * eras['snes']) * .09
    hd = (tl.get('rpg') or {}).get('viral')
    if hd: ml, mr = musica_hd(dur); musL, musR = ml[:n] * .2, mr[:n] * .2
    fi, fo = int(1 * SR), int(2.5 * SR); ramp = np.ones(n); ramp[:fi] = np.linspace(0, 1, fi); ramp[-fo:] = np.linspace(1, 0, fo)
    if (tl.get('rpg') or {}).get('reel'): ramp = np.ones(n); z = int(.05 * SR); ramp[:z] = np.linspace(0, 1, z); ramp[-z:] = np.linspace(1, 0, z)   # bucle sin fundidos
    # ducking bajo la voz
    env = uniform_filter1d(np.abs(voz), int(.2 * SR)); act = np.clip(env / (np.percentile(env, 90) + 1e-9) * 2, 0, 1)
    duck = 1 - (.55 if hd else .75) * uniform_filter1d(act, int(.35 * SR))   # 18/11: música más baja (el usuario la oía alta)
    musL *= ramp * duck; musR *= ramp * duck
    for a_, b_ in ((tl.get('rpg') or {}).get('mus_off') or []):   # 30/12: tramos sin música (las campanadas se oyen solas)
        m = np.ones(n); i0, i1 = int(a_ * SR), min(n, int(b_ * SR)); m[i0:i1] = 0; m = uniform_filter1d(m, int(.4 * SR)); musL *= m; musR *= m
    # efectos
    fx = np.zeros(n)
    for e in ([] if True else evj['ev']):   # sin efectos de sonido (decisión del usuario)
        f = SFX.get(e['type'])
        if f: add(fx, f(e) if e['type'] in ('letters', 'slots') else f(), e['t'], .4)
    # 21/12/2026: efectos pedidos por el guion (rpg.sfx = [[segundo, tipo], ...]); sin la lista, el vídeo sigue sin efectos
    for t_, tipo in ((tl.get('rpg') or {}).get('sfx') or []):
        f = (FXHD.get(tipo) if hd else None) or FX2.get(tipo)
        if f: add(fx, f(), t_, .9 if tipo in ('campanada', 'cuarto', 'carillon') else .55)
    fx = np.tanh(fx * 1.5) / 1.5
    vv = 0 if os.environ.get('SIN_VOZ') else voz   # para HyperFrames: la voz va en sus propias pistas
    mix = np.stack([vv + musL + fx, vv + musR + fx], 1)
    mix = np.tanh(mix * 1.2) / 1.2
    pk = np.abs(mix).max();
    if pk > .98: mix *= .98 / pk
    pcm = (np.clip(mix, -1, 1) * 32767).astype(np.int16)
    with wave.open(salida, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    print('ok', salida, round(dur, 1))

if __name__ == '__main__':
    main(*sys.argv[1:5])
