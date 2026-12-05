"""Publica en Instagram (Reels) y TikTok sin Metricool (05/12/2026).
Pedidos: publicar/instagram/<id>.json y publicar/tiktok/<id>.json; el resultado queda en <id>.hecho.json.
JSON: {"video": "videos/x.mp4", "texto": "...", "publicar": "2026-12-05T20:15:00+01:00" (no se publica antes de esa hora),
       "miniatura": "miniaturas/x.jpg" (Instagram, opcional), "titulo": "..." (TikTok), "ia": true}
Secretos del repo:
  Instagram (API de Instagram con inicio de sesión de Instagram, cuenta profesional): IG_USER_ID, IG_TOKEN
  TikTok (Content Posting API, publicación directa): TT_CLIENT_KEY, TT_CLIENT_SECRET, TT_REFRESH_TOKEN
Sin secretos no se marca nada: los pedidos siguen pendientes y salen en cuanto estén las claves.
El vídeo se pasa a Instagram por su URL raw de GitHub fijada al commit actual (el repo es público)."""
import datetime, glob, json, os, subprocess, sys, time, urllib.parse, urllib.request

REPO = os.environ.get('GITHUB_REPOSITORY', 'ferdelafolla/bombillazo-videos')
SHA = os.environ.get('GITHUB_SHA') or subprocess.check_output(['git', 'rev-parse', 'HEAD'], text=True).strip()
raw = lambda p: f'https://raw.githubusercontent.com/{REPO}/{SHA}/{p}'
ahora = datetime.datetime.now(datetime.timezone.utc)

def pendientes(red):
    for f in sorted(glob.glob(f'publicar/{red}/*.json')):
        if f.endswith('.hecho.json') or os.path.exists(f[:-5] + '.hecho.json'):
            continue
        p = json.load(open(f))
        if p.get('publicar') and datetime.datetime.fromisoformat(p['publicar']).astimezone(datetime.timezone.utc) > ahora:
            print('aún no toca:', f, p['publicar']); continue
        yield f, p

def http(url, data=None, headers=None, method=None):
    if isinstance(data, dict):
        data = urllib.parse.urlencode(data).encode()
    req = urllib.request.Request(url, data=data, headers=headers or {}, method=method)
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            return json.loads(r.read() or b'{}')
    except urllib.error.HTTPError as e:
        raise RuntimeError(f'{e.code} {e.read()[:600]!r}')

def guarda(f, out):
    json.dump(out, open(f[:-5] + '.hecho.json', 'w'), ensure_ascii=False, indent=1); print(f, out)

fallos = 0
# —— Instagram Reels ——
IG_USER, IG_TOKEN = os.environ.get('IG_USER_ID'), os.environ.get('IG_TOKEN')
ig = list(pendientes('instagram'))
if ig and not (IG_USER and IG_TOKEN):
    print('FALTAN IG_USER_ID / IG_TOKEN. Pendientes:', [f for f, _ in ig]); ig = []
for f, p in ig:
    G = 'https://graph.instagram.com/v21.0'
    try:
        q = {'media_type': 'REELS', 'video_url': raw(p['video']), 'caption': p.get('texto', ''), 'share_to_feed': 'true', 'access_token': IG_TOKEN}
        if p.get('miniatura'): q['cover_url'] = raw(p['miniatura'])
        cid = http(f'{G}/{IG_USER}/media', q)['id']
        for _ in range(60):
            st = http(f'{G}/{cid}?fields=status_code,status&access_token={IG_TOKEN}')
            if st.get('status_code') == 'FINISHED': break
            if st.get('status_code') in ('ERROR', 'EXPIRED'): raise RuntimeError(f'contenedor {st}')
            time.sleep(10)
        mid = http(f'{G}/{IG_USER}/media_publish', {'creation_id': cid, 'access_token': IG_TOKEN})['id']
        link = http(f'{G}/{mid}?fields=permalink&access_token={IG_TOKEN}').get('permalink')
        guarda(f, {'id': mid, 'url': link, 'via': 'api'})
    except Exception as e:
        fallos += 1; guarda(f, {'error': str(e)})

# —— TikTok (publicación directa con FILE_UPLOAD) ——
TT = {k: os.environ.get(k) for k in ('TT_CLIENT_KEY', 'TT_CLIENT_SECRET', 'TT_REFRESH_TOKEN')}
tk = list(pendientes('tiktok'))
if tk and not all(TT.values()):
    print('FALTAN TT_CLIENT_KEY / TT_CLIENT_SECRET / TT_REFRESH_TOKEN. Pendientes:', [f for f, _ in tk]); tk = []
if tk:
    try:
        tok = http('https://open.tiktokapis.com/v2/oauth/token/', {'client_key': TT['TT_CLIENT_KEY'], 'client_secret': TT['TT_CLIENT_SECRET'],
                   'grant_type': 'refresh_token', 'refresh_token': TT['TT_REFRESH_TOKEN']}, {'Content-Type': 'application/x-www-form-urlencoded'})['access_token']
    except Exception as e:
        print('TikTok: no se pudo renovar el token:', e); tk = []; fallos += 1
for f, p in tk:
    H = {'Authorization': f'Bearer {tok}', 'Content-Type': 'application/json; charset=UTF-8'}
    try:
        info = http('https://open.tiktokapis.com/v2/post/publish/creator_info/query/', b'{}', H)
        niveles = info.get('data', {}).get('privacy_level_options', [])
        priv = 'PUBLIC_TO_EVERYONE' if 'PUBLIC_TO_EVERYONE' in niveles else (niveles[0] if niveles else 'SELF_ONLY')
        size = os.path.getsize(p['video'])
        body = {'post_info': {'title': (p.get('texto') or p.get('titulo', ''))[:2200], 'privacy_level': priv, 'disable_comment': False, 'disable_duet': False,
                              'disable_stitch': False, 'video_cover_timestamp_ms': 300, 'is_aigc': bool(p.get('ia', True))},
                'source_info': {'source': 'FILE_UPLOAD', 'video_size': size, 'chunk_size': size, 'total_chunk_count': 1}}
        d = http('https://open.tiktokapis.com/v2/post/publish/video/init/', json.dumps(body).encode(), H)['data']
        http(d['upload_url'], open(p['video'], 'rb').read(), {'Content-Type': 'video/mp4', 'Content-Range': f'bytes 0-{size - 1}/{size}', 'Content-Length': str(size)}, 'PUT')
        estado = {}
        for _ in range(40):
            estado = http('https://open.tiktokapis.com/v2/post/publish/status/fetch/', json.dumps({'publish_id': d['publish_id']}).encode(), H).get('data', {})
            if estado.get('status') in ('PUBLISH_COMPLETE', 'FAILED'): break
            time.sleep(8)
        if estado.get('status') == 'FAILED': raise RuntimeError(f'TikTok: {estado}')
        guarda(f, {'publish_id': d['publish_id'], 'privacidad': priv, 'estado': estado.get('status'), 'via': 'api'})
    except Exception as e:
        fallos += 1; guarda(f, {'error': str(e)})
sys.exit(1 if fallos else 0)
