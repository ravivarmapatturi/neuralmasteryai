/** Guided lessons: short animated step-through lessons, grouped into modules. */
import { createElement, lazy, type ComponentType, type LazyExoticComponent } from 'react';
import manifest from './lessonsManifest.generated.json';
import type { LessonData } from '../lessons/generic/types';
import { LLM_CURRICULUM } from './llmCurriculum';
import { LEARN_COMPANIONS } from './learnCompanions';

export interface LessonProps { next?: { href?: string; label: string } }

export interface LessonEntry {
  slug: string;
  title: string;
  summary: string;
  minutes: number;
  /** Absent while the lesson is still being written. */
  load?: () => Promise<{ default: ComponentType<LessonProps> }>;
}

export interface LessonModule {
  id: string;
  number: string;
  title: string;
  summary: string;
  lessons: LessonEntry[];
}

export interface LessonTrack {
  id: string;
  title: string;
  modules: LessonModule[];
}

export const LESSON_TRACKS: LessonTrack[] = [
  {
    id: 'llms-agents',
    title: 'LLMs & AI Agents',
    modules: [
      {
        id: 'llm-foundations',
        number: '01',
        title: 'LLM Foundations',
        summary: 'Tokens, next-token prediction, the context window, embeddings and retrieval.',
        lessons: [
          {
            slug: 'how-an-llm-works',
            title: 'How an LLM works',
            summary: 'Text becomes tokens, flows through a transformer, and comes back out one predicted token at a time.',
            minutes: 8,
            load: () => import('../lessons/HowAnLlmWorks'),
          },
          {
            slug: 'the-context-window',
            title: 'The context window',
            summary: 'Why the model forgets you between calls, and what happens when the conversation stops fitting.',
            minutes: 8,
            load: () => import('../lessons/ContextWindow'),
          },
          {
            slug: 'embeddings-and-rag',
            title: 'Embeddings & RAG',
            summary: 'Turn meaning into vectors, fetch the right passages, and ground the answer in them.',
            minutes: 9,
            load: () => import('../lessons/EmbeddingsRag'),
          },
        ],
      },
      {
        id: 'ai-agents',
        number: '02',
        title: 'AI Agents',
        summary: 'The think-act-observe loop, JSON tool calling, safety budgets, and multi-agent coordination.',
        lessons: [
          {
            slug: 'agent-loop',
            title: 'The Agent Loop',
            summary: 'A model runs inside a loop: pick an action, execute a tool, read the result, and repeat until done.',
            minutes: 9,
            load: () => import('../lessons/AgentLoop'),
          },
          {
            slug: 'tool-calling',
            title: 'Tool Calling',
            summary: 'Describe functions with JSON schemas so the model asks for a tool call, your app runs it, and returns the result.',
            minutes: 8,
            load: () => import('../lessons/ToolCalling'),
          },
          {
            slug: 'multi-agent',
            title: 'Multi-Agent Systems',
            summary: 'Divide one overloaded agent into focused specialists coordinated by an orchestrator, shared state, or A2A.',
            minutes: 8,
            load: () => import('../lessons/MultiAgent'),
          },
        ],
      },
      {
        id: 'model-context-protocol',
        number: '03',
        title: 'Model Context Protocol',
        summary: 'How AI apps connect to external tools and data: roles, transports, session lifecycle, primitives, and security.',
        lessons: [
          {
            slug: 'mcp-architecture',
            title: 'MCP Architecture',
            summary: 'One shared protocol so any AI app can connect cleanly to any tool or data source.',
            minutes: 8,
            load: () => import('../lessons/McpArchitecture'),
          },
          {
            slug: 'mcp-lifecycle',
            title: 'MCP Session Lifecycle',
            summary: 'How a session opens, negotiates capabilities, runs tools, syncs changes, and closes.',
            minutes: 8,
            load: () => import('../lessons/McpLifecycle'),
          },
          {
            slug: 'mcp-primitives',
            title: 'Tools, Resources & Prompts',
            summary: 'The three server primitives, client-side features, and defending against real MCP security risks.',
            minutes: 9,
            load: () => import('../lessons/McpPrimitives'),
          },
        ],
      },
      {
        id: 'agent-memory',
        number: '04',
        title: 'Agent Memory',
        summary: 'Short-term threads, scratchpads, and the long-term memories agents keep between chats.',
        lessons: [
          {
            slug: 'memory-types',
            title: 'Types of agent memory',
            summary: 'Threads, scratchpads, and episodic, semantic and procedural long-term memory.',
            minutes: 9,
            load: () => import('../lessons/MemoryTypes'),
          },
          {
            slug: 'memory-pipeline',
            title: 'The memory pipeline',
            summary: 'How memories are extracted, stored, merged, retrieved, forgotten and protected.',
            minutes: 9,
            load: () => import('../lessons/MemoryPipeline'),
          },
        ],
      },
      {
        id: 'agentic-patterns',
        number: '05',
        title: 'Agentic Patterns',
        summary: 'ReAct loops, upfront planning, reflection, routing, parallel fan-out, and layered safety guardrails.',
        lessons: [
          {
            slug: 'react-planning',
            title: 'ReAct & Planning',
            summary: 'Alternate between thinking, acting, and observing, and know when to map out a full plan first.',
            minutes: 9,
            load: () => import('../lessons/ReactPlanning'),
          },
          {
            slug: 'reflection-routing',
            title: 'Reflection, Routing & Fan-out',
            summary: 'Improve answers with critique loops, route tickets to the cheapest lane, and fan out independent work.',
            minutes: 8,
            load: () => import('../lessons/ReflectionRouting'),
          },
          {
            slug: 'guardrails-hitl',
            title: 'Guardrails & Human-in-the-Loop',
            summary: 'Every text source an agent reads can hide an attack. Layer input checks, scoped tools, output guards, and approvals.',
            minutes: 8,
            load: () => import('../lessons/GuardrailsHitl'),
          },
        ],
      },
    ],
  },
  {
    id: 'data-structures-and-algorithms',
    title: 'Data Structures & Algorithms',
    modules: [
      {
        id: 'data-structures-and-algorithms-linked-chains-stacks-and-queues',
        number: '03',
        title: 'Linked Chains, Stacks & Queues',
        summary: 'Rewire node chains, spot cycles with two speeds, and manage LIFO stacks, ring buffers, and deques.',
        lessons: [
          {
            slug: 'ds-linked-lists',
            title: 'Linked Lists: Singly, Doubly & Circular',
            summary: 'Chain nodes with pointers so inserting, deleting, and moving known items to the front runs in O(1) without shifting neighbors.',
            minutes: 8,
            load: () => import('../lessons/LinkedLists'),
          },
          {
            slug: 'ds-stacks',
            title: 'Stacks: LIFO, Expressions & Monotonic Stacks',
            summary: 'Push and pop only from the top in O(1) to power undo history, balanced brackets, expression math, and next-smaller price scans.',
            minutes: 9,
            load: () => import('../lessons/Stacks'),
          },
          {
            slug: 'ds-queues',
            title: 'Queues, Ring Buffers & Deques',
            summary: 'Serve arrivals in fair FIFO order with O(1) enqueue and dequeue using ring buffers and deques for rate limits, sliding windows, and BFS.',
            minutes: 9,
            load: () => import('../lessons/Queues'),
          },
        ],
      },
      {
        id: 'data-structures-and-algorithms-hashing-and-fast-lookup',
        number: '04',
        title: 'Hashing & Fast Lookup',
        summary: 'Map keys straight to buckets, resolve collisions, and solve counting and pairing problems in one pass.',
        lessons: [
          {
            slug: 'ds-hash-tables',
            title: 'Hash Tables: Hashing, Collisions & Load Factor',
            summary: 'Turn arbitrary keys into bucket indices for O(1) average lookup, resolve bucket collisions cleanly, and rehash before tables crowd.',
            minutes: 9,
            load: () => import('../lessons/HashTables'),
          },
        ],
      },
      {
        id: 'data-structures-and-algorithms-heaps-tries-and-range-queries',
        number: '06',
        title: 'Heaps, Tries & Range Queries',
        summary: 'Track extremes in heaps, index prefixes in tries, and update range totals in logarithmic time.',
        lessons: [
          {
            slug: 'ds-heaps',
            title: 'Heaps & Priority Queues',
            summary: 'Keep the smallest or largest item at the root of an array-backed complete tree so push and pop cost O(log n) without full sorting.',
            minutes: 9,
            load: () => import('../lessons/Heaps'),
          },
        ],
      },
      {
        id: 'data-structures-and-algorithms-searching-and-ordering',
        number: '08',
        title: 'Searching & Ordering',
        summary: 'Compare sorting bounds, sort small keys in linear time, halve sorted ranges, and sweep with two pointers.',
        lessons: [
          {
            slug: 'ds-binary-search',
            title: 'Binary Search & Searching the Answer Space',
            summary: 'Cut sorted ranges in half on every check to search a million items in 20 steps, and apply the exact same halving to monotonic answer spaces.',
            minutes: 7,
            load: () => import('../lessons/BinarySearch'),
          },
        ],
      },
    ],
  },
  {
    id: 'system-design',
    title: 'System Design',
    modules: [
      {
        id: 'system-design-caching-everywhere',
        number: '04',
        title: 'Caching Everywhere',
        summary: 'Keep hot data in fast memory close to callers while guarding your database from stale reads and stampedes.',
        lessons: [
          {
            slug: 'sd-caching',
            title: 'Caching Strategies',
            summary: 'Keep hot data in memory close to callers, follow miss-fill-hit lifecycles, choose among five read/write strategies, and size TTLs and eviction.',
            minutes: 8,
            load: () => import('../lessons/CachingStrategies'),
          },
        ],
      },
    ],
  },
];

