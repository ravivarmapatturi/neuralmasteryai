# Interview bank v2 (work in progress)

Not merged into `src/`. Nothing committed.

## Done
- Round 2 (2026-12-06): a concept checklist for all 34 topics (`tools/concepts.py`, 427 concepts); easy questions written for every basic concept; 459 new questions in total (372 easy, 67 medium, 20 hard); each difficulty tier is sorted by concept order, so deep learning starts with perceptron, neural network, activations, loss, backprop. The 5 previously empty topics (coding, debug, sandboxes, evidence-reverse-engineering, cost-capacity) and the thin ones are filled. 13 more open-source repos were cloned for grounding (listed below). Each question now carries `source.matchQuality` (strong, weak or none).
- 248 new questions with `difficulty` and `source` fields:
  - `new-questions/<topic>.json`: 17 existing topics, mostly the beginner questions the bank lacked.
  - `disciplines/<id>.json`: 11 new engineering topics (dsa, cs-fundamentals, software-engineering, distributed-systems, cloud-infrastructure, observability-sre, security-engineering, data-engineering, performance-engineering, architecture-decisions, mathematics).
- `existing-difficulty.json`: easy/medium/hard for all 942 existing questions (mid → medium; senior and staff → hard).
- `interviewOrder-v2.json`: easy → medium → hard for every topic. All ids are checked.
- `coverage-report.md`: gap table per topic, merge field notes, gaps still open.

## Left to do
- Review the questions with `source.matchQuality` = `none` (92) or `weak` (214); 153 are `strong`. Previously: review the 71 questions marked `source.use = "unverified-match"`, then spot-check the rest.
- Fill the open gaps listed in the coverage report: more classical ML, deep learning, transformers, tokenization, inference and post-training basics, plus the tool-level cloud, CS-fundamentals and data-engineering items.
- Add questions to topics that got none: coding, debug, sandboxes, evidence-reverse-engineering, cost-capacity.
- Grow the thin banks: performance engineering, architecture decisions, mathematics, observability.
- Merge into src: support level "junior" in the UI, and credit the "adapted" sources on /credits.

## Repositories used (cloned shallow, 2026-12-06)
Round 2 added: Devinterview-io interview-question repos for deep-learning, machine-learning, nlp, computer-vision, docker, kubernetes, sql, python, microservices, devops, redis, mongodb, apache-spark, software-architecture, oop, statistics, probability, linear-algebra (no licence file, reference only); jwasham/coding-interview-university (CC BY-SA 4.0, reference only); mxssl/sre-interview-prep-guide (no licence file, reference only).

alexeygrigorev/data-science-interviews (CC BY 4.0) · KalyanKS-NLP/LLM-Interview-Questions-and-Answers-Hub (Apache-2.0) · donnemartin/system-design-primer (CC BY 4.0) · yangshun/tech-interview-handbook (MIT) · bregman-arie/devops-exercises (CC BY-NC-ND 3.0, topic reference only) · ashishps1/awesome-low-level-design and awesome-system-design-resources (GPL-3.0, reference only) · andrewekhalel/MLQuestions, youssefHosni/Data-Science-Interview-Questions-Answers, llmgenai/LLMInterviewQuestions, Devinterview-io/llms-interview-questions, Devinterview-io/mlops-interview-questions, OBenner/data-engineering-interview-questions, DataExpert-io/data-engineer-handbook, khangich/machine-learning-interview, chiphuyen/ml-interviews-book (no licence file, reference only).

## Resume later
`tools/` holds the source text and the scripts. Steps:
1. Clone the repos above into a `repos/` folder next to the scripts, named `owner__name`.
2. Run `catalog.py`, then `audit.py`, then `build_bank.py`, then `report.py`.
3. Run `tools/concept_cov.py` to check concept coverage and `tools/sort_order.py` to re-sort the order file.
4. To add questions, append lines to `q_*.txt` in this format: `difficulty | title | answer | kp1 ; kp2 ; kp3`, under a `## topic-id` header. Then re-run `build_bank.py` and `report.py`.
