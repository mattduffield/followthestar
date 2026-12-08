#!/usr/bin/env python3
"""Stack the Stable: fetch the Bible verses the game uses, in the four languages, into tools/game-text/verses.json.

  python3 tools/game-text/fetch-verses.py

en  King James Version                       api.getbible.net (kjv)
es  Reina-Valera 1960                        BibleGateway (the same source and permission as The Journey)
ru  Синодальный перевод (public domain)      api.getbible.net (synodal)
uk  Переклад Івана Огієнка                    api.getbible.net (ukrogienko); its numbering differs for Isaiah 9:6 and Micah 5:2 (see UK_NUM)
Keys are the English reference of a single verse: "Luke 2:7". build-content.py turns this into src/play2/src/content.js.
"""
import json, os, re, html, sys, time, urllib.request, urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
# book: (getbible number, BibleGateway Spanish name)
BOOKS = {'Matthew': (40, 'Mateo'), 'Luke': (42, 'Lucas'), 'Isaiah': (23, 'Isaías'), 'Micah': (33, 'Miqueas')}
NEED = {
    'Matthew': {1: [21, 23], 2: [1, 2, 3, 4, 5, 6, 9, 10, 11, 12], 13: [55]},
    'Luke': {1: [26, 30, 38], 2: [1, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 19, 25, 26, 30]},
    'Isaiah': {9: [6]}, 'Micah': {5: [2]},
}
UK_NUM = {('Isaiah', 9, 6): (9, 5), ('Micah', 5, 2): (5, 1)}   # Ohienko numbers these verses one lower

def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    for i in range(3):
        try: return urllib.request.urlopen(req, timeout=30).read().decode('utf-8', 'ignore')
        except Exception as e:
            if i == 2: raise
            time.sleep(2)

cache = {}
def getbible(tr, book, ch):
    k = (tr, book, ch)
    if k not in cache:
        d = json.loads(get(f'https://api.getbible.net/v2/{tr}/{BOOKS[book][0]}/{ch}.json'))
        cache[k] = {int(v['verse']): re.sub(r'\s+', ' ', v['text']).strip() for v in d['verses']}
    return cache[k]

from html.parser import HTMLParser

class BG(HTMLParser):
    """BibleGateway marks each piece of a verse <span class="text Luke-2-11">; a verse in poetry comes in several pieces."""
    def __init__(self):
        super().__init__(); self.v = {}; self.cur = None; self.depth = 0; self.skip = 0
    def handle_starttag(self, tag, attrs):
        cls = dict(attrs).get('class', '') or ''
        if self.cur is None:
            m = re.search(r'\btext [A-Za-z0-9-]+?-(\d+)-(\d+)\b', cls)
            if tag == 'span' and m: self.cur = (int(m.group(1)), int(m.group(2))); self.depth = 1; return
        elif tag == 'span':
            self.depth += 1
        if self.cur is not None and (tag == 'sup' or 'chapternum' in cls or 'versenum' in cls or 'footnote' in cls): self.skip += 1
        if self.cur is not None and tag == 'br': self.v[self.cur] = self.v.get(self.cur, '') + ' '
    def handle_endtag(self, tag):
        if self.cur is None: return
        if self.skip and tag in ('sup', 'span'): self.skip -= 1
        if tag == 'span':
            self.depth -= 1
            if self.depth == 0: self.cur = None
    def handle_data(self, d):
        if self.cur is not None and not self.skip: self.v[self.cur] = self.v.get(self.cur, '') + d

def rvr(book, ch):
    k = ('rvr', book, ch)
    if k not in cache:
        page = get('https://www.biblegateway.com/passage/?search=' + urllib.parse.quote(f'{BOOKS[book][1]} {ch}') + '&version=RVR1960')
        p = BG(); p.feed(page)
        cache[k] = {v: re.sub(r'\s+', ' ', html.unescape(t)).strip() for (c, v), t in p.v.items() if c == ch}
    return cache[k]

def clean(lang, t):
    t = t.replace('\u0301', '')                                  # stress marks in the Ukrainian text
    if lang == 'en': t = t.replace('–', '-').replace('Cesar', 'Caesar')     # the usual KJV spelling
    if lang == 'ru': t = t.replace('[', '').replace(']', '')                   # the Synodal text marks some words in brackets
    if lang == 'ru': t = t.replace(' - ', ' — ')
    if lang == 'es':
        for h in ('La visita de los magos', 'Anuncio del nacimiento de Jesús', 'Nacimiento de Jesús(Mt. 1.18-25)', 'Los ángeles y los pastores'):
            t = t.replace(h, '')                                   # BibleGateway's headings, glued to the first words
        t = re.sub(r'([,;:.!?])(?=[A-Za-zÁÉÍÓÚÑáéíóúñ¿¡])', r'\1 ', t)      # lines of poetry were run together
    return re.sub(r'\s+', ' ', t).strip()

out = {'en': {}, 'es': {}, 'ru': {}, 'uk': {}}
for book, chs in NEED.items():
    for ch, vs in chs.items():
        for v in vs:
            key = f'{book} {ch}:{v}'
            out['en'][key] = getbible('kjv', book, ch)[v]
            out['ru'][key] = getbible('synodal', book, ch)[v]
            uch, uv = UK_NUM.get((book, ch, v), (ch, v))
            out['uk'][key] = getbible('ukrogienko', book, uch)[uv]
            out['es'][key] = rvr(book, ch).get(v, '')
            if not out['es'][key]: print('MISSING es', key)
for l in out:
    for k in out[l]: out[l][k] = clean(l, out[l][k])
json.dump(out, open(os.path.join(HERE, 'verses.json'), 'w'), ensure_ascii=False, indent=1)
print({k: len(v) for k, v in out.items()})
