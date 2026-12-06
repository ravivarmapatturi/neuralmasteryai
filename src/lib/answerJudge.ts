// Free, on-device answer review. Pure logic: the two models are passed in, so
// this is testable without them. MiniLM finds which sentence is about a point;
// an entailment model decides whether that sentence agrees or conflicts.
export type PointVerdict = 'covered' | 'partial' | 'conflict' | 'missed';
export type SentenceVerdict = 'supported' | 'conflict' | 'unchecked';
export type NliScore = { entails: number; conflicts: number };
export interface PointResult { point: string; verdict: PointVerdict; confidence: number; evidence?: string }
export interface SentenceResult { text: string; verdict: SentenceVerdict; against?: string }
export interface AnswerJudgement { score: number; points: PointResult[]; sentences: SentenceResult[]; improvements: string[]; relevancy?: number }
export interface JudgeModels {
  embed: (texts: string[]) => Promise<ArrayLike<number>[]>;
  nli: (pairs: [string, string][]) => Promise<NliScore[]>;
}

export const ABOUT_POINT = 0.35;
export const COVERS_POINT = 0.5;
export const CONFLICTS = 0.8;
/** A sentence this close to a key point is a paraphrase of it, whatever the entailment model says. */
export const STRONG_MATCH = 0.62;

const dot = (a: ArrayLike<number>, b: ArrayLike<number>) => { let t = 0; for (let i = 0; i < a.length; i++) t += a[i] * b[i]; return t; };
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** Criteria are written about the answer ("Explains that X"); the models need the claim ("X"). */
export function toClaim(criterion: string) {
  const claim = criterion.replace(/^(Defines|Explains(?: that| why| how)?|States(?: that)?|Contrasts|Identifies|Describes|Names|Notes(?: that)?|Mentions(?: that)?|Covers|Gives|Recognizes(?: that)?|Compares)\s+/i, '');
  return claim.charAt(0).toUpperCase() + claim.slice(1);
}

export function splitAnswer(text: string): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const parts = clean.split(/(?<=[.!?;])\s+/).map(s => s.trim()).filter(s => s.split(' ').length >= 3);
  if (parts.length > 1 || clean.split(' ').length <= 25) return parts.length ? parts : [clean];
  // Speech transcripts often have no punctuation
  const words = clean.split(' ');
  const windows: string[] = [];
  for (let i = 0; i < words.length; i += 15) windows.push(words.slice(i, i + 20).join(' '));
  return windows;
}

export interface CachedModelAnswerEmbeddings {
  claims: string[];
  refSentences: string[];
  claimVecs: ArrayLike<number>[];
  refVecs: ArrayLike<number>[];
}

const modelAnswerEmbeddingsCache = new Map<string, Promise<CachedModelAnswerEmbeddings> | CachedModelAnswerEmbeddings>();

export function modelAnswerCacheKey(criteria: string[], reference: string): string {
  return `${reference.trim()}:::${criteria.join('|||')}`;
}

export function clearModelAnswerEmbeddingsCache(): void {
  modelAnswerEmbeddingsCache.clear();
}

