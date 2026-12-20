# Visualization kit survey

Licence, stars and last-push year were read from the GitHub API on 2026-12-20 (stars approximate). Every URL below was confirmed to exist. "NOASSERTION" means GitHub could not map the licence file to an SPDX id (custom or composite licence): read it before reuse. Relevance is 1 (low) to 5 (high) for our kit.

## 1. ML / neural-network visualization

| Name | GitHub URL | Licence | Stars | Last activity | Unique / what to learn | Rel. |
|---|---|---|---|---|---|---|
| llm-viz | https://github.com/bbycroft/llm-viz | MIT | 5.6k | 2026 | Custom WebGL 3D walkthrough of GPT: volumetric tensor blocks, camera-driven step commentary, phase timeline | 5 |
| transformer-explainer | https://github.com/poloclub/transformer-explainer | MIT | 9.3k | 2026 | Live GPT-2 in the browser with Sankey-style attention flow and temperature interaction | 4 |
| cnn-explainer | https://github.com/poloclub/cnn-explainer | MIT | 9.2k | 2023 | Conv layer to kernel-window to output-pixel linked animation, overview/detail zoom | 5 |
| diffusion-explainer | https://github.com/poloclub/diffusion-explainer | MIT | 0.5k | 2024 | Staged diffusion pipeline view with an expand-on-click detail panel | 3 |
| TensorSpace | https://github.com/tensorspace-team/tensorspace | Apache-2.0 | 5.2k | 2022 | three.js neural-net layers as 3D feature-map stacks with inter-layer connection lines, abstract Layer/LayerGroup classes | 5 |
| NN-SVG | https://github.com/alexlenail/NN-SVG | MIT | 5.7k | 2026 | Parametric FCNN / LeNet / AlexNet drawers (SVG + three.js) that export publication figures | 4 |
| Netron | https://github.com/lutzroeder/netron | MIT | 33.8k | 2026 | Model-graph viewer for every format with clean auto-layout and node attribute panels | 3 |
| TensorFlow Playground | https://github.com/tensorflow/playground | Apache-2.0 | 13.1k | 2026 | Training loop visualised: edge thickness as weight, decision-surface heatmap as live feedback | 3 |
| ConvNetJS | https://github.com/karpathy/convnetjs | MIT | 11.2k | 2023 | Tiny in-browser training demos, easy to embed and learn from | 2 |
| PlotNeuralNet | https://github.com/HarisIqbal88/PlotNeuralNet | MIT | 25.2k | 2023 | LaTeX/TikZ block-diagram vocabulary for CNN layers (stacked slabs, dimension labels) | 3 |
| BertViz | https://github.com/jessevig/bertviz | Apache-2.0 | 8.2k | 2026 | Head view / model view / neuron view of attention; the visual conventions people already know | 3 |
| Ecco | https://github.com/jalammar/ecco | BSD-3-Clause | 2.1k | 2024 | Logit-lens and neuron-activation explorations rendered as notebook-style visuals | 2 |
| CircuitsVis | https://github.com/TransformerLensOrg/CircuitsVis | MIT | 0.4k | 2026 | React component library for attention patterns and activation text colouring | 3 |

## 2. 3D engines and the react-three-fiber ecosystem

