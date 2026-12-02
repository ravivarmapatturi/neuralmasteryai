/** Guided lessons: short animated step-through lessons, grouped into modules. */
import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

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
    ],
  },
];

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
