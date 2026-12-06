# Interview bank v2: coverage report

Generated 2026-12-06 for the Neural Mastery interview page. Nothing in `src/` was changed.

## What is in this folder

- `new-questions/<topic>.json`: new questions for the 23 existing topics, in the same shape as `interviewPractice.json` questions, plus `difficulty` and `source`.
- `disciplines/<id>.json`: 11 new topic objects (group `engineering`) for the engineering disciplines the site did not cover.
- `existing-difficulty.json`: a difficulty for every one of the 942 existing questions (mid → medium; senior and staff → hard).
- `interviewOrder-v2.json`: for every topic, ids split into `easy`, `medium` and `hard`. Within each tier the current `interviewOrder.json` order is kept, and new questions come first in their tier.

## Field notes for the merge

- `level`: new easy questions use `junior`, which the current UI does not know yet. Medium questions use `mid` and hard use `senior`.
- `source`: `repo`, `path`, `url`, `licence`, `use`, `sourceQuestion` (the matched heading in the repo), `similarity` and `sharedTerms`. `sourceUrl` repeats `source.url`.
- `source.use` means:
  - `adapted`: the matched source is CC BY 4.0, Apache-2.0 or MIT, and close enough to count as the basis. Attribution is required, so show the repo link on /credits.
  - `topic-reference`: the matched source exists, but its licence (CC BY-NC-ND for devops-exercises, GPL-3.0, or no licence file) does not allow copying. The source was used only to confirm the question is a standard one. Question and answer wording are original.
  - `unverified-match`: no close question was found in the cloned repos. The answer was written from standard knowledge and needs a human review before publishing.
- Grounding totals: adapted 66, topic-reference 301, unverified-match 92 (out of 459).

## Counts and gaps per topic

"Source gaps" = questions found in the source repos that the existing 942 questions do not cover (TF-IDF screen, cosine below 0.18). "Filled" = of those, how many a new v2 question now covers (cosine at least 0.2). The screen is lexical, so treat it as a guide, not an exact count.

| Topic | Existing | New easy | New medium | New hard | Total medium | Total hard | Source gaps | Filled | Still open |
|---|---|---|---|---|---|---|---|---|---|
| agents | 69 | 11 | 0 | 0 | 12 | 57 | 1 | 0 | 1 |
| behavioral | 23 | 7 | 0 | 0 | 9 | 14 | 0 | 0 | 0 |
| coding | 34 | 13 | 0 | 0 | 10 | 24 | 0 | 0 | 0 |
| cost-capacity | 34 | 8 | 0 | 0 | 11 | 23 | 0 | 0 | 0 |
| debug | 30 | 8 | 0 | 0 | 5 | 25 | 0 | 0 | 0 |
| deep-learning | 62 | 26 | 6 | 2 | 29 | 41 | 45 | 13 | 32 |
| evaluation | 48 | 10 | 1 | 0 | 15 | 34 | 14 | 1 | 13 |
| evidence-reverse-engineering | 14 | 6 | 0 | 0 | 8 | 6 | 0 | 0 | 0 |
| gpu-memory-quantization | 25 | 5 | 1 | 0 | 5 | 21 | 5 | 0 | 5 |
| inference-serving | 58 | 10 | 2 | 0 | 19 | 41 | 28 | 1 | 27 |
| math-classical-ml | 57 | 23 | 4 | 1 | 52 | 10 | 94 | 15 | 79 |
| multi-agent | 23 | 4 | 0 | 0 | 11 | 12 | 0 | 0 | 0 |
| multimodal | 29 | 7 | 1 | 0 | 12 | 18 | 0 | 0 | 0 |
| post-training | 38 | 11 | 2 | 0 | 14 | 26 | 28 | 5 | 23 |
| production-mlops | 60 | 9 | 1 | 0 | 15 | 46 | 9 | 1 | 8 |
| prompting-structured-output | 22 | 10 | 1 | 0 | 14 | 9 | 18 | 5 | 13 |
| protocols | 21 | 5 | 0 | 0 | 11 | 10 | 0 | 0 | 0 |
| rag | 130 | 11 | 2 | 0 | 116 | 16 | 24 | 1 | 23 |
| safety | 43 | 7 | 0 | 0 | 12 | 31 | 0 | 0 | 0 |
| sandboxes | 17 | 7 | 0 | 0 | 9 | 8 | 0 | 0 | 0 |
| system-design | 43 | 6 | 0 | 0 | 12 | 31 | 0 | 0 | 0 |
| tokenization-decoding | 19 | 11 | 2 | 0 | 12 | 9 | 26 | 1 | 25 |
| transformers | 43 | 16 | 3 | 1 | 29 | 18 | 29 | 0 | 29 |
| architecture-decisions | 0 | 10 | 3 | 2 | 3 | 2 | 0 | 0 | 0 |
| cloud-infrastructure | 0 | 14 | 5 | 2 | 5 | 2 | 1246 | 12 | 1234 |
| cs-fundamentals | 0 | 15 | 4 | 1 | 4 | 1 | 578 | 6 | 572 |
| data-engineering | 0 | 13 | 4 | 1 | 4 | 1 | 560 | 12 | 548 |
| distributed-systems | 0 | 17 | 5 | 3 | 5 | 3 | 123 | 12 | 111 |
| dsa | 0 | 16 | 7 | 2 | 7 | 2 | 208 | 27 | 181 |
| mathematics | 0 | 11 | 2 | 1 | 2 | 1 | 0 | 0 | 0 |
| observability-sre | 0 | 11 | 3 | 1 | 3 | 1 | 40 | 2 | 38 |
| performance-engineering | 0 | 9 | 2 | 1 | 2 | 1 | 0 | 0 | 0 |
| security-engineering | 0 | 13 | 3 | 1 | 3 | 1 | 85 | 3 | 82 |
| software-engineering | 0 | 12 | 3 | 1 | 3 | 1 | 79 | 4 | 75 |

