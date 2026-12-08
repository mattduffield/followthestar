#!/usr/bin/env python3
"""Stack the Stable: build the game's text (all languages) from tools/game-text/lang/*.json and verses.json.

  python3 tools/game-text/build-content.py

Reads   tools/game-text/lang/{en,es,ru,uk}.json   every word of the game in that language (a translator edits these)
        tools/game-text/verses.json                the Bible verses (python3 tools/game-text/fetch-verses.py)
Writes  src/play2/src/questions.js                 which verse(s) go with each question (the same in every language)
        src/play2/src/lang/xx.js                   one file per language

Checks (stops with a list of problems):
  * every language has every question, with the same number of answers
  * a "finish the verse" question, with its right word put back, is really a piece of that language's verse
  * the {n}, {m}, {h} places in the interface text are the same in every language
Never edit src/play2/src/lang/*.js by hand.
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'src', 'play2', 'src')
CODES = ['en', 'es', 'ru', 'uk']
TIERS = {'l': 0, 's': 1, 'p': 2, 'w': 3}   # Little Lamb (pictures), Shepherd, Priest, Wise Man

# Little Lamb questions have pictures for answers (the first is the right one). A picture is "pieces:frame" (the pieces atlas),
# "pip:0", or the name of a loaded image (star, cloud2, card1 .. card8).
QPIC = {
    'l01': ['pieces:manger_1', 'pieces:stone_1', 'pieces:lantern_1'], 'l02': ['star', 'cloud2', 'pieces:jar_1'],
    'l03': ['pieces:lamb_1', 'pip:0'], 'l04': ['pieces:gift_1', 'pieces:stone_2', 'pieces:beam_1'],
    'l05': ['card4', 'card1', 'card7'], 'l06': ['card7', 'card3', 'card4'], 'l07': ['card8', 'card5', 'card2'],
    'l08': ['card5', 'card3', 'card6'], 'l09': ['card3', 'card7', 'card4'], 'l10': ['card6', 'card2', 'card5'],
    'l11': ['pieces:lantern_1', 'pieces:stone_1', 'pieces:beam_1'], 'l12': ['pieces:beam_1', 'pieces:stone_2', 'pieces:hay_1'],
    'l13': ['card2', 'card8', 'card6'],
}
# which verse(s) each question teaches (the verse is shown when the answer is wrong)
QSET = {
    's01': ['Luke 2:7'], 's02': ['Luke 2:7'], 's03': ['Luke 2:8'], 's04': ['Luke 2:10'], 's05': ['Matthew 2:1'], 's06': ['Matthew 2:9'],
    's07': ['Matthew 2:11'], 's08': ['Matthew 1:21'], 's09': ['Luke 2:9'], 's10': ['Matthew 2:11'], 's11': ['Luke 2:4', 'Luke 2:5'],
    's12': ['Luke 2:15'], 's13': ['Matthew 2:10'], 's14': ['Luke 2:16'], 's15': ['Luke 2:4'], 's16': ['Luke 2:11'],
    'p01': ['Matthew 2:1'], 'p02': ['Matthew 2:1', 'Matthew 2:2'], 'p03': ['Luke 2:1'], 'p04': ['Luke 2:9'], 'p05': ['Luke 2:12'],
    'p06': ['Luke 2:13', 'Luke 2:14'], 'p07': ['Matthew 2:11'], 'p08': ['Matthew 2:12'], 'p09': ['Matthew 2:3'],
    'p10': ['Matthew 2:4', 'Matthew 2:5'], 'p11': ['Matthew 1:21'], 'p12': ['Matthew 1:23'], 'p13': ['Luke 1:26'], 'p14': ['Luke 1:38'],
    'p15': ['Luke 2:25', 'Luke 2:26'], 'p16': ['Luke 2:17'],
    'w01': ['Luke 2:11'], 'w02': ['Luke 2:14'], 'w03': ['Matthew 2:2'], 'w04': ['Luke 2:19'], 'w05': ['Matthew 1:23'], 'w06': ['Matthew 1:21'],
    'w07': ['Luke 2:30'], 'w08': ['Luke 2:1'], 'w09': ['Luke 2:10'], 'w10': ['Luke 2:7'], 'w11': ['Matthew 2:11'], 'w12': ['Matthew 2:6'],
    'w13': ['Luke 2:12'], 'w14': ['Luke 2:13'], 'w15': ['Isaiah 9:6'], 'w16': ['Micah 5:2'],
    'l01': ['Luke 2:7'], 'l02': ['Matthew 2:9'], 'l03': ['Luke 2:8'], 'l04': ['Matthew 2:11'], 'l05': ['Luke 2:10'], 'l06': ['Luke 2:7'],
    'l07': ['Matthew 2:11'], 'l08': ['Luke 2:14'], 'l09': ['Matthew 2:3'], 'l10': ['Luke 2:4'], 'l11': ['Luke 2:9'], 'l12': ['Matthew 13:55'],
    'l13': ['Luke 2:30'],
}

def squash(s):
    return re.sub(r'[^\w]+', '', s.lower().replace('ё', 'е'))

langs = {c: json.load(open(os.path.join(HERE, 'lang', c + '.json'))) for c in CODES}
verses = json.load(open(os.path.join(HERE, 'verses.json')))
problems = []

for c in CODES:
    L = langs[c]; V = verses[c]
    for qid, keys in QSET.items():
        q = L['questions'].get(qid)
        if not q: problems.append(f'{c}: missing question {qid}'); continue
        if qid[0] == 'l':
            if not q.get('q'): problems.append(f'{c} {qid}: no question text')
            continue
        want = 4 if qid[0] == 'w' else 3
        if len(q['a']) != want: problems.append(f'{c} {qid}: {len(q["a"])} answers, want {want}')
        if len(set(q['a'])) != len(q['a']): problems.append(f'{c} {qid}: two answers are the same')
        if any(len(a) > 70 for a in q['a']): problems.append(f'{c} {qid}: an answer is longer than 70 characters')
        for k in keys:
            if not V.get(k): problems.append(f'{c} {qid}: no verse text for {k}')
        text = ' '.join(V.get(k, '') for k in keys)
        if qid[0] == 'w':
            cl = q.get('clause', '')
            if cl.count('____') != 1: problems.append(f'{c} {qid}: the clause needs exactly one ____')
            elif squash(cl.replace('____', q['a'][0])) not in squash(text):
                problems.append(f'{c} {qid}: "{cl.replace("____", q["a"][0])}" is not in the verse: {text}')
        elif not q.get('q'): problems.append(f'{c} {qid}: no question text')
    for extra in set(L['questions']) - set(QSET): problems.append(f'{c}: question {extra} has no verse in QSET')
    for k in L['ui']:
        a = sorted(re.findall(r'\{\w\}', L['ui'][k])); b = sorted(re.findall(r'\{\w\}', langs['en']['ui'].get(k, '')))
        if a != b: problems.append(f'{c} ui.{k}: places {a} differ from English {b}')
    for k in langs['en']['ui']:
        if k not in L['ui']: problems.append(f'{c}: ui.{k} missing')
    for sec in ('pieces', 'books'):
        if set(L[sec]) != set(langs['en'][sec]): problems.append(f'{c}: {sec} differ from English')
    if len(L['stars']) != 8 or len(L['gifts']) != 3 or len(L['levels']) != 4: problems.append(f'{c}: stars/gifts/levels count')

if problems:
    print('PROBLEMS:'); [print(' ', p) for p in problems]; sys.exit(1)

os.makedirs(os.path.join(OUT, 'lang'), exist_ok=True)
needed = sorted({k for ks in QSET.values() for k in ks} | {'Luke 2:7', 'Matthew 13:55', 'Luke 2:4', 'Luke 2:8', 'Matthew 2:11', 'Luke 2:9',
                'Matthew 2:1', 'Luke 2:30', 'Matthew 2:2', 'Luke 2:10', 'Luke 2:14', 'Luke 2:11'})
with open(os.path.join(OUT, 'questions.js'), 'w') as f:
    f.write('// GENERATED by tools/game-text/build-content.py: do not edit.\n// Which Bible verse(s) go with each question (the same in every language). The tier is the first letter: s Shepherd, p Priest, w Wise Man.\n')
    f.write('FTS.QSET = ' + json.dumps([{'id': i, 'tier': TIERS[i[0]], 'verses': k, **({'img': QPIC[i]} if i in QPIC else {})} for i, k in QSET.items()], ensure_ascii=False) + ';\n')
for c in CODES:
    L = dict(langs[c]); L['verses'] = {k: verses[c][k] for k in needed}
    with open(os.path.join(OUT, 'lang', c + '.js'), 'w') as f:
        f.write(f'// GENERATED by tools/game-text/build-content.py from tools/game-text/lang/{c}.json: do not edit.\n')
        f.write(f'(window.FTS_LANGS = window.FTS_LANGS || {{}}).{c} = ' + json.dumps(L, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('ok:', len(QSET), 'questions x', len(CODES), 'languages;', {c: os.path.getsize(os.path.join(OUT, 'lang', c + '.js')) // 1024 for c in CODES}, 'KB')
