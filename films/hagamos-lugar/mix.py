# Partitura, foley, voz y subtítulos. Los tiempos vienen de timeline.js (ver build.sh: tiempos.json).
import sys, os, json, numpy as np, soundfile as sf, soxr
H = os.path.dirname(os.path.abspath(__file__)); LIB = os.environ.get('LIB', os.path.dirname(os.path.dirname(H))); sys.path.insert(0, LIB)
from core.audio import sampler as S, pluck as P
from core.audio.sfx import *
from scipy.signal import fftconvolve
T = json.load(open(H + '/tiempos.json')); BAR = T['BAR']; DUR = T['DUR']; N = int(DUR * SR); b = lambda n: n * BAR; e8 = BAR / 6; rng = np.random.default_rng(5); S.seed(3)
MIDI = lambda s: S.midi(s)
A = [('G4', 1.5), ('A4', .5), ('G4', 1), ('E4', 3)] * 2; BB = [('D5', 2), ('D5', 1), ('B4', 3), ('C5', 2), ('C5', 1), ('G4', 3)]; C = [('A4', 2), ('A4', 1), ('C5', 1.5), ('B4', .5), ('A4', 1), ('G4', 1.5), ('A4', .5), ('G4', 1), ('E4', 3)]
D = [('D5', 2), ('D5', 1), ('F5', 1.5), ('D5', .5), ('B4', 1), ('C5', 3), ('E5', 3)]; EE = [('C5', 1.5), ('G4', .5), ('E4', 1), ('G4', 1.5), ('F4', .5), ('D4', 1), ('C4', 6)]
st = {k: np.zeros((N + SR * 6, 2)) for k in 'mus cho voz amb fol'.split()}
def hum(k=.012): return float(rng.normal(0, k))
def mel(ph, bar, inst, vel=.55, tr=0, pan=0, leg=1.05, stop=None, g=1.0, box=False):
    t = b(bar); n = 0
    for p, d in ph:
        if stop is not None and n >= stop: break
        x = P.pluck('music_box', MIDI(p) + tr, 3.0, vel=vel) if box else S.note(inst, MIDI(p) + tr, d * e8 * leg, vel=vel + hum(.03), release=.35, attack=.03)
        add(st['mus'], x, t + abs(hum(.006)), g, pan); t += d * e8; n += 1
CH = {'C': ('C3', ['C4', 'E4', 'G4']), 'F': ('F2', ['C4', 'F4', 'A4']), 'G': ('G2', ['B3', 'D4', 'G4']), 'G7': ('G2', ['B3', 'F4', 'G4']), 'Am': ('A2', ['C4', 'E4', 'A4']), 'Dm': ('D3', ['A3', 'D4', 'F4']), 'Fm': ('F2', ['C4', 'F4', 'G#4']), 'E': ('E2', ['B3', 'E4', 'G#4']), 'Fmaj': ('F2', ['C4', 'E4', 'A4'])}
def pad(c, t, d, vel=.35, insts=(('violas', .2), ('cellos', -.2)), g=.5, bass=True, oct=0):
    B_, up = CH[c]
    for i, p in enumerate(up): inst, pan = insts[i % len(insts)]; add(st['mus'], S.note(inst, MIDI(p) + oct, d + .5, vel=vel, attack=.6, release=1.0), t - .1, g, pan + .1 * i)
    if bass: add(st['mus'], S.note('cellos', MIDI(B_), d + .4, vel=vel, attack=.5, release=1.0), t - .1, g * .9, 0)
def arp(c, t, n=6, vel=.4, inst='harp', g=.55, pan=.25, oct=0):
    B_, up = CH[c]; seq = [MIDI(B_) + 12, *[MIDI(u) for u in up], MIDI(up[1]), MIDI(up[2]) if n > 5 else 0]
    for i in range(n): add(st['mus'], S.note(inst, seq[i % len(seq)] + oct, 2.2, vel=vel + hum(.03)), t + i * e8 + abs(hum(.008)), g, pan)