## Notable gaps still open (sample from the source repos)

**agents**: Why do we need agents and what are some common strategies to implement agents?

**cloud-infrastructure**: What is etcd? · What is RBAC? · What is Helm? · What is Anthos · What's an ARN? · Explain Labels · What are Roles? · Explain Modules · What is a Node? · What is AWS ACM?

**cs-fundamentals**: What is CUPS? · What is join? · What is Linux? · What is GRUB2? · What is tmpfs? · What is mysql? · Why use mysql? · What is a trap? · What is a join? · What is systemd?

**data-engineering**: What is Spark SQL? · What is Bus Schema? · Explain about Olap? · What is Data Model? · What is Spark Core? · Why do we need Hive? · Explain about Molap? · Explain about Rolap? · What is Spark Driver? · Explain Avro schemas?

**deep-learning**: What are RCNNs? · What are dropouts? · What is sigmoid? What does it do? · What makes CNNs translation invariant? · What kind of augmentations do you know? · How to choose which augmentations to use? · How can we use CNN for text classification? · What kind of problems neural nets can solve? · What are augmentations? Why do we need them? · How do we interpret weights in linear models?

**distributed-systems**: Active-active · Refresh-ahead · Back pressure · What is Kafka? · Active-passive · Document store · Graph database · Client caching · Message queues · Anki flashcards

**dsa**: string: Anagram · math: Techniques · trie: Techniques · tree: Techniques · heap: Techniques · array: Techniques · tree: Binary tree · binary: Techniques · string: Techniques · string: Palindrome

**evaluation**: Is accuracy always a good metric? · How do we evaluate classification models? · What are different forms of hallucinations? · How to control hallucinations at various levels? · How do you evaluate the best LLM model for your use case? · Which metrics for evaluating regression models do you know? · What is the area under the PR curve? Is it a useful metric? I · How do you do an online evaluation of a new ranking algorithm? · How would you decide ideal search similarity metrics for the use case? · I have a recommendation system, which metric should I use to evaluate the system?

**gpu-memory-quantization**: What is QLoRA, and how does it differ from LoRA? · When would you use QLoRA instead of standard LoRA? · Explain product quantization (PQ) indexing method? · Why does quantization not decrease the accuracy of LLM? · How would you handle LLM fine-tuning on consumer hardware with limited GPU memory?

**inference-serving**: What are the challenges in LLM inference? · How do you measure LLM inference performance? · Explain how KV Cache accelerates LLM inference. · What is latency in LLM inference, and why is it important? · What is the role of the context window during LLM inference? · Explain the throughput vs. latency tradeoff in LLM inference. · What are the possible options for accelerating LLM inference? · Do you prefer DLMs or LLMs for latency-sensitive applications? · How does batching generally help with LLM inference efficiency? · Explain the trade-offs between batching and latency in LLM serving.

**math-classical-ml**: What is overfitting? · How to select K for K-means? · What is a recommender system? · Do you know how K-means works? · How do we train decision trees? · How to interpret the AU ROC score? · What is mean average precision at k? · What is clustering? When do we need it? · What is regularization? Why do we need it? · In which cases AU PR is better than AU ROC?

**observability-sre**: What is Toil? · What are Datadog tags? · What is Grafana Cloud? · Explain what is Grafana · What is a Datadog agent? · Explain data aggregation · What is Chaos Engineering? · Explain "Time Series" data · What is Grafana Enterprise? · Explain what a 'Data source' is

**post-training**: What is RLHF, and how is it used? · How to fine-tune re-ranking models? · Which scenario do we need to fine-tune LLM? · How to set hyperparameters for fine-tuning? · How do you fine-tune LLM on consumer hardware? · What are the different types of LLM fine-tuning? · How do you prevent overfitting during fine-tuning? · What is LoRA, and how does it work at a high level? · What are the different categories of the PEFT method? · In the context of LLM pretraining, what is scaling law?

