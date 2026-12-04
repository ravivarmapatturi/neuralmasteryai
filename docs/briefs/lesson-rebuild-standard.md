# 3D lesson rebuild standard (mandatory for every /lessons rebuild)

The old data lessons (`src/lessons/data/*.json` rendered by `src/lessons/generic/*`) put text in labelled boxes with arrows.
The owner rejected them: "the information is correct, but nobody learns from boxes". Every lesson is being rebuilt to this standard.

Goal: a learner who knows NOTHING about the topic understands it step by step, from first principles, including the hard parts.
Keep real technical terms, but introduce each one the moment it is needed, with the picture already on screen.

## The five rules (studied from designed-to-scale.vercel.app and seeitknowit.com)

1. **The geometry IS the concept.** Linear regression = dots on real axes and a line you drag. PCA = a point cloud projected onto a plane.
   A graph = nodes and edges. An array = cells with index pointers. A neural net = neurons, weighted edges and a decision field bending.
   A queue = items lining up. Never draw a box whose job is to hold a sentence.
2. **One persistent world.** Pick ONE concrete running example (7 houses, 36 students, 3 servers + 200k users, one sentence of tokens)
   and keep it on screen in every step. Steps change that world; they do not swap to a new unrelated diagram.
3. **One change per step, and you SEE its consequence in numbers.** Keep a live readout (loss, accuracy, p95 latency, queue length,
   variance kept, comparisons made...) that is computed by real code from the scene state, and changes when the step changes.
4. **Problem → fix → the fix's new problem → next fix.** Show the failure first (loss explodes, server at 97% with 23 queued, line misses
   XOR points), then the idea that fixes it. This is why each concept exists.
5. **Let the learner touch it.** At least 3 steps have controls (slider / pills) that change the scene and the numbers live.

Also: every number shown is computed in code from the seeded example (no hand-typed results); prose (body) is plain and
explains the picture on screen; 7–12 steps; a final recap step that replays the whole story.

## How to build (code)

- Reference lessons, read fully before writing anything:
  `src/lessons/LinearRegression.tsx` + `src/lessons/three/LinearRegressionScenes.tsx`, `src/lessons/Pca.tsx` + `src/lessons/three/PcaScenes.tsx`.
- Use the primitives in `src/lessons/three/mech.tsx` (Plot2D, Scatter, Curve, Stick, Field, Surface, Arrow, Ball, Graph, NeuralNet,
  ArrayRow, Matrix, Bars, rng/gaussFn) and `Movie3D` (`useSceneTime`, `seg`, `ease`, `lerp`, `caption`, `controls`). Add new primitives
  to mech.tsx if the topic needs one (e.g. Tree, Queue, Timeline); keep them generic.
- Any npm library is allowed if it makes the lesson clearer (d3-* for layouts, katex already installed, etc.). Keep bundles lazy.
- Files: `src/lessons/<Pascal>.tsx` (LessonStep[]: title, body JSX, stage, takeaway) and `src/lessons/three/<Pascal>Scenes.tsx`.
- Register: add `'<slug>': () => import('../lessons/<Pascal>'),` to `CUSTOM_SCENES` in `src/data/lessonsCatalog.ts`. Keep the JSON
  (the catalog takes title/summary/order from it), but use its step bodies only as source material.
- Source material: the lesson JSON, and the matching Learn pages in `src/content/docs/**` (grep for the topic).
- Layout: keep everything within x ∈ [-5, 5], y ∈ [-2.4, 2.6] (z small); no label may overlap another label or a line;
  font has no superscript letters (write Vt, x^2 is fine as x², use only ² ³ ⁿ subscripts ₀-₉ that exist).

## Verify, then commit (do not push)

1. `npx tsc -b` exits 0.
2. `node scripts/validate-lessons.mjs` and `npx vitest run src/data/lessonsCatalog` pass.
3. One heavy command at a time (8 GB RAM). Never run `npm run build`.
4. `git commit` on the current branch: `feat(lessons): rebuild <slug> as a first-principles lesson`. Do not touch AGENT_TRACKER.md.
If something in this brief is unclear, write the question at the end of your commit message instead of guessing.

Originality: other sites are only inspiration for the teaching method. Never copy their text, numbers, examples or layouts; invent our own running example.

## Interview-ready depth (LLMs & Agents sign-off bar)
The owner signs off only if someone who learned ONLY from these lessons can answer any interview question on the topic.
So each lesson must cover the real mechanics, the formulas (written plainly), the trade-offs, the failure modes and the
"why", not just the intuition. The last step before the recap is an "Interview check": 4-6 real interview questions with
short model answers in the body (questions as <h3> or bold, answers as plain paragraphs), each answer tied to what the
learner just SAW in the scenes.
