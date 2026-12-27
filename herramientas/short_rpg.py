"""Short independiente en Pixel RPG a partir de UNA sola voz (16/11/2026).
Uso: python3 herramientas/short_rpg.py guiones/<id>.json voces/<id>.mp3
El guion tiene capítulos (con lugar) y escenas; la voz es un único mp3 con una frase por escena.
1) calcula los cortes entre escenas sobre la voz entera (tiempos.py con un capítulo único);
2) trocea la voz por capítulos -> remotion/public/voces/<id>_<cap>.mp3;
3) sub_es (recordatorio) y final_es en silencio (la voz ya trae el cierre sin promesas);
4) preparar.py + exportar_rpg.ts -> rpg/page/data/<id>/Short1.json;
5) render vertical, audio chiptune, -14 LUFS y compresión final (crf 17, AAC 192k) -> videos/<id>.mp4
"""
import json, os, shutil, subprocess, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
gp, voz = sys.argv[1], sys.argv[2]
g = json.load(open(gp)); gid = g['id']
VD = f'{R}/remotion/public/voces'; os.makedirs(VD, exist_ok=True)
run = lambda *a, **k: subprocess.check_call(list(a), **k)
dur = lambda f: float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]))

# 1) cortes sobre la voz entera
tmp = f'/tmp/srpg_{gid}'; shutil.rmtree(tmp, ignore_errors=True); os.makedirs(tmp)
todas = [e for c in g['capitulos'] for e in c['escenas']]
json.dump({'id': gid, 'capitulos': [{'id': 'todo', 'escenas': todas}]}, open(f'{tmp}/g.json', 'w'))
shutil.copy(voz, f'{tmp}/{gid}_todo.mp3')
run('python3', f'{R}/remotion/scripts/tiempos.py', f'{tmp}/g.json', tmp, f'{tmp}/t.json')
cortes = json.load(open(f'{tmp}/t.json'))['todo']['cortes']; D = dur(voz)
# 07/12/2026: si la voz trae los tiempos de cada línea (vidIQ, voces/<id>.tiempos.json), se cortan ahí
_tj = f"{R}/voces/{gid}.tiempos.json"
if os.path.exists(_tj):
    _st = json.load(open(_tj))['startSeconds']
    if len(_st) == len(todas): cortes = [round(max(0, x - .04), 3) for x in _st[1:]]; print('cortes de vidIQ', cortes)

# 2) trocear por capítulos
for f in os.listdir(VD):
    if f.startswith(gid): os.remove(f'{VD}/{f}')
i = 0; b = [0] + cortes + [D]
for c in g['capitulos']:
    a, z = b[i], b[i + len(c['escenas'])]; i += len(c['escenas'])
    run('ffmpeg', '-v', 'error', '-y', '-i', voz, '-ss', f'{a:.3f}', '-to', f'{z:.3f}', '-c:a', 'libmp3lame', '-q:a', '2', f'{VD}/{gid}_{c["id"]}.mp3')

# 3) recordatorio y final
shutil.copy(f'{R}/voces/sub_es.mp3', f'{VD}/sub_es.mp3')
run('ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-t', '0.2', '-q:a', '2', f'{VD}/final_es.mp3')

# 4) tiempos y línea de tiempo
g.setdefault('shorts', [{'capitulos': [c['id'] for c in g['capitulos']], 'titulo': g['titulo'], 'remate': g.get('remate', '¿QUIERES VER MÁS?')}])
json.dump(g, open(f'{tmp}/guion.json', 'w'), ensure_ascii=False)
run('python3', f'{R}/remotion/scripts/preparar.py', f'{tmp}/guion.json')
run('node', '--experimental-strip-types', f'{R}/remotion/scripts/exportar_rpg.ts', f'{R}/rpg/page/data/{gid}')

# 4b) sin recordatorio a mitad (19/11/2026): cortaba la respuesta y alargaba el Short ~3 s
if '--con-sub' not in sys.argv:
    jp = f'{R}/rpg/page/data/{gid}/Short1.json'; d = json.load(open(jp)); off = 0; nuevos = []
    for sg in d['segs']:
        if sg['kind'] == 'sub': off += sg['dur']; continue
        sg['start'] = round(sg['start'] - off, 4); nuevos.append(sg)
    d['segs'] = nuevos; d['dur'] = round(d['dur'] - off, 4); json.dump(d, open(jp, 'w'), ensure_ascii=False)