**production-mlops**: What is the role of _cloud computing_ in _MLOps_? · What is _MLOps_ and how does it differ from _DevOps_? · What are _DataOps_ and how do they relate to _MLOps_? · Can you explain the _MLOps lifecycle_ and its key stages? · What are some popular _tools and platforms_ used for _MLOps_? · What is a _model registry_ and what role does it play in _MLOps_? · How do _containerization_ and _virtualization technologies_ support _MLOps practices_? · What are some of the benefits of implementing _MLOps practices_ in a machine learning proj

**prompting-structured-output**: Explain the trade-offs in using CoT prompting. · Why is context important in designing prompts? · What are the different types of prompt hacking? · What are certain strategies to write good prompt? · Explain the purpose of ReAct prompting in AI Agents. · How to improve LLM reasoning if your COT prompt fails? · What is prompt hacking and why should we bother about it? · What are the different defense tactics from prompt hacking? · Why is context length important when designing prompts for LLMs? · Describe a strategy for reducing hallucinations via prompt design.

**rag**: How does RAG work? · How does a vector database work? · How to find the ideal chunk size? · What factors influence chunk size? · How to evaluate RAG-based systems? · How to handle tables during chunking? · How to handle list item during chunking? · What are some benefits of using the RAG system? · What is chunking, and why do we chunk our data? · What are the different types of chunking methods?

**security-engineering**: Explain OAuth · What is SSRF? · What is Nonce? · What is Hashing? · Explain CVE and CVSS · What is ARP Poisoning? · What is port flooding? · Explain "Forward Secrecy" · What is Microsegmentation? · How hashes are part of SSH?

**software-engineering**: Explain recursion · What git diff does? · What is Turing test? · What git status does? · Explain big O notation · What is "Duck Typing"? · Explain Git octopus merge · Explain string interpolation · How to squash last two commits? · Describe how `git status` works

**tokenization-decoding**: What is a token in the language model? · How do LLMs handle out-of-vocabulary (OOV) words? · What are the different decoding strategies in LLMs? · What is tokenization, and why is it necessary in LLMs? · Explain the concept of token streaming during inference. · What is the purpose of the decoder in a transformer model? · Compare deterministic and stochastic decoding methods in LLMs. · Explain the role of token embeddings in the Transformer model. · Explain the criteria for choosing different decoding strategies. · What are different decoding strategies for picking output tokens?

**transformers**: What are mixture of expert models (MoE)? · What is the significance of Residual Networks? · What are _positional encodings_ in the context of LLMs? · What is the purpose of the encoder in a transformer model? · What is the basic difference between LSTM and Transformers? · What are the fundamental limitations of the Transformer model? · How do Transformer model address the vanishing gradient problem? · How does Transformer model address the vanishing gradient problem? · Explain the working of the embedding layer in the transformer model. · What is the difference between local attention and global attention?

## Repositories used

- https://github.com/bregman-arie/devops-exercises: matched source for 114 questions
- https://github.com/OBenner/data-engineering-interview-questions: matched source for 78 questions
- https://github.com/KalyanKS-NLP/LLM-Interview-Questions-and-Answers-Hub: matched source for 38 questions
- https://github.com/Devinterview-io/llms-interview-questions: matched source for 36 questions
- https://github.com/andrewekhalel/MLQuestions: matched source for 28 questions
- https://github.com/yangshun/tech-interview-handbook: matched source for 21 questions
- https://github.com/youssefHosni/Data-Science-Interview-Questions-Answers: matched source for 18 questions
- https://github.com/donnemartin/system-design-primer: matched source for 18 questions
- https://github.com/llmgenai/LLMInterviewQuestions: matched source for 13 questions
- https://github.com/Devinterview-io/microservices-interview-questions: matched source for 10 questions
- https://github.com/Devinterview-io/linear-algebra-interview-questions: matched source for 9 questions
- https://github.com/alexeygrigorev/data-science-interviews: matched source for 9 questions
- https://github.com/Devinterview-io/deep-learning-interview-questions: matched source for 8 questions
- https://github.com/Devinterview-io/nlp-interview-questions: matched source for 8 questions
- https://github.com/Devinterview-io/mlops-interview-questions: matched source for 7 questions
- https://github.com/ashishps1/awesome-low-level-design: matched source for 6 questions
- https://github.com/Devinterview-io/probability-interview-questions: matched source for 6 questions
- https://github.com/Devinterview-io/redis-interview-questions: matched source for 4 questions
- https://github.com/Devinterview-io/statistics-interview-questions: matched source for 3 questions
- https://github.com/Devinterview-io/computer-vision-interview-questions: matched source for 3 questions
- https://github.com/chiphuyen/ml-interviews-book: matched source for 3 questions
- https://github.com/mxssl/sre-interview-prep-guide: matched source for 3 questions
- https://github.com/Devinterview-io/python-interview-questions: matched source for 3 questions
- https://github.com/khangich/machine-learning-interview: matched source for 3 questions
- https://github.com/Devinterview-io/sql-interview-questions: matched source for 2 questions
- https://github.com/khuyentran1401/Efficient_Python_tricks_and_tools_for_data_scientists: matched source for 2 questions
- https://github.com/Devinterview-io/apache-spark-interview-questions: matched source for 1 questions
- https://github.com/ashishps1/awesome-system-design-resources: matched source for 1 questions
- https://github.com/Devinterview-io/software-architecture-interview-questions: matched source for 1 questions
- https://github.com/Devinterview-io/docker-interview-questions: matched source for 1 questions
- https://github.com/Devinterview-io/devops-interview-questions: matched source for 1 questions
- https://github.com/Devinterview-io/mongodb-interview-questions: matched source for 1 questions

