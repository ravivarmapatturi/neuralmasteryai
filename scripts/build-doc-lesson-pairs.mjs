// Pairs every Learn page with its 3D lesson(s) so a Learn page shows the 3D lesson on top and the written notes below.
// Writes src/data/docLessonPairs.generated.json ({ route: [slug, ...] }) and docs/plans/learn-3d-coverage.md (the gap list).
// Source of matches: src/data/lessonRelated.generated.json (TF-IDF title match, scripts/build-lesson-related.mjs)
// plus the LLM track (llmCurriculum.ts), matched here the same way.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const STOP = new Set('the a an and or of to in on for with by is are be as at from into how what why when your you it its this that these those can not no more most one two using use vs via per each than then they their our we us all any about over under step steps lesson lessons picture real new make made'.split(' '));
const words = (t) => (t.toLowerCase().match(/[a-z0-9]+/g) || []).filter((w) => w.length > 2 && !STOP.has(w)).map((w) => w.replace(/(ies)$/, 'y').replace(/s$/, ''));

const meta = JSON.parse(readFileSync(join(ROOT, 'src/data/pageMeta.generated.json'), 'utf8')).pages;
const SKIP = /^\/docs\/(practice-problems|cli-reference|resources|roadmaps|projects|interview-prep|atlas)\b|\/(roadmap|overview|index)$/;
const pages = Object.entries(meta)
  .filter(([href, p]) => !p.placeholder && p.title && !SKIP.test(href))
  .map(([href, p]) => ({ href, title: p.title, tokens: [...words(p.title), ...words(p.title), ...words(p.description || '')] }));
const df = new Map();
for (const p of pages) for (const w of new Set(p.tokens)) df.set(w, (df.get(w) || 0) + 1);
const idf = (w) => Math.log(pages.length / (1 + (df.get(w) || 0)));

const related = JSON.parse(readFileSync(join(ROOT, 'src/data/lessonRelated.generated.json'), 'utf8'));
const pairs = {};
const add = (route, slug) => { (pairs[route] ||= []).includes(slug) || pairs[route].push(slug); };
const lessonTitles = {};
for (const [slug, v] of Object.entries(related)) if (v.read[0] && pages.some((p) => p.href === v.read[0].href)) add(v.read[0].href, slug);

