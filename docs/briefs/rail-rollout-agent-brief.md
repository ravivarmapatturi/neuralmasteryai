# Rail rollout brief (parallel agents)

Repo: /home/ravivarma/Documents/DREAM_PROJECT/neuralmastery/platform-vite-pilot

For each lesson file `src/lessons/learn/<slug>.tsx` in your list, bring it to the lesson standard:

1. **Definition first.** The first step's body must contain `<p className="lsn-definition">…</p>` — one sentence that defines the topic with industry terms in `<b>`. If missing, add it as the first paragraph of step 1 (match the existing indentation).
2. **Progress rail + plain words.** Run:
   `python3 scripts/_add_rail.py src/lessons/learn/<slug>.tsx "Stop1|Stop2|..." "<plain-words sentence>"`
   - one short stop name (1–3 words) per step, in order; the stop count must equal the number of `stage:` lines (the script refuses otherwise; read the file and count).
   - the plain-words sentence: one everyday-language sentence a beginner understands, lower-case start, no jargon.
   - If the file already defines its own `const at =` (name clash), after the script runs rename the rail helper: change the script-inserted `const at = (i: number, movie: ReactNode)` to `const railAt = ...` and every `stage: at(` to `stage: railAt(`.
   - If a `stage:` spans several lines or the regex does not match, add the rail by hand following the exact pattern the script inserts (see `src/lessons/learn/lc-cnns.tsx` for a finished example).
3. **Captions.** Open the scene file(s) the lesson imports from (`src/lessons/three/learn/*Scenes.tsx`). For each `<Movie3D ... caption={() => '...'}`: if the caption is longer than ~50 characters, shorten it to a short phrase (≤ 45 chars) that keeps the meaning; any symbol/colour meaning you drop must already be on the stage or in the lesson text. Change `camera={[0, 0.2, 9.6]}` to `camera={[0, 0, 10.4]}` in those scene files.
4. **Numbers.** Read the computed numbers the lesson text/scene claims (formulas in the `*Math.ts` / data files). If a claim in the prose is plainly contradicted by the code (wrong arithmetic, wrong attribution), fix the prose and note it in your report. Do not invent numbers.

## Hard rules
- **Do NOT** run vite, `npm run build`, `npx tsc`, vitest, Playwright, or any git command. The machine has 8 GB RAM and three agents share it; the coordinator typechecks, screenshots, commits and pushes.
- **Do NOT** edit shared files: `src/lessons/three/mech.tsx`, `Movie3D.tsx`, `parts.tsx`, `learn/MsrDraw.tsx`, `learn/ml1Plot.tsx`, `learn/ml2Plot.tsx`, `lessons.css`, `LessonShell.tsx`, `scripts/*`.
- Touch only your own lessons and the scene files they import. If a scene file is shared with a lesson outside your list, only change captions/camera in it.
- Never show the site owner's name; no company names in content.

## Report (final message)
One line per lesson: slug — stops used — anything you fixed or could not do (e.g. "stage count mismatch, added by hand", "prose said X, code says Y, fixed").
