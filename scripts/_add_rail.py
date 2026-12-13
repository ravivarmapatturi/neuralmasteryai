"""Add a progress rail + a plain-words paragraph to an existing lesson.
usage: python3 scripts/_add_rail.py <lesson.tsx> "<Stop 1|Stop 2|...>" "<plain-words sentence>"
- the number of stops must equal the number of `stage: <XMovie ... />` lines
- the plain-words paragraph is inserted right after the lsn-definition paragraph"""
import re, sys
p, flow, plain = sys.argv[1], sys.argv[2].split('|'), sys.argv[3]
s = open(p).read()
if 'lsn-rail' in s: sys.exit('already has a rail')
m = re.search(r"^import type \{([^}]*)\} from 'react';", s, re.M)
if m:
    if 'ReactNode' not in m.group(1): s = s.replace(m.group(0), "import type {" + m.group(1).rstrip() + ", ReactNode } from 'react';", 1)
else:
    s = "import type { ReactNode } from 'react';\n" + s
stages = re.findall(r"stage: (<\w+[^>]*/>),", s)
if len(stages) != len(flow): sys.exit(f'{len(stages)} stages but {len(flow)} stops')
name = re.sub(r'\W+', ' ', p.split('/')[-1][3:-4]).strip()
rail = "const FLOW = [" + ", ".join("'" + f.replace("'", "\\'") + "'" for f in flow) + "];\n" + f"""const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="{name} flow">
      {{FLOW.map((f, k) => <li key={{f}} data-state={{k < i ? 'done' : k === i ? 'now' : 'todo'}}><span>{{k + 1}}</span>{{f}}</li>)}}
    </ol>
    {{movie}}
  </div>
);

const STEPS: LessonStep[] = ["""
s = s.replace("const STEPS: LessonStep[] = [", rail, 1)
d = re.search(r'<p className="lsn-definition">.*?</p>\n', s, re.S)
if not d: sys.exit('no definition paragraph')
indent = re.match(r'\s*', s[s.rfind('\n', 0, d.start()) + 1:]).group(0)
s = s[:d.end()] + f"{indent}<p><b>In plain words:</b> {plain}</p>\n" + s[d.end():]
i = [0]
def rep(mm):
    out = f"stage: at({i[0]}, {mm.group(1)}),"; i[0] += 1; return out
s = re.sub(r"stage: (<\w+[^>]*/>),", rep, s)
open(p, 'w').write(s)
print('ok', p, i[0], 'stages')