# 4c) modo reel (17/12/2026): sin tarjeta final ni silencio inicial, acaba justo tras la última palabra para que haga bucle
if g.get('rpg', {}).get('reel'):
    jp = f'{R}/rpg/page/data/{gid}/Short1.json'; d = json.load(open(jp)); d['segs'] = [x for x in d['segs'] if x['kind'] == 'escena']; t0 = 0.0
    for x in d['segs']: x['dur'] = x['vozDur']; x['start'] = round(t0, 4); t0 += x['dur']
    d['dur'] = round(t0, 4)
    if g['rpg'].get('viral') and d.get('rpg', {}).get('sfx') and len(cortes) + 1 == len(d['segs']):   # 27/12: los efectos siguen a su escena (cada trozo de mp3 añade ~0,03 s)
        ini = [0] + cortes; d['rpg']['sfx'] = [[round(t + d['segs'][k]['start'] - ini[k], 3), y] for t, y in d['rpg']['sfx'] for k in [max(i for i, c in enumerate(ini) if c <= t + .06)]]
    json.dump(d, open(jp, 'w'), ensure_ascii=False)

# 5) render
os.makedirs(f'{R}/rpg/out', exist_ok=True); o = f'{R}/rpg/out/{gid}'
if '--png' in sys.argv:
    run('node', 'render.mjs', 'Short1', f'{o}_mudo.mp4', '--d', gid, '--v', '--png', sys.argv[sys.argv.index('--png') + 1], cwd=f'{R}/rpg'); sys.exit()
VIR = bool(g.get('rpg', {}).get('viral')); FPS = 30 if VIR else 24   # 27/12: estilo HD a 30 fps
DT = json.load(open(f'{R}/rpg/page/data/{gid}/Short1.json'))['dur']; NT = 4; cs = [round(DT * k / NT * FPS) / FPS for k in range(NT + 1)]
# 22/12: ningún trozo empieza a mitad de una transición (necesita el último fotograma de la escena anterior)
_ini = [x['start'] for x in json.load(open(f'{R}/rpg/page/data/{gid}/Short1.json'))['segs'][1:]]
for _k in range(1, NT):
    for _x in _ini:
        if _x - .1 < cs[_k] < _x + .75: cs[_k] = round((_x + .8) * FPS) / FPS
ps = [subprocess.Popen(['node', 'render.mjs', 'Short1', f'{o}_p{k}.mp4', '--d', gid, '--v', '--desde', str(cs[k]), '--hasta', str(cs[k + 1]), '--fps', str(FPS)], cwd=f'{R}/rpg') for k in range(NT)]
if any(p.wait() for p in ps): sys.exit('fallo en un trozo del render')
open(f'{o}_lista.txt', 'w').write(''.join(f"file '{o}_p{k}.mp4'\n" for k in range(NT)))
run('ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'{o}_lista.txt', '-c', 'copy', f'{o}_mudo.mp4')
run('node', 'render.mjs', 'Short1', f'{o}_ev.mp4', '--d', gid, '--v', '--png', '0.1', cwd=f'{R}/rpg')   # escribe el .ev.json de la línea de tiempo entera
os.replace(f'{o}_ev.ev.json', f'{o}_mudo.ev.json')
run('python3', 'audio_rpg.py', f'page/data/{gid}/Short1.json', f'{o}_mudo.ev.json', VD, f'{o}.wav', cwd=f'{R}/rpg')
run('sh', f'{R}/remotion/audio/unir.sh', f'{o}_mudo.mp4', f'{o}.wav', f'{o}_mix.mp4')
os.makedirs(f'{R}/videos', exist_ok=True)
run('ffmpeg', '-v', 'error', '-y', '-i', f'{o}_mix.mp4', '-vf', ('fps=12,fps=24,' if '--doce' in sys.argv else '') + ('null' if VIR else 'scale=1080:1920:flags=neighbor'), '-c:v', 'libx264', '-preset', 'medium', '-b:v', '12M' if VIR else '9M', '-maxrate', '16M' if VIR else '12M', '-bufsize', '18M',   # 22/12: el sandbox cambiaba crf 17 por crf 14 (105 MB por Short)
    '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', f'{R}/videos/{gid}.mp4')
print('OK', f'videos/{gid}.mp4', dur(f'{R}/videos/{gid}.mp4'))
