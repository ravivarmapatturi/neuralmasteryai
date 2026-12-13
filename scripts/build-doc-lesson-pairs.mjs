// Pairs every Learn page with its 3D lesson(s) so a Learn page shows the 3D lesson on top and the written notes below.
// Writes src/data/docLessonPairs.generated.json ({ route: [slug, ...] }) and docs/plans/learn-3d-coverage.md (the gap list).
// Source of matches: src/data/lessonRelated.generated.json (TF-IDF title match, scripts/build-lesson-related.mjs)
// plus the LLM track (llmCurriculum.ts), matched here the same way.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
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

// Lessons that had no Learn page: hand-checked homes (embedding match >= 0.6, each one read and confirmed).
const HOMES = {
  'ais-human-and-adversarial-evaluation': '/docs/ai-evaluation/human-and-adversarial-evaluation', 'ais-model-and-data-attacks': '/docs/ai-security/model-and-data-attacks',
  'ml-ridge-regression': '/docs/visual-lab/ridge-regression-studio', 'ais-scalable-oversight-and-frontier-safe': '/docs/ai-safety/scalable-oversight-and-frontier-safety',
  'ais-owasp-llm-top-10-and-prompt-attacks': '/docs/ai-security/owasp-llm-top-10-and-prompt-attacks', 'ds-tries': '/docs/software-system-design/search-autocomplete',
  'ais-llm-rag-agent-evaluation': '/docs/ai-evaluation/llm-rag-agent-evaluation', 'ml-lasso-regression': '/docs/visual-lab/lasso-regression-studio',
  'ais-evaluation-fundamentals': '/docs/ai-evaluation/evaluation-fundamentals', 'ais-ai-red-teaming': '/docs/ai-security/ai-red-teaming',
  'llm-durable-agents': '/docs/agents/agent-architectures', 'ds-binary-trees': '/docs/visual-lab/graph-tree-traversal', 'ds-bst': '/docs/visual-lab/graph-tree-traversal',
  'mcp-architecture': '/docs/agents/mcp/protocol-deep-dive', 'mcp-primitives': '/docs/agents/mcp/protocol-deep-dive', 'llm-mcp-a2a': '/docs/agents/mcp/overview',
  'mlops-overview': '/docs/mlops/mlops-architecture-and-roadmap', 'mlops-in-aiops': '/docs/mlops/mlops-architecture-and-roadmap',
  'llm-embedding-from-scratch': '/docs/nlp/word-embeddings', 'ais-alignment-and-rlhf': '/docs/ai-safety/alignment-and-rlhf',
  'he-autonomous-loops-and-supervisors': '/docs/harness-engineering/harness-architecture', 'ds-queues': '/docs/mlops/message-queues-and-async-processing',
  'ar-tcp-handshake': '/docs/cs-fundamentals/networking-and-distributed-systems', 'ar-tcp-reliability': '/docs/cs-fundamentals/networking-and-distributed-systems',
  'ar-tcp-ports-udp': '/docs/cs-fundamentals/networking-and-distributed-systems', 'ar-tcp-congestion': '/docs/cs-fundamentals/networking-and-distributed-systems',
  'ar-https-tls': '/docs/cs-fundamentals/apis-http-and-protocols', 'ar-http-versions': '/docs/cs-fundamentals/apis-http-and-protocols',
  'az-defender-sentinel': '/docs/azure/defender-and-sentinel', 'az-vm': '/docs/azure/virtual-machines',
  'azure-data': '/docs/azure/azure-data-for-ai', 'azure-observability': '/docs/azure/azure-observability-for-agents',
  'az-foundry': '/docs/azure/microsoft-foundry', 'az-app-service': '/docs/azure/app-service',
  'az-functions': '/docs/azure/azure-functions', 'az-blob': '/docs/azure/blob-storage',
  'az-files': '/docs/azure/azure-files', 'az-disks': '/docs/azure/managed-disks',
  'az-data-lake': '/docs/azure/data-lake-storage', 'az-sql': '/docs/azure/azure-sql-database',
  'az-cosmos': '/docs/azure/cosmos-db', 'az-vnet': '/docs/azure/virtual-network',
  'az-firewall-hybrid': '/docs/azure/firewall-vpn-and-expressroute', 'az-data-factory': '/docs/azure/data-factory',
  'az-monitor-policy-backup': '/docs/azure/monitor-policy-and-backup',
  'llm-what-is-rag': '/docs/llms-genai/rag',   'aiops-overview': '/docs/aiops/overview', 'aiops-ingestion': '/docs/aiops/data-ingestion-and-aggregation',
  'aiops-normalization': '/docs/aiops/normalization-and-enrichment', 'aiops-correlation': '/docs/aiops/noise-reduction-and-event-correlation',
  'aiops-rca': '/docs/aiops/automated-root-cause-analysis', 'aiops-remediation': '/docs/aiops/automated-remediation', 'aiops-feedback': '/docs/aiops/continuous-feedback-loop',
  'ar-pat-cqrs-es': '/docs/software-system-design/cqrs-and-event-sourcing', 'ar-pat-bff-strangler': '/docs/software-system-design/bff-and-strangler-fig',
  'llm-dspy': '/docs/llms-genai/prompt-engineering', 'llm-synthetic-data': '/docs/llms-genai/training-pipeline', 'llm-grpo-reasoning': '/docs/ai-safety/alignment-and-rlhf',
  'llm-tokenizer-comparison': '/docs/llms-genai/llm-internals-hub', 'llm-contrastive-training': '/docs/nlp/word-embeddings',
};
for (const [slug, r] of Object.entries(HOMES)) if (meta[r]) (pairs[r] ||= []).includes(slug) || pairs[r].push(slug);

