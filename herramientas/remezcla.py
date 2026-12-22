"""Nivela los susurros de la voz y rehace SOLO el audio de un Short ya renderizado (22/12/2026).
Uso: python3 herramientas/remezcla.py guiones/<id>.json voz.mp3   (necesita rpg/out/<id>_mudo.mp4 y videos/<id>.mp4)
Cada tramo de 0,4 s que queda más de 4 dB por debajo de lo normal se sube (hasta +11 dB), con cambios suaves."""
import json, os, subprocess, sys
import numpy as np
from scipy.ndimage import gaussian_filter1d
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); g = json.load(open(sys.argv[1])); I = g['id']; SR = 44100
x = np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-i', sys.argv[2], '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-']), np.float32).astype(float)
h = int(.05 * SR); n = len(x) // h + 1; p = np.array([np.mean(x[i * h:(i + 1) * h] ** 2) if len(x[i * h:(i + 1) * h]) else 0 for i in range(n)])
act = p > 10 ** (-5.0); num = gaussian_filter1d(p * act, 6); den = gaussian_filter1d(act.astype(float), 6); db = 10 * np.log10(num / np.maximum(den, 1e-3) + 1e-12); ref = np.percentile(db[act], 65)
gan = np.where(act, np.clip(ref - 3 - db, 0, 11), 0); w = gaussian_filter1d(act.astype(float), 3); gan = gaussian_filter1d(gan, 3) / np.maximum(w, .15); gan = np.clip(gan, 0, 11)
y = x * 10 ** (np.interp(np.arange(len(x)) / h - .5, np.arange(n), gan) / 20); y = np.tanh(y * 1.05) / 1.05
print(I, 'subida máx.', round(gan.max(), 1), 'dB')
tmp = f'/tmp/{I}_niv.wav'; import wave
with wave.open(tmp, 'wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())
st = json.load(open(f'{R}/voces/{I}.tiempos.json'))['startSeconds']; b = [0] + [max(0, s - .04) for s in st[1:]] + [len(x) / SR]; i = 0; VD = f'{R}/remotion/public/voces'
run = lambda *a, **k: subprocess.check_call(list(a), **k)
for c in g['capitulos']:
    a, z = b[i], b[i + len(c['escenas'])]; i += len(c['escenas']); run('ffmpeg', '-v', 'error', '-y', '-i', tmp, '-ss', f'{a:.3f}', '-to', f'{z:.3f}', '-c:a', 'libmp3lame', '-q:a', '2', f'{VD}/{I}_{c["id"]}.mp3')
o = f'{R}/rpg/out/{I}'; run('python3', 'audio_rpg.py', f'page/data/{I}/Short1.json', f'{o}_mudo.ev.json', VD, f'{o}.wav', cwd=f'{R}/rpg'); run('sh', f'{R}/remotion/audio/unir.sh', f'{o}_mudo.mp4', f'{o}.wav', f'{o}_mix.mp4')
run('ffmpeg', '-v', 'error', '-y', '-i', f'{R}/videos/{I}.mp4', '-i', f'{o}_mix.mp4', '-map', '0:v', '-map', '1:a', '-c', 'copy', '-movflags', '+faststart', f'/tmp/{I}.mp4'); os.replace(f'/tmp/{I}.mp4', f'{R}/videos/{I}.mp4') if os.stat('/tmp').st_dev == os.stat(R).st_dev else run('mv', f'/tmp/{I}.mp4', f'{R}/videos/{I}.mp4')