Cloned and checked but not matched: chiphuyen/ml-interviews-book, ashishps1/awesome-system-design-resources, DataExpert-io/data-engineer-handbook.

## Honest limits

- The existing bank had no beginner questions, so most new questions are easy. 248 new questions is not a complete fill: devops-exercises alone lists more than 1,900 tool-specific items. The cloud, CS-fundamentals and data-engineering banks cover the core concepts, not every tool.
- Thin new banks to grow next: performance engineering (6), architecture decisions (7), mathematics (8) and observability (10). Existing topics with only 1–2 new questions: multi-agent, protocols, safety, system-design and behavioral. Their existing questions start at medium.
- Topics with no new questions: coding, debug, sandboxes, evidence-reverse-engineering and cost-capacity. These are scenario or practical rounds, and no open-source repo had beginner material for them.
- The source links were matched automatically. Spot-check the `unverified-match` items and a sample of the rest before publishing.
## Concept checklist per topic (basics to advanced)

Each topic has a canonical concept list (in `tools/concepts.py`), ordered from basics to advanced. It is based on the cloned interview repos and standard course outlines. ✅ means at least one easy question covers the concept; ◐ means only medium or hard questions cover it; ❌ means nothing does. The match is a keyword pattern on titles and key points, so a few results may be off. Numbers in brackets are easy/medium/hard question counts per concept.

**deep-learning**: ✅ Perceptron (1/1/0) · ✅ Neural network and forward pass (2/0/3) · ✅ Activation functions (5/7/9) · ✅ Loss functions (1/2/2) · ✅ Backpropagation (1/0/1) · ✅ Gradient descent variants (1/1/0) · ✅ Epoch, batch, iteration (1/3/2) · ✅ Learning rate (1/8/8) · ✅ Weight initialisation (1/6/3) · ✅ Optimisers (momentum, Adam) (1/9/8) · ✅ Batch norm vs layer norm (2/5/2) · ✅ Overfitting and regularisation (1/5/5) · ✅ Dropout (2/3/1) · ✅ Vanishing and exploding gradients (1/1/1) · ✅ Residual connections (1/2/4) · ✅ CNNs and convolution (2/0/1) · ✅ Pooling (1/0/1) · ✅ RNNs (1/1/1) · ✅ LSTM and GRU (1/1/1) · ✅ Attention (1/1/4) · ✅ Transfer learning (1/0/1) · ✅ Data augmentation (2/1/1) · ✅ Mixed precision (1/1/3) · ✅ Distributed training (2/4/16) · ✅ Generative models (GAN, VAE) (2/0/3)

**math-classical-ml**: ✅ Types of learning (1/0/0) · ✅ Linear regression (1/1/0) · ✅ Logistic regression (1/1/2) · ✅ Gradient descent (1/1/1) · ✅ Overfitting, underfitting (3/2/0) · ✅ Bias-variance (1/1/1) · ✅ Train/validation/test split (7/14/2) · ✅ Cross-validation (2/3/1) · ✅ Confusion matrix (1/1/0) · ✅ Precision, recall, F1 (3/10/2) · ✅ ROC and AUC (2/9/0) · ✅ Regularisation L1/L2 (2/5/2) · ✅ Decision trees (1/2/1) · ✅ Random forest and bagging (1/4/2) · ✅ Gradient boosting (1/4/1) · ✅ k-NN (1/2/0) · ✅ SVM (1/2/0) · ✅ Naive Bayes (1/0/0) · ✅ k-means and clustering (1/1/0) · ✅ PCA and dimensionality reduction (2/3/1) · ✅ Feature engineering and encoding (7/16/3) · ✅ Missing data and imbalance (2/5/0) · ✅ Data leakage (1/4/0) · ✅ Hypothesis testing and p-values (1/1/0) · ✅ A/B testing (1/1/0) · ◐ SVD (0/1/1)

