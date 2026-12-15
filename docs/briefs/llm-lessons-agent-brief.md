# LLM-course lessons: rail + full check (parallel agents)

Files: `src/lessons/llm/<slug>.tsx` (scenes in `src/lessons/three/llm/` or `src/lessons/three/learn/`).
Every lesson already has an `lsn-definition` paragraph. For EACH lesson in your list:

## A. Progress rail + plain words
Run `python3 scripts/_add_rail.py src/lessons/llm/<slug>.tsx "Stop1|Stop2|..." "<plain-words sentence>"`
- One stop per step (1–3 words each); the count must equal the number of `stage:` lines (read the file; a prose line containing "stage:" is not a step).
- Plain-words: one everyday sentence a beginner understands, lower-case start, no jargon.
- If the file already has `const at =`, rename the inserted rail helper to `railAt` (and `stage: at(` → `stage: railAt(`).
- If the script cannot match a multi-line stage, add the rail by hand following `src/lessons/learn/lc-cnns.tsx`.

## B. Numbers (read the code)
Check every number/claim in prose and stage labels against the code that computes it (bundle with esbuild + node if useful) or recompute by hand; check attributions (papers, authors, years). Fix prose that disagrees; never invent numbers. Remove any company/person name used as an example in content (no site-owner name ever).

## C. Screenshots (every step)
- Dev server: http://localhost:5299 (kept alive by the coordinator). **Never start vite.** If not 200, wait 30 s and retry; after 3 failures report and stop.
- One capture at a time: `BASE=http://localhost:5299 timeout 120 node scripts/_cap3d.cjs <scratch>/<slug>-s<N> <N> 1280 <slug>` (writes `s<N>-35/70/100-1280.png`; read `-100`). Fresh folder per capture.
- Look for overlapping text/marks, labels on bars/points/lines, captions covering titles/ticks, cut-off text, low contrast, unexplained symbols/colours, numbers on screen that disagree with prose. Captions ≤ 45 chars; camera `[0, 0.2, 9.6]` → `[0, 0, 10.4]` if crowded.
- Fix in the scene file (move/anchor labels, headroom, stagger, legends), re-capture to confirm.

## Hard rules
- No vite start, build, `npx tsc`, vitest, Playwright test runs, or git write commands (coordinator does these). 8 GB RAM shared by 3 agents: one capture at a time.
- Do not edit shared files: `src/lessons/three/mech.tsx`, `Movie3D.tsx`, `parts.tsx`, `iso.tsx`, `learn/MsrDraw.tsx`, `learn/ml1Plot.tsx`, `learn/ml2Plot.tsx`, `lessons.css`, `LessonShell.tsx`, `scripts/*`. Report shared bugs instead.
- Touch only your lessons and the scene/data files they import; keep TypeScript valid.

## Report (final message)
Per lesson: slug — stops — numbers checked (with arithmetic) — fixes (file + what) — not fixed and why. Keep it compact.
