# Visualization rollout (standard v2 + owner additions of 2026-12-11)

Bar: `../briefs/visualization-standard-v2.md`, plus these additions:
- every lesson opens with a standard definition, then a plain explanation;
- concept slides and experiment slides are separate;
- 3D stages are real animated mechanisms, not text or tables;
- cohesive colour tokens.

The loop job takes the next unchecked item, improves it, verifies it with screenshots, commits, pushes once the previous deploy is live, and ticks it here.

## Module 06 · RAG (reference)
- [x] llm-what-is-rag — definition step, animated 3D pipeline
- [x] llm-chunking — definition + 3D split animation, strategies-defined slide, playground
- [x] llm-vector-index — from-zero intro, metrics playground, filter demo, DB table
- [x] llm-retrieval-reranking — intro, hybrid lab
- [x] llm-rag-pipeline — animated 3D pipeline opening, connected flow
- [x] llm-advanced-rag — definition + animated query view
- [x] llm-agentic-graph-rag — definition + animated agent loop
- [x] llm-rag-evaluation — definition + animated metrics view

## Next modules, in order
- [x] 08 · AI Agents — all 9 lessons open with a definition and a real animation (loop, tool call, ReAct, memory, multi-agent, MCP, evaluation, durable, computer use)
- [ ] 02 · The Transformer (self-attention, multi-head, block, encoder-decoder, next token)
- [ ] 05 · Prompting
- [ ] 03 · Embedding Models
- [ ] 04 · Training (pair with the Training & Fine-tuning section)
- [ ] 09 · Context, Harness and Evals
- [ ] 10 · LLMs in Production
- [ ] 01 · Text to Numbers, 07 · Multimodal
- [ ] Learn companion lessons (lc-*), section by section

## Common loopholes to check in every lesson
- no definition at the start; jargon used before it is defined
- invented metaphors instead of industry terms
- text/tables in the 3D stage instead of moving mechanics
- labels overlapping, text too small, captions not changing per step
- claims in the narration that the computed numbers don't support (verify!)

## Rule 9 audit (structured, connected flow) — started 2026-12-11
- [x] Training Classical ML page → new `tf-classical-ml-pipeline` (data → split → scale → train → validate → tune → test), flow rail
- [x] Training Deep NNs page → new `tf-deep-network-pipeline` (data → batches → forward → loss → backprop → step → epochs → evaluate), real MLP
- [ok] LoRA: step 1 already gives h = Wx + (α/r)BAx before training
- [ok] RLHF: step 1 lays out SFT → reward model → PPO
- [ok] contrastive, embedding fine-tune, BERT fine-tune, pretraining, SFT, QLoRA, DPO: order is basics → method → training → measure → pitfalls
- [ ] Then: every Learn section's companion lessons (ML → DL → NLP → CV → LLMs → agents → systems), same audit
- [ok] ML companions (workflow, supervised, linear/logistic regression, trees, forests, metrics): basics-first
- [x] KNN: theory step moved after choosing k / distance / high-dim / fast search
- [ok] DL companions (activations, losses, optimizers, init/reg/schedules, CNNs, autoencoders, generative, RNN→looped)
- [ ] Hand-paired pages (Training section non-companion pages, interview-prep, CLI, atlas): check that each opens with a lesson that teaches the page's own topic from basics; build foundational lessons where not
- [x] 02 Transformer: structure good (tokens → embeddings → position → block); diagram labels fixed
- [x] 05 Prompting: added "parts of a prompt, defined" slide; others basics-first
- [x] 03 Embeddings: structure good; semantic-search keyword failure now visible
- [x] 10 Production: problem → mechanism → trade-offs; serving batching + observability trace views verified

