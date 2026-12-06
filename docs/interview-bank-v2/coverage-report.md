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
- Grounding totals: adapted 58, topic-reference 119, unverified-match 71 (out of 248).

## Counts and gaps per topic

"Source gaps" = questions found in the source repos that the existing 942 questions do not cover (TF-IDF screen, cosine below 0.18). "Filled" = of those, how many a new v2 question now covers (cosine at least 0.2). The screen is lexical, so treat it as a guide, not an exact count.

| Topic | Existing | New easy | New medium | New hard | Total medium | Total hard | Source gaps | Filled | Still open |
|---|---|---|---|---|---|---|---|---|---|
| agents | 69 | 4 | 0 | 0 | 12 | 57 | 1 | 0 | 1 |
| behavioral | 23 | 1 | 0 | 0 | 9 | 14 | 0 | 0 | 0 |
| deep-learning | 62 | 15 | 4 | 1 | 27 | 40 | 45 | 13 | 32 |
| evaluation | 48 | 4 | 1 | 0 | 15 | 34 | 14 | 1 | 13 |
| gpu-memory-quantization | 25 | 3 | 1 | 0 | 5 | 21 | 5 | 0 | 5 |
| inference-serving | 58 | 6 | 2 | 0 | 19 | 41 | 28 | 2 | 26 |
| math-classical-ml | 57 | 16 | 3 | 1 | 51 | 10 | 94 | 12 | 82 |
| multi-agent | 23 | 1 | 0 | 0 | 11 | 12 | 0 | 0 | 0 |
| post-training | 38 | 6 | 2 | 0 | 14 | 26 | 28 | 3 | 25 |
| production-mlops | 60 | 5 | 1 | 0 | 15 | 46 | 9 | 1 | 8 |
| prompting-structured-output | 22 | 5 | 1 | 0 | 14 | 9 | 18 | 5 | 13 |
| protocols | 21 | 2 | 0 | 0 | 11 | 10 | 0 | 0 | 0 |
| rag | 130 | 6 | 2 | 0 | 116 | 16 | 24 | 1 | 23 |
| safety | 43 | 2 | 0 | 0 | 12 | 31 | 0 | 0 | 0 |
| system-design | 43 | 1 | 0 | 0 | 12 | 31 | 0 | 0 | 0 |
| tokenization-decoding | 19 | 6 | 2 | 0 | 12 | 9 | 26 | 1 | 25 |
| transformers | 43 | 8 | 3 | 1 | 29 | 18 | 29 | 1 | 28 |
| architecture-decisions | 0 | 2 | 3 | 2 | 3 | 2 | 0 | 0 | 0 |
| cloud-infrastructure | 0 | 9 | 5 | 2 | 5 | 2 | 1246 | 12 | 1234 |
| cs-fundamentals | 0 | 10 | 4 | 1 | 4 | 1 | 578 | 4 | 574 |
| data-engineering | 0 | 7 | 4 | 1 | 4 | 1 | 560 | 9 | 551 |
| distributed-systems | 0 | 9 | 5 | 3 | 5 | 3 | 123 | 11 | 112 |
| dsa | 0 | 10 | 7 | 2 | 7 | 2 | 208 | 21 | 187 |
| mathematics | 0 | 5 | 2 | 1 | 2 | 1 | 0 | 0 | 0 |
| observability-sre | 0 | 6 | 3 | 1 | 3 | 1 | 40 | 2 | 38 |
| performance-engineering | 0 | 3 | 2 | 1 | 2 | 1 | 0 | 0 | 0 |
| security-engineering | 0 | 7 | 3 | 1 | 3 | 1 | 85 | 2 | 83 |
| software-engineering | 0 | 7 | 3 | 1 | 3 | 1 | 79 | 4 | 75 |

## Notable gaps still open (sample from the source repos)

**agents**: Why do we need agents and what are some common strategies to implement agents?

**cloud-infrastructure**: What is etcd? · What is RBAC? · What is Helm? · What is Anthos · What's an ARN? · Explain Labels · What are Roles? · Explain Modules · What is a Node? · What is AWS ACM?

