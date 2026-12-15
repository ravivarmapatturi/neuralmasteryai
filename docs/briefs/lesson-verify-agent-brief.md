# Lesson verification brief (parallel agents)

Repo: /home/ravivarma/Documents/DREAM_PROJECT/neuralmastery/platform-vite-pilot
Scratch dir for screenshots: /tmp/claude-1000/-home-ravivarma-Documents-DREAM-PROJECT/676292e3-b339-4627-9264-ff3b9f79ba4d/scratchpad/verify-<your-letter>/

Each lesson `src/lessons/learn/<slug>.tsx` already has a definition, a progress rail and a plain-words line. Your job is the quality check the coordinator did by hand on the first 72 lessons. For EACH lesson in your list:

## 1. Numbers (read the code)
- Open the lesson and the scene/data files it imports (`src/lessons/three/learn/*Scenes.tsx`, `*Math.ts`, `*Sim.ts`, data files).
- For every number or factual claim in the lesson prose and in stage labels: check it against the code that computes it, or recompute by hand (show the arithmetic in your report). Check attributions too (e.g. "X answered Y", "paper Z introduced W").
- If prose contradicts the code, fix the prose (or the label) to match the computed value. Never invent numbers.

## 2. Screenshots (look at every stage)
- The dev server is already running at http://localhost:5299 (the coordinator keeps it up). **Never start vite yourself.** If `curl -s -o /dev/null -w "%{http_code}" localhost:5299` is not 200, wait 30 s and retry; after 3 failures report it and stop.
- Capture one step at a time (never run two captures at once):
  `BASE=http://localhost:5299 timeout 120 node scripts/_cap3d.cjs <scratch>/<slug>-s<N> <N> 1280 <slug>`
  It writes `s<N>-35/70/100-1280.png`. Read the `-100` image (and `-70` if the scene animates).
- Capture every step N = 1 … number of steps (the number of `stage:` entries). Use a fresh folder name every time (append -b, -c after a fix).
- Look for: text overlapping text or marks, labels on top of bars/points/lines, caption covering a title/tick, text cut off at an edge, illegible or low-contrast text, symbols/colours not explained on the stage or in the text, numbers on screen that disagree with the prose.
- Fix in the scene file: move labels (`position`, `anchorX="left"`), give charts headroom (raise the box `yr` max), stagger crowded labels, shorten captions (≤ 45 chars). Re-capture to confirm the fix. Typical fixes are in git history: `git log --oneline -40` messages mention "label layout", "headroom", "staggered".

## Hard rules
- **No** vite start, `npm run build`, `npx tsc`, vitest, Playwright test runs, or any git command (read-only `git log`/`git show` is fine). The coordinator typechecks, tests, commits and pushes. 8 GB RAM is shared by 3 agents: one capture at a time, nothing else heavy.
- **Do not** edit shared files: `src/lessons/three/mech.tsx`, `Movie3D.tsx`, `parts.tsx`, `iso.tsx`, `learn/MsrDraw.tsx`, `learn/ml1Plot.tsx`, `learn/ml2Plot.tsx`, `lessons.css`, `LessonShell.tsx`, `scripts/*`. If a bug is in a shared file, report it instead.
- Touch only your lessons and the scene/data files they import. If a scene file is shared with lessons outside your list, keep your edit local to the component your lesson uses.
- Keep TypeScript valid (balanced JSX, existing prop names). Never show the site owner's name; no company names in content.

## Report (final message)
Per lesson: slug — steps captured — numbers checked (with the arithmetic for each claim checked) — fixes made (file + what) — anything not fixed and why.