## 2026-12-13
- Isometric diorama kit (`three/iso.tsx`) shipped; RAG pipeline step 1 restyled (9bbef383), labels spread (37b97918).
- Linear regression rebuilt from first principles on a 15-house price example: definition, split, guesses, MSE, gradient descent (α pills), evaluation, two features; progress rail (37b97918).
- Fixed `.lsn-flow` grid overflow (stage with controls blew the page to 6,700 px wide).
- Interview "Read the answer" text enlarged (18 px body).
- Brief v3 added to `docs/briefs/lesson-rebuild-standard.md`; agy lane `wt-lc-ml1` rebuilding logistic regression, decision tree, random forest.
- Logistic regression rebuilt on the same houses (listings, price gap → sold within 30 days): line failure, sigmoid, log loss, GD (α pills), threshold playground with confusion counts, two-feature boundary; unit test added. agy hit its quota, so Claude built it (fallback chain).
- Decision tree rebuilt on the same listings (CART + Gini computed in code): tree-of-questions with depth pills, Gini threshold sweep, axis-aligned regions playground, train/val/test by depth (depth 3: 100% train, 50% test). Caught and fixed a false claim (validation alone did not show overfitting; test bars added).
- Random forest rebuilt: the 20-house set is too small to show variance reduction (tried 30 seeded variants, all noise), so the lesson moves to the agency's 200-listing record (same rule, seeded). Bootstrap stacks, 50 trees voting on one border house, regions playground (1/5/25/50 trees), one deep tree 73%/83% vs forest 87%/90% (val/test), OOB 86%.
- Linear algebra rebuilt after owner review (text named Ae1/colours that the stage never showed, 'basis' undefined, dot product unexplained): 10-step flow vector → add/scale → dot product as shadow with angle pills (0/45/90/135/180°) → basis → matrix moves the grid (columns = where e1/e2 land, labelled) → multiply by rows → circle→ellipse + determinant → rank 1 → eigenvectors → SVD. Fullscreen on Learn pages now keeps Back/Next.
- Linear algebra steps 4-12 reworked after owner review ("till 4 clear, 5-10 not"): matrix shown as number cells before any geometry, multiply by rows, columns via A·e1/A·e2, then the grid, determinant via the 1×1 square, rank via flattening, eigenvectors via 8 arrows (two don't turn). Fixed a label mismatch (drawn arrow was (−1,1), text said (1,−1)). All Movie3D animations now ping-pong: play, hold 3 s, reverse, hold 3 s.
- Calculus & optimization rebuilt (one chapter at a time, owner-approved workflow): running example L(w) = (w−3)²+1; secant → derivative (−6 at w=0), tangent slopes at 5 points, GD α 0.1/0.4/1.05, chain rule with numeric check (12), bumpy loss with 3 starts (only w=3.3 finds the lowest, 2.08). Plots now carry tick numbers.
- Probability & statistics rebuilt: 100-email inbox (20 spam; 'free' in 15 spam + 10 normal): P(spam)=0.20, links distribution mean 1.25 sd 1.13, P(spam|free)=0.60 by gathering tiles, Bayes reproduces 0.60, likelihood curve peaks at 0.2, CLT + bootstrap scenes reused (checked), cross-entropy bars (0.11 → 3.00). Known pre-existing dev warning: duplicate React key on every /lessons page (also on decision tree), not from this chapter.
- Algorithms & data structures: new companion lc-algorithms-data-structures (the page only had the old box-style ds-big-o). 16-word vocabulary: linear search 3 looks, binary 4, hash bucket 2 with a real 3-word collision, bubble 120 vs merge 49 comparisons, min-heap top-3, attention n² grid. Mathematics section now complete (4 chapters).
- Supervised learning (ML section opener) rebuilt on the houses: two-question scene (price line + sold-fast sigmoid), polynomial degree playground (0: 19.8/19.1, 1: 1.59/2.32, 3: 0.80/2.52, 8: 0/9.96 train/val ₹L).
- NEXT: ridge regression (lc-ridge-regression). Measured on the houses (size+beds, corr 0.977): ridge does NOT improve validation (λ=0 best, 1.52 ₹L; λ=1 → 3.30) — do not claim it does. What it fixes is weight instability: over 200 bootstrap refits, λ=0 weight spread size ±11.3 / beds ±9.8 (beds weight as low as −26, i.e. "more bedrooms = cheaper"), λ=1 → ±2.7 / ±2.0, λ=3 → ±1.7 / ±1.4. Build the lesson on that (compute in a ridgeHouses.ts with real train-set standardization). Then lasso, elastic net, SGD, k-NN, boosting, … in ML order.
- Ridge regression rebuilt (see plan line above): weight-cloud playground λ 0/1/3/10, shrink path 0→100, honest validation bars. Next: lasso.
- Lasso rebuilt: houses + listing no. + weekday (seeded); λ=0.5 zeros both useless columns, validation 1.74→1.67; bedrooms leaves at λ≈8.25. Next: elastic net.
- Elastic net rebuilt (λ=0.3, α 1/0.9/0.5/0). Note: bootstrap flip-rate experiment abandoned — the quick coordinate-descent update assumes train-sample unit variance and diverged on resamples; full-train fits are exact. Next: SGD classifier/regressor, then k-NN.
- SGD rebuilt: after 1 pass batch 1654 vs SGD(0.05) 589 vs SGD(0.2) 3.8; final 2.55 / 2.53 / 2.77 (bouncing 2.77–5.32) / decay 2.53. Next: k-NN.
- k-NN rebuilt: query = val house 140 m² (₹75 L): k=1 82.0, k=3 80.0, k=9 64.8; val by k 5.10/2.35/3.60/7.12/19.10; raw size+beds == size alone (3.60), scaled 2.65; 1 bedroom ≈ 34.3 m² after scaling. Next: boosting (decision tree and random forest already done).
- Boosting rebuilt: F0 = 64.8; stump 1 at 115 m²; lr 0.3 best round 9 (val 2.94), round 100 train 0.14 / val 4.99; lr 1 best 3.36. Next: XGBoost/LightGBM/CatBoost.
- XGBoost/LightGBM/CatBoost rebuilt: leaf λ 0/1/5/20 → left −15.58/−12.98/−7.79/−3.12; bins exact 96 → Gini .4698, 16 bins (15 cand.) .4698, 8 bins .4711. Next: SVM, then naive Bayes/LDA/QDA, model evaluation metrics.
- SVM rebuilt: 20-listing set too small (val swung 25%→100%), moved to 200 listings (gap, size). C 0.01: width 2.92, 116 SVs; C 100: width 0.97, 46 SVs; val 83% for all C (honestly stated). Next: naive Bayes/LDA/QDA, then model evaluation metrics.
- Naive Bayes/LDA/QDA rebuilt: closed-form Gaussian fits on 140 listings; val 83% all three, test 93/97/97%; within-class corr −0.07 / −0.22. Next: model evaluation metrics (last supervised ML chapter), then unsupervised section.
- Model evaluation metrics rebuilt (forest on 60 held-out listings): th 0.3/0.5/0.7 → P 80/92/91%, R 86/82/75%; AUC 0.900; always-slow baseline 53%. SUPERVISED ML SECTION COMPLETE. Next: unsupervised (unsupervised-learning overview, k-means/hierarchical, DBSCAN, GMM/spectral, PCA, ICA/t-SNE/UMAP, …).
- k-means/hierarchical rebuilt: NEW unsupervised running example clusterHouses.ts (150 houses: old town / suburbs / new towers; size × price per m²). Bad start 8 rounds vs ++ 3, same inertia 39.8, 96% match; well-separated so no local-minimum failure (stated honestly). Elbow 300/104/40/33/27/21. Dendrogram cut: 10/12 match (verified in code). Next: DBSCAN/HDBSCAN on the same houses.
- DBSCAN rebuilt: ε 0.15 → 7 fragments/98 noise; 0.33 → 3 clusters, 6/6 odd flagged, 9 ordinary as noise; 0.36+ → 1 cluster (window narrow, stated). Added scripts/_set_summary.py (JSON-safe; replaces the line-offset sed that broke ml2.json). Next: GMM & spectral clustering.
- GMM rebuilt: EM ll −404.2 → −269.3 (converged by round 5), 97% match, 3 houses < 90% sure (58/73/88%), BIC 702/656/624/635/655 (min k=3). Spectral explained in text (houses are blobs; no fake ring data). Next: PCA/SVD.
- PCA rebuilt: cov [[1,−.829],[−.829,1]], λ 1.829/0.171, PC1 135°, 91.5%; recon MSE 0.171 = λ₂; 1-D ranges per neighbourhood. Next: ICA / t-SNE / UMAP.
- ICA/t-SNE/UMAP rebuilt: real exact t-SNE (n=150) computed in-browser per perplexity. PCA already separates (99% 5-NN) — said honestly. OPEN: 5-NN agreement for perplexity 30 is 94.5% in Node but the stage card shows 99%; text no longer cites either (card shows the live value). Investigate determinism. Next: association rules.
- Association rules: already real (10 baskets, Apriori pruning, FP-tree verified: root children 7+2+1 = 10); added rail + plain-words intro only. Next: topic modeling (LDA), then recommender systems, learning to rank, HPO, time series, survival, conformal, anomaly detection.
- Topic modeling (real Dirichlet draws + Gibbs) and recommender systems (real SGD MF, RMSE 1.19→0.83 held-out, top-3 by dot product) already real: added rails + plain words; widened Gibbs grid. Next: learning to rank, HPO, survival, conformal, unsupervised overview, ML workflow; then BUILD new: anomaly detection, time series.
- LTR (NDCG arithmetic checked: 7×0.63=4.42; pointwise/pairwise/LambdaRank 0.940/0.942/0.941) and HPO (BO plot overflowed the top: rescaled to objective max, band clamped only; first attempt clamped observed points and was reverted) — rails + plain words via scripts/_add_rail.py. Next: survival, conformal, unsupervised overview, ML workflow; then build anomaly detection + time series.
- Survival (real KM + log-rank χ²=6.49 p=0.011 + Cox) and conformal (real split conformal, q̂ = 271st of 300; coverage 0.905, x≥2 under-covers 0.791) — rails + plain words; fixed title overlap and '271th'. Note: reused capture dir 'sv1' showed a stale SVM image — always use fresh dir names. Next: unsupervised overview, ML workflow; then BUILD anomaly detection + time series.
- Unsupervised overview + ML workflow: rails + plain words. All ML companions now have rails except the two missing lessons. Next: BUILD lc-anomaly-detection and lc-time-series-forecasting (no companion exists).
- NEW anomaly detection (no companion existed): z top6 4/AUC .972, kNN 5/.999, IForest 5/.997; avg cuts odd 4.0 vs normal 7.2. Caught & fixed: text named the wrong house as 'inside the z-box' (195 m² is z 2.08, outside; the inside one is 40 m² at 45, z 1.73 — verified in code). Next: BUILD time-series forecasting.
- NEW time-series forecasting: 72 months, train 60 / test 12; MAE naive 25.4, MA 16.9, seasonal naive 13.0, Holt-Winters 7.0, trend+season regression 6.4; random split interpolation reports 7.6. MACHINE LEARNING SECTION COMPLETE. Next: Deep Learning section companions, same order/workflow.
- DEEP LEARNING section started. NEW lc-neural-network-fundamentals: 'new towers' (middle group) task; neuron 68% (baseline 66.7%), 2-3-1 tanh net 47%→71%→97%→99% over epochs 0/50/150/400+. Verified in code: hidden neuron 1 is ~constant (−0.99..−0.90), only 2 cuts used — text says so (draft claimed 3). Fixed a broken line-clipping helper (now edge intersection). Next DL: training-deep-networks (no companion), then rails for activation/loss/optimizers/init.
- NEW lc-training-deep-networks: sigmoid first-layer grad 3e-3/5e-6/3e-11 (2/6/12 layers), all 67%; ReLU 99% at all depths; residual w/o norm 99/99/65% (12-layer grad 5.7 ≈ 285× ReLU). Next: rails for activation functions, loss functions, optimizers, init/regularization; then sequence models / attention / BERT / vision (no companions).
- DL activation/loss/optimizers/init: already real (sigmoid grad 3e-8 through 12 layers; CE vs MSE gradient; Adam bias correction 3.16→6.53 verified by hand; init std through 50 layers) — rails + plain words, 2 captions shortened, init legend moved. Next: sequence models, attention/transformers, BERT, vision architectures (no companions — decide build vs. pair existing LLM lessons).
- NEW lc-sequence-models (page only had an LLM encoder-decoder lesson + old box lesson): RNN MAE 13.3 vs seasonal naive 13.0 / HW 7.0 / regression 6.4 (stated honestly); grad back 4.5e-2 (1 mo) → 1.0e-6 (12 mo) → <1e-12 (29 mo). Computed on demand (~1-2 s). Next: attention/transformers, BERT, vision architectures — check whether the LLM lessons paired there are on-topic.
- DL cnns: rail + plain words; receptive-field labels moved off the dots, caption shortened (no longer hides the formula). Attention/BERT/vision: already paired with on-topic LLM lessons — upgrade in the LLM phase.
- DL autoencoders: rail + plain words; recon labels moved off the data, anomaly bar labels no longer collide, captions shortened, camera pulled back.
- DL generative models: rail + plain words; captions shortened (no longer cover the DDPM/step labels), camera pulled back.
- DL advanced architectures: rail + plain words; GCN labels moved clear of the graph, captions shortened.
- DL linear attention/SSM: rail + plain words; matrices rounded so cells don't collide, bottom labels moved below the output matrix, bar heights capped under the subtitle, captions shortened.
- DL continual learning: rail + plain words; caption shortened so the θ₂ axis label shows.
- DL recurrent/looped transformers: rail + plain words; RNN gradient labels moved off the curve, captions shortened (y-axis label visible).
- DL nn-layers reference: rail + plain words; layer-name labels in 3 staggered rows (no collisions), captions shortened. All DL companions now have rails.
- misc: classical NLP: rail + plain words; Viterbi (0.00259) and NER span F1 0.75 / token acc 0.889 verified; captions shortened.
- misc: graph ML fundamentals: rail + plain words; mean-vs-sum and node2vec scenes checked, walk text lifted off node labels, captions shortened.
- misc: evaluation & serving: rail + plain words; numbers hand-checked (±12.7 at n=50, 128 KiB/token, 119 seqs, 3.36 tok/pass); KV formula moved below the bars, captions shortened.
- misc: human & adversarial eval: rail + plain words; kappa 0.85/0.50/0.70 and power n=783 checked; kappa cells flattened (tall boxes leaned into each other in perspective), 'rater A' label, captions shortened.
- misc: scalable oversight: rail + plain words; P(seen) 2.5%/63.2% checked; bar y-range raised so 100% tops clear the title, side text moved off the GA bar, captions shortened.
- misc: dynamic tool discovery: rail + plain words; 39.1%/0.8%/$2.25/−60.3% checked; matched words moved under each tool, in-context line no longer collides, caption shortened.
- misc: autonomous loops: rail + plain words; legend overlap fixed (hashes vs amber key), axis meaning labelled; evaluator sim (39.9% / 1.62 attempts) checked against p=0.6.
- misc: core ML/DL frameworks: rail + plain words; autograd gradients hand-checked (−7.60/−1.90/−3.80); sweep shows '< 1e-30' instead of 0.0e+0 underflow; caption shortened.
- misc: LLM agent frameworks: rail + plain words. Root fix in MsrDraw MsrBars: the x-axis title sat on the bar tick labels (both at y0−0.2) in every MsrBars chart with labels + xl; the title now goes below the ticks. Captions shortened.
- misc: serving & MLOps: rail + plain words; static batching (step 18, latency 11.5, util 61%) hand-checked; ambiguous 'lengths … 5 steps' label reworded; caption shortened.
- misc: AI for science: rail + plain words; 30 hits / 100 vs 1 expected = 30× enrichment checked; caption shortened. Also fixed live-site smoke: it still expected the old homepage headline 'Learn AI by' (home now says 'Learn AI from first principles').
- misc: healthcare AI: rail + plain words; cost 1236 (40 misses×20 + 436 FA) / 1359 / 2040 and PPV 26.9% (18 TP, 49 FP) hand-checked; captions shortened.
- misc: other domain applications: rail + plain words; sim-to-real labels moved off the moving robot block, captions shortened. Live smoke re-run passed after the headline fix.
- misc: how to read AI papers: added the missing definition paragraph, rail + plain words; ablation colour legend moved from caption onto the stage; captions shortened.
- misc: paper timeline: added definition, rail + plain words. Fixed a factual error: 'responding to' used the previous paper in date order (ResNet 'responding to Seq2Seq'); MISC_LINEAGE now has an explicit r field (ResNet→AlexNet, Transformer→Seq2Seq, BERT→Transformer, GPT-3→BERT, ChatGPT→GPT-3, GRPO→ChatGPT). 8× attention cost checked (n/d + 4).
- misc: build list: added definition, rail + plain words; BPE counts hand-checked (51 tokens, l+o 5×, e+r 4×, ne+w 4×); softmax chart headroom so 0.96 clears the title; captions shortened.
- misc: intro: added definition, rail + plain words; 316 pages / 79–132 h and review days 1,4,11,25,55 checked; day labels moved to the axis (were on the title), stair title lifted off the 111 bar, captions shortened.
- misc: learning path: added definition, rail + plain words; skip-ahead 186 pages / 47–78 h checked. Misc section complete (18/18). Next: csx (computer science).
- csx: OS & concurrency: rail + plain words; race (3 of 6 lost) and cache (48×1 + 16×100 = 1,648 ns) checked; race op labels staggered and thread rows spread (labels were jammed), caption shortened.
- csx: networking & distributed: rail + plain words; cold 150 ms / warm 90 ms phases, straggler mean 100.6 / idle 4.2% hand-checked; screenshots clean, no layout fixes needed.
- Shared fix: mech Ball labels were always white (illegible on grey #94a3b8 / amber balls); new inkOn(hex) picks dark ink on light fills (WCAG relative luminance > 0.35), white otherwise. Explicit labelColor still wins.
- csx: Linux, Git & tooling: rail + plain words; bisect (#37 after 5 tests) consistent; 4 captions shortened.
- csx: software engineering practices: rail + plain words; 4 captions shortened (val-loss '1' tick was under the caption); ddmin [-2, NaN] after 49 runs consistent. Open: a React duplicate-key warning appears on several lessons' captures — find the shared source.
- 2026-12-15 parallel batch (3 agents, edit-only; coordinator typechecked/tested/screenshotted): rail + plain words on the remaining 77 companions (csx 12, msr 13, ag1 11, ops 16, sd1 13, sd2 12); captions > 50 chars shortened to ≤ 45, camera [0,0,10.4] in their scene files; lc-search-recommendation-system-design rail helper renamed railAt (const at clash). **149/149 companion lessons now have a progress rail.** tsc clean, lesson tests 15/15. Spot-checked transactions, multi-region, bandits, token-cost: dropped caption details still on stage. Not done in this batch: per-lesson number audit (step 4) and screenshots of every scene — next pass.
- 2026-12-15 verification pass (3 agents, number audit + every-step screenshots) — partial checkpoint: ~70/77 lessons checked before a usage-limit stop; fixes in 76 lesson/scene files. tsc clean, lesson tests pass.
- verification: agent C (system design, 25/25) done: all numbers recomputed via esbuild+node; 1 prose fix (distributed locks pause 35 s, not 40); real bug fixed in notification receipts (trail[5] out of bounds → empty final tile); ~20 scene layout/legend fixes; no shared files touched.
- verification: agent B (agents + MLOps, 27/27) done. Fixes beyond layout: spec-decoding label clarified (3.36 expected vs 3.96 over 24 passes), federated '+-45.11' sign rendering, edge-TinyML prose computed (not hard-coded 80 KB), legal-licensing sentence, packaging prose; INT8 stage made legible. Reported shared-file issues (not yet fixed): React duplicate key '0' on every lesson; mech Plot2D y-ticks with 5+ digits overlap the axis; Plot2D default xTicks 1..xMax.
- Shared fix (mech Plot2D): y-tick labels now right-anchored at the axis (5+ digit values overlapped the axis line); default ticks via niceTicks (≤ ~6 round 1/2/5×10^k values) instead of every integer 1..max (which produced hundreds of ticks for large ranges). Small ranges unchanged.
- verification: agent A (CS + maths/search, 25/25) done. Content fixes: model-catalog quiz used made-up 120/95 tok/s (now computed 106/38); ecosystem quiz availability; SAE prose (100% match already at init); vision closing prose; RL "cell below" + slip; LTR prose (NDCG 0.983, not perfect) and a caption calling a solid line "dashed"; MF on-screen "120" → computed 135.5; exploration wording; removed a company name from recommendation-foundations. Real bug: ranking A↔C arrows drew on top of each other (C→A invisible). FGSM plot gained its decision boundary + legend. Open: shuffle via sort(() => r() − 0.5) gives engine-dependent values in MsrDeepRecMath / MsrSysDesignMath / CsxNineStepSim (self-consistent on page; same cause as the t-SNE node/browser gap) — replace with a seeded Fisher-Yates.
- **All 149 companion lessons have now been through the full check (definition, rail, plain words, numbers vs code, every step screenshotted and fixed).**
- 2026-12-15 LLM course (70 lessons, 3 agents): checkpoint after a usage-limit stop — all 70 have rail + plain words; number checks and screenshots partly done (145 files touched). tsc clean, lesson tests pass.
- 2026-12-20 sequence models: new cell diagrams (standard layout: state line on top, σ/tanh gates, × and + nodes, animated flow) for RNN (step 2), LSTM (step 5) and GRU (step 6), real values from one-unit cells on three months of listings (seqCells.ts; LSTM hand-checked: f 0.79, i 0.57, g 0.38, o 0.62, c 0.22, h 0.13).
- 2026-12-20 CNNs: 3 new scenes from a real computed tiny CNN (cnnArch.ts): RGB image → R/G/B planes → 3×3×3 edge filter sliding to a 6×6 feature map (step 3); ReLU + 2×2 max pooling (step 4); full network conv → ReLU → pool → flatten → linear → softmax (new step 5; wall 97.3% vertical edge, horizon 99.6% horizontal edge). Rail now 8 stops.
- 2026-12-20 Attention & Transformers: new connected companion lc-attention-transformers (14 steps, one rail, one running sentence): tokens → IDs → embeddings → positions (+ input vectors) → Q,K,V → scores → softmax → mix values → multi-head → causal mask → block (full encoder–decoder architecture) → encoder/decoder families → cross-attention → next token. Reuses the LLM-course scenes. Shared fix: SelfAttention Mat cells widen more (labels have a minimum on-screen size); embedding table cells widened, toy values shown with 1 decimal (dog row 0.95/0.15 → 0.9/0.2).
- 2026-12-20 Visualization kit v1 (kit/arch.tsx): TensorBlock (log-scaled H×W×C slabs with edges + dims), VectorBar, KernelPyramid, Arrow (straight/curved with cone head), FlowDots — ideas from NN-SVG (MIT) and drei (MIT), credited on /credits. Survey of ~80 OSS kits in docs/plans/viz-kit-survey.md; 12 permissive repos cloned to ~/Documents/DREAM_PROJECT/viz-refs (Theatre.js studio is AGPL: ideas only). Pilot: CNN step 6 'A real CNN: VGG-16' — 224×224×3 → … → 7×7×512 → 25,088 → 4,096 → 1,000 with op-labelled arrows, kernel/pool pyramids, flowing dots.
- kit: ArchStrip (kit/ArchStrip.tsx) = reusable layer-list → slabs/bars/arrows/pyramids/flow movie; VGG pilot moved onto it. Autoencoders step 1: conv autoencoder 28×28×1 → 14×14×32 → 7×7×64 → 3,136 → 16-code → mirror decoder.
- Generative models: GAN step now shows a DCGAN (noise 100 → 7×7×128 → 14×14×64 → 28×28×1 fake → discriminator → real/fake) instead of a diffusion scene; 'Learning to reverse' shows a diffusion U-Net with skip connections (ArchStrip gained curved skip arrows).
- NN fundamentals forward-pass diagram: kit arrows coloured by weight sign (blue +, red −), width by |w|, weight values on edges, dots flowing input→hidden→output in phases; legend updated.
- Sequence models step 1: unrolled RNN redrawn with the kit: 8 cells (hidden-state bars inside), blue input arrows with listings, purple h arrows with flow dots, green ŷ arrows; corrected 'h₀ = 0' to 'h from earlier months' (cells are the last 8 training months).
- 2026-12-20 Table of contents re-ordered for continuity. DL: … CNNs → Sequence (RNN/LSTM/GRU) → Attention & Transformers → BERT → Vision Architectures → Linear attention/SSM → Looped → Autoencoders → Generative → Advanced → Continual → Layers reference. Sections: Foundations = Getting Started → Python → CS → Maths; Models = ML → DL → CV → NLP → Speech → RL → LLMs → Training & Fine-tuning → Graph ML → Search/Rec; Agents → Context Eng → Harness Eng → Science → Domain; Systems = System Design → Databases → ML System Design → MLOps → Inference → AIOps → Azure → Frameworks → CLI → Atlas; Safety = Evaluation → Observability → Interpretability → Security → Safety. sectionMeta + _category_ positions in sync.
- Vision architectures: new 3D lesson lc-vision-architectures (VGG-16, ResNet-18 with residual skip arrows, ViT-B/16 patches → 197 tokens → 12 layers → [CLS] → classes).
- 2026-12-20 Linear regression rebuilt as one continuous story (LinRegStory + linregData: 24 noisy houses, 16/4/4 split): data → split → houses fly onto the plot as points → GD epoch by epoch (line + w, b, MSE + loss curve) → residual arrows + MSE → predict new house + val/test RMSE. Movie3D gained 'once' (play forward, hold last frame) so each step continues from the previous step's end.
- Linear regression: + normal-equation step (real XᵀX, det, inverse, Xᵀy → θ = [9.80, 0.538]) + types step (simple / polynomial deg 3 / deg 8 with train & val RMSE). Owner: preprocessing and ML fundamentals (over/underfitting, bias-variance, regularization, CV) become their OWN ML topics, not part of linear regression.
- New ML topics (owner: general, not inside linear regression): data-preprocessing (3.3) and generalization-overfitting-regularization (3.6) pages; 3D lesson lc-generalization-overfitting-regularization on the linreg houses (degree 0/1/3/8 fits, train vs val error vs degree, ridge on degree 8, 4-fold CV scores 12.9/8.5/9.6/6.6 → mean 9.4).
