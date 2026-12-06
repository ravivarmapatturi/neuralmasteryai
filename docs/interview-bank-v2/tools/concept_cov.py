import json, glob, re, collections, sys, os
sys.path.insert(0, os.path.dirname(__file__)); from concepts import C
B = os.path.join(os.path.dirname(__file__), '..')
bank = json.load(open(f'{B}/../../src/data/interviewPractice.json'))
DIFF = {'mid': 'medium', 'senior': 'hard', 'staff': 'hard'}
Q = collections.defaultdict(list)
for t in bank['topics']:
    for q in t['questions']: Q[t['id']].append((q['title'] + ' ' + ' '.join(q.get('keyPoints', [])), DIFF[q['level']]))
for f in glob.glob(f'{B}/new-questions/*.json') + glob.glob(f'{B}/disciplines/*.json'):
    d = json.load(open(f)); tid = d.get('topicId') or d['id']
    for q in d['questions']: Q[tid].append((q['title'] + ' ' + ' '.join(q['keyPoints']), q['difficulty']))
res = {}
for t, cs in C.items():
    rows = []
    for name, rx in cs:
        hits = collections.Counter(d for txt, d in Q[t] if re.search(rx, txt.lower()))
        rows.append((name, hits['easy'], hits['medium'], hits['hard']))
    res[t] = rows
json.dump(res, open(f'{B}/tools/concept_coverage.json', 'w'), indent=0)
if __name__ == '__main__':
    for t, rows in res.items():
        miss = [n for n, e, m, h in rows if e == 0]
        print(f'{t} ({len(rows)} concepts, {len(miss)} without easy): ' + '; '.join(miss))