**transformers**: ✅ What a transformer is (1/0/0) · ✅ Self-attention (3/5/1) · ✅ Query, key, value (4/10/5) · ✅ Scaled dot product (3/5/6) · ✅ Multi-head attention (1/2/2) · ✅ Positional encoding and RoPE (3/9/4) · ✅ Feed-forward block (1/1/2) · ✅ Residuals and layer norm (1/3/1) · ✅ Causal masking (2/3/4) · ✅ Encoder vs decoder vs encoder-decoder (1/5/2) · ✅ Cross-attention (1/1/1) · ✅ Attention complexity (2/1/2) · ✅ KV cache (3/1/0) · ✅ GQA/MQA (1/2/3) · ✅ FlashAttention (1/1/2) · ✅ Mixture of experts (1/1/0) · ✅ Long context (1/1/1) · ✅ Scaling laws (1/0/2)

**tokenization-decoding**: ✅ What a token is (1/0/0) · ✅ Subword tokenization (2/2/1) · ✅ BPE (2/4/1) · ✅ WordPiece and Unigram (1/1/0) · ✅ Vocabulary size trade-offs (5/7/2) · ✅ Multilingual token cost (1/4/0) · ✅ Greedy decoding (1/0/0) · ✅ Temperature, top-k, top-p (1/1/0) · ✅ Beam search (1/0/0) · ✅ Constrained decoding (1/0/1) · ✅ Speculative decoding (1/1/3) · ✅ Chat templates and special tokens (1/1/1)

**post-training**: ✅ Stages of building a chat LLM (1/0/1) · ✅ Pretraining objective (1/2/0) · ✅ When to fine-tune vs prompt vs RAG (1/0/1) · ✅ Full fine-tuning vs PEFT (1/0/0) · ✅ LoRA (3/3/7) · ✅ QLoRA (1/1/2) · ✅ SFT data and loss masking (1/7/4) · ✅ Catastrophic forgetting (1/2/1) · ✅ Gradient accumulation (1/1/0) · ✅ RLHF (1/3/3) · ✅ Reward models (2/3/5) · ✅ DPO (1/1/6) · ✅ Reward hacking (1/0/1) · ✅ RL for reasoning (GRPO) (1/1/2) · ✅ Distillation (1/0/0) · ✅ Synthetic data (1/0/0)

**inference-serving**: ✅ Steps of an inference request (1/0/0) · ✅ Prefill vs decode (2/3/16) · ✅ TTFT, TPOT, throughput (2/5/10) · ✅ KV cache (4/3/8) · ✅ Batching and continuous batching (2/1/4) · ✅ Memory-bound decode (1/0/0) · ✅ Inference engines (2/9/4) · ✅ PagedAttention (1/1/4) · ✅ Prefix caching (1/6/11) · ◐ Speculative decoding (0/2/3) · ✅ Quantization for serving (1/0/2) · ✅ Tensor and pipeline parallelism (1/2/2) · ✅ Routing and fallback (1/0/6) · ✅ Streaming (1/1/9)

**gpu-memory-quantization**: ✅ Weight memory estimate (1/1/2) · ✅ Number formats FP32/FP16/BF16 (2/2/6) · ✅ What quantization is (1/0/0) · ✅ Training memory (optimiser states) (1/0/0) · ◐ PTQ vs QAT (0/1/1) · ✅ GPTQ/AWQ/GGUF (2/1/2) · ✅ KV cache memory (1/3/8) · ✅ Activation outliers (1/0/4) · ✅ Fitting a model on GPUs (1/3/1)

**rag**: ✅ What RAG is (1/9/0) · ✅ Chunking (3/25/6) · ✅ Embeddings (2/28/3) · ✅ Vector databases (1/2/0) · ✅ ANN indexes (HNSW, IVF) (1/7/0) · ✅ Keyword search and BM25 (2/7/1) · ✅ Hybrid search (1/3/3) · ✅ Reranking (1/9/7) · ✅ Query rewriting (1/5/2) · ✅ Metadata filtering (2/4/3) · ✅ Evaluating RAG (1/8/3) · ✅ Tables and complex documents (1/16/1) · ✅ Agentic RAG (1/6/0) · ✅ GraphRAG (1/11/0) · ✅ Access control in RAG (1/3/1)

**prompting-structured-output**: ✅ Prompt engineering (1/0/0) · ✅ Zero-shot vs few-shot (1/0/0) · ✅ System prompts (1/1/0) · ✅ Chain-of-thought (1/2/0) · ✅ Self-consistency (1/0/0) · ✅ Structured JSON output (1/6/0) · ✅ Prompt injection (1/1/0) · ✅ Tool descriptions (2/3/3) · ✅ Prompt caching (1/1/0) · ✅ Automatic prompt optimisation (DSPy) (1/0/0)