**cs-fundamentals**: What is CUPS? · What is join? · What is Linux? · What is GRUB2? · What is tmpfs? · What is mysql? · Why use mysql? · What is a trap? · What is a join? · What is systemd?

**data-engineering**: What is Airflow? · What is Spark SQL? · What is Bus Schema? · Explain about Olap? · What is Data Model? · What is Spark Core? · Why do we need Hive? · Explain about Molap? · Explain about Rolap? · What is Apache Spark?

**deep-learning**: What are RCNNs? · What are dropouts? · What is sigmoid? What does it do? · What makes CNNs translation invariant? · What kind of augmentations do you know? · How to choose which augmentations to use? · How can we use CNN for text classification? · What kind of problems neural nets can solve? · What are augmentations? Why do we need them? · How do we interpret weights in linear models?

**distributed-systems**: Active-active · Refresh-ahead · Back pressure · What is Kafka? · Active-passive · Document store · Graph database · Client caching · Message queues · Anki flashcards

**dsa**: string: Anagram · math: Techniques · trie: Techniques · tree: Techniques · heap: Techniques · array: Techniques · tree: Binary tree · binary: Techniques · string: Techniques · string: Palindrome

**evaluation**: Is accuracy always a good metric? · How do we evaluate classification models? · What are different forms of hallucinations? · How to control hallucinations at various levels? · How do you evaluate the best LLM model for your use case? · Which metrics for evaluating regression models do you know? · What is the area under the PR curve? Is it a useful metric? I · How do you do an online evaluation of a new ranking algorithm? · How would you decide ideal search similarity metrics for the use case? · I have a recommendation system, which metric should I use to evaluate the system?

**gpu-memory-quantization**: What is QLoRA, and how does it differ from LoRA? · When would you use QLoRA instead of standard LoRA? · Explain product quantization (PQ) indexing method? · Why does quantization not decrease the accuracy of LLM? · How would you handle LLM fine-tuning on consumer hardware with limited GPU memory?

**inference-serving**: What are the challenges in LLM inference? · How do you measure LLM inference performance? · Explain how KV Cache accelerates LLM inference. · What is latency in LLM inference, and why is it important? · What is the role of the context window during LLM inference? · Explain the throughput vs. latency tradeoff in LLM inference. · What are the possible options for accelerating LLM inference? · Do you prefer DLMs or LLMs for latency-sensitive applications? · How does batching generally help with LLM inference efficiency? · How does quantization affect inference speed and memory requirements?

**math-classical-ml**: What is overfitting? · How to select K for K-means? · What is a recommender system? · Do you know how K-means works? · How do we train decision trees? · What is gradient boosting trees? · How to interpret the AU ROC score? · What is mean average precision at k? · What is clustering? When do we need it? · What is regularization? Why do we need it?

**observability-sre**: What is Toil? · What are Datadog tags? · What is Grafana Cloud? · Explain what is Grafana · What is a Datadog agent? · Explain data aggregation · What is Chaos Engineering? · Explain "Time Series" data · What is Grafana Enterprise? · Explain what a 'Data source' is

**post-training**: What is RLHF, and how is it used? · How to fine-tune re-ranking models? · How to make the decision of fine-tuning? · What is the reward hacking issue in RLHF? · Which scenario do we need to fine-tune LLM? · How to set hyperparameters for fine-tuning? · How do you fine-tune LLM on consumer hardware? · What are the different types of LLM fine-tuning? · How do you prevent overfitting during fine-tuning? · What are the different categories of the PEFT method?

**production-mlops**: What is the role of _cloud computing_ in _MLOps_? · What is _MLOps_ and how does it differ from _DevOps_? · What are _DataOps_ and how do they relate to _MLOps_? · Can you explain the _MLOps lifecycle_ and its key stages? · What are some popular _tools and platforms_ used for _MLOps_? · What is a _model registry_ and what role does it play in _MLOps_? · How do _containerization_ and _virtualization technologies_ support _MLOps practices_? · What are some of the benefits of implementing _MLOps practices_ in a machine learning proj