// Reference, interview-prep, atlas and hub pages: hand-picked lessons that teach what the page covers.
const PAGE_LESSONS = {
  '/docs/cli-reference/linux-and-shell-commands': ['lc-linux-git-and-tooling'],
  '/docs/cli-reference/git-command-reference': ['dv-git-branching', 'dv-pull-requests', 'dv-repo-security'],
  '/docs/cli-reference/docker-and-compose': ['dv-docker'],
  '/docs/cli-reference/kubectl-command-reference': ['dv-kubernetes', 'dv-k8s-traffic'],
  '/docs/cli-reference/terraform-command-reference': ['dv-terraform', 'dv-iac-state'],
  '/docs/cli-reference/python-and-js-package-managers': ['dv-artifacts', 'dv-supply-chain'],
  '/docs/interview-prep/dsa-coding': ['ds-big-o', 'ds-two-pointers', 'ds-hash-tables', 'ds-binary-search', 'ds-graph-basics', 'ds-dp-foundations', 'ds-arrays', 'ds-prefix-sums', 'ds-strings', 'ds-pattern-matching', 'ds-linked-lists', 'ds-fast-slow', 'ds-stacks', 'ds-hash-patterns', 'ds-balanced-trees', 'ds-heaps', 'ds-range-trees', 'ds-topo-sort', 'ds-shortest-paths', 'ds-union-find-mst', 'ds-graph-advanced', 'ds-sorting-comparison', 'ds-sorting-linear', 'ds-divide-conquer', 'ds-backtracking', 'ds-greedy', 'ds-dp-classics', 'ds-dp-patterns', 'ds-recursion', 'ds-number-toolkit', 'ds-bits'],
  '/docs/interview-prep/ml-coding': ['llm-self-attention', 'lc-logistic-regression'],
  '/docs/interview-prep/knowledge-qa-strategy': ['llm-system-design'],
  '/docs/interview-prep/qa-quick-reference': ['llm-system-design'],
  '/docs/interview-prep/behavioral': ['sd-requirements'],
  '/docs/interview-prep/rag-interview-questions': ['llm-rag-pipeline', 'llm-retrieval-reranking', 'llm-rag-evaluation'],
  '/docs/interview-prep/classical-ml-questions': ['lc-supervised-learning', 'lc-logistic-regression'],
  '/docs/interview-prep/deep-learning-training-questions': ['lc-optimizers', 'lc-activation-functions'],
  '/docs/interview-prep/llm-serving-and-fine-tuning-questions': ['llm-serving', 'llm-lora'],
  '/docs/interview-prep/llm-outputs-eval-and-safety-questions': ['llm-evals', 'llm-guardrails'],
  '/docs/interview-prep/production-ai-systems-questions': ['llm-cost-latency', 'llm-observability'],
  '/docs/interview-prep/agent-reliability-and-eval-questions': ['llm-agent-evaluation', 'llm-agent-loop'],
  '/docs/interview-prep/technology-comparisons': ['sd-sql-nosql', 'llm-bi-cross-colbert'],
  '/docs/interview-prep/system-design-practice': ['sd-requirements', 'sd-case-shortener', 'sd-case-chat'],
  '/docs/interview-prep/software-system-design-questions': ['sd-scaling', 'sd-caching', 'sd-sharding'],
  '/docs/interview-prep/overview': ['llm-system-design', 'sd-requirements'],
  '/docs/interview-prep/roadmap': ['llm-system-design', 'sd-requirements'],
  '/docs/atlas/agent-protocols': ['llm-mcp-a2a', 'mcp-architecture'],
  '/docs/atlas/agent-architecture': ['llm-agent-loop', 'llm-multi-agent'],
  '/docs/atlas/inference': ['llm-inference-prefill-decode', 'llm-serving'],
  '/docs/atlas/ml-models': ['lc-supervised-learning', 'llm-what-is-a-language-model'],
  '/docs/atlas/training': ['llm-pretraining', 'llm-sft'],
  '/docs/agents/a2a/overview': ['llm-mcp-a2a'],
  '/docs/databases/nosql/overview': ['sd-sql-nosql'],
  '/docs/databases/vector/overview': ['llm-vector-index'],
  '/docs/databases/graph/overview': ['lc-graph-ml-fundamentals', 'ds-graph-basics'],
  '/docs/cs-fundamentals/apis-http-and-protocols': ['ar-http-requests', 'ar-http-status-headers', 'ar-rest-constraints', 'ar-rest-design', 'ar-rest-security'],
  '/docs/software-system-design/sagas-and-outbox': ['ar-pat-saga', 'ar-pat-outbox'],
  '/docs/software-system-design/circuit-breakers': ['ar-pat-circuit-bulkhead', 'ar-pat-retry-sidecar'],
};
for (const r of ['/docs/projects/overview', '/docs/projects/roadmap', '/docs/projects/the-project-ladder', '/docs/projects/problem-statement-atlas', '/docs/roadmaps/overview', '/docs/roadmaps/suggested-paths', '/docs/roadmaps/ai-engineering-track', '/docs/resources/guides', '/docs/resources/open-source-ai-resources'])
  PAGE_LESSONS[r] = ['llm-what-is-a-language-model', 'llm-rag-pipeline', 'llm-agent-loop', 'llm-system-design'];