# coro sintético: fuente glótica con vibrato y tres formantes de «u/a»
def coro(p, d, vel=.5, vow='u', seed=0):
    f0 = S.hz(p); n = int((d + .7) * SR); tt = np.arange(n) / SR; r = np.random.default_rng(int(MIDI(p) * 10) + seed); out = np.zeros((n, 2)); F = {'u': [(340, 70, 1), (820, 90, .35), (2500, 160, .06)], 'a': [(680, 90, 1), (1120, 110, .55), (2700, 170, .12)]}[vow]
    for v in range(6):
        vib = .055 * np.sin(2 * np.pi * (4.7 + r.random() * .9) * tt + r.random() * 6) * np.clip(tt / .8, 0, 1); dr = np.interp(tt, np.linspace(0, d + .7, 8), r.normal(0, .035, 8)); ph = 2 * np.pi * np.cumsum(f0 * 2 ** ((vib + dr + r.normal(0, .07)) / 12)) / SR + r.random() * 6; x = np.zeros(n)
        for h in range(1, int(min(28, 5000 / f0)) + 1): fr = f0 * h; a = sum(g / (1 + ((fr - f) / bw) ** 2) for f, bw, g in F) + .02; x += a / h ** .55 * np.sin(h * ph + r.random() * 6)
        x += bp(r.standard_normal(n), 500, 3000) * .02; pan = -.7 + 1.4 * v / 5; out[:, 0] += x * np.cos((pan + 1) * np.pi / 4); out[:, 1] += x * np.sin((pan + 1) * np.pi / 4)
    en = np.clip(tt / .22, 0, 1) ** 1.5 * np.clip((d + .7 - tt) / .7, 0, 1) ** 1.5; return out / np.abs(out).max() * en[:, None] * vel
def addst(k, x, t, g=1): s = int(t * SR); e = min(len(st[k]), s + len(x)); st[k][s:e] += x[:e - s] * g
def coral(ph, bar, chords, vel=.3, vow='u', only=None):
    t = b(bar)
    for i, (p, d) in enumerate(ph): addst('cho', coro(p, d * e8 * .98, vel, vow, i), t); t += d * e8
    for t0, d, c in chords:
        for j, p in enumerate(CH[c][1]): addst('cho', coro(MIDI(p) - (0 if j == 0 else 12 if MIDI(p) > 64 else 0), d, vel * .5, vow, 40 + j), t0)
        addst('cho', coro(MIDI(CH[c][0]) + (0 if MIDI(CH[c][0]) > 44 else 0), d, vel * .5, vow, 77), t0)
# ── 0–4 preludio (La menor): arpa, cuerda grave, tambor de marco
for i, c in enumerate(['Am', 'Fmaj', 'Dm', 'E']):
    if i == 0: arp(c, b(0) + .5, 5, .30, g=.5)
    else: arp(c, b(i), 6, .36)
    pad(c, b(i) + (1.2 if i == 0 else 0), BAR - (.9 if i == 3 else 0), .22 + .04 * i, g=.42)
