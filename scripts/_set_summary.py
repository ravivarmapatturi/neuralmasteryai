"""Set one companion lesson's summary safely: python3 scripts/_set_summary.py <slug> "<summary>". Keeps the file's own layout."""
import json, sys, glob
slug, summary = sys.argv[1], sys.argv[2]
for p in glob.glob('src/data/learnCompanions/*.json'):
    raw = open(p).read(); d = json.loads(raw)
    hit = [e for e in d if e.get('slug') == slug]
    if not hit: continue
    hit[0]['summary'] = summary
    indented = raw.lstrip().startswith('[\n')
    open(p, 'w').write((json.dumps(d, indent=2, ensure_ascii=False) if indented else json.dumps(d, ensure_ascii=False)) + '\n')
    print('updated', slug, 'in', p); break
else:
    sys.exit('slug not found: ' + slug)
