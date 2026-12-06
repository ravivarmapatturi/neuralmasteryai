"""Build interview-bank-v2 files: new questions with grounded sources, difficulty map, order, coverage report."""
import json, re, os, glob, collections
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
H = os.path.dirname(os.path.abspath(__file__)); R = f'{H}/repos'
P = '/home/ravivarma/Documents/DREAM_PROJECT/neuralmastery/platform-vite-pilot'
OUT = f'{P}/docs/interview-bank-v2'; os.makedirs(f'{OUT}/new-questions', exist_ok=True); os.makedirs(f'{OUT}/disciplines', exist_ok=True)
bank = json.load(open(f'{P}/src/data/interviewPractice.json')); order = json.load(open(f'{P}/src/data/interviewOrder.json'))
cat = json.load(open(f'{H}/catalog.json'))
# extra catalogue entries: yangshun behavioral + system design pages, low-level-design + DataExpert headings (reference only where unlicensed / GPL)
for p in glob.glob(f'{R}/yangshun__tech-interview-handbook/apps/website/contents/*.md'):
    for m in re.finditer(r'^#{1,3} (.+)$', open(p).read(), re.M):
        cat.append(dict(q=os.path.basename(p)[:-3] + ': ' + m.group(1), repo='yangshun/tech-interview-handbook', path=os.path.relpath(p, f'{R}/yangshun__tech-interview-handbook'), licence='MIT', use='adapted'))
for p in glob.glob(f'{R}/ashishps1__awesome-low-level-design/**/*.md', recursive=True)[:400]:
    for m in re.finditer(r'^#{1,3} (.+)$', open(p, errors='ignore').read(), re.M):
        cat.append(dict(q=m.group(1), repo='ashishps1/awesome-low-level-design', path=os.path.relpath(p, f'{R}/ashishps1__awesome-low-level-design'), licence='GPL-3.0', use='topic-reference'))
for p in glob.glob(f'{R}/DataExpert-io__data-engineer-handbook/**/*.md', recursive=True)[:300]:
    for m in re.finditer(r'^#{1,3} (.+)$', open(p, errors='ignore').read(), re.M):
        cat.append(dict(q=m.group(1), repo='DataExpert-io/data-engineer-handbook', path=os.path.relpath(p, f'{R}/DataExpert-io__data-engineer-handbook'), licence='no licence file', use='topic-reference'))
for c in cat: c['url'] = f"https://github.com/{c['repo']}/blob/HEAD/{c['path']}"

PREF = {
 'deep-learning': ['alexeygrigorev/data-science-interviews', 'andrewekhalel/MLQuestions', 'youssefHosni/Data-Science-Interview-Questions-Answers'],
 'math-classical-ml': ['alexeygrigorev/data-science-interviews', 'andrewekhalel/MLQuestions', 'youssefHosni/Data-Science-Interview-Questions-Answers'],
 'mathematics': ['alexeygrigorev/data-science-interviews', 'andrewekhalel/MLQuestions', 'youssefHosni/Data-Science-Interview-Questions-Answers', 'KalyanKS-NLP/LLM-Interview-Questions-and-Answers-Hub'],
 'production-mlops': ['Devinterview-io/mlops-interview-questions', 'alexeygrigorev/data-science-interviews'],
 'dsa': ['yangshun/tech-interview-handbook'],
 'cs-fundamentals': ['bregman-arie/devops-exercises', 'donnemartin/system-design-primer', 'OBenner/data-engineering-interview-questions'],
 'software-engineering': ['bregman-arie/devops-exercises', 'ashishps1/awesome-low-level-design', 'yangshun/tech-interview-handbook'],
 'distributed-systems': ['donnemartin/system-design-primer'],
 'cloud-infrastructure': ['bregman-arie/devops-exercises'],
 'observability-sre': ['bregman-arie/devops-exercises', 'donnemartin/system-design-primer'],
 'security-engineering': ['bregman-arie/devops-exercises', 'llmgenai/LLMInterviewQuestions', 'donnemartin/system-design-primer'],
 'data-engineering': ['OBenner/data-engineering-interview-questions', 'DataExpert-io/data-engineer-handbook'],
 'performance-engineering': ['donnemartin/system-design-primer', 'bregman-arie/devops-exercises', 'KalyanKS-NLP/LLM-Interview-Questions-and-Answers-Hub'],
 'architecture-decisions': ['donnemartin/system-design-primer', 'KalyanKS-NLP/LLM-Interview-Questions-and-Answers-Hub', 'llmgenai/LLMInterviewQuestions'],
 'behavioral': ['yangshun/tech-interview-handbook'],
 'system-design': ['alexeygrigorev/data-science-interviews', 'donnemartin/system-design-primer', 'khangich/machine-learning-interview'],
}
LLM = ['KalyanKS-NLP/LLM-Interview-Questions-and-Answers-Hub', 'llmgenai/LLMInterviewQuestions', 'Devinterview-io/llms-interview-questions']
vec = TfidfVectorizer(stop_words='english', ngram_range=(1, 2), sublinear_tf=True).fit([c['q'] for c in cat])
CV = vec.transform([c['q'] for c in cat])

