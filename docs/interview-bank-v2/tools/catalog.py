"""Build a catalogue of interview questions from the cloned repos, with source path + licence."""
import re, json, glob, os, html
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'repos')
GH = 'https://github.com/'
cat = []
def add(repo, path, q, lic, use, diff=None):
    q = re.sub(r'<[^>]+>', '', html.unescape(q)).strip().strip('*').strip()
    q = re.sub(r'\s+', ' ', q)
    if 12 < len(q) < 260:
        rel = os.path.relpath(path, os.path.join(R, repo.replace('/', '__')))
        cat.append(dict(q=q, repo=repo, path=rel, url=f'{GH}{repo}/blob/HEAD/{rel}', licence=lic, use=use, diff=diff))

# 1. alexeygrigorev theory (CC BY 4.0) with difficulty emojis
p = f'{R}/alexeygrigorev__data-science-interviews/theory.md'
for m in re.finditer(r'^\*\*(.+?)\*\*\s*$', open(p).read(), re.M):
    t = m.group(1)
    d = 'easy' if '👶' in t else 'hard' if '🚀' in t else 'medium' if '⭐' in t else None
    if d: add('alexeygrigorev/data-science-interviews', p, re.sub(r'[👶⭐️🚀‍]', '', t), 'CC BY 4.0', 'adapted', d)
# 2. KalyanKS (Apache-2.0)
for p in glob.glob(f'{R}/KalyanKS-NLP__LLM-Interview-Questions-and-Answers-Hub/Interview_QA/*.md'):
    for m in re.finditer(r'^## 📌 Q\d+: (.+)$', open(p).read(), re.M):
        add('KalyanKS-NLP/LLM-Interview-Questions-and-Answers-Hub', p, m.group(1), 'Apache-2.0', 'adapted')
# 3. devops-exercises (CC BY-NC-ND 3.0) -> topic reference only
for p in glob.glob(f'{R}/bregman-arie__devops-exercises/topics/*/README.md'):
    topic = p.split('/topics/')[1].split('/')[0]
    for m in re.finditer(r'<summary>(.+?)</summary>', open(p).read()):
        add('bregman-arie/devops-exercises', p, m.group(1), 'CC BY-NC-ND 3.0', 'topic-reference', topic)
# 4. system-design-primer (CC BY 4.0): section headings of README
p = f'{R}/donnemartin__system-design-primer/README.md'
for m in re.finditer(r'^#{2,4} (.+)$', open(p).read(), re.M):
    add('donnemartin/system-design-primer', p, m.group(1), 'CC BY 4.0', 'adapted', 'heading')
# 5. yangshun tech-interview-handbook (MIT): algorithm topic pages, headings
for p in glob.glob(f'{R}/yangshun__tech-interview-handbook/apps/website/contents/algorithms/*.md'):
    for m in re.finditer(r'^#{1,3} (.+)$', open(p).read(), re.M):
        add('yangshun/tech-interview-handbook', p, os.path.basename(p)[:-3] + ': ' + m.group(1), 'MIT', 'adapted', 'heading')
# 6. no-licence repos -> topic reference only
for repo, pat in [('Devinterview-io/mlops-interview-questions', 'README.md'), ('Devinterview-io/llms-interview-questions', 'README.md'),
                  ('OBenner/data-engineering-interview-questions', '**/*.md'), ('andrewekhalel/MLQuestions', 'README.md'),
                  ('youssefHosni/Data-Science-Interview-Questions-Answers', '*.md'), ('llmgenai/LLMInterviewQuestions', 'README.md')]:
    for p in glob.glob(f'{R}/{repo.replace("/", "__")}/{pat}', recursive=True):
        for m in re.finditer(r'^(?:#{2,4} ?\d*\.? ?|\d+\.\s+|\* |- )\**(.+\?)\**\s*$', open(p, errors='ignore').read(), re.M):
            add(repo, p, m.group(1), 'no licence file', 'topic-reference')
json.dump(cat, open(os.path.join(os.path.dirname(R), 'catalog.json'), 'w'), indent=0)
from collections import Counter
print(len(cat)); print(Counter(c['repo'] for c in cat))