export async function precomputeModelAnswerEmbeddings(
  criteria: string[],
  reference: string,
  embed: (texts: string[]) => Promise<ArrayLike<number>[]>
): Promise<CachedModelAnswerEmbeddings> {
  const key = modelAnswerCacheKey(criteria, reference);
  const existing = modelAnswerEmbeddingsCache.get(key);
  if (existing) return existing;

  const refClean = reference.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/See [^.]*\.?\s*$/, '').replace(/[`*]/g, '');
  const refSentences = splitAnswer(refClean);
  const claims = criteria.map(toClaim);
  const targets = [...claims, ...refSentences];

  const promise = (async () => {
    const vectors = await embed(targets);
    const cached: CachedModelAnswerEmbeddings = {
      claims,
      refSentences,
      claimVecs: vectors.slice(0, claims.length),
      refVecs: vectors.slice(claims.length),
    };
    modelAnswerEmbeddingsCache.set(key, cached);
    return cached;
  })();

  modelAnswerEmbeddingsCache.set(key, promise);
  return promise;
}

export async function judgeAnswer(answer: string, criteria: string[], reference: string, models: JudgeModels): Promise<AnswerJudgement> {
  const sentences = splitAnswer(answer);
  const refClean = reference.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/See [^.]*\.?\s*$/, '').replace(/[`*]/g, '');
  const refSentences = splitAnswer(refClean);
  const claims = criteria.map(toClaim);
  if (!sentences.length) return { score: 0, sentences: [], points: criteria.map(point => ({ point, verdict: 'missed', confidence: 0 })), improvements: [] };

  const key = modelAnswerCacheKey(criteria, reference);
  let cached = modelAnswerEmbeddingsCache.get(key);
  if (cached instanceof Promise) cached = await cached;

  let claimVecs: ArrayLike<number>[];
  let refVecs: ArrayLike<number>[];
  let sentVecs: ArrayLike<number>[];

  if (cached && cached.claims.length === claims.length && cached.refSentences.length === refSentences.length) {
    claimVecs = cached.claimVecs;
    refVecs = cached.refVecs;
    sentVecs = await models.embed(sentences);
  } else {
    const vectors = await models.embed([...claims, ...refSentences, ...sentences]);
    claimVecs = vectors.slice(0, claims.length);
    refVecs = vectors.slice(claims.length, claims.length + refSentences.length);
    sentVecs = vectors.slice(claims.length + refSentences.length);
    modelAnswerEmbeddingsCache.set(key, { claims, refSentences, claimVecs, refVecs });
  }

  const bestOf = (target: ArrayLike<number>, pool: ArrayLike<number>[]) => pool.reduce((best, v, i) => { const s = dot(target, v); return s > best.sim ? { sim: s, at: i } : best; }, { sim: -1, at: 0 });

  const pointMatches = claimVecs.map(v => bestOf(v, sentVecs));
  const pointScores = await models.nli(pointMatches.map((m, i) => [sentences[m.at], claims[i]]));
  const points: PointResult[] = criteria.map((point, i) => {
    const { sim, at } = pointMatches[i];
    const { entails, conflicts } = pointScores[i];
    const evidence = sentences[at];
    if (sim < ABOUT_POINT) return { point, verdict: 'missed', confidence: Math.round(clamp(sim / ABOUT_POINT) * 30) };
    if (conflicts >= CONFLICTS && entails < 0.3) return { point, verdict: 'conflict', confidence: Math.round(entails * 100), evidence };
    const confidence = Math.round(Math.max(entails, clamp((sim - 0.2) / 0.5)) * 100);
    return { point, verdict: sim >= COVERS_POINT || entails >= 0.6 ? 'covered' : 'partial', confidence, evidence };
  });

  const targets = [...claims, ...refSentences];
  const targetVecs = [...claimVecs, ...refVecs];
  const sentenceMatches = sentVecs.map(v => bestOf(v, targetVecs));
  const sentenceScores = await models.nli(sentenceMatches.map((m, i) => [targets[m.at], sentences[i]]));
  const results: SentenceResult[] = sentences.map((text, i) => {
    const { sim, at } = sentenceMatches[i];
    if (sim < ABOUT_POINT) return { text, verdict: 'unchecked' };
    if (sentenceScores[i].conflicts >= CONFLICTS && sentenceScores[i].entails < 0.3) return { text, verdict: 'conflict', against: targets[at] };
    return { text, verdict: sim >= COVERS_POINT || sentenceScores[i].entails >= 0.6 ? 'supported' : 'unchecked' };
  });

  const value: Record<PointVerdict, number> = { covered: 1, partial: 0.5, conflict: 0, missed: 0 };
  const score = Math.round(points.reduce((t, p) => t + value[p.verdict], 0) / Math.max(1, points.length) * 100);
  const improvements = [
    ...points.filter(p => p.verdict === 'conflict').map(p => `Recheck this: you said "${p.evidence}", which seems to conflict with: ${toClaim(p.point)}.`),
    ...points.filter(p => p.verdict === 'missed').map(p => `Add this point: ${toClaim(p.point)}.`),
    ...points.filter(p => p.verdict === 'partial').map(p => `Say this more directly: ${toClaim(p.point)}.`),
  ].slice(0, 3);
  return { score, points, sentences: results, improvements };
}

