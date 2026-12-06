"""Canonical concept checklist per topic, ordered basics -> advanced.
Each concept: (name, regex matched against question title + keyPoints, lowercase).
Built from the cloned interview repos (see README) and standard course syllabi
(CS231n/CS224n-style DL and NLP, Designing Data-Intensive Applications chapters, Google SRE book chapters)."""
C = {
'deep-learning': [
 ('Perceptron', r'perceptron'), ('Neural network and forward pass', r'what is a neural network|forward pass|multi-layer|mlp'),
 ('Activation functions', r'activation|relu|sigmoid|tanh'), ('Loss functions', r'loss function|cross-entropy|mse|mean squared'),
 ('Backpropagation', r'backprop'), ('Gradient descent variants', r'gradient descent|mini-batch|stochastic'),
 ('Epoch, batch, iteration', r'epoch'), ('Learning rate', r'learning rate'), ('Weight initialisation', r'initiali[sz]'),
 ('Optimisers (momentum, Adam)', r'adam|momentum|optimi[sz]er'), ('Batch norm vs layer norm', r'batch norm|layer norm|normali[sz]ation'),
 ('Overfitting and regularisation', r'overfit|regulari[sz]|weight decay'), ('Dropout', r'dropout'),
 ('Vanishing and exploding gradients', r'vanishing|exploding'), ('Residual connections', r'residual|skip connection'),
 ('CNNs and convolution', r'convolution|cnn'), ('Pooling', r'pooling'), ('RNNs', r'\brnn|recurrent'), ('LSTM and GRU', r'lstm|gru'),
 ('Attention', r'attention'), ('Transfer learning', r'transfer learning|pre-?trained'), ('Data augmentation', r'augment'),
 ('Mixed precision', r'mixed precision|fp16|bf16'), ('Distributed training', r'distributed|ddp|fsdp|zero'),
 ('Generative models (GAN, VAE)', r'\bgan\b|vae|autoencoder|diffusion')],
'math-classical-ml': [
 ('Types of learning', r'supervised'), ('Linear regression', r'linear regression'), ('Logistic regression', r'logistic'),
 ('Gradient descent', r'gradient descent'), ('Overfitting, underfitting', r'overfit|underfit'), ('Bias-variance', r'bias-variance|bias.*variance'),
 ('Train/validation/test split', r'validation|split'), ('Cross-validation', r'cross-validation|k-fold'), ('Confusion matrix', r'confusion'),
 ('Precision, recall, F1', r'precision|recall|f1'), ('ROC and AUC', r'roc|auc'), ('Regularisation L1/L2', r'l1|l2|regulari[sz]'),
 ('Decision trees', r'decision tree'), ('Random forest and bagging', r'random forest|bagging'), ('Gradient boosting', r'boost'),
 ('k-NN', r'k-nn|knn|nearest neighbo'), ('SVM', r'svm|support vector'), ('Naive Bayes', r'naive bayes'),
 ('k-means and clustering', r'k-means|cluster'), ('PCA and dimensionality reduction', r'pca|dimensional'),
 ('Feature engineering and encoding', r'categorical|feature|encoding'), ('Missing data and imbalance', r'missing|imbalance|smote'),
 ('Data leakage', r'leak'), ('Hypothesis testing and p-values', r'p-value|hypothesis'), ('A/B testing', r'a/b'), ('SVD', r'svd|singular value')],
'transformers': [
 ('What a transformer is', r'what is a transformer|replace(d)? rnn'), ('Self-attention', r'self-attention'), ('Query, key, value', r'query|key|value'),
 ('Scaled dot product', r'scal'), ('Multi-head attention', r'multi-head'), ('Positional encoding and RoPE', r'position|rope'),
 ('Feed-forward block', r'feed-forward|mlp'), ('Residuals and layer norm', r'residual|layer norm'), ('Causal masking', r'causal|mask'),
 ('Encoder vs decoder vs encoder-decoder', r'encoder'), ('Cross-attention', r'cross-attention'), ('Attention complexity', r'complexity|quadratic|cost of'),
 ('KV cache', r'kv cache'), ('GQA/MQA', r'gqa|mqa|grouped'), ('FlashAttention', r'flash'), ('Mixture of experts', r'mixture|moe'),
 ('Long context', r'long context|context length'), ('Scaling laws', r'scaling law|chinchilla')],
'tokenization-decoding': [
 ('What a token is', r'what is a token|token, and'), ('Subword tokenization', r'subword'), ('BPE', r'bpe|byte-pair'),
 ('WordPiece and Unigram', r'wordpiece|unigram|sentencepiece'), ('Vocabulary size trade-offs', r'vocab'), ('Multilingual token cost', r'telugu|multilingual|hindi|languages need more'),
 ('Greedy decoding', r'greedy'), ('Temperature, top-k, top-p', r'temperature|top-k|top-p'), ('Beam search', r'beam'),
 ('Constrained decoding', r'constrained'), ('Speculative decoding', r'speculative'), ('Chat templates and special tokens', r'chat template|special token')],
'post-training': [
 ('Stages of building a chat LLM', r'stages'), ('Pretraining objective', r'pretrain'), ('When to fine-tune vs prompt vs RAG', r'when.*fine-tun|fine-tune vs|fine-tuning, and when'),
 ('Full fine-tuning vs PEFT', r'full fine|parameter-efficient|peft'), ('LoRA', r'lora'), ('QLoRA', r'qlora'), ('SFT data and loss masking', r'sft|instruction|mask'),
 ('Catastrophic forgetting', r'forget'), ('Gradient accumulation', r'accumulation'), ('RLHF', r'rlhf'), ('Reward models', r'reward model'),
 ('DPO', r'dpo'), ('Reward hacking', r'reward hacking'), ('RL for reasoning (GRPO)', r'grpo|verifiable|reasoning'), ('Distillation', r'distill'), ('Synthetic data', r'synthetic')],
'inference-serving': [
 ('Steps of an inference request', r'step by step|send a prompt'), ('Prefill vs decode', r'prefill|decode'), ('TTFT, TPOT, throughput', r'ttft|tpot|throughput'),
 ('KV cache', r'kv cache'), ('Batching and continuous batching', r'batching'), ('Memory-bound decode', r'memory-bound'), ('Inference engines', r'vllm|engine|tgi'),
 ('PagedAttention', r'paged'), ('Prefix caching', r'prefix'), ('Speculative decoding', r'speculative'), ('Quantization for serving', r'quantiz'),
 ('Tensor and pipeline parallelism', r'parallel'), ('Routing and fallback', r'routing|fallback'), ('Streaming', r'stream')],
'gpu-memory-quantization': [
 ('Weight memory estimate', r'memory do|parameters ×|bytes per'), ('Number formats FP32/FP16/BF16', r'fp32|bf16'), ('What quantization is', r'what is quantization|quantization, and why'),
 ('Training memory (optimiser states)', r'optimi[sz]er state|training memory'), ('PTQ vs QAT', r'post-training quant|qat|aware|quantization-aware'), ('GPTQ/AWQ/GGUF', r'gptq|awq|gguf'),
 ('KV cache memory', r'kv'), ('Activation outliers', r'outlier'), ('Fitting a model on GPUs', r'fit|multi-gpu')],
'rag': [
 ('What RAG is', r'what is rag|rag, and what'), ('Chunking', r'chunk'), ('Embeddings', r'embedding'), ('Vector databases', r'vector database|vector db'),
 ('ANN indexes (HNSW, IVF)', r'hnsw|ivf|ann|approximate'), ('Keyword search and BM25', r'bm25|keyword|sparse'), ('Hybrid search', r'hybrid'),
 ('Reranking', r'rerank'), ('Query rewriting', r'query (rewrit|transform|expan)|hyde'), ('Metadata filtering', r'filter'), ('Evaluating RAG', r'evaluat'),
 ('Tables and complex documents', r'table|pdf'), ('Agentic RAG', r'agentic'), ('GraphRAG', r'graph'), ('Access control in RAG', r'access control|acl|tenant|shouldn.t see')],
'prompting-structured-output': [
 ('Prompt engineering', r'prompt engineering'), ('Zero-shot vs few-shot', r'few-shot|zero-shot'), ('System prompts', r'system prompt'),
 ('Chain-of-thought', r'chain-of-thought|cot'), ('Self-consistency', r'self-consistency'), ('Structured JSON output', r'json|structured'),
 ('Prompt injection', r'injection'), ('Tool descriptions', r'tool'), ('Prompt caching', r'caching'), ('Automatic prompt optimisation (DSPy)', r'dspy|optimi')],
'evaluation': [
 ('Why LLM evaluation is hard', r'harder|why is evaluat'), ('Golden datasets', r'golden'), ('Perplexity', r'perplexity'), ('BLEU/ROUGE/exact match', r'bleu|rouge|exact match'),
 ('LLM-as-a-judge', r'judge'), ('Hallucination', r'hallucinat'), ('RAG metrics', r'rag|faithful'), ('Human evaluation', r'human'),
 ('Regression gates in CI', r'regression|ci'), ('Online A/B tests', r'a/b|online'), ('Benchmarks and contamination', r'benchmark|contamina'), ('Statistical significance', r'significan|confidence|noise')],
'multimodal': [
 ('What a multimodal model is', r'what is a multimodal|multimodal model'), ('Vision transformers (ViT)', r'vit|vision transformer|patch'), ('CLIP and contrastive image-text', r'clip|contrastive'),
 ('Vision-language model architecture', r'vlm|vision-language|connector'), ('Speech recognition (Whisper)', r'speech recognition|asr|whisper'), ('Text to speech', r'tts|text-to-speech|text to speech'),
 ('Diffusion models', r'diffusion'), ('Object detection', r'detection'), ('Voice pipelines and latency', r'voice|vad|full duplex')],
'agents': [
 ('What an agent is', r'what is an ai agent|what an agent'), ('Tool calling', r'tool (function )?calling|function calling'), ('ReAct', r'react'),
 ('Planning and plan-and-execute', r'plan'), ('Reflection', r'reflect'), ('Agent memory', r'memory'), ('Context engineering', r'context'),
 ('Loop limits and budgets', r'loop|budget|limit'), ('Idempotency and side effects', r'idempot|side effect|rollback'), ('Permissions and approval', r'permission|approval|human'),
 ('Agent evaluation', r'evaluat|trajector'), ('Coding-agent harnesses', r'harness|coding agent')],
'protocols': [
 ('What MCP is', r'model context protocol|what is mcp|mcp\)'), ('MCP primitives (tools, resources, prompts)', r'primitive|resources'), ('MCP transports', r'transport|stdio|http'),
 ('What A2A is', r'a2a'), ('Agent cards and discovery', r'agent card|discover'), ('Auth for remote servers', r'auth|oauth'), ('Tool-description trust and poisoning', r'trust|poison'), ('Gateways and proxies', r'gateway|proxy')],
'multi-agent': [
 ('What a multi-agent system is', r'what is a multi-agent|multi-agent system'), ('When multi-agent beats single-agent', r'when|worth|beat'), ('Orchestrator vs handoff patterns', r'orchestrat|handoff|hierarch'),
 ('Shared memory and state', r'shared|memory|state'), ('Coordination failures', r'fail|coordinat'), ('Tracing and debugging', r'trac|debug')],
'sandboxes': [
 ('What a sandbox is and why agents need one', r'what is a sandbox|why .*sandbox|sandbox, and'), ('Least privilege identity', r'privilege|identity'), ('Secrets handling', r'secret'),
 ('Network egress policy', r'network|egress'), ('Filesystem and workspace mounts', r'mount|workspace|filesystem'), ('Containers vs microVMs', r'microvm|firecracker|gvisor|container'), ('Browser-agent injection', r'browser|injection')],
'evidence-reverse-engineering': [
 ('What reverse engineering a binary means', r'what is reverse|reverse engineering'), ('ELF and symbols', r'elf|symbol'), ('Disassembly vs decompilation', r'disassembl|decompil'),
 ('Function boundaries and call graphs', r'function bound|call graph'), ('Evidence records and provenance', r'evidence|provenance|dossier'), ('Rebuild and verification proofs', r'rebuild|proof|verif')],
'production-mlops': [
 ('What MLOps is', r'what is mlops|mlops, and'), ('ML lifecycle', r'lifecycle|stages'), ('Experiment tracking', r'experiment tracking'), ('Model registry', r'registry'),
 ('Data and concept drift', r'drift'), ('Feature stores', r'feature store'), ('Batch vs online serving', r'batch and online|batch, online|online serving|batch vs'), ('Deployment strategies (shadow, canary)', r'canary|shadow|blue-green'),
 ('Monitoring', r'monitor'), ('Retraining', r'retrain'), ('Reproducibility', r'reproduc'), ('CI/CD for ML', r'ci/cd|pipeline')],
'cost-capacity': [
 ('What drives LLM cost', r'what drives|cost per|token cost'), ('Sync vs batch APIs', r'batch api|sync'), ('Caching economics', r'cach'), ('Model routing for cost', r'rout'),
 ('Autoscaling and cold starts', r'autoscal|cold start'), ('Capacity planning', r'capacity'), ('GPU sharing (MIG/MPS)', r'mig|mps|sharing'), ('Spot instances', r'spot')],
'safety': [
 ('Red-teaming', r'red-team'), ('Jailbreak vs prompt injection', r'jailbreak'), ('Prompt injection defences', r'injection'), ('PII and privacy', r'pii|privacy'),
 ('Guardrails', r'guardrail'), ('RAG access control', r'access control|tenant'), ('Alignment training basics', r'align'), ('Refusal evaluation', r'refus')],
'system-design': [
 ('Structuring an ML design answer', r'structure|framework|approach'), ('Requirements and metrics', r'metric|requirement'), ('Capacity estimates', r'capacity|estimate'),
 ('Feature and data pipelines', r'feature|data'), ('Serving and latency budget', r'serv|latency'), ('Recommender systems', r'recommend'), ('Search and ranking', r'rank|search'),
 ('Fraud / classification systems', r'fraud|classif'), ('RAG system design', r'rag'), ('Monitoring and rollout', r'monitor|rollout|a/b')],
'coding': [
 ('Approach to a coding round', r'approach|interview'), ('NumPy vectorisation', r'numpy|vectori'), ('Implement metrics', r'metric|precision|auc'), ('Implement k-means', r'k-means|kmeans'),
 ('Implement softmax and cross-entropy', r'softmax|cross-entropy'), ('Implement attention', r'attention'), ('Implement sampling', r'sampl|top-k|top-p'), ('Implement a tokenizer', r'tokeni'),
 ('Training loop', r'training loop'), ('SQL', r'sql'), ('Top-k with a heap', r'top-k|heap'), ('RAG components (chunker, BM25)', r'bm25|chunk'), ('Agent tool loop', r'tool loop|agent')],
'debug': [
 ('Systematic debugging approach', r'approach|systematic'), ('Loss not decreasing', r'loss isn.t going down|loss (is )?not|not decreas|flat'), ('NaN loss', r'nan'),
 ('Train-eval metric gap', r'gap|offline|online'), ('Retrieval returning wrong chunks', r'retriev|wrong chunks'), ('Quantization quality drop', r'quantiz'), ('Serving latency spikes', r'latency|spike'), ('Agent stuck in loops', r'loop')],
'behavioral': [
 ('STAR structure', r'star|situation'), ('Tell me about yourself', r'about yourself|introduce'), ('Flagship project', r'project'), ('Failure', r'fail'),
 ('Conflict and stakeholders', r'conflict|stakeholder|disagree'), ('Ownership', r'ownership|own'), ('Ambiguity and scoping', r'ambigu|scope'), ('Why this company', r'why (this|our|do you want)')],
'dsa': [
 ('Big-O', r'big-o'), ('Arrays and linked lists', r'linked list'), ('Hash tables', r'hash'), ('Stacks and queues', r'stack and a queue|stack|queue'),
 ('Binary search', r'binary search'), ('Two pointers', r'two-pointer|two pointer'), ('Sliding window', r'sliding window'), ('Recursion', r'recursion'),
 ('Sorting', r'sort'), ('Trees and BST', r'bst|binary tree|tree'), ('Heaps', r'heap'), ('BFS and DFS', r'bfs|dfs'), ('Dynamic programming', r'dynamic programming'),
 ('Topological sort', r'topolog'), ('Shortest paths', r'dijkstra|shortest'), ('Tries', r'trie'), ('Union-find', r'union-find|disjoint'), ('Monotonic stack', r'monotonic'), ('Backtracking', r'backtrack'), ('Intervals', r'interval')],
'cs-fundamentals': [
 ('Process vs thread', r'process and a thread'), ('Concurrency, parallelism, GIL', r'gil|concurrency'), ('Deadlock', r'deadlock'), ('Mutex, semaphore', r'mutex|semaphore'),
 ('Virtual memory', r'virtual memory'), ('System calls and kernel', r'system call|kernel'), ('TCP vs UDP', r'tcp'), ('DNS', r'dns'), ('HTTP vs HTTPS and TLS', r'https|tls'),
 ('What happens when you type a URL', r'type a url'), ('REST vs gRPC', r'grpc'), ('Database indexes', r'index'), ('ACID', r'acid'), ('Isolation levels', r'isolation'),
 ('SQL vs NoSQL', r'nosql'), ('B-tree vs LSM', r'b-tree|lsm'), ('SQL joins', r'join'), ('Normalisation', r'normali[sz]ation|normal form')],
'software-engineering': [
 ('SOLID', r'solid'), ('Composition vs inheritance', r'composition'), ('Design patterns', r'design pattern'), ('Testing pyramid', r'unit, integration|unit test'),
 ('Python idioms (decorators, generators)', r'decorator|generator'), ('Git merge vs rebase', r'rebase'), ('Code review', r'code review'), ('API design', r'api'),
 ('Dependency injection', r'dependency injection'), ('Low-level design', r'parking|low-level'), ('Refactoring legacy code', r'refactor'), ('Error handling and logging', r'exception|error handling|errors and logging')],
'distributed-systems': [
 ('Vertical vs horizontal scaling', r'horizontal'), ('Load balancing', r'load balanc'), ('Caching', r'cach'), ('CDN', r'cdn'), ('Message queues', r'message queue'),
 ('CAP theorem', r'cap theorem'), ('Replication', r'replication'), ('Sharding', r'shard'), ('Consistent hashing', r'consistent hashing'), ('Rate limiting', r'rate limit'),
 ('Idempotency', r'idempot'), ('Strong vs eventual consistency', r'eventual'), ('Retries, circuit breakers', r'circuit'), ('Microservices vs monolith', r'monolith|microservice'),
 ('Consensus', r'consensus|raft'), ('Outbox and dual writes', r'outbox'), ('Classic design: URL shortener', r'url shortener'), ('Back-of-envelope estimation', r'estimat|back-of')],
'cloud-infrastructure': [
 ('Containers vs VMs', r'virtual machine'), ('Docker image, container, Dockerfile', r'dockerfile'), ('Multi-stage builds', r'multi-stage'), ('Kubernetes Pod, Deployment, Service', r'pod'),
 ('ConfigMaps and Secrets', r'configmap'), ('Requests and limits', r'requests and limits'), ('Autoscaling', r'autoscal'), ('CI/CD', r'ci/cd'), ('Infrastructure as code', r'infrastructure as code|terraform'),
 ('IAM and least privilege', r'iam'), ('Cloud building blocks', r'aws building|building blocks'), ('Blue-green and canary', r'canary'), ('GitOps', r'gitops'),
 ('GPU workloads on Kubernetes', r'gpu'), ('VPC and network security', r'vpc'), ('Linux basics', r'linux|shell|bash')],
'observability-sre': [
 ('Logs, metrics, traces', r'three pillars|logs'), ('SLI, SLO, SLA', r'slo'), ('Error budgets', r'error budget'), ('What to alert on', r'alert'), ('Percentile latency', r'p95|p99|percentile'),
 ('Distributed tracing and OpenTelemetry', r'opentelemetry|tracing'), ('Postmortems', r'postmortem'), ('Incident response', r'incident'), ('Monitoring LLM services', r'llm service'),
 ('Capacity planning', r'capacity'), ('Structured logging', r'structured log'), ('Dashboards (RED/USE)', r'red method|use method|dashboard')],
'security-engineering': [
 ('Authentication vs authorisation', r'authentication and authori'), ('OAuth and OIDC', r'oauth'), ('JWT', r'jwt'), ('Encryption at rest and in transit', r'at rest'),
 ('Hashing passwords', r'password'), ('SQL injection', r'sql injection'), ('XSS and CSRF', r'xss|csrf'), ('Secrets management', r'secret'), ('OWASP Top 10', r'owasp top 10\?|what is the owasp'),
 ('OWASP LLM Top 10', r'llm applications'), ('RAG access control', r'rag system'), ('SSRF', r'ssrf'), ('Threat modelling', r'threat')],
'data-engineering': [
 ('ETL vs ELT', r'etl'), ('Warehouse, lake, lakehouse', r'lakehouse'), ('OLTP vs OLAP', r'oltp'), ('Batch vs streaming', r'stream processing|batch versus'),
 ('Kafka', r'kafka'), ('Star schema and modelling', r'star schema'), ('Columnar formats (Parquet)', r'parquet'), ('Orchestration (Airflow)', r'airflow'),
 ('Data quality', r'data quality'), ('Change data capture', r'change data capture'), ('Spark and shuffles', r'spark'), ('Partitioning', r'partition'), ('Ingestion for RAG', r'ingestion')],
'performance-engineering': [
 ('Latency vs throughput', r'latency and throughput'), ('Profiling', r'slow in a python|profil'), ('Load testing', r'load testing'), ("Amdahl's law", r'amdahl'),
 ('Caching for speed', r'cach'), ('Async and concurrency for I/O', r'async'), ('Memory profiling and leaks', r'memory leak|memory profil'), ('Compute vs memory-bound and roofline', r'roofline|memory-bound'),
 ('Reducing LLM endpoint latency', r'llm-powered endpoint|respond faster'), ('Database query optimisation', r'query optimi|slow (database )?query|explain')],
'architecture-decisions': [
 ('Architecture Decision Records', r'adr'), ('API vs self-hosted model', r'self-host'), ('RAG vs fine-tuning', r'rag or fine'), ('Single vs multi-agent', r'single agent or multi|one agent and when several'),
 ('pgvector vs vector DB', r'pgvector'), ('Build vs buy', r'build vs buy|build or buy'), ('Sync vs async processing', r'synchronous|async'), ('REST vs gRPC vs events', r'grpc|event-driven'),
 ('Presenting trade-offs', r'leadership|stakeholders'), ('Evolving prototype to platform', r'prototype')],
'mathematics': [
 ('Vectors and dot products', r'dot product'), ('Matrices and matrix multiplication', r'matrix multipl|matrices'), ('Derivatives and chain rule', r'chain rule'), ('Gradients', r'gradient'),
 ('Probability basics', r'probability'), ("Bayes' theorem", r'bayes'), ('Distributions (normal, binomial)', r'distribution'), ('Mean, median, variance', r'variance'),
 ('Entropy and cross-entropy', r'entropy'), ('KL divergence', r'kl'), ('Confidence intervals', r'confidence'), ('Eigenvalues', r'eigen'), ('Convexity and optimisation', r'convex')],
}