| Name | GitHub URL | Licence | Stars | Last activity | Unique / what to learn | Rel. |
|---|---|---|---|---|---|---|
| three.js | https://github.com/mrdoob/three.js | MIT | 121.7k | 2026 | The base engine; examples folder is the best catalogue of techniques | 5 |
| react-three-fiber | https://github.com/pmndrs/react-three-fiber | MIT | 34.5k | 2026 | Declarative scene graph, useFrame loop, on-demand frameloop | 5 |
| drei | https://github.com/pmndrs/drei | MIT | 10.3k | 2026 | Ready-made helpers: Line, QuadraticBezierLine, Html, Billboard, Trail, Sparkles, CameraControls, Text | 5 |
| drei-vanilla | https://github.com/pmndrs/drei-vanilla | MIT | 0.6k | 2026 | Framework-free versions of drei helpers; readable reference implementations | 3 |
| postprocessing | https://github.com/pmndrs/postprocessing | Zlib | 3.1k | 2026 | Merged-pass effect pipeline (bloom, outline, SSAO) | 4 |
| react-postprocessing | https://github.com/pmndrs/react-postprocessing | MIT | 2.0k | 2026 | R3F wrapper over postprocessing (Bloom, Outline, Selection) | 4 |
| react-three-rapier | https://github.com/pmndrs/react-three-rapier | MIT | 2.4k | 2026 | Physics bodies as components, instanced physics | 2 |
| Rapier (JS bindings) | https://github.com/dimforge/rapier.js | Apache-2.0 | 0.7k | 2026 | WASM physics engine (this repo is archived; development moved into the main Rapier repo) | 2 |
| three-mesh-bvh | https://github.com/gkjohnson/three-mesh-bvh | MIT | 3.7k | 2026 | BVH-accelerated raycasting for fast hover/pick on dense geometry | 3 |
| three-bvh-csg | https://github.com/gkjohnson/three-bvh-csg | MIT | 1.0k | 2026 | Boolean ops on meshes (cutaway views of tensor blocks) | 2 |
| troika-three-text | https://github.com/protectwise/troika | MIT | 2.0k | 2026 | SDF text in three.js, batched text, crisp at any zoom, billboard-friendly | 5 |
| THREE.MeshLine | https://github.com/spite/THREE.MeshLine | MIT | 2.4k | 2026 | Screen-space-width lines with caps and dashes (one file) | 5 |
| three-spritetext | https://github.com/vasturiano/three-spritetext | MIT | 0.4k | 2025 | Always-facing text sprites, minimal API for labels | 3 |
| Babylon.js | https://github.com/BabylonJS/Babylon.js | Apache-2.0 | 26.7k | 2026 | Full engine with Node Material Editor and GUI layer | 2 |
| PlayCanvas engine | https://github.com/playcanvas/engine | MIT | 17.5k | 2026 | Lightweight web engine, strong GPU particles and gsplat | 2 |
| Threlte | https://github.com/threlte/threlte | MIT | 3.4k | 2026 | Svelte equivalent of R3F; good cross-reference for component APIs | 2 |
| Orillusion | https://github.com/Orillusion/orillusion | MIT | 5.2k | 2025 | WebGPU engine with compute-shader particles | 2 |
| @pmndrs/uikit | https://github.com/pmndrs/uikit | NOASSERTION | 3.3k | 2026 | Flexbox UI rendered inside three.js (check licence file) | 3 |

## 3. Animation / motion / film-style tools

| Name | GitHub URL | Licence | Stars | Last activity | Unique / what to learn | Rel. |
|---|---|---|---|---|---|---|
| Motion Canvas | https://github.com/motion-canvas/motion-canvas | MIT | 21.4k | 2026 | Generator-function timelines (all/chain/delay/loop flow helpers), 2D scene graph, tweened signals | 5 |
| Theatre.js | https://github.com/theatre-js/theatre | Apache-2.0 | 13.3k | 2024 | Visual timeline studio with R3F extension; sequences and keyframes as data | 5 |
| Manim (3b1b) | https://github.com/3b1b/manim | MIT | 97.9k | 2026 | The math-animation vocabulary (Transform, Write, FadeIn, camera frame moves) that learners recognise | 4 |
| Manim Community | https://github.com/ManimCommunity/manim | MIT | 44.5k | 2026 | Cleaner, documented animation and mobject API | 4 |
| Remotion | https://github.com/remotion-dev/remotion | NOASSERTION | 80.4k | 2026 | Video as React components, frame-driven rendering (custom licence, check before commercial use) | 3 |
| Motion (Framer Motion) | https://github.com/motiondivision/motion | MIT | 37.0k | 2026 | Springs, layout animation, scroll-linked timelines | 3 |
| anime.js | https://github.com/juliangarnier/anime | MIT | 76.2k | 2026 | Compact timeline/stagger engine, easy to drive three.js props | 3 |
| react-spring | https://github.com/pmndrs/react-spring | MIT | 29.4k | 2026 | Spring physics with an R3F target | 3 |
| GSAP | https://github.com/greensock/GSAP | none | 32.6k | 2026 | Gold-standard timelines and ScrollTrigger (proprietary "Standard License", not OSI) | 3 |
| Tween.js | https://github.com/tweenjs/tween.js | NOASSERTION | 10.2k | 2026 | Minimal tween engine used by three.js examples | 2 |
| mo.js | https://github.com/mojs/mojs | MIT | 19.0k | 2026 | Burst and shape motion graphics with sequence API | 2 |
| lottie-web | https://github.com/airbnb/lottie-web | MIT | 33.2k | 2025 | After Effects export playback | 2 |
| Rive WASM runtime | https://github.com/rive-app/rive-wasm | MIT | 1.1k | 2026 | State-machine driven vector animation | 2 |
| CCapture.js | https://github.com/spite/ccapture.js | MIT | 3.8k | 2026 | Deterministic frame capture of canvas animations to video | 3 |
| canvas-sketch | https://github.com/mattdesl/canvas-sketch | MIT | 5.3k | 2026 | Frame-export and sketch lifecycle patterns | 2 |

