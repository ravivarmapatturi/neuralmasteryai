// Merges docs/interview-bank-v2 into src/data/interviewPractice.json and src/data/interviewOrder.json.
// Re-runnable: questions already present (same id) are replaced, not duplicated.
import fs from 'node:fs';
const B = 'docs/interview-bank-v2';
const practice = JSON.parse(fs.readFileSync('src/data/interviewPractice.json', 'utf8'));
const slim = (q) => {
  const { source, sourceUrl, ...rest } = q;
  return { ...rest, ...(source ? { source: { repo: source.repo, url: source.url, licence: source.licence, use: source.use } } : {}) };
};
let added = 0;
for (const f of fs.readdirSync(`${B}/new-questions`)) {
  const { topicId, questions } = JSON.parse(fs.readFileSync(`${B}/new-questions/${f}`, 'utf8'));
  const t = practice.topics.find((x) => x.id === topicId);
  if (!t) throw new Error(`unknown topic ${topicId}`);
  for (const q of questions) { const i = t.questions.findIndex((x) => x.id === q.id); if (i >= 0) t.questions[i] = slim(q); else { t.questions.push(slim(q)); added++; } }
}
for (const f of fs.readdirSync(`${B}/disciplines`)) {
  const t = JSON.parse(fs.readFileSync(`${B}/disciplines/${f}`, 'utf8'));
  const topic = { ...t, questions: t.questions.map(slim) };
  const i = practice.topics.findIndex((x) => x.id === t.id);
  if (i >= 0) practice.topics[i] = topic; else { practice.topics.push(topic); added += topic.questions.length; }
}
// difficulty for existing questions
const diff = JSON.parse(fs.readFileSync(`${B}/existing-difficulty.json`, 'utf8'));
for (const t of practice.topics) for (const q of t.questions) if (!q.difficulty && diff[q.id]) q.difficulty = diff[q.id];
fs.writeFileSync('src/data/interviewPractice.json', JSON.stringify(practice, null, 2) + '\n');
// order: easy -> medium -> hard per topic
const v2 = JSON.parse(fs.readFileSync(`${B}/interviewOrder-v2.json`, 'utf8'));
const order = {};
for (const [topic, tiers] of Object.entries(v2)) order[topic] = Array.isArray(tiers) ? tiers : [...(tiers.easy ?? []), ...(tiers.medium ?? []), ...(tiers.hard ?? [])];
fs.writeFileSync('src/data/interviewOrder.json', JSON.stringify(order, null, 1) + '\n');
const total = practice.topics.reduce((s, t) => s + t.questions.length, 0);
console.log(`added ${added}; topics ${practice.topics.length}; questions ${total}`);