for i, n in enumerate(['E5', 'C5', 'B4', 'A4']): add(st['mus'], S.note('recorder', MIDI(n), 1.5, .35, attack=.08, release=.5), b(1) + i * e8 * 1.5 + .2, .32, -.3)
for t0 in T['DOORS']: add(st['mus'], S.hit('frame_drum', 'large', .45), t0, .55, 0); add(st['mus'], S.note('contrabass_pizz', 'A2', 1.5, .5), t0, .45, 0)
# ── 4–6 A: caja de música
mel(A, 4, None, .55, 12, -.05, box=True, g=.55); [pad(c, b(4 + i), BAR, .25, g=.32, oct=0) for i, c in enumerate(['C', 'C'])]
for i, p in enumerate(['C6', 'E6', 'G6', 'C7', 'E7']): add(st['mus'], S.note('glockenspiel', p, 2.5, .22), b(4) + i * .075, .20, .1 * i - .2)
# ── 6–8 B: flauta (y 8: eco)
mel(BB, 6, 'flute', .5, 0, -.15, g=.62); [arp(c, b(6 + i), 6, .36) for i, c in enumerate(['G', 'C', 'C'])]; [pad(c, b(6 + i), BAR, .3, g=.36) for i, c in enumerate(['G7', 'C', 'Am'])]
mel([('E5', 2), ('G5', 1), ('C6', 3)], 8, 'glockenspiel', .3, 12, .3, g=.22)
# ── 9–11 C: clarinete + arpa
mel(C, 9, 'clarinet', .5, 0, .12, g=.6); [arp(c, b(9 + i), 6, .38, pan=-.25) for i, c in enumerate(['F', 'C'])]; [pad(c, b(9 + i), BAR, .32, g=.4) for i, c in enumerate(['F', 'C'])]
# ── 11–13 C': coro + órgano suave
coral(C, 11, [(b(11), BAR, 'F'), (b(12), BAR, 'C')], .34, 'a'); [add(st['mus'], S.note('organ_soft', MIDI(p), BAR, .32, attack=.2, release=.8), b(11 + i), .22, 0) for i, c in enumerate(['F', 'C']) for p in [CH[c][0]] + CH[c][1]]; mel(C, 11, 'violins', .3, 0, .3, g=.28)
# ── 13–15 silencio. 15–17 D: armónica sola, y al apretón entra la cuerda
mel(D, 15, 'harmonica', .5, 0, -.08, g=1.0); pad('C', b(16), BAR * .95, .24, g=.34)
# ── 17–19 textura fría: acordes sin melodía
for i, (c, o) in enumerate([('Am', 12), ('Fm', 12)]): [add(st['mus'], S.note('vibraphone_bowed', MIDI(p) + o, BAR, .35, attack=.8, release=1.2), b(17 + i) + .3, .22, .4 * (j - 1)) for j, p in enumerate(CH[c][1])]
for i in range(11): add(st['mus'], S.note('glockenspiel', ['C7', 'G6', 'B6', 'E7', 'A6'][i * 3 % 5], .6, .18), b(17) + .8 + i * .53, .10, (-1) ** i * .6)
# ── 19–21 la caja intenta la última frase… y se detiene
mel(EE, 19.45, None, .4, 12, 0, box=True, g=.42, stop=4)
# ── 22–24 E: se abre la puerta. Cuerda y coro
mel(EE, 22, 'violins', .55, 0, -.2, g=.62); mel(EE, 22, 'violins', .5, 12, .2, g=.34); mel(EE, 22, 'horn', .4, -12, .1, g=.36); coral(EE, 22, [(b(22), BAR / 2, 'C'), (b(22.5), BAR / 2, 'G7'), (b(23), BAR, 'C')], .30, 'a')
pad('C', b(22), BAR / 2, .5, g=.55); pad('G7', b(22.5), BAR / 2, .5, g=.55); pad('C', b(23), BAR, .55, g=.6)
sw = S.hit('sus_cymbal', 'cresc', .4); add(st['mus'], sw, b(23) - min(2.4, len(sw) / SR * .8), .28, 0); add(st['mus'], S.hit('gran_cassa', 'hit', .4), b(23), .5); [add(st['mus'], S.note('glockenspiel', p, 3, .3), b(23) + i * .07, .24, .15 * i - .3) for i, p in enumerate(['C6', 'G6', 'C7', 'E7', 'G7'])]
# ── 24–30 la canción entera: C, D, E
seq = [(24, C, ['F', 'C']), (26, D, ['G7', 'C'])]
for b0, ph, cs in seq:
    mel(ph, b0, 'violins', .5, 0, -.25, g=.48); mel(ph, b0, 'flute', .42, 12 if b0 == 24 else 0, .2, g=.32); mel(ph, b0, 'clarinet', .4, -12, .1, g=.30); coral(ph, b0, [(b(b0 + i), BAR, c) for i, c in enumerate(cs)], .24, 'a')
    for i, c in enumerate(cs): pad(c, b(b0 + i), BAR, .45, g=.46); arp(c, b(b0 + i), 6, .42); add(st['mus'], S.note('contrabass_pizz', MIDI(CH[c][0]), 1.6, .4), b(b0 + i), .4)
