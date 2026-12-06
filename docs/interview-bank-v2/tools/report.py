import json, glob, os, collections, re
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
H = os.path.dirname(os.path.abspath(__file__))
P = '/home/ravivarma/Documents/DREAM_PROJECT/neuralmastery/platform-vite-pilot'; OUT = f'{P}/docs/interview-bank-v2'
audit = json.load(open(f'{H}/audit.json')); stats = json.load(open(f'{H}/stats.json'))
bank = json.load(open(f'{P}/src/data/interviewPractice.json'))
v2 = collections.defaultdict(list)
for f in glob.glob(f'{OUT}/new-questions/*.json') + glob.glob(f'{OUT}/disciplines/*.json'):
    d = json.load(open(f)); v2[d.get('topicId') or d['id']] += d['questions']
allq = [q for v in v2.values() for q in v]
docs = [q['title'] + ' ' + ' '.join(q['keyPoints']) for q in allq]
gaps_all = [c['q'] for v in audit.values() for c in v['gaps']]
vec = TfidfVectorizer(stop_words='english', ngram_range=(1, 2), sublinear_tf=True).fit(docs + gaps_all)
existing_counts = {t['id']: collections.Counter({'mid': 'medium', 'senior': 'hard', 'staff': 'hard'}[q['level']] for q in t['questions']) for t in bank['topics']}
rows = []; remaining = {}
for topic in sorted(set(audit) | set(v2)):
    a = audit.get(topic, {'covered': 0, 'gaps': []}); gaps = a['gaps']
    mine = [d for q, d in zip(allq, docs) if q['id'].split(':')[1] == topic]
    filled = 0; left = []
    if gaps and mine:
        S = cosine_similarity(vec.transform([g['q'] for g in gaps]), vec.transform(mine)).max(1)
        for g, s in zip(gaps, S):
            if s >= 0.2: filled += 1
            else: left.append(g['q'])
    else: left = [g['q'] for g in gaps]
    ex = existing_counts.get(topic, collections.Counter()); nw = collections.Counter(q['difficulty'] for q in v2.get(topic, []))
    rows.append((topic, sum(ex.values()), nw['easy'], nw['medium'], nw['hard'], ex['medium'] + nw['medium'], ex['hard'] + nw['hard'], len(gaps), filled, len(left)))
    # keep distinct remaining concepts, shortest first, deduplicated by first 40 chars
    seen = set(); uniq = []
    for q in sorted(left, key=len):
        k = re.sub(r'[^a-z]', '', q.lower())[:40]
        if k not in seen: seen.add(k); uniq.append(q)
    remaining[topic] = uniq[:15]
g = stats['grounding']
md = ['# Interview bank v2: coverage report', '',
 'Generated 2026-12-06 for the Neural Mastery interview page. Nothing in `src/` was changed.', '',
 '## What is in this folder', '',
 '- `new-questions/<topic>.json`: new questions for the 23 existing topics, in the same shape as `interviewPractice.json` questions, plus `difficulty` and `source`.',
 '- `disciplines/<id>.json`: 11 new topic objects (group `engineering`) for the engineering disciplines the site did not cover.',
 '- `existing-difficulty.json`: a difficulty for every one of the 942 existing questions (mid → medium; senior and staff → hard).',
 '- `interviewOrder-v2.json`: for every topic, ids split into `easy`, `medium` and `hard`. Within each tier the current `interviewOrder.json` order is kept, and new questions come first in their tier.', '',
 '## Field notes for the merge', '',
 '- `level`: new easy questions use `junior`, which the current UI does not know yet. Medium questions use `mid` and hard use `senior`.',
 '- `source`: `repo`, `path`, `url`, `licence`, `use`, `sourceQuestion` (the matched heading in the repo), `similarity` and `sharedTerms`. `sourceUrl` repeats `source.url`.',
 '- `source.use` means:',
 '  - `adapted`: the matched source is CC BY 4.0, Apache-2.0 or MIT, and close enough to count as the basis. Attribution is required, so show the repo link on /credits.',
 '  - `topic-reference`: the matched source exists, but its licence (CC BY-NC-ND for devops-exercises, GPL-3.0, or no licence file) does not allow copying. The source was used only to confirm the question is a standard one. Question and answer wording are original.',
 '  - `unverified-match`: no close question was found in the cloned repos. The answer was written from standard knowledge and needs a human review before publishing.',
 f"- Grounding totals: adapted {g.get('adapted',0)}, topic-reference {g.get('topic-reference',0)}, unverified-match {g.get('unverified-match',0)} (out of {stats['total_new']}).", '',
 '## Counts and gaps per topic', '',
 '"Source gaps" = questions found in the source repos that the existing 942 questions do not cover (TF-IDF screen, cosine below 0.18). "Filled" = of those, how many a new v2 question now covers (cosine at least 0.2). The screen is lexical, so treat it as a guide, not an exact count.', '',
 '| Topic | Existing | New easy | New medium | New hard | Total medium | Total hard | Source gaps | Filled | Still open |', '|---|---|---|---|---|---|---|---|---|---|']
for r in sorted(rows, key=lambda r: (r[1] == 0, r[0])):
    md.append('| ' + ' | '.join(str(x) for x in r) + ' |')
md += ['', '## Notable gaps still open (sample from the source repos)', '']
for t, qs in remaining.items():
    if qs: md += [f'**{t}**: ' + ' · '.join(q[:90] for q in qs[:10]), '']
md += ['## Repositories used', '']
for repo, n in sorted(stats['repos'].items(), key=lambda x: -x[1]):
    md.append(f'- https://github.com/{repo}: matched source for {n} questions')
md += ['', 'Cloned and checked but not matched: chiphuyen/ml-interviews-book, ashishps1/awesome-system-design-resources, DataExpert-io/data-engineer-handbook.', '',
 '## Honest limits', '',
 '- The existing bank had no beginner questions, so most new questions are easy. 248 new questions is not a complete fill: devops-exercises alone lists more than 1,900 tool-specific items. The cloud, CS-fundamentals and data-engineering banks cover the core concepts, not every tool.',
 '- Thin new banks to grow next: performance engineering (6), architecture decisions (7), mathematics (8) and observability (10). Existing topics with only 1–2 new questions: multi-agent, protocols, safety, system-design and behavioral. Their existing questions start at medium.',
 '- Topics with no new questions: coding, debug, sandboxes, evidence-reverse-engineering and cost-capacity. These are scenario or practical rounds, and no open-source repo had beginner material for them.',
 '- The source links were matched automatically. Spot-check the `unverified-match` items and a sample of the rest before publishing.']
open(f'{OUT}/coverage-report.md', 'w').write('\n'.join(md))
print('\n'.join(md[:60]))
