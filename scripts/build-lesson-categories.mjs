#!/usr/bin/env node
/**
 * The single list of learning categories shared by Learn pages and 3D lessons.
 * Writes src/data/lessonCategories.generated.json with Learn page counts and the first Learn link per category.
 * Edit CATEGORIES below to change the taxonomy.
 */
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const meta = JSON.parse(fs.readFileSync(path.join(root, 'src/data/pageMeta.generated.json'), 'utf8'));
const playground = JSON.parse(fs.readFileSync(path.join(root, 'src/data/playgroundCatalog.json'), 'utf8'));

const CATEGORIES = [
  { id: 'foundations', title: 'CS & DSA Foundations', symbol: 'code', color: '#ef4444', learn: ['cs-fundamentals', 'mathematics-for-ai', 'python-engineering'], tracks: ['Data Structures & Algorithms'] },
  { id: 'machine-learning', title: 'Machine Learning', symbol: 'function', color: '#0d9488', learn: ['machine-learning', 'reinforcement-learning', 'graph-ml', 'search-ranking-recommendations'], tracks: ['Machine Learning'] },
  { id: 'deep-learning', title: 'Deep Learning', symbol: 'gpu', color: '#e11d48', learn: ['deep-learning', 'computer-vision', 'nlp', 'speech-audio', 'interpretability'], tracks: ['Deep Learning', 'Build It & Landmark Papers'] },
  { id: 'llms-agents', title: 'LLMs & AI Agents', symbol: 'llm', color: '#6366f1', learn: ['llms-genai', 'agents', 'context-engineering', 'inference-engineering', 'harness-engineering', 'agent-observability'], tracks: ['LLMs & AI Agents', 'Harness Engineering'] },
  { id: 'ai-safety', title: 'AI Safety, Security & Eval', symbol: 'shield', color: '#f59e0b', learn: ['ai-safety', 'ai-security', 'ai-evaluation'], tracks: ['AI Safety, Security & Eval'] },
  { id: 'mlops', title: 'MLOps & AIOps', symbol: 'chart', color: '#db2777', learn: ['mlops', 'aiops', 'ml-system-design'], tracks: ['AIOps & MLOps'] },
  { id: 'system-design', title: 'System Design', symbol: 'server', color: '#0ea5e9', learn: ['software-system-design', 'databases'], tracks: ['System Design', 'Networking, APIs & Architecture'] },
  { id: 'cloud-devops', title: 'Cloud & DevOps', symbol: 'cloud', color: '#2563eb', learn: ['cli-reference'], tracks: ['Azure Cloud', 'DevOps & DevSecOps'] },
];

const keys = Object.keys(meta.pages).map((k) => k.replace(/^\/?(docs\/)?/, ''));
const out = CATEGORIES.map((c) => {
  const pages = keys.filter((k) => c.learn.some((s) => k === s || k.startsWith(`${s}/`)));
  // first page of the first section, in sidebar order
  const sec = c.learn[0];
  const first = Object.values(meta.pages).filter((pg) => pg.section === sec)
    .sort((a, b) => (a.sidebarPosition ?? 99) - (b.sidebarPosition ?? 99))[0]?.slug;
  const tools = playground.tools.filter((t) => c.learn.includes(t.learnPath.split('/')[2]))
    .map((t) => ({ slug: t.slug, title: t.title, idea: t.ideaTaught }));
  return { ...c, learnPages: pages.length, learnHref: first ? `/docs/${first.replace(/\/index$/, '')}` : '/docs', tools };
});
fs.writeFileSync(path.join(root, 'src/data/lessonCategories.generated.json'), `${JSON.stringify(out, null, 1)}\n`);
for (const c of out) console.log(`${c.title}: ${c.learnPages} Learn pages, ${c.tracks.length} 3D tracks, ${c.tools.length} tools -> ${c.learnHref}`);