## 4. Game-tech techniques on the web (particles, shaders, VFX)

| Name | GitHub URL | Licence | Stars | Last activity | Unique / what to learn | Rel. |
|---|---|---|---|---|---|---|
| three.quarks | https://github.com/Alchemist0823/three.quarks | MIT | 1.5k | 2026 | Batched particle systems with behaviours, trails and a VFX editor | 5 |
| three-nebula | https://github.com/creativelifeform/three-nebula | MIT | 1.3k | 2026 | Emitter/initializer/behaviour pattern for particles | 4 |
| composer-suite | https://github.com/hmans/composer-suite | MIT | 0.6k | 2026 | Shader composition and VFX for R3F | 4 |
| THREE-CustomShaderMaterial | https://github.com/FarazzShaikh/THREE-CustomShaderMaterial | MIT | 1.4k | 2025 | Extend built-in three materials with custom shader chunks | 4 |
| lygia | https://github.com/patriciogonzalezvivo/lygia | NOASSERTION | 3.6k | 2026 | Large shader function library (custom Prosperity/commercial licence, check) | 3 |
| webgl-noise | https://github.com/ashima/webgl-noise | MIT | 3.0k | 2024 | Canonical GLSL simplex/classic noise | 3 |
| tsParticles | https://github.com/tsparticles/tsparticles | MIT | 9.2k | 2026 | Large catalogue of 2D particle presets | 2 |
| pixi particle-emitter | https://github.com/pixijs-userland/particle-emitter | MIT | 0.9k | 2026 | Config-driven emitter with editor, clean data model | 3 |
| PixiJS | https://github.com/pixijs/pixijs | MIT | 49.2k | 2026 | Fast 2D renderer for overlays and sprite effects | 2 |
| OGL | https://github.com/oframe/ogl | none | 4.8k | 2025 | Tiny WebGL lib with great minimal GPGPU/particle examples | 3 |
| sketch-threejs | https://github.com/ykob/sketch-threejs | MIT | 2.6k | 2025 | Shader and particle study sketches | 2 |
| fake-glow-material | https://github.com/ektogamat/fake-glow-material-threejs | MIT | 0.1k | 2024 | Cheap fresnel glow without postprocessing | 3 |
| Koota (ECS) | https://github.com/pmndrs/koota | ISC | 0.8k | 2026 | Data-oriented state for many animated entities | 2 |

## 5. Diagramming / hand-drawn / notebook-style

