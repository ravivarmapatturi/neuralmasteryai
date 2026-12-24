# Models + Mathematics story rollout (owner request 2026-12-23)

Owner: "these two sections very crucial. please bring visualization so that user can understand the concept better."
Scope: the whole **Models** group (ML, Deep Learning, Computer Vision, NLP, Speech, RL, LLMs & GenAI,
Training & Fine-tuning, Graph ML, Search/Ranking/Recs) and **Mathematics for AI**.

Format: same as `ml-story-rollout.md` — one continuous story scene on a small running example
(all numbers computed in a `<x>StoryData.ts`, seeded), then one movie per concept (`<X>Movies.tsx`
+ `<x>ExtraData.ts`), nothing explained only in text. References: lc-k-nearest-neighbors,
lc-pca-svd, lc-boosting. Verify: `_errchk.cjs` exits 0, capture each new step, typecheck, push per lesson.

Order: Maths first (everything else builds on it), then Deep Learning, then the rest.

## Mathematics for AI
- [x] lc-linear-algebra
- [x] lc-calculus-optimization
- [x] lc-probability-statistics
- [x] lc-algorithms-data-structures

## Deep Learning
- [x] lc-neural-network-fundamentals
- [x] lc-training-deep-networks
- [x] lc-activation-functions
- [x] lc-loss-functions
- [x] lc-optimizers
- [x] lc-initialization-regularization-scheduling
- [x] lc-cnns
- [x] lc-sequence-models
- [x] lc-attention-transformers
- [x] lc-vision-architectures
- [x] lc-autoencoders
- [x] lc-generative-models
- [x] lc-advanced-architectures
- [x] lc-linear-attention-and-state-space-models
- [x] lc-continual-learning
- [x] lc-recurrent-looped-transformers
- [x] lc-nn-layers-reference

## Then (enumerate slugs from src/data/learnCompanions/*.json when reached)
- [ ] Computer Vision (lc-vision-fundamentals, lc-vision-tasks-and-models, ...)
  - [x] lc-vision-fundamentals
  - [x] lc-vision-tasks-and-models
- [ ] NLP (lc-classical-nlp, ...)
  - [x] lc-classical-nlp
- [ ] Reinforcement Learning (lc-rl-fundamentals, lc-bandits, lc-rl-environments-and-reward-engineering, lc-advanced-rl, ...)
  - [x] lc-rl-fundamentals
  - [x] lc-rl-environments-and-reward-engineering
  - [x] lc-bandits
  - [x] lc-advanced-rl
- [ ] Search, Ranking & Recs (lc-ranking-fundamentals, lc-tf-idf, lc-bm25, lc-search-learning-to-rank, lc-recommendation-foundations, lc-matrix-factorization-embeddings, lc-deep-recommenders, lc-exploration-feedback-loops, ...)
  - [x] lc-tf-idf
  - [x] lc-ranking-fundamentals
  - [x] lc-search-learning-to-rank
  - [x] lc-bm25
  - [x] lc-exploration-feedback-loops
  - [x] lc-matrix-factorization-embeddings
  - [x] lc-deep-recommenders
  - [x] lc-search-recommendation-system-design
  - [x] lc-search-autocomplete
  - [x] lc-recommendation-foundations
- [ ] Graph ML (lc-graph-ml-fundamentals, ...)
  - [x] lc-graph-ml-fundamentals
- [ ] Speech & Audio (lc-audio-fundamentals; the other speech pages, speech-audio/speech-audio-tasks, overview and roadmap, have no Learn companion yet)
  - [x] lc-audio-fundamentals
  - [x] lc-speech-audio-tasks
- [ ] LLMs & GenAI
  - [x] lc-rag
  - [x] lc-multimodal-generative-models
  - [x] lc-pretraining-llms-from-scratch
  - [x] lc-retrieval-and-reranking-architectures
  - [x] lc-prompt-engineering
  - [x] lc-training-pipeline
  - [x] lc-rag-types
  - [x] lc-calling-the-llm-api
- [ ] Training & Fine-tuning
  - [x] lc-lora-and-peft
  - [x] lc-evaluation-and-serving
  - [x] lc-foundation-model-internals
  - [x] lc-dpo-and-preference-optimization
  - [x] lc-distributed-training
  - [x] lc-supervised-fine-tuning
  - [x] lc-knowledge-distillation
  - [x] lc-fine-tuning-bert-classifiers
  - [x] lc-rl-for-reasoning-grpo
  - [x] lc-rlhf
  - [x] lc-debugging-training-runs
  - [x] lc-synthetic-data-for-training
  - [x] lc-training-classical-ml-models
  - [x] lc-training-embedding-models
  - [x] lc-fine-tuning-embedding-models
  - [x] lc-prompt-rag-or-fine-tune
  - [x] lc-training-deep-neural-networks-practice
- [ ] ML second pass remaining: dbscan, gmm, ica-tsne-umap, anomaly, topic, hpo
