"""Vídeo largo en horizontal (23/12/2026). Uso: python3 herramientas/largo.py <id> datos|hoja t1,t2,...|render|audio|todo
Necesita guiones/<id>.json: {id, titulo, total, caps: [{id, hora, num, titulo, col, voz (mp3 en voces/), palabras: [[texto, ini, fin], ...]}]} y rpg/page/largos/<id>.js (planos).
render: 2560×1440, trozos en paralelo → videos/<id>.mp4 (si pasa de 95 MB, además videos/<id>.mp4.parteN para GitHub)."""
import json, os, subprocess, sys, glob, wave
import numpy as np
from scipy.ndimage import gaussian_filter1d, uniform_filter1d
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); I = sys.argv[1]; Q = sys.argv[2]; SR = 48000
G = json.load(open(f'{R}/guiones/{I}.json')); DJ = f'{R}/rpg/page/data/largo/{I}.json'; O = f'{R}/rpg/out/{I}'; HUECO, COLA = .6, G.get('cola', 9)
run = lambda *a, **k: subprocess.check_call(list(a), **k)
def dur(f): return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]))
def datos():
    sh = {}
    for f in glob.glob(f'{R}/guiones/*_cuerpo_*.json'):
        g = json.load(open(f)); tj = f'{R}/voces/{g["id"]}.tiempos.json'
        if not os.path.exists(tj) or 'capitulos' not in g: continue
        st = json.load(open(tj)); s = st['startSeconds']; fin = st.get('duracion') or s[-1] + 3.5; E = [(c['lugar'], e) for c in g['capitulos'] for e in c['escenas']]
        for i, (l, e) in enumerate(E):
            if 'at' in e: sh[f'{l}.{e["accion"]}'] = {'w': e['texto'].split(), 'at': e['at'], 'dur': round((s[i + 1] if i + 1 < len(s) else fin) - s[i], 2)}
    t = .15; caps = []
    for i, c in enumerate(G['caps']):
        d = dur(f'{R}/voces/{c["voz"]}.mp3'); caps.append({**c, 't0': round(t, 3), 'ini': 0 if not i else round(t - HUECO * .75, 3), 'dv': round(d, 3)}); t += d + HUECO
    json.dump({'id': I, 'total': G['total'], 'dur': round(t - HUECO + COLA, 2), 'caps': caps, 'sh': sh}, open(DJ, 'w'), ensure_ascii=False); print('dur', round(t - HUECO + COLA, 1))
def nodo(sal, *x): return ['node', 'render.mjs', 'L', sal, '--d', I, '--pagina', 'largo.html', *x]
def hoja(ts, sal='/tmp/w/L/hoja.jpg', col=4):
    for f in glob.glob(f'{O}_h_*.jpg'): os.remove(f)
    run(*nodo(f'{O}_h.mp4', '--png', ts), cwd=f'{R}/rpg'); fs = [f'{O}_h_{float(x):.1f}.jpg' for x in ts.split(',')]; n = len(fs); w, h = 640, 360
    fl = ''.join(f'[{i}]scale={w}:{h}[a{i}];' for i in range(n)) + ''.join(f'[a{i}]' for i in range(n)) + f'xstack=inputs={n}:fill=black:layout=' + '|'.join(f'{(i % col) * w}_{(i // col) * h}' for i in range(n))
    run('ffmpeg', '-v', 'error', '-y', *sum((['-i', f] for f in fs), []), '-filter_complex', fl, '-q:v', '3', sal)
