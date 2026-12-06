/**
 * What was added recently, newest first. Shown on the home page as proof of "stay ahead of the curve".
 * Add an entry whenever a new topic ships; keep dates real.
 */
export interface NewItem { date: string; title: string; href: string }

export const WHATS_NEW: NewItem[] = [
  { date: '2026-12-06', title: 'LLM serving: KV cache, batching and PagedAttention', href: '/lessons/llm-serving' },
  { date: '2026-12-06', title: 'Computer-use agents: clicking a real screen safely', href: '/lessons/llm-computer-use' },
  { date: '2026-12-06', title: 'Durable agents that survive a crash', href: '/lessons/llm-durable-agents' },
  { date: '2026-12-05', title: 'GRPO: how reasoning models learn to think longer', href: '/lessons/llm-grpo-reasoning' },
  { date: '2026-12-05', title: 'CLIP: images and text in one space', href: '/lessons/llm-clip' },
  { date: '2026-12-05', title: 'DPO: alignment without a reward model', href: '/lessons/llm-dpo' },
  { date: '2026-12-05', title: 'QLoRA: fine-tune a 65B model on one GPU', href: '/lessons/llm-qlora' },
  { date: '2026-12-05', title: 'DSPy: prompts as programs you can optimise', href: '/lessons/llm-dspy' },
];

/** Topics a visitor can learn, cycled in the hero. */
export const HERO_TOPICS: { title: string; href: string }[] = [
  { title: 'self-attention', href: '/docs/deep-learning/attention-transformers' },
  { title: 'tokenization', href: '/lessons/llm-tokenization' },
  { title: 'LoRA fine-tuning', href: '/lessons/llm-lora' },
  { title: 'RAG pipelines', href: '/docs/llms-genai/rag' },
  { title: 'RLHF', href: '/docs/ai-safety/alignment-and-rlhf' },
  { title: 'AI agents', href: '/docs/agents/agent-fundamentals' },
  { title: 'vector search', href: '/docs/search-ranking-recommendations/semantic-and-hybrid-search' },
  { title: 'LLM serving', href: '/docs/mlops/llm-inference-engines' },
];

/** Interview topics cycled in the hero's Interview card (ids match /interview?topic=). */
export const HERO_INTERVIEW_TOPICS: { title: string; href: string }[] = [
  { title: 'RAG', href: '/interview?topic=rag' },
  { title: 'transformers', href: '/interview?topic=transformers' },
  { title: 'AI system design', href: '/interview?topic=system-design' },
  { title: 'agents', href: '/interview?topic=agents' },
  { title: 'fine-tuning', href: '/interview?topic=post-training' },
  { title: 'LLM serving', href: '/interview?topic=inference-serving' },
  { title: 'coding', href: '/interview?topic=coding' },
  { title: 'behavioral', href: '/interview?topic=behavioral' },
];