**evaluation**: ✅ Why LLM evaluation is hard (1/0/0) · ✅ Golden datasets (1/1/3) · ✅ Perplexity (1/2/2) · ✅ BLEU/ROUGE/exact match (1/2/2) · ✅ LLM-as-a-judge (2/6/11) · ✅ Hallucination (1/0/3) · ✅ RAG metrics (2/2/11) · ✅ Human evaluation (2/3/4) · ✅ Regression gates in CI (2/4/20) · ✅ Online A/B tests (1/0/7) · ✅ Benchmarks and contamination (1/1/1) · ✅ Statistical significance (1/2/3)

**multimodal**: ✅ What a multimodal model is (1/0/0) · ✅ Vision transformers (ViT) (1/4/4) · ✅ CLIP and contrastive image-text (1/1/2) · ✅ Vision-language model architecture (1/5/4) · ✅ Speech recognition (Whisper) (1/1/1) · ✅ Text to speech (1/1/1) · ◐ Diffusion models (0/2/4) · ✅ Object detection (1/0/4) · ◐ Voice pipelines and latency (0/1/4)

**agents**: ✅ What an agent is (1/0/1) · ✅ Tool calling (1/0/1) · ✅ ReAct (1/0/4) · ✅ Planning and plan-and-execute (1/1/4) · ✅ Reflection (1/0/2) · ✅ Agent memory (1/0/3) · ✅ Context engineering (1/0/15) · ✅ Loop limits and budgets (3/4/18) · ✅ Idempotency and side effects (1/0/6) · ✅ Permissions and approval (2/2/10) · ✅ Agent evaluation (1/0/4) · ✅ Coding-agent harnesses (1/4/6)

**protocols**: ✅ What MCP is (1/0/0) · ✅ MCP primitives (tools, resources, prompts) (1/2/0) · ✅ MCP transports (2/3/2) · ✅ What A2A is (1/1/2) · ✅ Agent cards and discovery (2/1/2) · ✅ Auth for remote servers (2/1/4) · ✅ Tool-description trust and poisoning (1/0/0) · ✅ Gateways and proxies (1/1/3)

**multi-agent**: ✅ What a multi-agent system is (3/0/1) · ✅ When multi-agent beats single-agent (1/3/1) · ✅ Orchestrator vs handoff patterns (1/4/2) · ✅ Shared memory and state (2/3/6) · ✅ Coordination failures (2/3/5) · ✅ Tracing and debugging (1/1/3)

**sandboxes**: ✅ What a sandbox is and why agents need one (2/1/0) · ✅ Least privilege identity (1/0/0) · ✅ Secrets handling (1/2/2) · ✅ Network egress policy (1/1/1) · ✅ Filesystem and workspace mounts (1/2/1) · ✅ Containers vs microVMs (1/1/0) · ✅ Browser-agent injection (1/0/1)

**evidence-reverse-engineering**: ✅ What reverse engineering a binary means (1/0/0) · ✅ ELF and symbols (1/1/1) · ✅ Disassembly vs decompilation (1/2/1) · ✅ Function boundaries and call graphs (1/0/0) · ✅ Evidence records and provenance (1/5/2) · ✅ Rebuild and verification proofs (2/1/3)

**production-mlops**: ✅ What MLOps is (1/0/0) · ✅ ML lifecycle (2/0/1) · ✅ Experiment tracking (1/0/0) · ✅ Model registry (1/1/0) · ✅ Data and concept drift (2/1/6) · ✅ Feature stores (1/0/4) · ✅ Batch vs online serving (1/1/0) · ✅ Deployment strategies (shadow, canary) (1/2/3) · ✅ Monitoring (2/0/7) · ✅ Retraining (1/0/1) · ✅ Reproducibility (1/0/1) · ✅ CI/CD for ML (1/0/5)

**cost-capacity**: ✅ What drives LLM cost (1/1/1) · ✅ Sync vs batch APIs (1/1/1) · ✅ Caching economics (2/7/6) · ✅ Model routing for cost (1/1/3) · ✅ Autoscaling and cold starts (1/0/4) · ✅ Capacity planning (2/2/5) · ✅ GPU sharing (MIG/MPS) (1/0/4) · ✅ Spot instances (1/0/1)

**safety**: ✅ Red-teaming (1/0/1) · ✅ Jailbreak vs prompt injection (2/0/0) · ✅ Prompt injection defences (2/2/4) · ✅ PII and privacy (1/0/3) · ✅ Guardrails (1/0/2) · ✅ RAG access control (1/0/6) · ✅ Alignment training basics (1/2/1) · ✅ Refusal evaluation (1/4/2)

