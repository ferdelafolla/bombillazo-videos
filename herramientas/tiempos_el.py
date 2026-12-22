"""Rellena "at" de cada escena y voces/<id>.tiempos.json a partir de las palabras de ElevenLabs (22/12/2026).
Uso: python3 herramientas/tiempos_el.py guiones/<id>.json palabras.json   (palabras: [[texto, inicio], ...] o la lista "words" de ElevenLabs)"""
import json, sys, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
gp, wp = sys.argv[1], sys.argv[2]; g = json.load(open(gp)); W = json.load(open(wp))
W = [(w['text'], w['start']) if isinstance(w, dict) else tuple(w) for w in W]
W = [w for w in W if w[0].strip()]
esc = [e for c in g['capitulos'] for e in c['escenas']]; i = 0; st = []; dur = None
for k, e in enumerate(esc):
    n = len(e['texto'].split()); ws = W[i:i + n]; i += n
    s0 = 0 if k == 0 else round(ws[0][1] - .12, 3); st.append(s0)
    e['at'] = [round(w[1] - s0, 3) for w in ws]
    assert [w[0] for w in ws] == e['texto'].split(), (ws, e['texto'])
assert i == len(W), (i, len(W))
json.dump(g, open(gp, 'w'), ensure_ascii=False, indent=1)
json.dump({'voz': 'elevenlabs', 'startSeconds': st}, open(f"{R}/voces/{g['id']}.tiempos.json", 'w'))
print(st)
