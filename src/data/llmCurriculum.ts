/**
 * The LLMs & AI Agents 3D curriculum, in teaching order (top priority track).
 * A lesson appears on the site once src/lessons/llm/<slug>.tsx exists (default export = lesson component),
 * or, until then, when `legacy` names an older hand-built lesson that covers it.
 * `world` = the one running example the lesson keeps on screen; `see` = what the learner must SEE happen.
 */
export interface CurriculumLesson { slug: string; title: string; summary: string; minutes: number; legacy?: string; world: string; see: string }
export interface CurriculumModule { id: string; number: string; title: string; summary: string; lessons: CurriculumLesson[] }

export const LLM_CURRICULUM: CurriculumModule[] = [
  {
    id: 'llm-text-to-numbers', number: '01', title: 'From Text to Numbers',
    summary: 'How a sentence becomes tokens, token ids and vectors a network can compute with.',
    lessons: [
      { slug: 'llm-tokenization', title: 'Tokenization and BPE', summary: 'Split text into sub-word tokens by repeatedly merging the most frequent pair.', minutes: 9,
        world: 'a tiny corpus of 5 words', see: 'byte-pair merges happening pair by pair, vocabulary growing, a new word split into known tokens, token ids' },
      { slug: 'llm-token-embeddings', title: 'Token Embeddings and Positions', summary: 'Look up a learned vector for every token id and add position information.', minutes: 9,
        world: 'the sentence "the cat sat on the mat"', see: 'id -> row lookup in an embedding matrix, vectors as arrows, similar tokens close, sinusoidal/learned position vectors added' },
    ],
  },
  {
    id: 'llm-transformer', number: '02', title: 'The Transformer',
    summary: 'Self-attention, multi-head attention and the transformer block, number by number.',
    lessons: [
      { slug: 'llm-self-attention', title: 'Self-Attention, Step by Step', summary: 'Queries, keys and values decide which earlier words each word should read from.', minutes: 12,
        world: '"the animal didn\'t cross the street because it was tired" (short version, 5-6 tokens, 4-d vectors)', see: 'x·Wq, x·Wk, x·Wv as real matrix products, the QKᵀ score grid, /√d, softmax row by row, weighted sum of V, "it" attending to "animal"' },
      { slug: 'llm-multi-head-attention', title: 'Multi-Head Attention', summary: 'Several attention heads look for different relationships in parallel, then get combined.', minutes: 10,
        world: 'same sentence', see: '2-4 heads with different attention patterns (syntax vs coreference), concat, output projection' },
      { slug: 'llm-transformer-block', title: 'The Transformer Block', summary: 'Attention, residual connections, layer norm and the feed-forward network stacked N times.', minutes: 11,
        world: 'one token vector travelling up the stack', see: 'residual stream as a highway, layernorm rescaling, FFN expand x4 then shrink, the block repeated, vectors changing layer by layer' },
      { slug: 'llm-encoder-decoder', title: 'Encoders, Decoders and Encoder-Decoders', summary: 'Bidirectional vs causal masks and what BERT, GPT and T5 are each used for.', minutes: 11,
        world: 'one sentence in three architectures', see: 'full vs causal (triangular) attention mask, masked-word prediction (BERT), next-token (GPT), cross-attention (T5 translation); which tasks each fits' },
      { slug: 'llm-next-token', title: 'Next-Token Prediction: Softmax and Cross-Entropy', summary: 'Turn the final vector into a probability for every word and measure how wrong it was.', minutes: 10,
        world: 'prompt "the cat sat on the", vocab of ~12 words', see: 'logits bars, softmax turning them into probabilities, -log p(correct) loss, gradient pushing the right word up' },
      { slug: 'llm-decoding', title: 'Generating Text: Temperature, Top-k, Top-p', summary: 'Sample one token at a time and control randomness.', minutes: 9,
        world: 'same prompt, generated token by token', see: 'distribution sharpening/flattening with temperature, top-k cut, top-p nucleus, autoregressive loop appending tokens, KV cache growing' },
    ],
  },
  {
    id: 'llm-embedding-models', number: '03', title: 'Embedding Models',
    summary: 'Sentence embeddings, similarity search and how embedding models are trained.',
    lessons: [
      { slug: 'llm-embedding-space', title: 'Meaning as Distance: Embedding Space', summary: 'Similar sentences land close together; cosine similarity measures it.', minutes: 10, legacy: 'embeddings-and-rag',
        world: '12 short sentences about pets, finance, sport', see: 'sentences flying into a 3D space and clustering by meaning, cosine angle between two vectors, nearest neighbours of a query' },
      { slug: 'llm-contrastive-training', title: 'Training Embeddings: Contrastive Learning', summary: 'Pull matching pairs together and push others apart with in-batch negatives.', minutes: 12,
        world: 'a batch of 4 (question, answer) pairs', see: 'similarity matrix, diagonal = positives, softmax over each row = multiple-negatives ranking loss (InfoNCE), points moving during training, temperature' },
      { slug: 'llm-bi-cross-colbert', title: 'Bi-Encoders, Cross-Encoders and ColBERT', summary: 'Three ways to score a query against a document, trading speed for accuracy.', minutes: 11,
        world: 'one query and 3 candidate passages', see: 'bi-encoder: two separate vectors + dot product; cross-encoder: joint input -> one score; ColBERT: token-vector grid with MaxSim; cost per query' },
    ],
  },
  {
    id: 'llm-training', number: '04', title: 'Training and Adapting LLMs',
    summary: 'Pretraining, fine-tuning, LoRA, QLoRA and alignment with human preferences.',
    lessons: [
      { slug: 'llm-pretraining', title: 'Pretraining a Base Model', summary: 'Next-token prediction over huge text corpora, at scale.', minutes: 11,
        world: 'a tiny model learning a tiny corpus', see: 'shifting input/target windows, loss curve falling, samples improving from noise to text, scale knobs (data, params, compute)' },
      { slug: 'llm-sft', title: 'Instruction Tuning (SFT) and Full Fine-Tuning', summary: 'Teach a base model to follow instructions with prompt/response pairs.', minutes: 10,
        world: 'base model vs instruct model on the same prompt', see: 'chat template, loss only on response tokens (masked prompt), every weight updated in full fine-tuning, memory cost' },
      { slug: 'llm-lora', title: 'LoRA: Parameter-Efficient Fine-Tuning', summary: 'Freeze the big matrix and learn a small low-rank update B·A.', minutes: 11,
        world: 'one 8x8 weight matrix', see: 'frozen W, tiny A (r x 8) and B (8 x r) whose product is a full-size update, parameter count bars, rank slider, merging after training' },
      { slug: 'llm-qlora', title: 'Quantization and QLoRA', summary: 'Store weights in 4 bits and still train LoRA adapters on top.', minutes: 10,
        world: 'a row of 16 weights', see: 'float -> 4-bit buckets (NF4), rounding error, memory bars fp16 vs int8 vs 4-bit, LoRA adapters in 16-bit on a 4-bit base' },
      { slug: 'llm-rlhf', title: 'Alignment: RLHF', summary: 'Train a reward model on human preferences, then optimise the policy against it.', minutes: 12,
        world: 'one prompt, two answers, a human choice', see: 'preference pairs, reward model scoring, PPO nudging the policy, KL leash to the reference model' },
      { slug: 'llm-dpo', title: 'Direct Preference Optimization (DPO)', summary: 'Learn from preference pairs directly, without a reward model.', minutes: 10,
        world: 'same preference pairs', see: 'log-prob of chosen up, rejected down, relative to the reference, beta knob, comparison with RLHF pipeline' },
    ],
  },
  {
    id: 'llm-prompting', number: '05', title: 'Prompting',
    summary: 'Prompt structure, few-shot and in-context learning, chain-of-thought.',
    lessons: [
      { slug: 'llm-prompt-engineering', title: 'Prompt Engineering', summary: 'Role, instructions, context, examples and output format, and what each changes.', minutes: 10,
        world: 'one support-ticket classification task', see: 'prompt parts added one by one, the output distribution changing each time, accuracy counter' },
      { slug: 'llm-few-shot', title: 'Few-Shot and In-Context Learning', summary: 'Examples in the prompt steer the model without changing any weights.', minutes: 10,
        world: 'same task, 0/1/3/5 examples', see: 'attention reading from the examples, accuracy vs number of shots, example order/selection effects, chain-of-thought steps' },
    ],
  },
  {
    id: 'llm-rag', number: '06', title: 'Retrieval-Augmented Generation',
    summary: 'Chunking, vector indexes, retrieval, re-ranking and evaluating RAG.',
    lessons: [
      { slug: 'llm-chunking', title: 'Chunking Documents', summary: 'Split documents so each chunk holds one answerable idea.', minutes: 9,
        world: 'one 3-section policy document', see: 'fixed-size vs overlap vs sentence/semantic splitting, a question that fails because its answer is cut in half' },
      { slug: 'llm-vector-index', title: 'Vector Databases and Indexing', summary: 'Flat search, IVF clusters, HNSW graphs and product quantization.', minutes: 14,
        world: '200 2D/3D points + one query', see: 'brute force comparisons counter, IVF: k-means cells and probing nprobe cells, HNSW: layered graph and greedy descent, PQ codebooks, recall vs speed' },
      { slug: 'llm-retrieval-reranking', title: 'Retrieval and Re-Ranking', summary: 'Fast first-stage retrieval, hybrid BM25 + vectors, then a cross-encoder re-ranks.', minutes: 11,
        world: 'one question over 30 chunks', see: 'top-50 from vectors + BM25 merged (RRF), cross-encoder rescoring, list re-ordering, final top-3 into the prompt' },
      { slug: 'llm-rag-pipeline', title: 'The RAG Pipeline End to End', summary: 'Ingest, embed, store, retrieve, augment the prompt and generate a grounded answer.', minutes: 11,
        world: 'the policy document + 3 user questions', see: 'whole pipeline running, retrieved chunks inserted into the prompt, citations, a failure case (wrong chunk -> wrong answer)' },
      { slug: 'llm-rag-evaluation', title: 'Evaluating RAG', summary: 'Measure retrieval (recall, MRR) and generation (faithfulness, relevance) separately.', minutes: 11,
        world: '10 labelled questions', see: 'recall@k and MRR computed live, faithfulness claim-by-claim check, LLM-as-judge, where errors come from' },
    ],
  },
  {
    id: 'llm-agents', number: '07', title: 'AI Agents',
    summary: 'The agent loop, tool calling, ReAct, plan-and-execute, reflection, memory and multi-agent systems.',
    lessons: [
      { slug: 'llm-agent-loop', title: 'The Agent Loop', summary: 'Think, act, observe, repeat until done.', minutes: 10, legacy: 'agent-loop', world: 'a trip-booking agent', see: 'loop iterations, state growing, stop condition' },
      { slug: 'llm-tool-calling', title: 'Tool Calling', summary: 'The model emits a structured call, code runs it, the result returns to the context.', minutes: 10, legacy: 'tool-calling', world: 'same agent', see: 'JSON schema, call, execution, result appended' },
      { slug: 'llm-react', title: 'ReAct, Plan-and-Execute and Reflection', summary: 'The main agent patterns and when each wins.', minutes: 12, legacy: 'react-planning', world: 'one multi-step task solved 3 ways', see: 'thought/action/observation trace, upfront plan + executor, critique-and-retry; step and cost counters' },
      { slug: 'llm-agent-memory', title: 'Agent Memory', summary: 'Short-term context, long-term stores and what to remember.', minutes: 10, legacy: 'memory-types', world: 'a returning user over 3 sessions', see: 'context window filling, summaries, vector memory recall' },
      { slug: 'llm-multi-agent', title: 'Multi-Agent Systems', summary: 'Orchestrator/worker, handoffs and when multiple agents help.', minutes: 10, legacy: 'multi-agent', world: 'research task', see: 'orchestrator fanning out, parallel workers, merge, cost' },
      { slug: 'llm-mcp', title: 'Model Context Protocol', summary: 'A standard way to plug tools and data into any agent.', minutes: 10, legacy: 'mcp-architecture', world: 'one host, two servers', see: 'client/server handshake, tool discovery, call' },
    ],
  },
  {
    id: 'llm-engineering', number: '08', title: 'Context, Harness and Evals',
    summary: 'Context engineering, harness engineering, guardrails and evaluating LLM systems.',
    lessons: [
      { slug: 'llm-context-engineering', title: 'Context Engineering', summary: 'Decide what goes into the window, in what order, and what gets dropped.', minutes: 11, legacy: 'the-context-window',
        world: 'a coding agent at turn 40', see: 'window budget bar, compaction, retrieval vs history, lost-in-the-middle accuracy curve' },
      { slug: 'llm-harness-engineering', title: 'Harness Engineering', summary: 'The code around the model: tools, verification loops, state and supervisors.', minutes: 11,
        world: 'an agent fixing a failing test', see: 'harness layers, verify-retry loop, checkpoints, failure caught by the harness' },
      { slug: 'llm-guardrails', title: 'Guardrails and Human-in-the-Loop', summary: 'Input/output checks, permissions and approvals.', minutes: 9, legacy: 'guardrails-hitl', world: 'agent with a payment tool', see: 'filters, policy checks, approval gate' },
      { slug: 'llm-evals', title: 'Evaluating LLM Systems', summary: 'Test sets, metrics, LLM-as-judge and regression tracking.', minutes: 12,
        world: 'a support bot, 20 test cases, two prompt versions', see: 'eval run filling a scorecard, judge rubric scoring, judge-vs-human agreement, version A vs B comparison, regression caught' },
    ],
  },
];