mel(EE, 28, 'violins', .48, 0, -.25, g=.46); mel(EE, 28, 'horn', .38, -12, .1, g=.34); coral(EE, 28, [(b(28), BAR / 2, 'C'), (b(28.5), BAR / 2, 'G7'), (b(29), BAR * .9, 'C')], .22, 'u'); pad('C', b(28), BAR / 2, .42, g=.44); pad('G7', b(28.5), BAR / 2, .42, g=.44); pad('C', b(29), BAR * .9, .36, g=.4); arp('C', b(28), 3, .4); arp('G7', b(28.5), 3, .4); arp('C', b(29), 6, .34)
# ── 30–34 caja de música sola; la última nota cae con la silla
mel(EE[:6], 30, None, .42, 12, 0, box=True, g=.48); pad('Fmaj', b(29.95), BAR, .16, g=.24)
end = b(31); [add(st['mus'], P.pluck('music_box', p, 4, .5), end + i * .05, .42, .1 * i) for i, p in enumerate(['C5', 'C6'])]; pad('C', end, BAR * 2.4, .30, g=.42); [addst('cho', coro(p, BAR * 2.2, .11, 'u', 9 + i), end + .2) for i, p in enumerate(['C4', 'G4', 'E5'])]
[add(st['mus'], S.note('harp', p, 4, .34), end + .9 + i * .16, .42, .2) for i, p in enumerate(['C3', 'G3', 'C4', 'E4', 'G4', 'C5', 'E5', 'G5', 'C6'])]; [add(st['mus'], S.note('glockenspiel', p, 4, .25), end + 2.6 + i * e8 * 1.5, .2, .2) for i, p in enumerate(['G6', 'E6', 'C7'])]; add(st['mus'], S.note('tubular_bells', 'C4', 6, .28), end + BAR * 1.02, .22)

# ═ FOLEY ═
def fol(x, t, g=.2, pan=0): add(st['fol'], x, t, g, pan)
def wind(d, lo=180, hi=700, seed=1): r = np.random.default_rng(seed); n = int(d * SR); x = r.standard_normal(n); y = bp(x, lo, hi); z = bp(x, lo * 1.6, hi * 1.7); m = np.interp(np.arange(n) / SR, np.arange(0, d + 2, 1.1), r.random(len(np.arange(0, d + 2, 1.1)))); return norm(y * (.4 + .6 * m) + z * m * .35)
def fade(x, a=1, c=1): n = len(x); i = np.arange(n) / SR; return x * np.clip(i / a, 0, 1) * np.clip((n / SR - i) / c, 0, 1)
def bed(x, t, g, a=1, c=1): x = fade(x, a, c); add(st['amb'], x, t, g, -.45); add(st['amb'], np.roll(x, 9000), t, g, .45)
def paso(v=1, snow=False): 
    if snow: d = .16; n = bp(noise(d), 900, 4200) * (rng.random(int(round(d * SR))) > .55); return norm(n * np.sin(np.pi * t_(d) / d) ** .6) * v
    return norm(lp(noise(.12), 900) * env_exp(.12, .02) + .5 * bp(noise(.12), 1500, 4000) * env_exp(.12, .01)) * v