**prompting-structured-output**: Explain the trade-offs in using CoT prompting. · Why is context important in designing prompts? · What are the different types of prompt hacking? · What are certain strategies to write good prompt? · Explain the purpose of ReAct prompting in AI Agents. · How to improve LLM reasoning if your COT prompt fails? · What is prompt hacking and why should we bother about it? · What are the different defense tactics from prompt hacking? · Why is context length important when designing prompts for LLMs? · Describe a strategy for reducing hallucinations via prompt design.

**rag**: How does RAG work? · How does a vector database work? · How to find the ideal chunk size? · What factors influence chunk size? · How to evaluate RAG-based systems? · How to handle tables during chunking? · How to handle list item during chunking? · What are some benefits of using the RAG system? · What is chunking, and why do we chunk our data? · What are the different types of chunking methods?

**security-engineering**: Explain OAuth · What is SSRF? · What is Nonce? · What is Hashing? · Explain CVE and CVSS · What is ARP Poisoning? · What is port flooding? · Explain "Forward Secrecy" · What is Microsegmentation? · How hashes are part of SSH?

**software-engineering**: Explain recursion · What git diff does? · What is Turing test? · What git status does? · Explain big O notation · What is "Duck Typing"? · Explain Git octopus merge · Explain string interpolation · How to squash last two commits? · Describe how `git status` works

**tokenization-decoding**: What is a token in the language model? · How do LLMs handle out-of-vocabulary (OOV) words? · What are the different decoding strategies in LLMs? · What is tokenization, and why is it necessary in LLMs? · Explain the concept of token streaming during inference. · What is the purpose of the decoder in a transformer model? · Compare deterministic and stochastic decoding methods in LLMs. · Explain the role of token embeddings in the Transformer model. · Explain the criteria for choosing different decoding strategies. · What are different decoding strategies for picking output tokens?

**transformers**: What are mixture of expert models (MoE)? · What is the significance of Residual Networks? · What are _positional encodings_ in the context of LLMs? · What is the purpose of the encoder in a transformer model? · What is the basic difference between LSTM and Transformers? · What are the fundamental limitations of the Transformer model? · How do Transformer model address the vanishing gradient problem? · How does Transformer model address the vanishing gradient problem? · Explain the working of the embedding layer in the transformer model. · What is the difference between local attention and global attention?

## Repositories used

- https://github.com/bregman-arie/devops-exercises: matched source for 53 questions
- https://github.com/KalyanKS-NLP/LLM-Interview-Questions-and-Answers-Hub: matched source for 42 questions
- https://github.com/yangshun/tech-interview-handbook: matched source for 22 questions
- https://github.com/Devinterview-io/llms-interview-questions: matched source for 21 questions
- https://github.com/youssefHosni/Data-Science-Interview-Questions-Answers: matched source for 20 questions
- https://github.com/donnemartin/system-design-primer: matched source for 20 questions
- https://github.com/andrewekhalel/MLQuestions: matched source for 19 questions
- https://github.com/OBenner/data-engineering-interview-questions: matched source for 19 questions
- https://github.com/llmgenai/LLMInterviewQuestions: matched source for 15 questions
- https://github.com/alexeygrigorev/data-science-interviews: matched source for 6 questions
- https://github.com/Devinterview-io/mlops-interview-questions: matched source for 6 questions
- https://github.com/ashishps1/awesome-low-level-design: matched source for 4 questions
- https://github.com/khangich/machine-learning-interview: matched source for 1 questions

Cloned and checked but not matched: chiphuyen/ml-interviews-book, ashishps1/awesome-system-design-resources, DataExpert-io/data-engineer-handbook.

## Honest limits

- The existing bank had no beginner questions, so most new questions are easy. 248 new questions is not a complete fill: devops-exercises alone lists more than 1,900 tool-specific items. The cloud, CS-fundamentals and data-engineering banks cover the core concepts, not every tool.
- Thin new banks to grow next: performance engineering (6), architecture decisions (7), mathematics (8) and observability (10). Existing topics with only 1–2 new questions: multi-agent, protocols, safety, system-design and behavioral. Their existing questions start at medium.
- Topics with no new questions: coding, debug, sandboxes, evidence-reverse-engineering and cost-capacity. These are scenario or practical rounds, and no open-source repo had beginner material for them.
- The source links were matched automatically. Spot-check the `unverified-match` items and a sample of the rest before publishing.