/* ---------- LLMs & AI Agents: rebuilt first-principles curriculum (src/data/llmCurriculum.ts) ---------- */
{
  const LLM_FILES = import.meta.glob('../lessons/llm/*.tsx') as Record<string, () => Promise<{ default: ComponentType<LessonProps> }>>;
  const llm = LESSON_TRACKS.find((t) => t.id === 'llms-agents');
  if (llm) {
    const legacy = new Map(llm.modules.flatMap((m) => m.lessons).map((l) => [l.slug, l]));
    const used = new Set<string>();
    const modules: LessonModule[] = LLM_CURRICULUM.map((m) => ({
      id: m.id, number: m.number, title: m.title, summary: m.summary,
      lessons: m.lessons.flatMap((l) => {
        const file = LLM_FILES[`../lessons/llm/${l.slug}.tsx`];
        if (file) return [{ slug: l.slug, title: l.title, summary: l.summary, minutes: l.minutes, load: file }];
        const old = l.legacy ? legacy.get(l.legacy) : undefined;
        if (old) { used.add(old.slug); return [old]; }
        return [];
      }),
    })).filter((m) => m.lessons.length > 0);
    // keep any older lesson the curriculum does not cover yet, so no published page disappears
    const rest = [...legacy.values()].filter((l) => !used.has(l.slug));
    if (rest.length) modules.push({ id: 'llm-more', number: '11', title: 'More Agent Topics', summary: 'Further agent lessons.', lessons: rest });
    llm.modules = modules;
  }
}

