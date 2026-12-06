"""Sort each difficulty tier in interviewOrder-v2.json by the topic's concept sequence (tools/concepts.py)."""
import json, glob, re, sys, os
sys.path.insert(0, os.path.dirname(__file__)); from concepts import C
B = os.path.join(os.path.dirname(__file__), '..')
bank = json.load(open(f'{B}/../../src/data/interviewPractice.json'))
text = {q['id']: (q['title'] + ' ' + ' '.join(q.get('keyPoints', []))).lower() for t in bank['topics'] for q in t['questions']}
for f in glob.glob(f'{B}/new-questions/*.json') + glob.glob(f'{B}/disciplines/*.json'):
    for q in json.load(open(f))['questions']: text[q['id']] = (q['title'] + ' ' + ' '.join(q['keyPoints'])).lower()
titles = {}
for t in bank['topics']:
    for q in t['questions']: titles[q['id']] = q['title'].lower()
for f in glob.glob(f'{B}/new-questions/*.json') + glob.glob(f'{B}/disciplines/*.json'):
    for q in json.load(open(f))['questions']: titles[q['id']] = q['title'].lower()
o = json.load(open(f'{B}/interviewOrder-v2.json'))
for t, tiers in o.items():
    cs = C.get(t, [])
    def rank(i):
        title = titles[i]
        for src in (title, text[i]):
            for n, (_, rx) in enumerate(cs):
                if re.search(rx, src): return n
        return len(cs)
    for d in tiers: tiers[d] = sorted(tiers[d], key=lambda i: (rank(i), tiers[d].index(i)))
json.dump(o, open(f'{B}/interviewOrder-v2.json', 'w'), indent=1)
