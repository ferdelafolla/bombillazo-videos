"""Pide la publicación de un Short en YouTube, TikTok (+8 min) e Instagram (+15 min) SIN Metricool (05/12/2026).
Uso: python3 herramientas/publicar_directo.py <id> <AAAA-MM-DDTHH:MM> textos.json
textos.json: {"yt_titulo": "... #Shorts", "yt_texto": "...", "yt_tags": [...], "categoria": "SCIENCE_TECHNOLOGY|NEWS_POLITICS|SPORTS|ENTERTAINMENT",
              "comentario": "pregunta + Suscríbete 💡", "tiktok": "texto corto con hashtags", "instagram": "texto con la pregunta al final"}
Escribe publicar/youtube/<id>.json, publicar/tiktok/<id>.json y publicar/instagram/<id>.json; la Action «Subir a YouTube, Instagram y TikTok»
los publica (YouTube programado con publishAt; Instagram/TikTok en la primera pasada después de su hora, cada 30 min)."""
import datetime, json, os, sys
from zoneinfo import ZoneInfo
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
gid, hora, tx = sys.argv[1], sys.argv[2], json.load(open(sys.argv[3]))
t = datetime.datetime.fromisoformat(hora).replace(tzinfo=ZoneInfo('Europe/Madrid'))
iso = lambda d: d.isoformat(timespec='seconds')
CAT = {'SCIENCE_TECHNOLOGY': '28', 'NEWS_POLITICS': '25', 'SPORTS': '17', 'ENTERTAINMENT': '24', 'EDUCATION': '27'}
v, m = f'videos/{gid}.mp4', f'miniaturas/{gid}.jpg'
assert os.path.exists(f'{R}/{v}'), v
pedidos = {
    'youtube': {'video': v, 'titulo': tx['yt_titulo'][:100], 'descripcion': tx['yt_texto'], 'tags': tx.get('yt_tags', []), 'categoria': CAT.get(tx.get('categoria'), '27'),
                'publicar': iso(t), 'miniatura': m, 'comentario': tx.get('comentario', ''), 'ia': True},
    'tiktok': {'video': v, 'texto': tx['tiktok'], 'titulo': tx['yt_titulo'].replace(' #Shorts', ''), 'publicar': iso(t + datetime.timedelta(minutes=8)), 'ia': True},
    'instagram': {'video': v, 'texto': tx['instagram'], 'miniatura': m, 'publicar': iso(t + datetime.timedelta(minutes=15)), 'ia': True},
}
for red, p in pedidos.items():
    os.makedirs(f'{R}/publicar/{red}', exist_ok=True)
    json.dump(p, open(f'{R}/publicar/{red}/{gid}.json', 'w'), ensure_ascii=False, indent=1)
print('pedidos', gid, iso(t))