/** Rubric checks require entailment, not just related wording. Scores stay hidden
 * until a held-out evaluation supports presenting a numeric grade. */
export const SHOW_COVERAGE_SCORE = false;
export async function judgeKeyPoints(answer: string, keyPoints: string[], models: JudgeModels, includeSentencePairs = false): Promise<AnswerJudgement> {
  const sentences = splitAnswer(answer);
  if (!sentences.length) return { score: 0, points: keyPoints.map(point => ({ point, verdict: 'missed', confidence: 0 })), sentences: [], improvements: [] };
  // Adjacent sentences can jointly express a point (definition followed by its
  // consequence). Keep singles too: unrelated context must not replace evidence.
  const windows = [...sentences, ...(includeSentencePairs ? sentences.slice(0, -1).map((text, i) => `${text} ${sentences[i + 1]}`) : [])];
  const vectors = await models.embed([...keyPoints, ...windows]);
  const candidates = keyPoints.map((_, i) => {
    const ranked = windows.map((text, j) => ({ text, sim: dot(vectors[i], vectors[keyPoints.length + j]), single: j < sentences.length }));
    return [true, false].flatMap(single => ranked.filter(row => row.single === single).sort((a, b) => b.sim - a.sim).slice(0, 3));
  });
  const pairs: [string, string][] = candidates.flatMap((rows, i) => rows.map((row): [string, string] => [row.text, keyPoints[i]]));
  const scores = await models.nli(pairs);
  let offset = 0;
  const points: PointResult[] = keyPoints.map((point, i) => {
    const rows = candidates[i].map(row => ({ ...row, ...scores[offset++] }));
    const about = rows.filter(row => row.sim >= ABOUT_POINT);
    // Covered: the entailment model agrees, or the sentence is a near-paraphrase of the point.
    // Covered needs the entailment model to agree (similarity alone is never enough).
    const hit = about.filter(row => row.entails >= 0.6 && row.conflicts < 0.3)
      .sort((a, b) => b.entails - a.entails)[0];
    // Partly covered: a near-paraphrase or a weaker entailment, without a contradiction.
    const near = about.filter(row => (row.sim >= STRONG_MATCH || row.entails >= 0.4) && row.conflicts < CONFLICTS).sort((a, b) => b.sim - a.sim)[0];
    // A conflict is reported only when nothing confirms the point and a sentence on it is a confident
    // contradiction. Letting a contradiction override confirmed support flagged 10-12 points on perfect
    // answers in the 40-question benchmark (all model errors), so confirmed support wins.
    const conflict = hit ? undefined : about.find(row => row.conflicts >= CONFLICTS && row.entails < 0.1 && row.sim >= COVERS_POINT);
    const verdict: PointVerdict = hit ? 'covered' : conflict ? 'conflict' : near ? 'partial' : 'missed';
    const ev = hit ?? conflict ?? near;
    return { point, verdict, confidence: Math.round(Math.max(hit?.entails ?? 0, hit ? hit.sim : 0, near ? near.sim * 0.5 : 0) * 100), ...(ev ? { evidence: ev.text } : {}) };
  });
  return { score: Math.round(100 * points.reduce((t, p) => t + (p.verdict === 'covered' ? 1 : p.verdict === 'partial' ? 0.5 : 0), 0) / keyPoints.length), points, sentences: [],
    improvements: points.filter(p => p.verdict !== 'covered').map(p => `Review: ${p.point}`) };
}

export async function judgePracticeAnswer(answer: string, question: { answer: string; keyPoints?: string[] }, models: JudgeModels): Promise<AnswerJudgement> {
  const result = question.keyPoints?.length
    ? await judgeKeyPoints(answer, question.keyPoints, models)
    : await judgeAnswer(answer, splitAnswer(question.answer).slice(0, 6), question.answer, models);
  return { ...result, relevancy: await answerRelevancy(answer, question.answer, models.embed) };
}
/** Overall answer relevancy: cosine similarity between the whole answer and the model answer (0-100). */
export async function answerRelevancy(answer: string, reference: string, embed: JudgeModels['embed']): Promise<number> {
  if (!answer.trim()) return 0;
  const [a, b] = await embed([answer, reference]);
  return Math.round(clamp(dot(a, b)) * 100);
}