// LLM track lessons: hand-checked Learn page for each (null = no fitting Learn page yet, needs a 2D page)
const LLM = {
  'llm-what-is-a-language-model': '/docs/llms-genai/foundation-model-internals', 'llm-tokenization': '/docs/llms-genai/llm-internals-hub',
  'llm-tokenizer-comparison': null, 'llm-token-embeddings': '/docs/nlp/word-embeddings', 'llm-rope': '/docs/llms-genai/foundation-model-internals',
  'llm-self-attention': '/docs/deep-learning/attention-transformers', 'llm-multi-head-attention': '/docs/deep-learning/attention-transformers',
  'llm-transformer-block': '/docs/deep-learning/attention-transformers', 'llm-encoder-decoder': '/docs/deep-learning/sequence-models',
  'llm-next-token': '/docs/llms-genai/foundation-model-internals', 'llm-decoding': '/docs/llms-genai/calling-the-llm-api',
  'llm-inference-prefill-decode': '/docs/inference-engineering/roofline-and-kv-cache', 'llm-embedding-space': '/docs/nlp/word-embeddings',
  'llm-semantic-search': '/docs/search-ranking-recommendations/semantic-and-hybrid-search', 'llm-contrastive-training': null,
  'llm-embedding-from-scratch': null, 'llm-bi-cross-colbert': '/docs/llms-genai/retrieval-and-reranking-architectures',
  'llm-retrieval-metrics': '/docs/search-ranking-recommendations/ranking-evaluation-metrics', 'llm-text-classification': '/docs/nlp/nlp-task-taxonomy',
  'llm-pretraining': '/docs/llms-genai/training-pipeline', 'llm-sft': '/docs/llms-genai/training-pipeline', 'llm-finetune-bert': '/docs/deep-learning/bert',
  'llm-lora': '/docs/llms-genai/training-pipeline', 'llm-qlora': '/docs/inference-engineering/quantization-and-compression',
  'llm-rlhf': '/docs/ai-safety/alignment-and-rlhf', 'llm-dpo': '/docs/ai-safety/alignment-and-rlhf', 'llm-distillation': '/docs/inference-engineering/quantization-and-compression',
  'llm-synthetic-data': null, 'llm-grpo-reasoning': null, 'llm-prompt-engineering': '/docs/llms-genai/prompt-engineering',
  'llm-few-shot': '/docs/llms-genai/prompt-engineering', 'llm-chain-prompting': '/docs/llms-genai/prompt-engineering', 'llm-reasoning': '/docs/llms-genai/prompt-engineering',
  'llm-dspy': null, 'llm-chunking': '/docs/llms-genai/rag', 'llm-vector-index': '/docs/search-ranking-recommendations/semantic-and-hybrid-search',
  'llm-retrieval-reranking': '/docs/llms-genai/retrieval-and-reranking-architectures', 'llm-rag-pipeline': '/docs/llms-genai/rag', 'llm-advanced-rag': '/docs/llms-genai/rag-types',
  'llm-agentic-graph-rag': '/docs/llms-genai/rag-types', 'llm-rag-evaluation': '/docs/mlops/llm-evaluation-and-ragops', 'llm-vision-transformer': '/docs/computer-vision/modern-vision-and-multimodal',
  'llm-audio-transformer': '/docs/speech-audio/audio-fundamentals', 'llm-clip': '/docs/llms-genai/multimodal-generative-models', 'llm-agent-loop': '/docs/agents/agent-fundamentals',
  'llm-tool-calling': '/docs/agents/agent-fundamentals', 'llm-react': '/docs/agents/react-agent-production', 'llm-agent-memory': '/docs/context-engineering/external-memory-and-persistence',
  'llm-multi-agent': '/docs/agents/multi-agent-systems', 'llm-mcp-a2a': '/docs/agents/mcp/overview', 'llm-agent-evaluation': '/docs/ai-evaluation/llm-rag-agent-evaluation',
  'llm-durable-agents': null, 'llm-computer-use': '/docs/agents/computer-use', 'llm-context-engineering': '/docs/context-engineering/token-budgeting-and-compaction',
  'llm-harness-engineering': '/docs/harness-engineering/harness-architecture', 'llm-guardrails': '/docs/ai-security/owasp-llm-top-10-and-prompt-attacks',
  'llm-evals': '/docs/ai-evaluation/evaluation-fundamentals', 'llm-serving': '/docs/mlops/llm-inference-engines', 'llm-cost-latency': '/docs/mlops/ai-cost-engineering',
  'llm-observability': '/docs/agent-observability/opentelemetry-and-distributed-tracing', 'llm-security': '/docs/ai-security/owasp-llm-top-10-and-prompt-attacks',
  'llm-system-design': '/docs/ml-system-design/case-studies', 'llm-evals-in-ci': '/docs/mlops/ml-and-llm-testing',
};
for (const [slug, route] of Object.entries(LLM)) {
  lessonTitles[slug] = slug;
  if (route && pages.some((p) => p.href === route)) add(route, slug);
}
// LLM lessons lead on their pages (they are the newest, most detailed 3D lessons)
for (const r of Object.keys(pairs)) pairs[r].sort((a, b) => (b.startsWith('llm-') ? 1 : 0) - (a.startsWith('llm-') ? 1 : 0));
// hand-checked pairs win
// Visual Lab tools: show the closest 3D lesson above the interactive tool.
const VISUAL_LAB = {
  '/docs/visual-lab/gradient-descent-explorer': ['lc-optimizers'], '/docs/visual-lab/linear-regression-studio': ['lc-linear-regression'],
  '/docs/visual-lab/ridge-regression-studio': ['lc-ridge-regression'], '/docs/visual-lab/lasso-regression-studio': ['lc-lasso-regression'],
  '/docs/visual-lab/logistic-regression-studio': ['lc-logistic-regression'], '/docs/visual-lab/decision-boundary-playground': ['lc-k-nearest-neighbors', 'lc-support-vector-machines'],
  '/docs/visual-lab/neural-network-playground': ['lc-activation-functions'], '/docs/visual-lab/algorithm-selector': ['lc-supervised-learning'],
  '/docs/visual-lab/attention-step-through': ['llm-self-attention'], '/docs/visual-lab/embedding-space-explorer': ['llm-embedding-space'],
  '/docs/visual-lab/inference-flow-visualizer': ['llm-inference-prefill-decode', 'llm-decoding'], '/docs/visual-lab/rag-pipeline-simulator': ['llm-rag-pipeline'],
  '/docs/visual-lab/agent-execution-graph': ['llm-agent-loop', 'llm-agent-evaluation'],
};
for (const [r, sl] of Object.entries(VISUAL_LAB)) pairs[r] = [...sl, ...(pairs[r] || []).filter((x) => !sl.includes(x))];
const MANUAL = { '/docs/deep-learning/attention-transformers': ['llm-self-attention', 'llm-multi-head-attention', 'llm-transformer-block'] };
for (const [r, s] of Object.entries(MANUAL)) pairs[r] = [...s, ...(pairs[r] || []).filter((x) => !s.includes(x))];

writeFileSync(join(ROOT, 'src/data/docLessonPairs.generated.json'), JSON.stringify(pairs, null, 1) + '\n');

const paired = new Set(Object.values(pairs).flat());
const allLessons = [...Object.keys(related), ...Object.keys(lessonTitles)];
const noDoc = allLessons.filter((s) => !paired.has(s));
const noLesson = pages.filter((p) => !pairs[p.href]);
const md = [
  '# Learn ↔ 3D lesson coverage', '',
  `Generated by scripts/build-doc-lesson-pairs.mjs. Learn pages counted: ${pages.length} (practice problems, CLI reference, roadmaps, resources, projects, interview prep and atlas excluded). 3D lessons: ${allLessons.length}.`, '',
  `- Learn pages with a 3D lesson on top: **${pages.length - noLesson.length}**`,
  `- Learn pages that still need a 3D lesson: **${noLesson.length}**`,
  `- 3D lessons with no Learn page of their own (need a 2D page): **${noDoc.length}**`, '',
  '## Learn pages that need a 3D lesson', '', ...noLesson.map((p) => `- [ ] ${p.title} — \`${p.href}\``), '',
  '## 3D lessons that need a 2D Learn page', '', ...noDoc.map((s) => `- [ ] \`${s}\``), '',
].join('\n');
writeFileSync(join(ROOT, 'docs/plans/learn-3d-coverage.md'), md);
console.log(`pages ${pages.length}, with 3D ${pages.length - noLesson.length}, need 3D ${noLesson.length}; lessons ${allLessons.length}, need 2D ${noDoc.length}`);