def casco(v=1): d = .09; return norm(sum(a * np.sin(2 * np.pi * f * (1 + rng.normal(0, .03)) * t_(d)) * env_exp(d, u) for f, a, u in [(620, 1, .014), (1150, .6, .009), (300, .6, .02)]) + .3 * hp(noise(d), 1500) * env_exp(d, .003)) * v
def portazo(v=1): d = .9; x = np.sin(2 * np.pi * 78 * t_(d)) * env_exp(d, .10) + lp(noise(d), 500) * env_exp(d, .045) * 1.2 + bp(noise(d), 700, 2200) * env_exp(d, .018) * .5; k = click(.45, .5); x[int(.14 * SR):int(.14 * SR) + len(k)] += k; return norm(x) * v
def papel(d=.5, v=1): x = bp(noise(d), 1800, 8000) * (.35 + .65 * np.abs(lp(noise(d), 40) / (np.abs(lp(noise(d), 40)).max() + 1e-9))); return norm(x * np.sin(np.pi * t_(d) / d) ** 1.2) * v
def prende(v=1): d = .7; return norm(bp(noise(d), 900, 5200) * env_exp(d, .09) * np.clip(t_(d) / .03, 0, 1) + .4 * lp(noise(d), 500) * np.sin(np.pi * t_(d) / d)) * v
def brillo(d=2.4, v=1): x = np.zeros(int(round(d * SR))); [x.__iadd__(np.sin(2 * np.pi * f * t_(d) + i) * np.clip((t_(d) - i * .07) / .15, 0, 1) * env_exp(d, .7) / (1 + i * .3)) for i, f in enumerate([1047, 1568, 2093, 2637, 3136, 4186])]; return norm(x) * v
def crujido(v=1): d = .42; n = int(round(d * SR)); x = hp(noise(d), 1400) * (rng.random(n) > .985) * 6; x = bp(x, 1000, 7000) + .25 * bp(noise(d), 500, 2500) * env_exp(d, .12); return norm(x * np.sin(np.pi * t_(d) / d) ** .5) * v
def tic(v=1, hi=True): d = .05; return norm(np.sin(2 * np.pi * (2300 if hi else 1750) * t_(d)) * env_exp(d, .006) + .5 * hp(noise(d), 3000) * env_exp(d, .002)) * v
def desliza(d=1.4, v=1): x = bp(noise(d), 250, 2600) + .5 * papel(d); return norm(x * np.sin(np.pi * t_(d) / d) ** .7) * v
bed(wind(13.2, 160, 620, 1), 0, .050, 1.5, 1.2)
for i, t0 in enumerate(np.arange(3.6, 12.2, .30)): fol(casco(.5 + .3 * rng.random()), t0 + hum(.01), .055, -.25)
for t0 in np.arange(3.7, 12.0, .604): fol(paso(), t0 + hum(.01), .055, .05)
for i, t0 in enumerate(T['DOORS']): fol(creak(), t0 - .42, .05, .3); fol(portazo(), t0 - .04, .42 + .05 * i, .25)
fol(brillo(), .15, .035); bed(wind(8, 120, 400, 2), 12.4, .022)
fol(prende(), T['LUZ'] - .05, .10); fol(brillo(3), T['LUZ'], .075)
for t0 in (14.9, 17.6): d = 1.3; fol(norm(lp(noise(d), 500) * np.sin(np.pi * t_(d) / d) ** 2), t0, .05, -.5)
for t0 in np.arange(15.6, 17.9, .52): fol(paso(), t0, .06, .5)
fol(click(.7), T['LAMP'] - .2, .05, .3); fol(prende(), T['LAMP'], .14, .3); fol(brillo(1.6), T['LAMP'] + .02, .05, .3); fol(whoosh(.8), b(6) - .4, .06)
bed(wind(11.5, 200, 900, 3), b(6) - .5, .042)
for i, t0 in enumerate(np.arange(b(6) + .2, b(9), .58)): fol(paso(1, t0 > 23), t0 + hum(.01), .07 if t0 > 23 else .05, 0); (i % 3 == 0) and fol(tic(.5, False), t0 + .1, .022, .1)
for t0 in T['RELEVO']: fol(papel(.75), t0 - .38, .10)
fol(papel(1.1), b(9) - .55, .10); bed(wind(8, 200, 800, 4), b(9) - .5, .035)
for t0 in np.arange(b(9), 32.2, .6): fol(paso(1, True), t0, .06, -.3)
fol(crujido(), T['PARTE'], .20, .15); fol(crujido(.6), T['PARTE'] + .16, .11, .15); fol(papel(.3), T['DA'][1] - .1, .04)
bed(wind(8, 200, 800, 5), b(11) - .5, .030)
for t0 in T['CAMP']: add(st['fol'], S.note('tubular_bells', 'G4', 5, .5), t0, .15, .1); add(st['fol'], S.note('tubular_bells', 'C4', 5, .35), t0 + .85, .10, .1)
bed(wind(14.5, 90, 380, 6), b(13) - .6, .055, 1, 2)
for a, k in [(.4, 1), (1.5, .7), (2.5, .4)]: d = 2.6; fol(norm(lp(noise(d), 130) * env_exp(d, .5) * np.clip(t_(d) / .05, 0, 1)), b(13) + a + .35, .20 * k, -.5 + a * .4)
for t0 in np.arange(b(13) + .5, b(13) + 7.8, .95): fol(paso(1, True), t0, .085, -.35 + .04 * (t0 - b(13))); fol(paso(.8, True), t0 + .42, .07, .4 - .04 * (t0 - b(13)))
fol(papel(.22), T['APRETON'] - .05, .09); fol(thump(.5, 90), T['APRETON'], .07); [fol(prende(.6), T['APRETON'] + .3 + i * .28, .035, (.5 if i % 2 else -.5)) for i in range(8)]
d = 9.0; hum_ = norm(lp(noise(d), 240) + .25 * sum(np.sin(2 * np.pi * f * t_(d)) for f in (60, 120, 180))); bed(hum_, b(17) - .3, .040, 1.5, 2.0); bed(fade(bp(noise(5), 400, 1800), 2, 3), b(17) + 1, .012)
for i in range(22): fol(click(1.1 + .5 * rng.random(), .5), b(17) + .5 + i * .135 + hum(.03), .014, rng.uniform(-.8, .8))
for i, t0 in enumerate(np.arange(65.5, 74.0, 1.0)): fol(tic(1, i % 2 == 0), t0, .050, -.35)
fol(creak(.8), T['PIE'] + .1, .05, -.1); fol(desliza(.5), T['PIE'] + .1, .05, -.1); fol(tic(.6, False), T['VELA'], .05, 0)
for t0 in (71.8, 72.3, 72.8, 73.3): fol(paso(), t0, .07, .1)
fol(click(.5), T['PUERTA'] - .12, .13, .25); d = 1.0; fol(np.concatenate([creak() * .9, creak() * .6, creak() * .4]), T['PUERTA'] + .02, .05, .25); fol(brillo(3), T['PUERTA'] + .1, .05, .2)
for i, t0 in enumerate(T['MUROS']): fol(desliza(1.6), t0, .085, [.5, -.4, 0][i]); fol(papel(1.2), t0 + .1, .06, [.4, -.5, 0][i])
for i, dt in enumerate((-.62, -.30, 0)): fol(clack(.42 + .05 * i), T['UNE'] + dt, .16 + .05 * i, [-.4, .4, 0][i]); fol(thump(.7, 80), T['UNE'] + dt, .16)
fol(desliza(3.6), T['UNE'], .06, .5); [fol(prende(.5), T['UNE'] + .3 + i * .27, .035, -.4 + i * .1) for i in range(7)]
r = np.random.default_rng(8); d = 25; mur = norm(sum(bp(r.standard_normal(int(d * SR)), f, f * 1.5) * np.clip(lp(np.abs(r.standard_normal(int(d * SR))), 3) * 9 - 5.5, 0, 2) for f in (240, 380, 520, 760))); bed(mur, 78.5, .018, 3, 5)
for i in range(16): t0 = 81 + i * 1.25 + rng.random() * .5; fol(norm(np.sin(2 * np.pi * (2900 + 900 * rng.random()) * t_(.35)) * env_exp(.35, .06)), t0, .010, rng.uniform(-.6, .6)); fol(prende(.5), t0 + .3, .022, .1)
for t0 in np.arange(79.5, 102.5, .62): fol(paso(.6), t0, .018, 0)
bed(wind(13.5, 180, 600, 9), 101.8, .026, 2, 3); fol(tic(.7, False), 103.5, .06, 0); fol(papel(.4), 103.7, .03); fol(brillo(3), T['SILLA_T'], .035); fol(papel(1.4), T['TITULO'], .045)