**system-design**: ✅ Structuring an ML design answer (1/1/0) · ✅ Requirements and metrics (1/3/5) · ✅ Capacity estimates (1/1/1) · ✅ Feature and data pipelines (3/6/17) · ✅ Serving and latency budget (1/4/18) · ✅ Recommender systems (1/0/3) · ✅ Search and ranking (3/1/9) · ✅ Fraud / classification systems (1/2/5) · ✅ RAG system design (2/1/5) · ✅ Monitoring and rollout (2/2/5)

**coding**: ✅ Approach to a coding round (1/2/0) · ✅ NumPy vectorisation (3/2/0) · ✅ Implement metrics (1/0/2) · ✅ Implement k-means (1/1/0) · ✅ Implement softmax and cross-entropy (2/2/3) · ✅ Implement attention (1/0/1) · ✅ Implement sampling (1/3/0) · ✅ Implement a tokenizer (1/0/2) · ✅ Training loop (1/1/1) · ✅ SQL (1/1/0) · ✅ Top-k with a heap (2/2/0) · ✅ RAG components (chunker, BM25) (1/0/7) · ✅ Agent tool loop (1/0/2)

**debug**: ✅ Systematic debugging approach (1/0/0) · ✅ Loss not decreasing (1/0/2) · ✅ NaN loss (1/0/4) · ✅ Train-eval metric gap (1/0/3) · ✅ Retrieval returning wrong chunks (1/2/4) · ✅ Quantization quality drop (1/0/1) · ✅ Serving latency spikes (1/0/5) · ✅ Agent stuck in loops (1/1/1)

**behavioral**: ✅ STAR structure (1/2/2) · ✅ Tell me about yourself (1/0/0) · ✅ Flagship project (1/2/2) · ✅ Failure (1/1/4) · ✅ Conflict and stakeholders (1/1/0) · ✅ Ownership (2/3/8) · ✅ Ambiguity and scoping (1/2/3) · ✅ Why this company (1/0/0)

**dsa**: ✅ Big-O (1/0/0) · ✅ Arrays and linked lists (1/0/0) · ✅ Hash tables (1/1/1) · ✅ Stacks and queues (4/1/0) · ✅ Binary search (1/0/0) · ✅ Two pointers (1/0/0) · ✅ Sliding window (1/0/0) · ✅ Recursion (3/0/0) · ✅ Sorting (3/3/0) · ✅ Trees and BST (2/3/0) · ✅ Heaps (2/1/1) · ✅ BFS and DFS (3/1/0) · ✅ Dynamic programming (1/1/0) · ✅ Topological sort (1/1/0) · ✅ Shortest paths (1/1/0) · ✅ Tries (1/1/0) · ✅ Union-find (1/1/0) · ✅ Monotonic stack (1/1/0) · ✅ Backtracking (1/0/0) · ✅ Intervals (1/0/0)

**cs-fundamentals**: ✅ Process vs thread (1/0/0) · ✅ Concurrency, parallelism, GIL (1/1/0) · ✅ Deadlock (1/0/0) · ✅ Mutex, semaphore (1/0/1) · ✅ Virtual memory (1/0/0) · ✅ System calls and kernel (1/0/0) · ✅ TCP vs UDP (2/0/0) · ✅ DNS (2/0/0) · ✅ HTTP vs HTTPS and TLS (2/0/0) · ✅ What happens when you type a URL (1/0/0) · ✅ REST vs gRPC (1/1/0) · ✅ Database indexes (1/0/0) · ✅ ACID (2/0/0) · ✅ Isolation levels (2/1/0) · ✅ SQL vs NoSQL (2/0/0) · ✅ B-tree vs LSM (1/1/0) · ✅ SQL joins (2/0/0) · ✅ Normalisation (1/0/0)

**software-engineering**: ✅ SOLID (2/0/0) · ✅ Composition vs inheritance (1/0/0) · ✅ Design patterns (1/0/0) · ✅ Testing pyramid (1/0/0) · ✅ Python idioms (decorators, generators) (2/0/0) · ✅ Git merge vs rebase (1/0/0) · ✅ Code review (1/0/0) · ✅ API design (1/1/0) · ✅ Dependency injection (1/1/0) · ✅ Low-level design (1/1/0) · ✅ Refactoring legacy code (1/0/1) · ✅ Error handling and logging (1/0/0)

**distributed-systems**: ✅ Vertical vs horizontal scaling (1/0/0) · ✅ Load balancing (1/0/0) · ✅ Caching (3/0/1) · ✅ CDN (1/0/0) · ✅ Message queues (1/0/0) · ✅ CAP theorem (1/0/0) · ✅ Replication (1/0/0) · ✅ Sharding (1/0/0) · ✅ Consistent hashing (1/1/0) · ✅ Rate limiting (1/0/0) · ✅ Idempotency (1/1/1) · ✅ Strong vs eventual consistency (1/1/0) · ✅ Retries, circuit breakers (1/1/0) · ✅ Microservices vs monolith (1/1/0) · ✅ Consensus (1/0/1) · ✅ Outbox and dual writes (1/0/1) · ✅ Classic design: URL shortener (1/0/1) · ✅ Back-of-envelope estimation (2/0/1)