PAGE_LESSONS['/docs/training-fine-tuning/overview'] = ['tf-training-lifecycle'];
PAGE_LESSONS['/docs/training-fine-tuning/training-classical-ml-models'] = ['tf-classical-ml-pipeline', 'ml-hyperparameter-optimization'];
PAGE_LESSONS['/docs/training-fine-tuning/training-deep-neural-networks'] = ['tf-deep-network-pipeline', 'dl-training-deep-networks'];
PAGE_LESSONS['/docs/training-fine-tuning/debugging-training-runs'] = ['tf-debugging-loss-curves'];
PAGE_LESSONS['/docs/training-fine-tuning/distributed-training'] = ['tf-distributed-training'];
PAGE_LESSONS['/docs/training-fine-tuning/training-embedding-models'] = ['llm-contrastive-training'];
PAGE_LESSONS['/docs/training-fine-tuning/fine-tuning-embedding-models'] = ['llm-embedding-from-scratch'];
PAGE_LESSONS['/docs/training-fine-tuning/fine-tuning-bert-classifiers'] = ['llm-finetune-bert'];
PAGE_LESSONS['/docs/training-fine-tuning/pretraining-llms-from-scratch'] = ['llm-pretraining'];
PAGE_LESSONS['/docs/training-fine-tuning/supervised-fine-tuning'] = ['llm-sft'];
PAGE_LESSONS['/docs/training-fine-tuning/lora-and-peft'] = ['llm-lora'];
PAGE_LESSONS['/docs/training-fine-tuning/qlora'] = ['llm-qlora'];
PAGE_LESSONS['/docs/training-fine-tuning/rlhf'] = ['llm-rlhf'];
PAGE_LESSONS['/docs/training-fine-tuning/dpo-and-preference-optimization'] = ['llm-dpo'];
PAGE_LESSONS['/docs/training-fine-tuning/rl-for-reasoning-grpo'] = ['llm-grpo-reasoning'];
PAGE_LESSONS['/docs/training-fine-tuning/knowledge-distillation'] = ['llm-distillation'];
PAGE_LESSONS['/docs/training-fine-tuning/synthetic-data-for-training'] = ['llm-synthetic-data'];
PAGE_LESSONS['/docs/training-fine-tuning/prompt-rag-or-fine-tune'] = ['tf-prompt-rag-finetune'];
for (const [r, sl] of Object.entries(PAGE_LESSONS)) if (meta[r]) pairs[r] = [...sl, ...(pairs[r] || []).filter((x) => !sl.includes(x))];