LIC = {'jwasham/coding-interview-university':'CC BY-SA 4.0','alexeygrigorev/data-science-interviews':'CC BY 4.0','KalyanKS-NLP/LLM-Interview-Questions-and-Answers-Hub':'Apache-2.0','donnemartin/system-design-primer':'CC BY 4.0',
 'yangshun/tech-interview-handbook':'MIT','bregman-arie/devops-exercises':'CC BY-NC-ND 3.0','ashishps1/awesome-low-level-design':'GPL-3.0','ashishps1/awesome-system-design-resources':'GPL-3.0'}
SEC=[]
for d in glob.glob(f'{R}/*/'):
    repo=os.path.basename(d.rstrip('/')).replace('__','/',1)
    for p in glob.glob(d+'**/*.md', recursive=True):
        if os.path.getsize(p)>3_000_000 or re.search(r'README-(zh|ja|ko|es|fr|de|pt|ru|ar|th|tr|it|id|pl|vi|bn|ua|he|fa)', p): continue
        t=open(p,errors='ignore').read()
        parts=re.split(r'(?m)^(?=#{1,4} )|(?=<summary>)', t)
        for part in parts:
            head=re.sub(r'<[^>]+>|[#*`]','',part.split('\n',1)[0]).strip()
            if len(part)<40 or not head: continue
            SEC.append(dict(repo=repo,path=os.path.relpath(p,d),head=head[:200],text=re.sub(r'<[^>]+>',' ',part[:1500])))
SV=TfidfVectorizer(stop_words='english',ngram_range=(1,2),sublinear_tf=True,min_df=1,max_features=400000).fit([x['head']+' '+x['text'] for x in SEC])
SM=SV.transform([x['head']+' '+x['text'] for x in SEC])
SH=SV.transform([x['head'] for x in SEC])
def source(topic, title, kps=''):
    repos=set(PREF.get(topic, LLM))
    idx=list(range(len(SEC)))
    q=SV.transform([title+' '+kps])
    import numpy as _np
    bonus=_np.array([0.04 if SEC[i]['repo'] in repos else 0.0 for i in idx])
    s=0.6*cosine_similarity(q,SH)[0]+0.4*cosine_similarity(q,SM)[0]+bonus
    j=idx[s.argmax()]; x=SEC[j]; sim=float(s.max())
    lic=LIC.get(x['repo'],'no licence file')
    stop={'what','which','when','with','your','does','from','into','that','this','and','the','how','why','are','for','use','would','you','difference','between','explain','compare','its'}
    tw={w for w in re.findall(r'[a-z0-9+/-]{3,}',title.lower()) if w not in stop}
    hw=set(re.findall(r'[a-z0-9+/-]{3,}',x['head'].lower()))
    overlap=sorted(tw&hw)
    if len(overlap)>=1 and sim>=0.08: sim=max(sim,0.22)
    use=('adapted' if lic in ('CC BY 4.0','Apache-2.0','MIT') else 'topic-reference') if sim>=0.22 else 'unverified-match'
    return dict(repo=x['repo'],path=x['path'],url=f"https://github.com/{x['repo']}/blob/HEAD/{x['path']}",licence=lic,use=use,sourceQuestion=x['head'],similarity=round(float(s.max()),2),sharedTerms=overlap,matchQuality=('strong' if float(s.max())>=0.3 else 'weak' if use!='unverified-match' else 'none'))

def _old_source(topic, title):
    repos = PREF.get(topic, LLM)
    idx = [i for i, c in enumerate(cat) if c['repo'] in repos]
    s = cosine_similarity(vec.transform([title]), CV[idx])[0]
    j = idx[s.argmax()]; c = cat[j]; sim = float(s.max())
    use = c['use'] if sim >= 0.2 else 'topic-reference'
    return dict(repo=c['repo'], path=c['path'], url=c['url'], licence=c['licence'], use=use,
                sourceQuestion=c['q'][:200], similarity=round(sim, 2))
LEVEL = {'easy': 'junior', 'medium': 'mid', 'hard': 'senior'}
def parse(path):
    out = collections.defaultdict(list); topic = None
    for line in open(path):
        line = line.strip()
        if line.startswith('## '): topic = line[3:].strip(); continue
        if not line: continue
        d, title, ans, kps = [x.strip() for x in line.split(' | ', 3)]
        slug = re.sub(r'[^a-z0-9]+', '-', title.lower()).strip('-')[:60]
        src = source(topic, title, kps.replace(' ; ',' '))
        out[topic].append(dict(id=f'v2:{topic}:{slug}', title=title, answer=ans, keyPoints=[k.strip() for k in kps.split(' ; ')],
                               level=LEVEL[d], difficulty=d, source=src, sourceUrl=src['url']))
    return out