/* ---------- Learn-page companions (src/data/learnCompanions.ts, files in src/lessons/learn) ---------- */
{
  const FILES = import.meta.glob('../lessons/learn/*.tsx') as Record<string, () => Promise<{ default: ComponentType<LessonProps> }>>;
  const lessons = LEARN_COMPANIONS.flatMap((c) => {
    const file = FILES[`../lessons/learn/${c.slug}.tsx`];
    return file ? [{ slug: c.slug, title: c.title, summary: c.summary, minutes: c.minutes, load: file }] : [];
  });
  if (lessons.length) LESSON_TRACKS.push({ id: 'learn-companions', title: 'Learn Companions', modules: [{ id: 'learn-companions-all', number: '01', title: 'Lessons for Learn pages', summary: 'A 3D lesson for each Learn page.', lessons }] });
}

/* ---------- data-driven lessons (src/lessons/data/*.json, see scripts/build-lessons-manifest.mjs) ---------- */
const DATA_FILES = import.meta.glob('../lessons/data/*.json');
interface ManifestEntry { slug: string; title: string; summary: string; minutes: number; track: string; trackOrder: number; moduleNumber: string; moduleTitle: string; moduleSummary: string; lessonOrder: number }
const kebab = (x: string) => x.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const handBuilt = new Set(LESSON_TRACKS.flatMap((t) => t.modules.flatMap((m) => m.lessons.map((l) => l.slug))));
const trackOrder = new Map<string, number>([
  ['LLMs & AI Agents', 1],
  ['Data Structures & Algorithms', 5],
  ['System Design', 6],
]);
const lessonOrder = new Map<string, number>([
  ['ds-linked-lists', 1],
  ['ds-stacks', 3],
  ['ds-queues', 4],
  ['ds-hash-tables', 1],
  ['ds-heaps', 1],
  ['ds-binary-search', 3],
  ['sd-caching', 1],
]);
/** Data lessons rebuilt as hand-made first-principles scenes (keep catalog position from the manifest). */
const CUSTOM_SCENES: Record<string, () => Promise<{ default: ComponentType<LessonProps> }>> = {
  'ml-linear-regression': () => import('../lessons/LinearRegression'),
  'ml-pca-svd': () => import('../lessons/Pca'),
  'sd-load-balancing': () => import('../lessons/LoadBalancing'),
};
for (const e of manifest as ManifestEntry[]) {
  if (handBuilt.has(e.slug)) continue;
  const file = DATA_FILES[`../lessons/data/${e.slug}.json`];
  if (!file) continue;
  trackOrder.set(e.track, Math.min(trackOrder.get(e.track) ?? e.trackOrder, e.trackOrder));
  lessonOrder.set(e.slug, e.lessonOrder);
  let track = LESSON_TRACKS.find((t) => t.title === e.track);
  if (!track) { track = { id: kebab(e.track), title: e.track, modules: [] }; LESSON_TRACKS.push(track); }
  let mod = track.modules.find((m) => m.number === e.moduleNumber);
  if (!mod) { mod = { id: `${track.id}-${kebab(e.moduleTitle)}`, number: e.moduleNumber, title: e.moduleTitle, summary: e.moduleSummary, lessons: [] }; track.modules.push(mod); }
  const custom = CUSTOM_SCENES[e.slug];
  mod.lessons.push({
    slug: e.slug,
    title: e.title,
    summary: e.summary,
    minutes: e.minutes,
    load: custom ?? (() =>
      Promise.all([file(), import('../lessons/generic/GenericLesson')]).then(([data, g]) => ({
        default: (p: LessonProps) => createElement(g.default, { lesson: (data as { default: LessonData }).default, ...p }),
      }))),
  });
}
LESSON_TRACKS.sort((a, b) => (trackOrder.get(a.title) ?? 99) - (trackOrder.get(b.title) ?? 99));
for (const t of LESSON_TRACKS) {
  t.modules.sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true }));
  for (const m of t.modules) {
    if (m.lessons.some((l) => lessonOrder.has(l.slug))) {
      m.lessons.sort((a, b) => (lessonOrder.get(a.slug) ?? 99) - (lessonOrder.get(b.slug) ?? 99));
    }
  }
}

export const ALL_LESSONS = LESSON_TRACKS.flatMap((t) =>
  t.modules.flatMap((m) => m.lessons.map((l) => ({ ...l, module: m, track: t }))),
);

export function getLesson(slug: string) {
  return ALL_LESSONS.find((l) => l.slug === slug);
}

const lazyCache = new Map<string, LazyExoticComponent<ComponentType<LessonProps>>>();
export function getLazyLesson(slug: string) {
  const lesson = getLesson(slug);
  if (!lesson?.load) return undefined;
  if (!lazyCache.has(slug)) lazyCache.set(slug, lazy(lesson.load));
  return lazyCache.get(slug);
}