# ═ VOZ ═
lines = {l['id']: l['text'] for l in json.load(open(H + '/lines.json'))}; cues = []; duck = np.zeros(len(st['voz'])); ends = []
for i, (k, t0) in enumerate(T['VO']):
    x, sr = sf.read(f'{H}/voices/{k}.wav'); x = soxr.resample(x, sr, SR); x = hp(x, 75); x = x + .22 * lp(x, 260) - .10 * bp(x, 2800, 4200); x = norm(x, .9); x = compress(x, .16, 3.0); x *= 10 ** (-19.5 / 20) / np.sqrt((x[np.abs(x) > .02] ** 2).mean()); x = fade(x, .01, .05); add(st['voz'], x, t0, .95, 0); a, c = int(t0 * SR), int(t0 * SR) + len(x); duck[max(0, a - int(.1 * SR)):c + int(.1 * SR)] = 1
    cues.append(dict(t0=round(t0 - .12, 3), t1=round(t0 + max(len(x) / SR + .75, 1.95), 3), text=lines[k]))
for a, c in zip(cues, cues[1:]): assert c['t0'] - a['t1'] > -.001 or not a.__setitem__('t1', round(c['t0'] - .04, 3)), (a, c)
for c in cues: assert c['t1'] - c['t0'] >= 1.8, c
json.dump(cues, open(H + '/cues.json', 'w'), ensure_ascii=False, indent=1)
def rms(x): return 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
k = np.exp(-np.arange(int(.9 * SR)) / (.16 * SR)); dk = np.clip(fftconvolve(duck, k / k.sum())[:len(duck)], 0, 1)
mus = S.room(st['mus'].astype(np.float32), size=.62, mix=.26); cho = S.room(st['cho'].astype(np.float32), size=.85, mix=.42); fo = S.room(st['fol'].astype(np.float32), size=.35, mix=.12); vz = S.room(st['voz'].astype(np.float32), size=.3, mix=.07)
mus = np.stack([hp(mus[:, i], 45) for i in (0, 1)], 1); M = (mus * 1.0 + cho * .55) * (1 - .44 * dk[:, None])
mix = (M + st['amb'] * (1 - .25 * dk[:, None]) + fo + vz)[:N]; f = np.clip((DUR - np.arange(N) / SR) / 2.2, 0, 1)[:, None] ** 1.3; mix *= f; g = .92 / np.abs(mix).max(); print('pico previo', 1 / g * .92)
v = duck[:N] > 0; print('voz dB', rms(vz[:N][v]), ' música bajo voz', rms(M[:N][v]))
for n, (a, c) in {'belen': (0, 12), 'establo': (13.6, 20), 'viaje': (20.4, 30), 'pan': (30.6, 37), 'coro': (37.4, 44), 'tregua-silencio': (48.6, 50.8), 'armonica': (51, 57), 'ciudad': (58, 64), 'cuarto-silencio': (69, 71), 'muros': (74.8, 81), 'mesa': (82, 98), 'final': (102, 115)}.items(): print(f'{n:16s}', round(rms(mix[int(a * SR):int(c * SR)]), 1))
F_ = np.abs(np.fft.rfft(mix.mean(1))) ** 2; fr = np.fft.rfftfreq(N, 1 / SR); print('graves 20-120 vs resto dB', round(10 * np.log10(F_[(fr > 20) & (fr < 120)].sum() / F_[fr >= 120].sum()), 1))
mix = np.stack([limit(mix[:, i], .7) for i in (0, 1)], 1); os.makedirs(H + '/out', exist_ok=True); sf.write(H + '/out/mix.wav', mix, SR, subtype='PCM_24')