existing_ids = {t['id'] for t in bank['topics']}
new = collections.defaultdict(list); disc = collections.defaultdict(list)
for f in ['q_existing.txt', 'q_new1.txt', 'q_new2.txt', 'q_fill1.txt', 'q_fill2.txt']:
    for k, v in parse(f'{H}/{f}').items():
        (new if k in existing_ids else disc)[k].extend(v)
# drop duplicate ids within a topic (keep first)
for d in (new, disc):
    for k in d:
        seen=set(); d[k]=[q for q in d[k] if not (q['id'] in seen or seen.add(q['id']))]
# 1. new questions for existing topics
for t, qs in new.items():
    json.dump({'topicId': t, 'questions': qs}, open(f'{OUT}/new-questions/{t}.json', 'w'), indent=2, ensure_ascii=False)
# 2. new discipline topic objects
META = {
 'dsa': ('Data structures and algorithms', 'Arrays, hashing, trees, graphs, heaps, dynamic programming and the patterns coding rounds test.'),
 'cs-fundamentals': ('CS fundamentals', 'Operating systems, networking and databases: what happens under the code.'),
 'software-engineering': ('Software engineering', 'Design principles, patterns, testing, APIs, Python idioms and low-level design.'),
 'distributed-systems': ('Distributed systems and system design', 'Scaling, caching, queues, consistency, replication, sharding and classic designs.'),
 'cloud-infrastructure': ('Cloud and infrastructure', 'Containers, Kubernetes, CI/CD, infrastructure as code, IAM and deploying model services.'),
 'observability-sre': ('Observability and SRE', 'Logs, metrics, traces, SLOs, alerting, incidents and capacity planning.'),
 'security-engineering': ('Security engineering', 'Authentication, authorisation, secrets, web risks and LLM-specific security.'),
 'data-engineering': ('Data engineering', 'Pipelines, warehouses, lakehouses, streaming, data quality and ingestion for RAG.'),
 'performance-engineering': ('Performance engineering', 'Latency, throughput, profiling, load testing and the roofline model.'),
 'architecture-decisions': ('Architecture and technical decisions', 'Trade-offs, ADRs and choosing between real alternatives.'),
 'mathematics': ('Mathematics for ML', 'Linear algebra, calculus, probability, statistics and information theory behind models.'),
}
for k, qs in disc.items():
    title, about = META[k]
    json.dump({'id': k, 'title': title, 'group': 'engineering', 'about': about, 'questions': qs}, open(f'{OUT}/disciplines/{k}.json', 'w'), indent=2, ensure_ascii=False)
# 3. difficulty for every existing question + v2 order (easy -> medium -> hard, keeping existing order within tier)
DIFF = {'mid': 'medium', 'senior': 'hard', 'staff': 'hard'}
diffmap = {q['id']: DIFF[q['level']] for t in bank['topics'] for q in t['questions']}
json.dump(diffmap, open(f'{OUT}/existing-difficulty.json', 'w'), indent=1)
def ids_of(v):
    if isinstance(v, list): return [x if isinstance(x, str) else x.get('id') for x in v]
    if isinstance(v, dict): return ids_of(v.get('order') or v.get('ids') or v.get('questions') or [])
    return []
order2 = {}
for t in bank['topics']:
    base = ids_of(order.get(t['id'], [])) or [q['id'] for q in t['questions']]
    base += [q['id'] for q in t['questions'] if q['id'] not in base]
    newq = new.get(t['id'], [])
    tiers = {'easy': [q['id'] for q in newq if q['difficulty'] == 'easy'], 'medium': [], 'hard': []}
    for q in newq:
        if q['difficulty'] != 'easy': tiers[q['difficulty']].append(q['id'])
    for i in base: tiers[diffmap[i]].append(i)
    order2[t['id']] = tiers
for k, qs in disc.items():
    order2[k] = {d: [q['id'] for q in qs if q['difficulty'] == d] for d in ('easy', 'medium', 'hard')}
json.dump(order2, open(f'{OUT}/interviewOrder-v2.json', 'w'), indent=1)
# 4. stats + coverage report data
allq = [q for v in list(new.values()) + list(disc.values()) for q in v]
stats = {'new_for_existing': {t: dict(collections.Counter(q['difficulty'] for q in v)) for t, v in new.items()},
         'disciplines': {t: dict(collections.Counter(q['difficulty'] for q in v)) for t, v in disc.items()},
         'total_new': len(allq), 'grounding': dict(collections.Counter(q['source']['use'] for q in allq)),
         'repos': dict(collections.Counter(q['source']['repo'] for q in allq))}
json.dump(stats, open(f'{H}/stats.json', 'w'), indent=1)
print(json.dumps(stats, indent=1))
