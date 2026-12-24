# Stage audit at 1280x800

The Learn story lessons listed as done in `models-math-story-rollout.md` and `ml-story-rollout.md` were checked at 1280x800 after the stage-height change (d10a7a50). For every step the first scene was captured at scrub 0.95 and measured: any 3D text, label or panel whose projected box leaves the canvas, or any mesh that does, is flagged; flagged scenes were viewed. Canvas at this size is about 914x532 (aspect 1.72), so the camera sits at the base distance and scenes wider than about 12 units clip. The cause is always the same: the scene is wider than the `fit` half-width the lesson gives Movie3D (default 4.95).

## Shared decision

`FitWidth` in `Movie3D.tsx` only knows the canvas aspect, not how wide a lesson draws. Making fit depend on aspect cannot help: a taller stage lowers the aspect, which already makes the width the limit. A fixed formula such as `max(fit, sceneHeight*aspect)` would grow with aspect, the wrong way round. A scene-measuring auto fit would zoom while animations change, so it was not done. Instead the shared story wrapper `CycleMovie` (HandKit.tsx) now defaults `fit` to 6.3; it only moves the camera back when the canvas is narrow (aspect under about 1.9), so 1366x768 and 1920x1080 are unchanged. Lessons that call `Movie3D` directly get `fit={6.3}` on the affected scene or wrapper.

## Findings

| Lesson | Steps | Problem | Fix | Re-checked |
|---|---|---|---|---|
| lc-attention-transformers | 1,3,5,7,10,12,13,14 | content cut off at the canvas edge: label e  token embedding, label x  input vector | CycleMovie default fit 6.3 (HandKit.tsx) | yes, viewed; also 1920 and 1366 |
| lc-cnns | 7 | content cut off at the canvas edge: label pixels, label layer 1, label layer 2 | CycleMovie default fit 6.3 (HandKit.tsx) | yes |
| lc-initialization-regularization-scheduling | 9,10,11 | content cut off at the canvas edge: label 0.05, label 0.1 | CycleMovie default fit 6.3 (HandKit.tsx) | yes |
| lc-linear-algebra | 18 | content cut off at the canvas edge: label price | CycleMovie default fit 6.3 (HandKit.tsx) | yes, viewed |
| lc-linear-attention-and-state-space-models | 6 | content cut off at the canvas edge: label key (1, 0) was written wi | pending | no |
| lc-loss-functions | 6,7,8,9,11,13,14 | content cut off at the canvas edge: mesh Mesh | fit={6.3} on the LossKit story Movie3D | yes, viewed |
| lc-neural-network-fundamentals | 4 | content cut off at the canvas edge: label -2, label -1, label 0 | fit={6.3} on the hidden-layer warp scene (NnMovies.tsx) | yes, viewed; also 1920 and 1366 |
| lc-training-deep-networks | 2,3,5,6,8,10,11,13,14,15 | content cut off at the canvas edge: label 1e-5, label 1e-4, label 1e-3 | CycleMovie default fit 6.3 (HandKit.tsx) | yes, viewed |

## Clean at 1280x800 (no scene touches the canvas edge)

lc-activation-functions, lc-advanced-architectures, lc-algorithms-data-structures, lc-autoencoders, lc-calculus-optimization, lc-classical-nlp, lc-continual-learning, lc-generative-models, lc-nn-layers-reference, lc-optimizers, lc-probability-statistics, lc-recurrent-looped-transformers, lc-rl-environments-and-reward-engineering, lc-rl-fundamentals, lc-sequence-models, lc-vision-architectures, lc-vision-fundamentals, lc-vision-tasks-and-models

## Not yet audited cleanly (capture errors, retried)

none