**cloud-infrastructure**: ✅ Containers vs VMs (1/0/0) · ✅ Docker image, container, Dockerfile (1/0/0) · ✅ Multi-stage builds (1/0/0) · ✅ Kubernetes Pod, Deployment, Service (3/1/0) · ✅ ConfigMaps and Secrets (1/0/0) · ◐ Requests and limits (0/1/0) · ✅ Autoscaling (1/1/0) · ✅ CI/CD (1/0/1) · ✅ Infrastructure as code (1/0/0) · ✅ IAM and least privilege (2/0/0) · ✅ Cloud building blocks (1/0/0) · ✅ Blue-green and canary (1/1/1) · ✅ GitOps (1/1/0) · ✅ GPU workloads on Kubernetes (1/3/0) · ✅ VPC and network security (1/0/1) · ✅ Linux basics (1/0/0)

**observability-sre**: ✅ Logs, metrics, traces (2/0/0) · ✅ SLI, SLO, SLA (2/1/1) · ✅ Error budgets (1/1/0) · ✅ What to alert on (1/1/0) · ✅ Percentile latency (1/0/0) · ✅ Distributed tracing and OpenTelemetry (1/0/0) · ✅ Postmortems (2/1/0) · ✅ Incident response (1/1/0) · ✅ Monitoring LLM services (1/1/0) · ✅ Capacity planning (1/0/1) · ✅ Structured logging (1/0/0) · ✅ Dashboards (RED/USE) (1/0/0)

**security-engineering**: ✅ Authentication vs authorisation (1/0/0) · ✅ OAuth and OIDC (1/0/0) · ✅ JWT (1/0/0) · ✅ Encryption at rest and in transit (1/0/0) · ✅ Hashing passwords (1/0/0) · ✅ SQL injection (1/0/0) · ✅ XSS and CSRF (1/0/0) · ✅ Secrets management (1/0/0) · ✅ OWASP Top 10 (2/1/0) · ✅ OWASP LLM Top 10 (1/1/0) · ✅ RAG access control (1/1/0) · ✅ SSRF (1/1/0) · ✅ Threat modelling (1/0/1)

**data-engineering**: ✅ ETL vs ELT (2/0/0) · ✅ Warehouse, lake, lakehouse (1/0/0) · ✅ OLTP vs OLAP (1/0/0) · ✅ Batch vs streaming (1/0/0) · ✅ Kafka (1/1/0) · ✅ Star schema and modelling (1/0/0) · ✅ Columnar formats (Parquet) (1/0/0) · ✅ Orchestration (Airflow) (1/1/0) · ✅ Data quality (1/1/0) · ✅ Change data capture (1/1/0) · ✅ Spark and shuffles (1/1/0) · ✅ Partitioning (2/1/0) · ✅ Ingestion for RAG (1/0/1)

**performance-engineering**: ✅ Latency vs throughput (1/0/0) · ✅ Profiling (1/0/0) · ✅ Load testing (1/0/0) · ✅ Amdahl's law (1/1/0) · ✅ Caching for speed (4/1/0) · ✅ Async and concurrency for I/O (1/0/0) · ✅ Memory profiling and leaks (1/0/0) · ✅ Compute vs memory-bound and roofline (1/0/1) · ✅ Reducing LLM endpoint latency (1/1/0) · ✅ Database query optimisation (1/0/0)

**architecture-decisions**: ✅ Architecture Decision Records (1/0/0) · ✅ API vs self-hosted model (1/0/0) · ✅ RAG vs fine-tuning (1/1/0) · ✅ Single vs multi-agent (1/1/0) · ✅ pgvector vs vector DB (1/1/0) · ✅ Build vs buy (1/0/0) · ✅ Sync vs async processing (1/0/0) · ✅ REST vs gRPC vs events (1/0/0) · ✅ Presenting trade-offs (1/0/1) · ✅ Evolving prototype to platform (1/0/1)

**mathematics**: ✅ Vectors and dot products (1/0/0) · ✅ Matrices and matrix multiplication (1/0/0) · ✅ Derivatives and chain rule (1/0/0) · ✅ Gradients (1/0/0) · ✅ Probability basics (1/0/0) · ✅ Bayes' theorem (1/0/0) · ✅ Distributions (normal, binomial) (2/0/0) · ✅ Mean, median, variance (2/0/1) · ✅ Entropy and cross-entropy (1/0/0) · ✅ KL divergence (1/1/0) · ✅ Confidence intervals (1/1/0) · ✅ Eigenvalues (1/0/1) · ✅ Convexity and optimisation (1/0/0)