// Earlier per-section lessons (ml-*, dl-*, he-*) are named after their Learn page; list them there as extra lessons.
const PREFIX = { 'ml-': 'machine-learning', 'dl-': 'deep-learning', 'he-': 'harness-engineering' };
const manifestSlugs = JSON.parse(readFileSync(join(ROOT, 'src/data/lessonsManifest.generated.json'), 'utf8')).map((m) => m.slug);
for (const slug of manifestSlugs) for (const [pre, sec] of Object.entries(PREFIX)) {
  if (!slug.startsWith(pre)) continue;
  const stem = slug.slice(pre.length);
  const r = Object.keys(meta).find((h) => h.startsWith(`/docs/${sec}/`) && (h.endsWith('/' + stem) || h.split('/').pop().startsWith(stem)));
  if (r && !Object.values(pairs).some((l) => l.includes(slug))) (pairs[r] ||= []).push(slug);
}
const EXTRA = { 'dv-cloud-network': '/docs/cs-fundamentals/networking-and-distributed-systems', 'sd-time-ids': '/docs/software-system-design/idempotency',
  'dv-ansible': '/docs/cli-reference/linux-and-shell-commands', 'dv-platform-idp': '/docs/mlops/mlops-architecture-and-roadmap', 'dv-ai-devops': '/docs/mlops/mlops-architecture-and-roadmap' };
for (const [slug, r] of Object.entries(EXTRA)) if (meta[r]) (pairs[r] ||= []).includes(slug) || pairs[r].push(slug);

// Section overview and roadmap pages: show the section's first 3D lessons, in sidebar order.
const bySection = {};
for (const [href, p] of Object.entries(meta)) if (!p.placeholder && !/\/(overview|roadmap)$/.test(href)) (bySection[p.section] ||= []).push([p.sidebarPosition ?? 999, href]);
const companions = {};
for (const f of readdirSync(join(ROOT, 'src/data/learnCompanions'))) if (f.endsWith('.json')) for (const c of JSON.parse(readFileSync(join(ROOT, 'src/data/learnCompanions', f), 'utf8'))) companions[c.route] ||= c.slug;
for (const [href, p] of Object.entries(meta)) {
  if (p.placeholder || !/\/(overview|roadmap)$/.test(href) || pairs[href]?.length) continue;
  const sec = href.replace(/^\/docs\//, '').replace(/\/(overview|roadmap)$/, '');
  const inSec = Object.keys(meta).filter((h) => h.startsWith(`/docs/${sec}/`) && !/\/(overview|roadmap)$/.test(h)).sort((a, b) => (meta[a].sidebarPosition ?? 999) - (meta[b].sidebarPosition ?? 999));
  const picks = [];
  for (const h of inSec) for (const sl of [companions[h], ...(pairs[h] || [])]) if (sl && !picks.includes(sl) && picks.length < 4) picks.push(sl);
  if (picks.length) pairs[href] = picks;
}

// Hub and meta pages (section overviews, roadmaps, getting started, learning paths, project/roadmap/resource lists,
// interview strategy pages) have no single topic, so a 3D lesson there is unrelated. Owner, 2026-12-13: no 3D on these.
// An explicit empty list tells DocLesson3D to show nothing (not even a companion).
const NO_3D = /\/(overview|roadmap)$|^\/docs\/(getting-started|learning-path|projects|roadmaps|resources)\b|^\/docs\/interview-prep\/(knowledge-qa-strategy|qa-quick-reference|behavioral)$/;
for (const r of Object.keys(meta)) if (NO_3D.test(r)) pairs[r] = [];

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