| Name | GitHub URL | Licence | Stars | Last activity | Unique / what to learn | Rel. |
|---|---|---|---|---|---|---|
| Rough.js | https://github.com/rough-stuff/rough | MIT | 21.7k | 2026 | The sketchy-rendering generator: seeded roughness, hachure fills, path jitter (renderer is separable from canvas) | 5 |
| rough-notation | https://github.com/rough-stuff/rough-notation | MIT | 9.8k | 2024 | Animated hand-drawn underline/circle/bracket annotations | 4 |
| perfect-freehand | https://github.com/steveruizok/perfect-freehand | MIT | 5.9k | 2026 | Pressure-sensitive pen-stroke outlines from points: the pen-feel algorithm for hand-drawn arrows and underlines | 4 |
| Excalidraw | https://github.com/excalidraw/excalidraw | MIT | 137.7k | 2026 | Whiteboard with rough.js style and hand font; element model and bound arrows | 4 |
| tldraw | https://github.com/tldraw/tldraw | NOASSERTION | 51.9k | 2026 | Infinite-canvas SDK, custom shapes, camera/zoom (custom licence) | 3 |
| Mermaid | https://github.com/mermaid-js/mermaid | MIT | 91.6k | 2026 | Text-to-diagram with a hand-drawn look option | 3 |
| xyflow (React Flow) | https://github.com/xyflow/xyflow | MIT | 39.4k | 2026 | Node/edge UI with custom nodes, minimap, handles | 3 |
| dagre | https://github.com/dagrejs/dagre | MIT | 5.9k | 2026 | Simple layered graph layout | 3 |
| ELK.js | https://github.com/kieler/elkjs | NOASSERTION | 3.0k | 2026 | Eclipse Layout Kernel in JS (EPL-2.0), best layered layout with ports | 3 |
| Cytoscape.js | https://github.com/cytoscape/cytoscape.js | MIT | 11.3k | 2026 | Graph theory library with many layout algorithms | 2 |
| draw.io | https://github.com/jgraph/drawio | Apache-2.0 | 10.0k | 2026 | Mature diagram editor, sketch style, shape library | 2 |
| vis-network | https://github.com/visjs/vis-network | Apache-2.0 | 3.7k | 2026 | Physics-based network layout | 2 |
| AntV G6 | https://github.com/antvis/G6 | MIT | 12.4k | 2026 | Graph visualization with combos and custom edges | 2 |
| KaTeX | https://github.com/KaTeX/KaTeX | MIT | 20.6k | 2026 | Fast maths rendering (used for formula labels) | 4 |

## 6. Data visualization libraries (2D and 3D)

| Name | GitHub URL | Licence | Stars | Last activity | Unique / what to learn | Rel. |
|---|---|---|---|---|---|---|
| D3 | https://github.com/d3/d3 | ISC | 114.2k | 2026 | Scales, shapes, force, interpolators: building blocks for any custom chart | 4 |
| Observable Plot | https://github.com/observablehq/plot | ISC | 5.5k | 2026 | Concise grammar of marks | 3 |
| Vega-Lite | https://github.com/vega/vega-lite | BSD-3-Clause | 5.6k | 2026 | Declarative chart grammar | 2 |
| visx | https://github.com/airbnb/visx | MIT | 21.1k | 2026 | Low-level React vis primitives | 3 |
| Apache ECharts | https://github.com/apache/echarts | Apache-2.0 | 68.0k | 2026 | Rich charts incl. 3D via echarts-gl | 2 |
| Plotly.js | https://github.com/plotly/plotly.js | MIT | 18.4k | 2026 | 3D scatter/surface with camera | 2 |
| deck.gl | https://github.com/visgl/deck.gl | MIT | 14.9k | 2026 | GPU layers, large-data 3D | 2 |
| 3d-force-graph | https://github.com/vasturiano/3d-force-graph | MIT | 6.7k | 2026 | 3D force graphs with directional particles along links | 4 |
| three-forcegraph | https://github.com/vasturiano/three-forcegraph | MIT | 0.3k | 2026 | The three.js object behind 3d-force-graph (link particles, arrows) | 4 |
| react-force-graph | https://github.com/vasturiano/react-force-graph | MIT | 3.4k | 2026 | React wrapper (2D, 3D, VR) | 3 |
| MathBox | https://github.com/unconed/mathbox | MIT | 1.5k | 2023 | Declarative 3D math primitives (vectors, surfaces, axes) | 4 |
| Vizceral | https://github.com/Netflix/vizceral | Apache-2.0 | 4.1k | 2023 | Particles flowing along edges whose density encodes traffic | 4 |
| Recharts | https://github.com/recharts/recharts | MIT | 27.9k | 2026 | Composable React charts | 2 |
| globe.gl | https://github.com/vasturiano/globe.gl | MIT | 3.3k | 2026 | Arcs with animated dashes on a globe | 2 |

