// "I don't know this yet": the learn pages that teach a question, opened in a new tab so the question stays here.
import { useState } from 'react';
import links from '../../data/interviewLearnLinks.json';

type Link = { path: string; title: string };
const byQuestion = links as Record<string, Link[]>;

const L = (path: string, title: string): Link => ({ path, title } as Link);
/** Learn sections for the engineering topics added in interview bank v2 (their questions have no own links yet). */
const TOPIC_PAGES: Record<string, Link[]> = {
  dsa: [L('/docs/mathematics-for-ai/algorithms-data-structures', 'Algorithms & Data Structures for AI')],
  'cs-fundamentals': [L('/docs/cs-fundamentals/overview', 'CS Fundamentals for AI Engineers'), L('/docs/cs-fundamentals/operating-systems-and-concurrency', 'Operating Systems & Concurrency')],
  'software-engineering': [L('/docs/cs-fundamentals/software-engineering-practices', 'Software Engineering Practice'), L('/docs/python-engineering/packaging-testing-and-tooling', 'Packaging, Testing & Tooling')],
  'distributed-systems': [L('/docs/cs-fundamentals/networking-and-distributed-systems', 'Networking & Distributed Systems'), L('/docs/software-system-design/cap-and-pacelc', 'CAP and PACELC')],
  'cloud-infrastructure': [L('/docs/mlops/cloud-computing', 'Cloud Computing for ML'), L('/docs/mlops/kubernetes', 'Kubernetes'), L('/docs/mlops/containers', 'Containers')],
  'observability-sre': [L('/docs/mlops/observability', 'Observability'), L('/docs/software-system-design/availability-and-slos', 'Availability, SLOs, and Error Budgets')],
  'security-engineering': [L('/docs/mlops/security-and-reproducibility', 'Security & Reproducibility'), L('/docs/ai-security/overview', 'AI Security')],
  'data-engineering': [L('/docs/mlops/data-engineering-and-versioning', 'Data Engineering & Versioning'), L('/docs/mlops/big-data-and-analytics', 'Big Data & Analytics')],
  'performance-engineering': [L('/docs/python-engineering/concurrency-memory-and-performance', 'Concurrency, Memory & Performance'), L('/docs/inference-engineering/roofline-and-kv-cache', 'The Roofline Model & KV Cache')],
  'architecture-decisions': [L('/docs/software-system-design/capacity-estimation', 'Back-of-Envelope Capacity Estimation'), L('/docs/mlops/mlops-architecture-and-roadmap', 'The Full MLOps Architecture')],
  mathematics: [L('/docs/mathematics-for-ai/linear-algebra', 'Linear Algebra for AI'), L('/docs/mathematics-for-ai/probability-statistics', 'Probability & Statistics for AI'), L('/docs/mathematics-for-ai/calculus-optimization', 'Calculus & Optimization for AI')],
};

/** Pages for a question, or the pages its topic links to most when it has none of its own. */
export function learnLinksFor(questionId: string, topicQuestionIds: string[]): Link[] {
  const own = byQuestion[questionId] ?? [];
  if (own.length) return own;
  const v2Topic = /^v2:([^:]+):/.exec(questionId)?.[1];
  if (v2Topic && TOPIC_PAGES[v2Topic] && !topicQuestionIds.some((id) => (byQuestion[id] ?? []).length)) return TOPIC_PAGES[v2Topic];
  const counts = new Map<string, { link: Link; n: number }>();
  for (const id of topicQuestionIds) for (const link of byQuestion[id] ?? []) {
    const c = counts.get(link.path) ?? { link, n: 0 };
    counts.set(link.path, { link, n: c.n + 1 });
  }
  const fromTopic = [...counts.values()].sort((a, b) => b.n - a.n).slice(0, 3).map(c => c.link);
  // Questions added from outside lists (ext:<topic>:…) fall back to their topic's own pages.
  const extTopic = /^ext:([^:]+):/.exec(questionId)?.[1];
  return fromTopic.length || !extTopic ? fromTopic : TOPIC_PAGES[extTopic] ?? [];
}

export function LearnLinks({ questionId, topicQuestionIds }: { questionId: string; topicQuestionIds: string[] }) {
  const [open, setOpen] = useState(false);
  const pages = learnLinksFor(questionId, topicQuestionIds);
  if (!pages.length) return null;
  return (
    <div className="si-learn">
      <button type="button" className="si-link si-learn-toggle" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        I don't know this yet
      </button>
      {open && (
        <div className="si-learn-panel">
          <p>Learn it first, then come back and answer.</p>
          <ul>
            {pages.map(p => (
              <li key={p.path}><a href={p.path} target="_blank" rel="noopener">{p.title}</a></li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
