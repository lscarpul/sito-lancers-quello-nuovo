#!/usr/bin/env python3
"""Scarica gli ultimi post Instagram dei Lancers e riscrive data/instagram.js.

Usa l'API ufficiale di Instagram ("Instagram API with Instagram Login"): serve un token
dell'account @lancersbaseball1982 (account professionale, Business o Creator).
Il token si passa nella variabile d'ambiente IG_TOKEN (su GitHub è il secret IG_TOKEN).

  IG_TOKEN=... python3 tools/aggiorna_instagram.py            # aggiorna i post
  IG_TOKEN=... python3 tools/aggiorna_instagram.py --rinnova  # rinnova anche il token (vale 60 giorni)

Le foto vengono salvate in images/instagram/ perché i link di Instagram scadono dopo pochi giorni.
"""
import datetime as DT
import io
import json
import os
import sys
import urllib.parse
import urllib.request

D = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
ACCOUNT = 'lancersbaseball1982'
QUANTI = 8
API = 'https://graph.instagram.com'
CARTELLA = 'images/instagram/'


def get(url, params):
    with urllib.request.urlopen(url + '?' + urllib.parse.urlencode(params), timeout=40) as r:
        return json.load(r)


def scarica_foto(url, dest):
    with urllib.request.urlopen(url, timeout=60) as r:
        dati = r.read()
    try:
        from PIL import Image
        im = Image.open(io.BytesIO(dati)).convert('RGB')
        im.thumbnail((720, 720))
        im.save(D + dest, 'JPEG', quality=82, optimize=True, progressive=True)
    except ImportError:
        open(D + dest, 'wb').write(dati)


def main():
    token = os.environ.get('IG_TOKEN', '').strip()
    if not token:
        print('IG_TOKEN mancante: niente da aggiornare.')
        return 0
    if '--rinnova' in sys.argv:
        r = get(API + '/refresh_access_token', {'grant_type': 'ig_refresh_token', 'access_token': token})
        giorni = int(r.get('expires_in', 0)) // 86400
        print('Token rinnovato, valido ancora %d giorni.' % giorni)
        if r.get('access_token') and r['access_token'] != token and os.environ.get('GITHUB_OUTPUT'):
            # il token è cambiato: il workflow lo salva di nuovo nel secret
            print('::add-mask::' + r['access_token'])
            open(os.environ['GITHUB_OUTPUT'], 'a').write('nuovo_token=%s\n' % r['access_token'])
        token = r.get('access_token') or token
    r = get(API + '/me/media', {'fields': 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp',
                                'limit': QUANTI, 'access_token': token})
    os.makedirs(D + CARTELLA, exist_ok=True)
    post, tenere = [], set()
    for m in r.get('data', [])[:QUANTI]:
        src = m.get('thumbnail_url') if m.get('media_type') == 'VIDEO' else m.get('media_url')
        if not src:
            continue
        nome = CARTELLA + m['id'] + '.jpg'
        if not os.path.exists(D + nome):
            scarica_foto(src, nome)
        tenere.add(os.path.basename(nome))
        post.append({'id': m['id'], 'link': m.get('permalink', ''), 'img': nome, 'tipo': m.get('media_type', 'IMAGE'),
                     'data': (m.get('timestamp') or '')[:10], 'testo': (m.get('caption') or '').strip()[:600]})
    if not post:
        print('Nessun post ricevuto: lascio il file com\'è.')
        return 0
    for f in os.listdir(D + CARTELLA):
        if f.endswith('.jpg') and f not in tenere:
            os.remove(D + CARTELLA + f)
    dati = {'account': ACCOUNT, 'profilo': 'https://www.instagram.com/%s/' % ACCOUNT,
            'aggiornato': DT.date.today().isoformat(), 'post': post}
    testa = ('/* ULTIMI POST INSTAGRAM – file scritto in automatico da tools/aggiorna_instagram.py: non modificarlo a mano.\n'
             '   Finché "post" è vuoto la homepage mostra solo l\'invito a seguire l\'account. */\n')
    open(D + 'data/instagram.js', 'w', encoding='utf-8').write(
        testa + 'window.LANCERS_IG = ' + json.dumps(dati, ensure_ascii=False, indent=2) + ';\n')
    print('Salvati %d post.' % len(post))
    return 0


if __name__ == '__main__':
    sys.exit(main())