Not included (URL did not resolve): revideo, Seq2Seq-Vis, three-mesh-ui, VFX-JS.

## Top 12 to clone first (MIT / Apache-2.0 / BSD / ISC only)

| # | Project | Use it for | Where to study |
|---|---|---|---|
| 1 | llm-viz (MIT) | Volumetric tensor blocks with dimension labels, camera choreography | `src/llm/GptModel.ts`, `GptModelLayout.ts`, `Camera.ts`, `Annotations.ts`, `Commentary.tsx`, `PhaseTimeline.tsx`, `src/utils/bezier.ts` |
| 2 | cnn-explainer (MIT) | Kernel / receptive-field windows, overview-to-detail zoom | `src/overview/overview-draw.js`, `intermediate-draw.js`, `flatten-draw.js`, `draw-utils.js` |
| 3 | TensorSpace (Apache-2.0) | Receptive-field pyramids, 3D feature-map stacks, layer connections | `src/layer/abstract/Layer.js`, `MergedLayer3d.js`, the concrete conv layers under `src/layer/`, `src/model/` |
| 4 | NN-SVG (MIT) | Parametric conv/FC block layouts with dimension labels | `FCNN.js`, `LeNet.js`, `AlexNet.js` |
| 5 | drei (MIT) | 3D arrows, flow paths, labels, camera moves | `src/core/Line.tsx`, `QuadraticBezierLine.tsx`, `CubicBezierLine.tsx`, `Trail.tsx`, `Billboard.tsx`, `Html` (occlusion), `CameraControls.tsx`, `Sparkles.tsx` |
| 6 | THREE.MeshLine (MIT) | Thick arrow shafts and flow paths with dashes | `src/THREE.MeshLine.js` (single file) |
| 7 | three.quarks (MIT) | Animated particles along paths, batching | `packages/three.quarks/src/ParticleSystem.ts`, `BatchedRenderer.ts`, behaviours folder |
| 8 | Motion Canvas (MIT) | Timeline choreography as generators | `packages/core/src/flow/` (all, chain, delay, loop), `packages/core/src/threading`, `packages/core/src/tweening` |
| 9 | Theatre.js (Apache-2.0) | Keyframed camera and object sequences, studio UI | `packages/core/src` (sequences), `packages/r3f` extension |
| 10 | Rough.js (MIT) | Hand-drawn/notebook look (seeded jitter, hachure); port path generation to 3D line geometry | `src/generator.ts`, `src/renderer.ts`, `src/core.ts` |
| 11 | troika-three-text (MIT) | Crisp labels in 3D and label batching; pair with drei Html and anti-overlap pass | `packages/troika-three-text/src/Text.js`, `BatchedText.js`, `SDFGenerator.js`, `GlyphsGeometry.js` |
| 12 | Vizceral (Apache-2.0) | Particle density along edges as flow encoding; connection views | `src/base/connectionView.js`, `connection.js`, `ShapesFactory.js` |

Runners-up: three-forcegraph (directional link particles and arrow heads), MathBox (declarative axes and vectors), rough-notation (animated pen annotations), three-spritetext (simple labels), CircuitsVis (React attention views).

Label overlap note: none of the surveyed projects ships a general 3D label-layout solver. Combine troika text or drei Html with a screen-space greedy placement pass (project anchors to 2D, sort by priority, nudge on collision), studying the label handling in llm-viz `Annotations.ts` and Vizceral's view classes as starting points.

> **Licence note (checked after cloning):** Theatre.js is Apache-2.0 **except `packages/studio` (AGPL-3.0-only)**: ideas only from the studio, never copy its code. TensorSpace, Vizceral confirmed Apache-2.0; the other cloned repos MIT.