def render(nt=2):
    D = json.load(open(DJ))['dur']; cs = [round(D * k / nt * 24) / 24 for k in range(nt + 1)]
    ps = [subprocess.Popen(nodo(f'{O}_p{k}.mp4', '--desde', str(cs[k]), '--hasta', str(cs[k + 1])), cwd=f'{R}/rpg') for k in range(nt)]
    if any(p.wait() for p in ps): sys.exit('fallo en el render')
    open(f'{O}_l.txt', 'w').write(''.join(f"file '{O}_p{k}.mp4'\n" for k in range(nt))); run('ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'{O}_l.txt', '-c', 'copy', f'{O}_mudo.mp4')
def audio():
    sys.path.insert(0, f'{R}/rpg'); import audio_rpg as A
    d = json.load(open(DJ)); n = int(d['dur'] * SR); voz = np.zeros(n)
    for c in d['caps']:
        x = A.mp3(f'{R}/voces/{c["voz"]}.mp3'); h = int(.05 * SR); m = len(x) // h + 1; p = np.array([np.mean(x[i * h:(i + 1) * h] ** 2) if len(x[i * h:(i + 1) * h]) else 0 for i in range(m)]); act = p > 1e-5
        db = 10 * np.log10(gaussian_filter1d(p * act, 6) / np.maximum(gaussian_filter1d(act.astype(float), 6), 1e-3) + 1e-12); ref = np.percentile(db[act], 65); gan = np.where(act, np.clip(ref - 3 - db, 0, 11), 0); gan = np.clip(gaussian_filter1d(gan, 3) / np.maximum(gaussian_filter1d(act.astype(float), 3), .15), 0, 11)
        x = x * 10 ** ((np.interp(np.arange(len(x)) / h - .5, np.arange(m), gan) - ref - 19) / 20); A.add(voz, np.tanh(x * 1.05) / 1.05, c['t0'])   # todos los capítulos al mismo nivel
    # música: tres ambientes (mañana, tarde, noche) para que 7 minutos no suenen al mismo bucle
    base = (A.PROG, A.MOTIF); T = [(base[0], base[1], 1.), ([('D', ['D4', 'F#4', 'A4']), ('B', ['B3', 'D4', 'F#4']), ('G', ['G3', 'B3', 'D4']), ('A', ['A3', 'C#4', 'E4'])], [['F#5', -1, 'A5', -1, 'D5', 'E5', 'F#5', -1], ['B5', -1, 'A5', 'F#5', -1, 'D5', -1, -1], ['G5', 'B5', -1, 'D6', -1, 'B5', 'A5', 'G5'], ['A5', -1, 'E5', -1, 'C#5', 'E5', 'A5', -1]], .95),
         ([('A', ['A3', 'C4', 'E4']), ('F', ['F3', 'A3', 'C4']), ('C', ['C4', 'E4', 'G4']), ('G', ['G3', 'B3', 'D4'])], [['E5', -1, -1, 'C5', -1, -1, 'A4', -1], ['F5', -1, -1, 'E5', -1, 'C5', -1, -1], ['G5', -1, 'E5', -1, -1, 'C5', -1, -1], ['D5', -1, -1, 'B4', -1, 'D5', -1, -1]], .8)]
    cortes = [0, *[next(c['t0'] for c in d['caps'] if c['id'] == k) for k in G['musica']], d['dur']]; mL = np.zeros(n + SR); mR = np.zeros(n + SR)
    for k in range(3):
        a, b = cortes[k], cortes[k + 1]; A.PROG, A.MOTIF = T[k][0], T[k][1]; le, ha, ba, dr = A.musica(b - a + 1); dr = dr * (.35 if k == 2 else 1); L = A.eco(le * .9 + ha * .6 + ba + dr); Rr = A.eco(le * .6 + ha * .9 + ba + dr, taps=((.23, .4), (.41, .25))); e = np.ones(len(L)); f = int(.8 * SR); e[:f] = np.linspace(0, 1, f); q = int((b - a + .4) * SR); e[q - f:q] = np.linspace(1, 0, f); e[q:] = 0; A.add(mL, L * e, a, T[k][2]); A.add(mR, Rr * e, a, T[k][2])
    env = uniform_filter1d(np.abs(voz), int(.2 * SR)); act = np.clip(env / (np.percentile(env[env > .002], 80) + 1e-9) * 2, 0, 1); duck = 1 - .72 * uniform_filter1d(act, int(.4 * SR)); fin = np.ones(n); f = int(3 * SR); fin[-f:] = np.linspace(1, 0, f)
    ult = d['caps'][-1]['t0'] + d['caps'][-1]['dv']; fin *= 1 + 1.2 * np.clip((np.arange(n) / SR - ult) / .8, 0, 1)   # en la cola sin voz la música sube
    mL = mL[:n] * .095 * duck * fin; mR = mR[:n] * .095 * duck * fin; fx = np.zeros(n)
    for t, tipo in json.load(open(f'{O}_ev.ev.json'))['ev']:
        if tipo in A.FX2: A.add(fx, A.FX2[tipo](), t, .3 if tipo.startswith('zoom') else .42)
    fx = np.tanh(fx * 1.4) / 1.4; mix = np.tanh(np.stack([voz + mL + fx, voz + mR + fx], 1) * 1.15) / 1.15; mix *= .98 / max(.98, np.abs(mix).max())
    with wave.open(f'{O}.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
def unir():
    run('sh', f'{R}/remotion/audio/unir.sh', f'{O}_mudo.mp4', f'{O}.wav', f'{R}/videos/{I}.mp4'); f = f'{R}/videos/{I}.mp4'; print('OK', os.path.getsize(f) // 10 ** 6, 'MB', dur(f))
def final(kb=3300):   # archivo para GitHub: 2 pasadas; se parte en trozos de 97 MB (los junta .github/scripts/subir_youtube.py)
    f = f'{R}/videos/{I}.mp4'; t = f'{O}_final.mp4'; c = ['-c:v', 'libx264', '-preset', 'medium', '-tune', 'animation', '-b:v', f'{kb}k', '-maxrate', '9M', '-bufsize', '18M', '-pix_fmt', 'yuv420p', '-passlogfile', f'{O}_2p']
    run('ffmpeg', '-v', 'error', '-y', '-i', f, *c, '-pass', '1', '-an', '-f', 'null', '/dev/null'); run('ffmpeg', '-v', 'error', '-y', '-i', f, *c, '-pass', '2', '-c:a', 'copy', '-movflags', '+faststart', t)
    for x in glob.glob(f + '.parte*'): os.remove(x)
    b = open(t, 'rb').read(); N = 97 * 10 ** 6; os.remove(f)
    for i in range(0, len(b), N): open(f'{f}.parte{i // N + 1}', 'wb').write(b[i:i + N])
    print('final', len(b) // 10 ** 6, 'MB', len(range(0, len(b), N)), 'trozos', dur(t))
if Q in ('datos', 'todo'): datos()
if Q == 'hoja': hoja(sys.argv[3], *(sys.argv[4:5]))
if Q in ('render', 'todo'): render()
if Q in ('audio', 'render', 'todo'): run(*nodo(f'{O}_ev.mp4', '--png', '0.1'), cwd=f'{R}/rpg'); audio(); unir()
if Q in ('final', 'todo'): final()
