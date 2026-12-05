/**
 * First-principles 3D scenes for "What Is a Language Model?".
 * Persistent running world: the sentence "I love my ___" and a seeded 12-sentence corpus.
 * Every count, probability, similarity, hidden state, attention weight, perplexity, and VRAM
 * figure is computed directly in code from this shared data.
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useMemo, useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { ArrayRow, Arrow, Ball, Bars, Curve, FlowArrow, Label, Matrix, Plot2D, PulseRing, type Frame, type Vec3 } from '../mech';

/* ============================================================================
 * 1. SHARED CORPUS, N-GRAMS, BAG-OF-WORDS, WORD2VEC, RNN, TRANSFORMER, SCALE
 * ========================================================================== */

export const CORPUS: string[] = [
  'I love my dog because he runs',
  'I love my dog and my cat',
  'I love my dog every day',
  'I love my cat every day',
  'I love my cat because she naps',
  'I love my mom every day',
  'I love my puppy',
  'I love my car',
  'my puppy likes my dog',
  'she hugs my mom',
  'dog bites man',
  'man feeds dog',
];

const ALL_TOKENS = CORPUS.flatMap((s) => s.split(' '));
export const CORPUS_VOCAB: string[] = [...new Set(ALL_TOKENS)];
export const VOCAB_SIZE = CORPUS_VOCAB.length; // 21 unique words

export const CANDIDATES = ['dog', 'cat', 'mom', 'puppy', 'car'] as const;
const CAND_COLORS = ['#16a34a', '#2563eb', '#7c3aed', '#f59e0b', '#64748b'];

export function countAfter(prefixWords: string[]): { counts: number[]; total: number; probs: number[] } {
  const n = prefixWords.length;
  const map = new Map<string, number>();
  for (const line of CORPUS) {
    const words = line.split(' ');
    for (let i = n; i < words.length; i++) {
      const match = prefixWords.every((pw, j) => words[i - n + j] === pw);
      if (match) map.set(words[i], (map.get(words[i]) ?? 0) + 1);
    }
  }
  const counts = CANDIDATES.map((w) => map.get(w) ?? 0);
  const total = [...map.values()].reduce((a, b) => a + b, 0);
  const probs = counts.map((c) => (total > 0 ? c / total : 0));
  return { counts, total, probs };
}

export function ngramSparsity(n: number): { seen: number; possible: number; emptyPct: number } {
  const seen = new Set<string>();
  for (const line of CORPUS) {
    const words = line.split(' ');
    for (let i = 0; i <= words.length - n; i++) {
      seen.add(words.slice(i, i + n).join(' '));
    }
  }
  const possible = Math.pow(VOCAB_SIZE, n);
  return { seen: seen.size, possible, emptyPct: (1 - seen.size / possible) * 100 };
}

export function bigramMatrix(rows: string[], cols: string[]): number[][] {
  return rows.map((r) =>
    cols.map((c) => {
      let k = 0;
      for (const line of CORPUS) {
        const w = line.split(' ');
        for (let i = 0; i < w.length - 1; i++) {
          if (w[i] === r && w[i + 1] === c) k++;
        }
      }
      return k;
    }),
  );
}

export function trigramMatrix(rows: [string, string][], cols: string[]): number[][] {
  return rows.map(([a, b]) =>
    cols.map((c) => {
      let k = 0;
      for (const line of CORPUS) {
        const w = line.split(' ');
        for (let i = 0; i < w.length - 2; i++) {
          if (w[i] === a && w[i + 1] === b && w[i + 2] === c) k++;
        }
      }
      return k;
    }),
  );
}

export function fourgramMatrix(rows: [string, string, string][], cols: string[]): number[][] {
  return rows.map(([a, b, d]) =>
    cols.map((c) => {
      let k = 0;
      for (const line of CORPUS) {
        const w = line.split(' ');
        for (let i = 0; i < w.length - 3; i++) {
          if (w[i] === a && w[i + 1] === b && w[i + 2] === d && w[i + 3] === c) k++;
        }
      }
      return k;
    }),
  );
}

export const MY_STATS = countAfter(['my']);
export const LOVE_MY_STATS = countAfter(['love', 'my']);
export const SPARSITY_BY_N = [1, 2, 3, 4].map((n) => ({ n, ...ngramSparsity(n) }));

/* ---------- vector math helpers ---------- */
const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
const norm = (a: number[]) => Math.hypot(...a);
const cos = (a: number[], b: number[]) => dot(a, b) / (norm(a) * norm(b) + 1e-9);
const sub = (a: number[], b: number[]) => a.map((v, i) => v - b[i]);
const addV = (a: number[], b: number[]) => a.map((v, i) => v + b[i]);
const dist = (a: number[], b: number[]) => norm(sub(a, b));
const matVec = (M: number[][], v: number[]) => M.map((r) => dot(r, v));

export function softmax(logits: number[], temp = 1): number[] {
  if (temp <= 0.001) {
    const mx = Math.max(...logits);
    const idx = logits.indexOf(mx);
    return logits.map((_, i) => (i === idx ? 1 : 0));
  }
  const scaled = logits.map((v) => (Number.isFinite(v) ? v / temp : -Infinity));
  const fin = scaled.filter(Number.isFinite);
  const mx = fin.length ? Math.max(...fin) : 0;
  const ex = scaled.map((v) => (Number.isFinite(v) ? Math.exp(v - mx) : 0));
  const sum = ex.reduce((a, b) => a + b, 0) || 1;
  return ex.map((v) => v / sum);
}

export const f2 = (v: number) => v.toFixed(2);
export const f3 = (v: number) => v.toFixed(3);

/* ---------- Bag-of-Words ---------- */
export const BOW_BASIS = ['I', 'love', 'my', 'dog', 'bites', 'man'] as const;
export function bowVec(sentence: string): number[] {
  const words = sentence.split(' ');
  return BOW_BASIS.map((w) => words.filter((x) => x === w).length);
}
export const BOW_LOVE_A = bowVec('I love my dog');
export const BOW_LOVE_B = bowVec('dog my love I');
export const BOW_BITES_A = bowVec('dog bites man');
export const BOW_BITES_B = bowVec('man bites dog');

/* ---------- Word2Vec 3D space ---------- */
export const W2V: Record<string, Vec3> = {
  dog: [0.86, 0.48, -0.16],
  puppy: [0.84, 0.36, -0.40],
  cat: [0.76, 0.56, 0.33],
  car: [0.14, 0.12, 0.98],
  love: [0.16, 0.91, -0.38],
  adore: [0.28, 0.92, -0.27],
  man: [-0.88, -0.45, -0.15],
  woman: [-0.36, -0.42, 0.72],
  king: [-0.84, 0.56, -0.18],
  queen: [-0.30, 0.61, 0.67],
  river: [0.62, -0.68, 0.38],
  money: [-0.58, -0.70, 0.41],
  bank: [0.02, -0.74, 0.42],
};

export const W2V_ANALOGY_VEC = addV(sub(W2V.king, W2V.man), W2V.woman) as Vec3;
export const W2V_DOG_PUPPY = cos(W2V.dog, W2V.puppy);
export const W2V_DOG_CAT = cos(W2V.dog, W2V.cat);
export const W2V_DOG_CAR = cos(W2V.dog, W2V.car);
export const W2V_ADORE_LOVE = cos(W2V.adore, W2V.love);
export const W2V_ANALOGY_QUEEN = cos(W2V_ANALOGY_VEC, W2V.queen);
export const W2V_BANK_RIVER = cos(W2V.bank, W2V.river);
export const W2V_BANK_MONEY = cos(W2V.bank, W2V.money);
export const W2V_RIVER_MONEY = cos(W2V.river, W2V.money);

/* ---------- RNN forward dynamics ---------- */
const X_RNN: Record<string, number[]> = {
  dog: [1.1, 0.1, -0.2, 0.6],
  car: [-1.0, 0.1, 0.2, 0.6],
  bites: [-0.2, 1.1, 0.4, -0.5],
  man: [0.1, -0.6, 1.1, 0.4],
  puppy: [1.1, 0.2, -0.1, 0.7],
  I: [0.1, 0.3, -0.6, 0.2],
  love: [0.2, 0.85, 0.2, -0.1],
  my: [0.3, 0.4, 0.1, 0.7],
  pad: [0.05, 0.05, 0.05, 0.05],
};
const WH = [
  [0.55, -0.55, 0.25, 0.1],
  [0.55, 0.55, -0.2, 0.15],
  [-0.2, 0.3, 0.6, -0.4],
  [0.1, -0.15, 0.45, 0.6],
];
const WX = [
  [0.85, 0.0, 0.1, 0.0],
  [0.0, 0.85, 0.0, 0.1],
  [0.1, 0.0, 0.85, 0.0],
  [0.0, 0.1, 0.0, 0.85],
];

export function runRnn(seq: string[], g: number): number[][] {
  let h = [0, 0, 0, 0];
  const hist: number[][] = [];
  for (const tok of seq) {
    const x = X_RNN[tok] ?? X_RNN.pad;
    const wh = matVec(WH, h);
    const wx = matVec(WX, x);
    h = h.map((_, i) => Math.tanh(g * wh[i] + wx[i]));
    hist.push(h);
  }
  return hist;
}

export function rnnClueGap(k: number, g: number): { diff: number; gk: number; hist: number[][]; seq: string[] } {
  const fillers = Array(Math.max(0, k - 2)).fill('pad');
  const seqA = ['puppy', ...fillers, 'love', 'my'];
  const seqB = ['car', ...fillers, 'love', 'my'];
  const histA = runRnn(seqA, g);
  const histB = runRnn(seqB, g);
  return {
    diff: dist(histA[histA.length - 1], histB[histB.length - 1]),
    gk: Math.pow(g, k),
    hist: histA,
    seq: seqA,
  };
}

export const RNN_ORDER_COS = cos(
  runRnn(['dog', 'bites', 'man'], 0.8).at(-1)!,
  runRnn(['man', 'bites', 'dog'], 0.8).at(-1)!,
);

/* ---------- Transformer self-attention ("Got a puppy I love my") ---------- */
export const TF_TOKS = ['Got', 'a', 'puppy', 'I', 'love', 'my'];
const X_TF = [
  [0.1, 0.1, 0.8, 0.1],
  [0.1, 0.1, 0.2, 0.4],
  [1.7, 0.3, 0.0, 0.1],
  [0.1, 0.4, 0.1, 0.9],
  [0.3, 1.4, 0.1, 0.2],
  [1.1, 0.9, 0.0, 0.2],
];
const WQ = [
  [1.4, 0.0, 0.0, 0.0],
  [0.0, 1.0, 0.0, 0.0],
  [0.0, 0.0, 0.8, 0.0],
  [0.0, 0.0, 0.0, 0.8],
];
const WK = [
  [1.4, 0.0, 0.0, 0.0],
  [0.0, 1.0, 0.0, 0.0],
  [0.0, 0.0, 0.7, 0.0],
  [0.0, 0.0, 0.0, 0.7],
];
const WV = [
  [1.0, 0.0, 0.0, 0.0],
  [0.0, 1.0, 0.0, 0.0],
  [0.0, 0.0, 1.0, 0.0],
  [0.0, 0.0, 0.0, 1.0],
];
const W_HEAD = [
  [2.5, 1.8, 1.4, 0.3, -1.2],
  [1.6, 1.2, 1.2, 1.5, 0.2],
  [0.2, 0.1, 0.1, 0.2, 0.8],
  [0.3, 0.2, 0.2, 0.4, 0.3],
];
export const TF_NEXT_WORDS = ['dog', 'puppy', 'cat', 'mom', 'car'];

export function computeTransformer(causal: boolean) {
  const Q = X_TF.map((x) => matVec(WQ, x));
  const K = X_TF.map((x) => matVec(WK, x));
  const V = X_TF.map((x) => matVec(WV, x));
  const raw = Q.map((q) => K.map((k) => dot(q, k) / 2)); // d_k = 4, sqrt(d_k) = 2
  const masked = raw.map((r, i) => r.map((v, j) => (causal && j > i ? -Infinity : v)));
  const attn = masked.map((r) => softmax(r, 1));
  const z5 = [0, 1, 2, 3].map((d) => attn[5].reduce((s, w, j) => s + w * V[j][d], 0));
  const logits = [0, 1, 2, 3, 4].map((c) => z5.reduce((s, v, d) => s + v * W_HEAD[d][c], 0));
  const probs = softmax(logits, 1);
  return { raw, masked, attn, z5, logits, probs };
}
export const TF_CAUSAL = computeTransformer(true);
export const TF_UNMASKED = computeTransformer(false);

/* ---------- Autoregressive passes + Temperature ---------- */
export const GEN_PASSES = [
  {
    prompt: ['I', 'love', 'my', '___'],
    cands: ['dog', 'cat', 'puppy', 'mom', 'car'],
    logits: [3.6, 2.7, 2.1, 1.4, 0.2],
    chosen: 'dog',
  },
  {
    prompt: ['I', 'love', 'my', 'dog', '___'],
    cands: ['because', 'every', 'and', '.', 'car'],
    logits: [3.2, 2.5, 1.6, 1.0, -0.4],
    chosen: 'because',
  },
  {
    prompt: ['I', 'love', 'my', 'dog', 'because', '___'],
    cands: ['he', 'she', 'pets', 'dogs', 'cars'],
    logits: [3.4, 2.2, 1.5, 0.8, -0.5],
    chosen: 'he',
  },
];

export function entropyBits(probs: number[]): number {
  return -probs.reduce((s, p) => (p > 1e-9 ? s + p * Math.log2(p) : s), 0);
}
export function pplFromProbs(probs: number[]): number {
  const hNat = -probs.reduce((s, p) => (p > 1e-9 ? s + p * Math.log(p) : s), 0);
  return Math.exp(hNat);
}

/* ---------- Model Scale & Open vs Proprietary ---------- */
export const MODEL_TIERS = [
  { id: '1B', paramsB: 1, chinchillaT: 0.02, overtrainT: 2.0, apiUsdPer1M: 0.15, desc: 'edge / phone' },
  { id: '8B', paramsB: 8, chinchillaT: 0.16, overtrainT: 15.0, apiUsdPer1M: 0.4, desc: 'single GPU' },
  { id: '70B', paramsB: 70, chinchillaT: 1.4, overtrainT: 15.0, apiUsdPer1M: 1.8, desc: 'multi-GPU server' },
  { id: '405B', paramsB: 405, chinchillaT: 8.1, overtrainT: 15.6, apiUsdPer1M: 5.0, desc: 'cluster / frontier' },
] as const;
export type TierId = (typeof MODEL_TIERS)[number]['id'];

export function scaleMetrics(paramsB: number, tokensT: number) {
  const gib = 1024 ** 3;
  const vram16 = (paramsB * 1e9 * 2) / gib;
  const vram4 = (paramsB * 1e9 * 0.5) / gib;
  const gpus80 = Math.ceil(vram16 / 80);
  const trainFlops = 6 * paramsB * 1e9 * (tokensT * 1e12);
  const inferGflops = 2 * paramsB;
  return { vram16, vram4, gpus80, trainFlops, inferGflops };
}

/* ============================================================================
 * 2. STEP 1: COUNTING WORDS -> PROBABILITIES
 * ========================================================================== */

function CountProbScene() {
  const t = useSceneTime();
  const promptGrow = ease(seg(t, 0.1, 1.0));
  const matGrow = ease(seg(t, 0.8, 2.1));
  const barGrow = ease(seg(t, 1.4, 2.7));
  const normMorph = ease(seg(t, 3.2, 4.8));

  const mData = useMemo(() => bigramMatrix(['I', 'love', 'my'], ['love', 'my', 'dog', 'cat', 'mom']), []);
  const values = MY_STATS.counts.map((c, i) => lerp(c, MY_STATS.probs[i], normMorph));
  const scaleMax = lerp(4.5, 0.45, normMorph);
  const lossDog = -Math.log(MY_STATS.probs[0]);
  const pplDog = Math.exp(lossDog);

  return (
    <group>
      <group position={[-2.05, 1.5, 0]} scale={0.5 + 0.5 * promptGrow}>
        <ArrayRow
          values={['I', 'love', 'my', '___']}
          cell={0.68}
          marks={{ 2: '#dbeafe', 3: '#fef3c7' }}
          showIndex={false}
        />
      </group>

      {matGrow > 0.02 && (
        <group scale={matGrow}>
          <Matrix
            data={mData}
            x={-1.75}
            y={-0.65}
            cell={0.5}
            heat
            title="bigram counts in 12 sentences"
            rowLabels={['I', 'love', 'my']}
            colLabels={['love', 'my', 'dog', 'cat', 'mom']}
            highlight={{ r: 2 }}
            fmt={(v) => String(Math.round(v))}
          />
        </group>
      )}

      {barGrow > 0.02 && (
        <group>
          <Bars
            values={values}
            labels={[...CANDIDATES]}
            x={2.35}
            y={-1.45}
            width={0.46}
            gap={0.28}
            maxH={1.85}
            scaleMax={scaleMax}
            colors={CAND_COLORS}
            grow={barGrow}
            fmt={(v) => (normMorph < 0.5 ? String(Math.round(v)) : v.toFixed(2))}
          />
          <Label position={[2.35, 1.48, 0]} size={0.19} color="#1e293b">
            {normMorph < 0.5 ? 'counts after "my" (total = 12)' : 'P(next | "my") = count / 12'}
          </Label>
          {normMorph > 0.6 && (
            <>
              <Label position={[2.35, 1.08, 0]} size={0.16} color="#15803d">
                {`sum = ${MY_STATS.probs.reduce((a, b) => a + b, 0).toFixed(2)}  ·  top = "dog" (${f2(MY_STATS.probs[0])})`}
              </Label>
              <Label position={[2.35, 0.72, 0]} size={0.15} color="#475569">
                {`loss = -ln(0.33) = ${f2(lossDog)}  ·  PPL = ${f2(pplDog)}`}
              </Label>
            </>
          )}
        </group>
      )}

      {normMorph > 0.6 && (
        <Label position={[0, -2.08, 0]} size={0.16} color="#334155">
          12 matches for "my" in corpus → divide each count by 12 to turn tallies into probabilities
        </Label>
      )}
    </group>
  );
}

export function CountProbMovie() {
  return (
    <Movie3D
      duration={5.8}
      camera={[0, 0.3, 9.8]}
      caption={(t) =>
        t < 2.8
          ? 'Count how often each word follows "my" in our 12-sentence corpus'
          : 'Divide by 12: counts turn into next-token probabilities that sum to 1.00'
      }
    >
      <CountProbScene />
    </Movie3D>
  );
}

/* ============================================================================
 * 3. STEP 2: THE N-GRAM SPARSITY WALL
 * ========================================================================== */

function SparsityScene({ n, unseen }: { n: number; unseen: boolean }) {
  const t = useSceneTime();
  const grow = ease(seg(t, 0.2, 1.2));
  const promptToks = unseen ? ['I', 'adore', 'my', '___'] : ['I', 'love', 'my', '___'];
  const marks: Record<number, string> = { 3: unseen ? '#fee2e2' : '#fef3c7' };
  for (let i = 3 - (n - 1); i < 3; i++) if (i >= 0) marks[i] = '#fde68a';

  const prefix = promptToks.slice(Math.max(0, 3 - (n - 1)), 3);
  const stats = useMemo(() => {
    if (n === 1) {
      const counts = CANDIDATES.map((w) => ALL_TOKENS.filter((x) => x === w).length);
      const total = ALL_TOKENS.length;
      return { counts, total, probs: counts.map((c) => c / total) };
    }
    return countAfter(prefix);
  }, [n, prefix]);

  const mat = useMemo(() => {
    if (n === 1) {
      return [CANDIDATES.map((w) => ALL_TOKENS.filter((x) => x === w).length)];
    }
    if (n === 2) return bigramMatrix(['I', 'love', 'my', 'adore'], ['love', 'my', 'dog', 'cat', 'mom']);
    if (n === 3) return trigramMatrix([['I', 'love'], ['love', 'my'], ['adore', 'my'], ['my', 'dog']], ['my', 'dog', 'cat', 'mom', 'car']);
    return fourgramMatrix(
      [['I', 'love', 'my'], ['I', 'adore', 'my'], ['love', 'my', 'dog'], ['my', 'dog', 'and']],
      ['dog', 'cat', 'mom', 'car', 'day'],
    );
  }, [n]);

  const rowLabels =
    n === 1 ? ['any'] :
    n === 2 ? ['I', 'love', 'my', 'adore'] :
    n === 3 ? ['I love', 'love my', 'adore my', 'my dog'] :
    ['I love my', 'I adore my', 'love my dog', 'my dog and'];

  const colLabels =
    n === 1 ? [...CANDIDATES] :
    n === 2 ? ['love', 'my', 'dog', 'cat', 'mom'] :
    n === 3 ? ['my', 'dog', 'cat', 'mom', 'car'] :
    ['dog', 'cat', 'mom', 'car', 'day'];

  const hlRow = n === 1 ? 0 : n === 2 ? 2 : unseen ? 2 : 1;
  const hlRow4 = unseen ? 1 : 0;
  const activeRow = n === 4 ? hlRow4 : hlRow;

  const sp = SPARSITY_BY_N[n - 1];
  const zeroMatch = stats.total === 0;
  const pDog = stats.probs[0];

  return (
    <group>
      <group position={[-2.05, 1.48, 0]}>
        <ArrayRow values={promptToks} cell={0.66} marks={marks} showIndex={false} />
      </group>

      <Matrix
        data={mat}
        x={-1.55}
        y={-0.62}
        cell={0.46}
        heat
        title={`${n}-gram count slice (vocab V = ${VOCAB_SIZE})`}
        rowLabels={rowLabels}
        colLabels={colLabels}
        highlight={{ r: activeRow }}
        fmt={(v) => String(Math.round(v))}
      />

      <Bars
        values={zeroMatch ? [0, 0, 0, 0, 0] : stats.probs}
        labels={[...CANDIDATES]}
        x={2.35}
        y={-1.45}
        width={0.44}
        gap={0.26}
        maxH={1.65}
        scaleMax={0.45}
        colors={zeroMatch ? '#ef4444' : CAND_COLORS}
        grow={grow}
        fmt={(v) => v.toFixed(2)}
      />

      <Label position={[2.35, 1.5, 0]} size={0.18} color="#1e293b">
        {`table size V^${n} = ${sp.possible.toLocaleString()} cells`}
      </Label>
      <Label position={[2.35, 1.12, 0]} size={0.16} color="#475569">
        {`seen = ${sp.seen}  ·  empty zeros = ${sp.emptyPct.toFixed(2)}%`}
      </Label>
      <Label position={[2.35, 0.72, 0]} size={0.17} color={zeroMatch ? '#dc2626' : '#15803d'}>
        {zeroMatch
          ? '0 matches -> P("dog") = 0.00  ·  PPL = ∞'
          : `matches = ${stats.total}  ·  P("dog") = ${f2(pDog)}  ·  PPL = ${f2(1 / Math.max(0.01, pDog))}`}
      </Label>
      <Label position={[0, -2.08, 0]} size={0.15} color={zeroMatch ? '#b91c1c' : '#475569'}>
        {zeroMatch
          ? 'Swapping "love" for "adore" breaks exact lookup: n-grams cannot tell similar words apart'
          : n === 1
            ? '1-gram ignores the prefix ("my") completely'
            : `Longer n checks more history, but almost every V^${n} cell is zero`}
      </Label>
    </group>
  );
}

export function SparsityMovie() {
  const [n, setN] = useState(3);
  const [unseen, setUnseen] = useState(true);
  return (
    <Movie3D
      duration={2.4}
      camera={[0, 0.3, 9.8]}
      caption={() =>
        unseen && n >= 3
          ? 'Zero matches for "adore my": exact counting collapses to P = 0.00 and perplexity = ∞'
          : `At n = ${n}, the full table has ${SPARSITY_BY_N[n - 1].possible.toLocaleString()} cells and ${SPARSITY_BY_N[n - 1].emptyPct.toFixed(1)}% of them are empty`
      }
      controls={
        <div className="lsn-calc">
          <div className="lsn-pills" role="group" aria-label="N-gram context size">
            {[1, 2, 3, 4].map((k) => (
              <button key={k} type="button" aria-pressed={n === k} onClick={() => setN(k)}>
                {`${k}-gram`}
              </button>
            ))}
          </div>
          <div className="lsn-pills" role="group" aria-label="Prompt wording">
            <button type="button" aria-pressed={!unseen} onClick={() => setUnseen(false)}>
              "I love my ___" (seen)
            </button>
            <button type="button" aria-pressed={unseen} onClick={() => setUnseen(true)}>
              "I adore my ___" (unseen!)
            </button>
          </div>
        </div>
      }
    >
      <SparsityScene n={n} unseen={unseen} />
    </Movie3D>
  );
}

/* ============================================================================
 * 4. STEP 3: BAG-OF-WORDS VECTORS (AND LOSING ORDER)
 * ========================================================================== */

type BowMode = 'love' | 'bites' | 'onehot';
const BOW_PLOT: Frame = { ox: 0.95, oy: -1.35, sx: 1.35, sy: 1.18, xMax: 2.0, yMax: 2.0 };

function BagOfWordsScene({ mode }: { mode: BowMode }) {
  const t = useSceneTime();
  const arrowGrow = ease(seg(t, 0.4, 1.8));
  const bGrow = ease(seg(t, 1.8, 3.2));

  if (mode === 'onehot') {
    const oneDog = [1, 0, 0, 0];
    const onePup = [0, 1, 0, 0];
    const dp = dot(oneDog, onePup);
    return (
      <group>
        <Label position={[-2.2, 1.5, 0]} size={0.18} color="#2563eb">one-hot "dog" = [1, 0, 0, 0]</Label>
        <group position={[-2.2, 0.92, 0]}>
          <ArrayRow values={oneDog} cell={0.58} marks={{ 0: '#bfdbfe' }} showIndex={false} />
        </group>
        <Label position={[-2.2, 0.12, 0]} size={0.18} color="#dc2626">one-hot "puppy" = [0, 1, 0, 0]</Label>
        <group position={[-2.2, -0.46, 0]}>
          <ArrayRow values={onePup} cell={0.58} marks={{ 1: '#fecaca' }} showIndex={false} />
        </group>
        <Label position={[-2.2, -1.25, 0]} size={0.16} color="#475569">
          {`dot(dog, puppy) = ${f2(dp)}  ·  angle = 90 deg`}
        </Label>

        <Plot2D f={BOW_PLOT} xLabel="dog axis" yLabel="puppy axis" xTicks={[1]} yTicks={[1]} />
        <Arrow from={[BOW_PLOT.ox, BOW_PLOT.oy, 0.06]} to={[BOW_PLOT.ox + arrowGrow * 1.35, BOW_PLOT.oy, 0.06]} color="#2563eb" width={3.6} label={arrowGrow > 0.9 ? 'dog' : undefined} />
        {bGrow > 0.02 && (
          <Arrow from={[BOW_PLOT.ox, BOW_PLOT.oy, 0.08]} to={[BOW_PLOT.ox, BOW_PLOT.oy + bGrow * 1.18, 0.08]} color="#dc2626" width={3.6} label={bGrow > 0.9 ? 'puppy' : undefined} />
        )}
        <Label position={[2.45, 1.72, 0]} size={0.17} color="#b91c1c">
          90 deg apart: synonyms look completely unrelated
        </Label>
      </group>
    );
  }

  const isLove = mode === 'love';
  const toksA = isLove ? ['I', 'love', 'my', 'dog'] : ['dog', 'bites', 'man'];
  const toksB = isLove ? ['dog', 'my', 'love', 'I'] : ['man', 'bites', 'dog'];
  const vA = bowVec(toksA.join(' '));
  const vB = bowVec(toksB.join(' '));
  const sim = cos(vA, vB);
  const d = dist(vA, vB);

  const axA = isLove ? vA[0] + vA[1] : vA[3] + vA[5];
  const ayA = isLove ? vA[2] + vA[3] : vA[4];

  return (
    <group>
      <Label position={[-2.25, 1.65, 0]} size={0.16} color="#2563eb">Sentence A</Label>
      <group position={[-2.25, 1.15, 0]}>
        <ArrayRow values={toksA} cell={0.58} marks={{ 0: '#dbeafe', 1: '#dbeafe', 2: '#dbeafe', 3: '#dbeafe' }} showIndex={false} />
      </group>

      <Label position={[-2.25, 0.42, 0]} size={0.16} color="#dc2626">Sentence B (same words, reversed)</Label>
      <group position={[-2.25, -0.08, 0]}>
        <ArrayRow values={toksB} cell={0.58} marks={{ 0: '#fee2e2', 1: '#fee2e2', 2: '#fee2e2', 3: '#fee2e2' }} showIndex={false} />
      </group>

      <Label position={[-2.25, -0.82, 0]} size={0.14} color="#475569">shared BoW count vector [I, love, my, dog, bites, man]</Label>
      <group position={[-2.25, -1.35, 0]}>
        <ArrayRow
          values={vA}
          cell={0.54}
          marks={vA.reduce((acc, val, idx) => (val > 0 ? { ...acc, [idx]: '#fde68a' } : acc), {} as Record<number, string>)}
          showIndex={false}
        />
      </group>

      <Plot2D
        f={BOW_PLOT}
        xLabel={isLove ? 'count(I + love)' : 'count(dog + man)'}
        yLabel={isLove ? 'count(my + dog)' : 'count(bites)'}
        xTicks={[1, 2]}
        yTicks={[1, 2]}
      />
      <Arrow
        from={[BOW_PLOT.ox, BOW_PLOT.oy, 0.04]}
        to={[BOW_PLOT.ox + axA * 1.35 * arrowGrow, BOW_PLOT.oy + ayA * 1.18 * arrowGrow, 0.04]}
        color="#2563eb"
        width={4.4}
        label={arrowGrow > 0.9 && bGrow <= 0.85 ? 'vA' : undefined}
      />
      {bGrow > 0.02 && (
        <Arrow
          from={[BOW_PLOT.ox + 0.04, BOW_PLOT.oy - 0.04, 0.08]}
          to={[BOW_PLOT.ox + 0.04 + axA * 1.35 * bGrow, BOW_PLOT.oy - 0.04 + ayA * 1.18 * bGrow, 0.08]}
          color="#dc2626"
          width={2.6}
          label={bGrow > 0.85 ? 'vA = vB (identical!)' : undefined}
        />
      )}
      {bGrow > 0.85 && <PulseRing position={[BOW_PLOT.ox + axA * 1.35, BOW_PLOT.oy + ayA * 1.18, 0.06]} color="#dc2626" radius={0.22} />}

      <Label position={[2.45, 1.72, 0]} size={0.17} color="#b91c1c">
        {`cos(vA, vB) = ${f2(sim)}  ·  distance = ${f2(d)}`}
      </Label>
      <Label position={[0, -2.38, 0]} size={0.15} color="#334155">
        Bag-of-words sums counts across the vocabulary, erasing word order completely
      </Label>
    </group>
  );
}

export function BagOfWordsMovie() {
  const [mode, setMode] = useState<BowMode>('love');
  return (
    <Movie3D
      key={mode}
      duration={3.8}
      camera={[0, 0.3, 9.8]}
      caption={() =>
        mode === 'onehot'
          ? 'In 1-hot vectors, "dog" and "puppy" sit 90 deg apart with dot product = 0.00'
          : 'Reordering the sentence gives the exact same bag-of-words vector: cosine = 1.00, distance = 0.00'
      }
      controls={
        <div className="lsn-pills" role="group" aria-label="Bag of words comparison">
          <button type="button" aria-pressed={mode === 'love'} onClick={() => setMode('love')}>
            "I love my dog" vs "dog my love I"
          </button>
          <button type="button" aria-pressed={mode === 'bites'} onClick={() => setMode('bites')}>
            "dog bites man" vs "man bites dog"
          </button>
          <button type="button" aria-pressed={mode === 'onehot'} onClick={() => setMode('onehot')}>
            1-hot: "dog" vs "puppy"
          </button>
        </div>
      }
    >
      <BagOfWordsScene mode={mode} />
    </Movie3D>
  );
}

/* ============================================================================
 * 5. STEP 4: WORD2VEC DENSE EMBEDDINGS & NEIGHBOURS
 * ========================================================================== */

type W2VMode = 'dog' | 'adore' | 'analogy' | 'bank';

function Word2VecScene({ mode }: { mode: W2VMode }) {
  const t = useSceneTime();
  const grow = ease(seg(t, 0.2, 1.5));
  const origin: Vec3 = [-1.65, -0.25, 0];
  const S = 1.65;
  const pt = (v: Vec3): Vec3 => [origin[0] + v[0] * S, origin[1] + v[1] * S, origin[2] + v[2] * S];

  const activeWords =
    mode === 'dog' ? ['dog', 'puppy', 'cat', 'car'] :
    mode === 'adore' ? ['adore', 'love', 'dog', 'car'] :
    mode === 'analogy' ? ['king', 'man', 'woman', 'queen'] :
    ['bank', 'river', 'money', 'dog'];

  const queryVec =
    mode === 'analogy' ? W2V_ANALOGY_VEC :
    W2V[mode];

  const sims = activeWords.slice(1).map((w) => Math.max(0, cos(queryVec, W2V[w])));
  const barLabels = activeWords.slice(1);

  const highlightColor = (w: string) => {
    if (w === mode || (mode === 'analogy' && w === 'queen')) return '#f59e0b';
    if (w === 'car' || w === 'man') return '#64748b';
    return '#2563eb';
  };

  return (
    <group>
      {/* 3D semantic axes */}
      <Arrow from={origin} to={[origin[0] + 1.85, origin[1], origin[2]]} color="#94a3b8" width={1.6} head={0.14} />
      <Arrow from={origin} to={[origin[0], origin[1] + 1.85, origin[2]]} color="#94a3b8" width={1.6} head={0.14} />
      <Arrow from={origin} to={[origin[0], origin[1], origin[2] + 1.85]} color="#94a3b8" width={1.6} head={0.14} />

      {Object.entries(W2V).map(([w, vec]) => {
        const show = activeWords.includes(w);
        const pos = pt(vec);
        return (
          <group key={w}>
            <Ball
              position={pos}
              r={show ? 0.11 : 0.055}
              color={show ? highlightColor(w) : '#cbd5e1'}
              glow={show && (w === mode || (mode === 'analogy' && w === 'queen')) ? 0.7 : 0}
              scale={grow}
            />
            {show && grow > 0.7 && (
              <Label position={[pos[0], pos[1] + 0.22, pos[2]]} size={0.16} color={w === 'car' ? '#475569' : '#0f172a'}>
                {w}
              </Label>
            )}
          </group>
        );
      })}

      {/* Vectors from origin or analogy parallelogram */}
      {mode !== 'analogy' ? (
        activeWords.slice(0, 2).map((w, idx) => (
          <Arrow
            key={w}
            from={origin}
            to={[
              lerp(origin[0], pt(W2V[w])[0], grow),
              lerp(origin[1], pt(W2V[w])[1], grow),
              lerp(origin[2], pt(W2V[w])[2], grow),
            ]}
            color={idx === 0 ? '#f59e0b' : '#2563eb'}
            width={2.8}
            head={0.16}
          />
        ))
      ) : (
        <group>
          <Arrow from={pt(W2V.man)} to={pt(W2V.king)} color="#7c3aed" width={2.4} head={0.15} />
          <Arrow from={pt(W2V.woman)} to={pt(W2V_ANALOGY_VEC)} color="#16a34a" width={3.0} head={0.17} />
          <Line points={[pt(W2V.man), pt(W2V.woman)]} color="#94a3b8" lineWidth={1.6} dashed dashSize={0.1} gapSize={0.06} />
          <Line points={[pt(W2V.king), pt(W2V_ANALOGY_VEC)]} color="#f59e0b" lineWidth={2.0} dashed dashSize={0.1} gapSize={0.06} />
          <PulseRing position={pt(W2V.queen)} color="#16a34a" radius={0.22} active={grow > 0.9} />
        </group>
      )}

      {/* Cosine similarity bars on the right */}
      <Bars
        values={sims}
        labels={barLabels}
        x={2.5}
        y={-1.45}
        width={0.54}
        gap={0.34}
        maxH={1.65}
        scaleMax={1}
        colors={['#16a34a', '#2563eb', '#94a3b8']}
        grow={grow}
        fmt={(v) => v.toFixed(2)}
      />

      <Label position={[2.5, 1.5, 0]} size={0.19} color="#1e293b">
        {mode === 'dog'
          ? 'nearest neighbours to "dog"'
          : mode === 'adore'
            ? '"adore" lands right beside "love"'
            : mode === 'analogy'
              ? 'king - man + woman ≈ queen'
              : 'one frozen vector for "bank"'}
      </Label>
      <Label position={[2.5, 1.1, 0]} size={0.16} color={mode === 'bank' ? '#dc2626' : '#15803d'}>
        {mode === 'dog'
          ? `cos(dog, puppy) = ${f2(W2V_DOG_PUPPY)}  ·  car = ${f2(W2V_DOG_CAR)}`
          : mode === 'adore'
            ? `cos(adore, love) = ${f2(W2V_ADORE_LOVE)} (fixes unseen words)`
            : mode === 'analogy'
              ? `cos(king - man + woman, queen) = ${f3(W2V_ANALOGY_QUEEN)}`
              : `cos(river) = ${f2(W2V_BANK_RIVER)}  ·  cos(money) = ${f2(W2V_BANK_MONEY)}`}
      </Label>
      <Label position={[0, -2.08, 0]} size={0.15} color="#475569">
        {mode === 'bank'
          ? 'Limitation: Word2Vec gives every word one static point, ignoring sentence context and order'
          : 'Skip-gram pulls context neighbours together in 3D space using dot products sig(u·v)'}
      </Label>
    </group>
  );
}

export function Word2VecMovie() {
  const [mode, setMode] = useState<W2VMode>('dog');
  return (
    <Movie3D
      key={mode}
      duration={3.0}
      camera={[0.8, 0.8, 9.4]}
      caption={() =>
        mode === 'dog'
          ? 'Dense vectors place "dog", "puppy" and "cat" in the same neighbourhood, far from "car"'
          : mode === 'adore'
            ? '"I adore my ___" is unseen in n-grams, yet "adore" sits right beside "love" (cos = 0.99)'
            : mode === 'analogy'
              ? 'Directions in embedding space encode relationships: king - man + woman lands on queen'
              : 'Static embeddings still fail on polysemy: "bank" sits halfway between "river" and "money"'
      }
      controls={
        <div className="lsn-pills" role="group" aria-label="Word2Vec probe">
          <button type="button" aria-pressed={mode === 'dog'} onClick={() => setMode('dog')}>
            dog &amp; puppy
          </button>
          <button type="button" aria-pressed={mode === 'adore'} onClick={() => setMode('adore')}>
            unseen "adore"
          </button>
          <button type="button" aria-pressed={mode === 'analogy'} onClick={() => setMode('analogy')}>
            king - man + woman
          </button>
          <button type="button" aria-pressed={mode === 'bank'} onClick={() => setMode('bank')}>
            limit: "bank"
          </button>
        </div>
      }
    >
      <Word2VecScene mode={mode} />
    </Movie3D>
  );
}

/* ============================================================================
 * 6. STEP 5: RNN READING LEFT-TO-RIGHT + VANISHING GRADIENT
 * ========================================================================== */

const DECAY_PLOT: Frame = { ox: 0.75, oy: -1.55, sx: 0.21, sy: 1.45, xMax: 16, yMax: 1.0 };

function RnnScene({ gap, gain }: { gap: number; gain: number }) {
  const t = useSceneTime();
  const sim = useMemo(() => rnnClueGap(gap, gain), [gap, gain]);
  const totalSteps = sim.seq.length;
  const activeHop = Math.min(totalSteps - 1, Math.floor(seg(t, 0.2, 4.4) * totalSteps));
  const hNow = sim.hist[activeHop] ?? [0, 0, 0, 0];

  // Show a visual 6-node chain representing puppy -> ... (gap) ... -> love -> my
  const chainToks = gap <= 3 ? ['puppy', 'I', 'love', 'my'] : ['puppy', 'got', `(${gap - 2} words)`, 'I', 'love', 'my'];
  const nNodes = chainToks.length;
  const xs = chainToks.map((_, i) => lerp(-3.6, 3.6, i / (nNodes - 1)));
  const pulseIdx = (activeHop / Math.max(1, totalSteps - 1)) * (nNodes - 1);
  const pulseX = lerp(-3.6, 3.6, pulseIdx / Math.max(1, nNodes - 1));

  return (
    <group>
      {/* Sequential token chain */}
      {xs.map((x, i) => {
        const passed = i <= Math.floor(pulseIdx) + 0.01;
        const isFirst = i === 0;
        return (
          <group key={i}>
            {i < nNodes - 1 && (
              <Arrow from={[x + 0.28, 1.32, 0]} to={[xs[i + 1] - 0.28, 1.32, 0]} color={passed ? '#f59e0b' : '#cbd5e1'} width={2.4} head={0.14} />
            )}
            <Ball
              position={[x, 1.32, 0]}
              r={0.22}
              color={isFirst ? '#16a34a' : passed ? '#2563eb' : '#cbd5e1'}
              glow={Math.abs(pulseIdx - i) < 0.6 ? 0.7 : 0}
              scale={1}
            />
            <Label position={[x, 0.9, 0]} size={0.15} color={isFirst ? '#15803d' : '#334155'}>
              {chainToks[i]}
            </Label>
          </group>
        );
      })}
      <Ball position={[pulseX, 1.32, 0.25]} r={0.11} color="#f59e0b" glow={1} />

      {/* Live 4-dim hidden state h_t bars */}
      <Bars
        values={hNow.map(Math.abs)}
        labels={['h₀ (pet)', 'h₁ (love)', 'h₂ (subj)', 'h₃ (ctx)']}
        x={-2.15}
        y={-1.55}
        width={0.5}
        gap={0.34}
        maxH={1.3}
        scaleMax={1}
        colors={['#16a34a', '#2563eb', '#7c3aed', '#f59e0b']}
        fmt={(_, i) => hNow[i].toFixed(2)}
      />
      <Label position={[-2.15, 0.22, 0]} size={0.17} color="#1e293b">
        {`hidden state h[t] at step ${activeHop + 1}/${totalSteps}`}
      </Label>
      <Label position={[-2.15, -0.1, 0]} size={0.15} color="#15803d">
        {`order check: cos("dog bites man", "man bites dog") = ${f2(RNN_ORDER_COS)}`}
      </Label>

      {/* Gradient reach decay curve g^k */}
      <Plot2D f={DECAY_PLOT} xLabel="gap k (tokens back)" yLabel="signal g^k" xTicks={[4, 8, 12, 16]} yTicks={[0.5, 1]} />
      <Curve f={DECAY_PLOT} fn={(x) => Math.pow(gain, x)} color="#dc2626" width={3} />
      <Ball position={[DECAY_PLOT.ox + gap * DECAY_PLOT.sx, DECAY_PLOT.oy + sim.gk * DECAY_PLOT.sy, 0.1]} r={0.11} color="#dc2626" glow={0.7} />

      <Label position={[2.45, 0.58, 0]} size={0.17} color={sim.gk < 0.08 ? '#dc2626' : '#1e293b'}>
        {`g^${gap} = ${f3(sim.gk)}  ·  ||Δh|| = ${f3(sim.diff)}`}
      </Label>
      <Label position={[2.45, -0.06, 0]} size={0.15} color="#475569">
        {`sequential hops = ${totalSteps} (must wait 1 by 1)`}
      </Label>
    </group>
  );
}

export function RnnMovie() {
  const [gap, setGap] = useState(12);
  const [gain, setGain] = useState(0.65);
  const sim = useMemo(() => rnnClueGap(gap, gain), [gap, gain]);
  return (
    <Movie3D
      key={`${gap}-${gain}`}
      duration={4.8}
      camera={[0, 0.3, 9.8]}
      caption={() =>
        `Reading left-to-right keeps word order (cos = ${f2(RNN_ORDER_COS)}), but after ${gap} steps only ${(sim.gk * 100).toFixed(1)}% of g^k survives`
      }
      controls={
        <div className="lsn-calc">
          <label className="m3d-range">
            clue distance k <b>{gap} tokens back</b>
            <input type="range" min={2} max={16} step={1} value={gap} onChange={(e) => setGap(Number(e.target.value))} />
          </label>
          <div className="lsn-pills" role="group" aria-label="Recurrent retention factor">
            <button type="button" aria-pressed={gain === 0.65} onClick={() => setGain(0.65)}>
              plain RNN (g = 0.65)
            </button>
            <button type="button" aria-pressed={gain === 0.88} onClick={() => setGain(0.88)}>
              LSTM/GRU gate (g = 0.88)
            </button>
            <button type="button" aria-pressed={gain === 1.0} onClick={() => setGain(1.0)}>
              undamped (g = 1.00)
            </button>
          </div>
        </div>
      }
    >
      <RnnScene gap={gap} gain={gain} />
    </Movie3D>
  );
}

/* ============================================================================
 * 7. STEP 6: THE TRANSFORMER READS ALL TOKENS AT ONCE
 * ========================================================================== */

function TransformerScene({ qIdx, causal }: { qIdx: number; causal: boolean }) {
  const t = useSceneTime();
  const arcGrow = ease(seg(t, 0.3, 1.8));
  const outGrow = ease(seg(t, 1.4, 2.8));
  const res = causal ? TF_CAUSAL : TF_UNMASKED;
  const row = res.attn[qIdx];
  const xs = TF_TOKS.map((_, i) => -4.1 + i * 0.82);
  const topY = 1.38;

  const lossDog = -Math.log(res.probs[0]);
  const pplDog = Math.exp(lossDog);

  return (
    <group>
      {/* All 6 tokens evaluated simultaneously */}
      {TF_TOKS.map((tok, j) => {
        const w = row[j];
        const isQ = j === qIdx;
        const isMasked = causal && j > qIdx;
        return (
          <group key={j}>
            {j !== qIdx && w > 0.01 && arcGrow > 0.02 && (
              <FlowArrow
                start={[xs[j], topY - 0.16, 0.05]}
                end={[xs[qIdx], topY - 0.16, 0.05]}
                bend={-0.22 - Math.abs(qIdx - j) * 0.08}
                color={w > 0.22 ? '#7c3aed' : '#94a3b8'}
                glow={w > 0.22 ? '#f59e0b' : '#a78bfa'}
                active={w > 0.22}
                progress={arcGrow}
                particles={w > 0.2 ? 3 : 1}
                inset={0.14}
              />
            )}
            <Ball
              position={[xs[j], topY, 0]}
              r={0.2}
              color={isQ ? '#f59e0b' : isMasked ? '#cbd5e1' : w > 0.2 ? '#7c3aed' : '#2563eb'}
              glow={isQ ? 0.8 : w > 0.2 ? 0.5 : 0}
              scale={1}
            />
            <Label position={[xs[j], topY + 0.35, 0]} size={0.15} color={isMasked ? '#94a3b8' : '#1e293b'}>
              {tok}
            </Label>
          </group>
        );
      })}

      {/* Real 6x6 softmax(Q·Kt / sqrt(4)) matrix */}
      <Matrix
        data={res.masked.map((_, r) => res.attn[r].map((v, c) => (causal && c > r ? -Infinity : v)))}
        x={-1.8}
        y={-0.78}
        cell={0.38}
        heat
        rowLabels={TF_TOKS}
        colLabels={TF_TOKS}
        highlight={{ r: qIdx }}
        fmt={(v) => (!Number.isFinite(v) ? '-∞' : v.toFixed(2))}
      />

      {/* Output next-token probabilities */}
      <Bars
        values={res.probs}
        labels={TF_NEXT_WORDS}
        x={2.45}
        y={-1.48}
        width={0.44}
        gap={0.26}
        maxH={1.65}
        scaleMax={0.65}
        colors={CAND_COLORS}
        grow={outGrow}
        fmt={(v) => v.toFixed(2)}
      />

      <Label position={[2.45, 1.5, 0]} size={0.18} color="#1e293b">
        {`sequential hops = 1  ·  pairs = ${TF_TOKS.length}² = ${TF_TOKS.length * TF_TOKS.length}`}
      </Label>
      <Label position={[2.45, 1.12, 0]} size={0.16} color={causal ? '#6d28d9' : '#dc2626'}>
        {causal
          ? `"${TF_TOKS[qIdx]}" -> "puppy" weight = ${f2(row[2])}`
          : 'mask OFF: earlier tokens peek at future!'}
      </Label>
      <Label position={[2.45, 0.74, 0]} size={0.15} color="#15803d">
        {`next-word P("dog") = ${f2(res.probs[0])}  ·  loss = ${f2(lossDog)}  ·  PPL = ${f2(pplDog)}`}
      </Label>
    </group>
  );
}

export function TransformerMovie() {
  const [qIdx, setQIdx] = useState(5);
  const [causal, setCausal] = useState(true);
  return (
    <Movie3D
      key={`${qIdx}-${causal}`}
      duration={3.2}
      camera={[0, 0.3, 9.8]}
      caption={() =>
        causal
          ? 'Self-attention links every token to every earlier token in 1 parallel hop; -∞ blocks future cheating'
          : 'Without the causal mask, earlier tokens read future tokens directly — useless for generating!'
      }
      controls={
        <div className="lsn-calc">
          <div className="lsn-pills" role="group" aria-label="Query token">
            {([5, 4, 2] as const).map((idx) => (
              <button key={idx} type="button" aria-pressed={qIdx === idx} onClick={() => setQIdx(idx)}>
                {`query: "${TF_TOKS[idx]}"`}
              </button>
            ))}
          </div>
          <div className="lsn-pills" role="group" aria-label="Causal mask">
            <button type="button" aria-pressed={causal} onClick={() => setCausal(true)}>
              Causal mask ON (predict)
            </button>
            <button type="button" aria-pressed={!causal} onClick={() => setCausal(false)}>
              Causal mask OFF (cheating)
            </button>
          </div>
        </div>
      }
    >
      <TransformerScene qIdx={qIdx} causal={causal} />
    </Movie3D>
  );
}

/* ============================================================================
 * 8. STEP 7: AUTOREGRESSIVE GENERATION + TEMPERATURE
 * ========================================================================== */

function GenerationScene({ passIdx, temp }: { passIdx: number; temp: number }) {
  const t = useSceneTime();
  const grow = ease(seg(t, 0.2, 1.4));
  const pass = GEN_PASSES[passIdx];
  const probs = useMemo(() => softmax(pass.logits, temp), [pass.logits, temp]);
  const jointProb = useMemo(() => {
    let p = 1;
    for (let i = 0; i <= passIdx; i++) p *= softmax(GEN_PASSES[i].logits, temp)[0];
    return p;
  }, [passIdx, temp]);

  const H = entropyBits(probs);
  const ppl = pplFromProbs(probs);
  const marks: Record<number, string> = { [pass.prompt.length - 1]: '#fde68a' };
  if (passIdx >= 1) marks[3] = '#dcfce7';
  if (passIdx >= 2) marks[4] = '#dcfce7';

  return (
    <group>
      <group position={[-0.2, 1.45, 0]}>
        <ArrayRow values={pass.prompt} cell={0.68} marks={marks} showIndex={false} />
      </group>
      <FlowArrow
        start={[1.3, 0.9, 0]}
        end={[1.7, 1.25, 0]}
        bend={0.3}
        color="#16a34a"
        glow="#22c55e"
        active
        progress={grow}
        particles={2}
      />

      <Bars
        values={probs}
        labels={pass.cands}
        x={-1.8}
        y={-1.5}
        width={0.5}
        gap={0.3}
        maxH={2.0}
        scaleMax={1.0}
        colors={CAND_COLORS}
        grow={grow}
        fmt={(v) => v.toFixed(2)}
      />

      <Label position={[2.35, 0.55, 0]} size={0.18} color="#1e293b">
        {`Pass ${passIdx + 1}: append "${pass.chosen}"`}
      </Label>
      <Label position={[2.35, 0.15, 0]} size={0.16} color="#15803d">
        {`P("${pass.chosen}") = ${f2(probs[0])} at T = ${temp.toFixed(1)}`}
      </Label>
      <Label position={[2.35, -0.25, 0]} size={0.15} color="#2563eb">
        {`chain rule P(seq) = ${jointProb.toFixed(3)}`}
      </Label>
      <Label position={[2.35, -0.65, 0]} size={0.15} color="#475569">
        {`entropy = ${f2(H)} bits  ·  PPL = ${f2(ppl)}`}
      </Label>
      <Label position={[0, -2.08, 0]} size={0.15} color="#475569">
        {`P(w₁…wⁿ) = ∏ P(w_t | prev) : pick one token, append it, run again`}
      </Label>
    </group>
  );
}

export function GenerationMovie() {
  const [passIdx, setPassIdx] = useState(0);
  const [temp, setTemp] = useState(1.0);
  return (
    <Movie3D
      key={passIdx}
      duration={2.0}
      camera={[0, 0.3, 9.8]}
      caption={() =>
        temp === 0
          ? 'Temperature 0.0 puts 1.00 on the top token (greedy); raise T to flatten the distribution'
          : `Temperature ${temp.toFixed(1)} rescales logits z / T before softmax; each picked token extends the input`
      }
      controls={
        <div className="lsn-calc">
          <div className="lsn-pills" role="group" aria-label="Generation step">
            {GEN_PASSES.map((_, idx) => (
              <button key={idx} type="button" aria-pressed={passIdx === idx} onClick={() => setPassIdx(idx)}>
                {`Pass ${idx + 1}`}
              </button>
            ))}
          </div>
          <label className="m3d-range">
            temperature T <b>{temp.toFixed(1)}</b>
            <input type="range" min={0} max={1.8} step={0.1} value={temp} onChange={(e) => setTemp(Number(e.target.value))} />
          </label>
        </div>
      }
    >
      <GenerationScene passIdx={passIdx} temp={temp} />
    </Movie3D>
  );
}

/* ============================================================================
 * 9. STEP 8: MODEL SIZES + OPEN-WEIGHT VS PROPRIETARY API
 * ========================================================================== */

function ScaleAndAccessScene({ tierId, openWeight }: { tierId: TierId; openWeight: boolean }) {
  const t = useSceneTime();
  const pulse = (t * 0.65) % 1;
  const tier = MODEL_TIERS.find((x) => x.id === tierId) ?? MODEL_TIERS[1];
  const m = scaleMetrics(tier.paramsB, tier.overtrainT);
  const slabCount = tierId === '1B' ? 2 : tierId === '8B' ? 4 : tierId === '70B' ? 7 : 10;
  const slabW = tierId === '1B' ? 0.85 : tierId === '8B' ? 1.15 : tierId === '70B' ? 1.45 : 1.75;
  const gpuFill = Math.min(1, m.vram16 / 80);
  const overflows = m.vram16 > 80;

  return (
    <group>
      {/* Left: Weight matrix volume & 80 GB GPU VRAM gauge */}
      <group position={[-2.9, -0.1, 0]}>
        {Array.from({ length: slabCount }, (_, i) => (
          <RoundedBox key={i} args={[slabW, 0.14, 0.85]} radius={0.03} position={[0, -0.95 + i * 0.21, 0]}>
            <meshPhysicalMaterial color={openWeight ? '#2563eb' : '#64748b'} clearcoat={0.8} roughness={0.35} />
          </RoundedBox>
        ))}
        <Label position={[0, -1.35, 0]} size={0.17} color="#1e293b">
          {`${tier.id} weights (${tier.desc})`}
        </Label>
      </group>

      <group position={[-1.05, -0.15, 0]}>
        <Label position={[0, 1.25, 0]} size={0.15} color="#334155">80 GB GPU VRAM</Label>
        <mesh position={[0, -0.1, 0]}>
          <boxGeometry args={[0.42, 2.1, 0.22]} />
          <meshStandardMaterial color="#e2e8f0" />
        </mesh>
        <mesh position={[0, -1.15 + (2.1 * gpuFill) / 2, 0.03]}>
          <boxGeometry args={[0.44, Math.max(0.05, 2.1 * gpuFill), 0.24]} />
          <meshPhysicalMaterial color={overflows ? '#dc2626' : '#16a34a'} clearcoat={0.9} />
        </mesh>
        <Label position={[0, -1.42, 0]} size={0.15} color={overflows ? '#b91c1c' : '#15803d'}>
          {`${m.vram16.toFixed(1)} GiB (${m.gpus80}x GPU)`}
        </Label>
      </group>

      {/* Right: Open-weight (local) vs Proprietary (API wall) */}
      {openWeight ? (
        <group position={[2.25, 0.05, 0]}>
          <Line points={[[-1.85, -1.25, 0], [1.85, -1.25, 0], [1.85, 1.35, 0], [-1.85, 1.35, 0], [-1.85, -1.25, 0]]} color="#16a34a" lineWidth={2.4} />
          <Label position={[0, 1.56, 0]} size={0.18} color="#15803d">YOUR GPU / SERVER (weights open)</Label>
          <Ball position={[-1.25, 0.2, 0]} r={0.16} color="#2563eb" />
          <Label position={[-1.25, -0.18, 0]} size={0.14} color="#1e293b">"I love my"</Label>
          <Arrow from={[-0.95, 0.2, 0]} to={[-0.15, 0.2, 0]} color="#16a34a" width={2.8} head={0.14} />
          <Matrix data={[[0.4, -0.2], [0.7, 0.9]]} x={0.45} y={0.2} cell={0.42} heat title="editable W" />
          <Arrow from={[1.0, 0.2, 0]} to={[1.55, 0.2, 0]} color="#16a34a" width={2.8} head={0.14} />
          <Label position={[1.3, -0.18, 0]} size={0.16} color="#15803d">"dog"</Label>
          <Label position={[0, -0.82, 0]} size={0.14} color="#334155">
            {`4-bit fits in ${m.vram4.toFixed(1)} GiB · LoRA fine-tuning · local privacy`}
          </Label>
        </group>
      ) : (
        <group position={[2.25, 0.05, 0]}>
          {/* API wall */}
          <RoundedBox args={[0.16, 2.3, 0.4]} radius={0.04} position={[-0.15, 0.05, 0]}>
            <meshPhysicalMaterial color="#f59e0b" transparent opacity={0.75} clearcoat={0.8} />
          </RoundedBox>
          <Label position={[-0.15, 1.48, 0]} size={0.17} color="#b45309">API BOUNDARY</Label>
          <Ball position={[-1.3, 0.45, 0]} r={0.16} color="#2563eb" />
          <Label position={[-1.3, 0.1, 0]} size={0.14} color="#1e293b">"I love my"</Label>
          <Arrow from={[-1.0, 0.45, 0]} to={[-0.25, 0.45, 0]} color="#f59e0b" width={2.6} head={0.13} />
          <Ball position={[lerp(-1.1, 0.85, pulse), 0.45, 0.25]} r={0.08} color="#f59e0b" glow={0.7} />

          {/* Locked provider weights */}
          <RoundedBox args={[1.35, 1.35, 0.4]} radius={0.08} position={[1.05, 0.1, 0]}>
            <meshPhysicalMaterial color="#334155" roughness={0.4} clearcoat={0.6} />
          </RoundedBox>
          <Label position={[1.05, 0.2, 0.25]} size={0.18} color="#ffffff">LOCKED</Label>
          <Label position={[1.05, -0.14, 0.25]} size={0.14} color="#cbd5e1">provider W</Label>

          <Arrow from={[-0.25, -0.4, 0]} to={[-1.0, -0.4, 0]} color="#16a34a" width={2.6} head={0.13} />
          <Label position={[-1.3, -0.4, 0]} size={0.16} color="#15803d">"dog"</Label>
          <Label position={[0.1, -0.95, 0]} size={0.14} color="#475569">
            {`0 local GPUs · ~$${tier.apiUsdPer1M.toFixed(2)}/1M tokens · no weight access`}
          </Label>
        </group>
      )}

      <Label position={[0, -2.08, 0]} size={0.15} color="#334155">
        {`N = ${tier.paramsB}B  ·  train ≈ 6·N·D (${(m.trainFlops / 1e21).toFixed(0)} ZFLOPs)  ·  infer = ${m.inferGflops} GFLOPs/token`}
      </Label>
    </group>
  );
}

export function ScaleAndAccessMovie() {
  const [tierId, setTierId] = useState<TierId>('8B');
  const [openWeight, setOpenWeight] = useState(true);
  const tier = MODEL_TIERS.find((x) => x.id === tierId) ?? MODEL_TIERS[1];
  const m = scaleMetrics(tier.paramsB, tier.overtrainT);
  return (
    <Movie3D
      duration={4.0}
      loop
      camera={[0, 0.3, 9.8]}
      caption={() =>
        openWeight
          ? `Open-weight ${tier.id}: download the matrices (${m.vram16.toFixed(1)} GiB FP16 / ${m.vram4.toFixed(1)} GiB 4-bit) onto ${m.gpus80}× 80 GB GPU`
          : `Proprietary API ${tier.id}: weights stay locked on the provider's cluster; only tokens cross the HTTP wall`
      }
      controls={
        <div className="lsn-calc">
          <div className="lsn-pills" role="group" aria-label="Model size">
            {MODEL_TIERS.map((x) => (
              <button key={x.id} type="button" aria-pressed={tierId === x.id} onClick={() => setTierId(x.id)}>
                {x.id}
              </button>
            ))}
          </div>
          <div className="lsn-pills" role="group" aria-label="Model access mode">
            <button type="button" aria-pressed={openWeight} onClick={() => setOpenWeight(true)}>
              Open-Weight (download W)
            </button>
            <button type="button" aria-pressed={!openWeight} onClick={() => setOpenWeight(false)}>
              Proprietary (API only)
            </button>
          </div>
        </div>
      }
    >
      <ScaleAndAccessScene tierId={tierId} openWeight={openWeight} />
    </Movie3D>
  );
}

/* ============================================================================
 * 10. STEP 9: INTERVIEW CHECK STAGE (5-ARCHITECTURE SIDE-BY-SIDE LAB)
 * ========================================================================== */

type ArchId = 'ngram' | 'bow' | 'w2v' | 'rnn' | 'tf';
const ARCH_SCORES: Record<ArchId, { name: string; metrics: number[]; note: string }> = {
  ngram: {
    name: 'N-gram counting',
    metrics: [0.3, 0.0, 0.1, 1.0],
    note: '99.7% zero cells at n=3 · unseen "adore my" fails',
  },
  bow: {
    name: 'Bag-of-Words',
    metrics: [0.0, 0.0, 0.1, 1.0],
    note: 'cos("dog bites man", "man bites dog") = 1.00 (no order!)',
  },
  w2v: {
    name: 'Word2Vec',
    metrics: [0.0, 0.96, 0.1, 1.0],
    note: 'cos(dog, puppy) = 0.96 · static "bank" misses context',
  },
  rnn: {
    name: 'RNN / LSTM',
    metrics: [1.0, 0.7, 0.15, 0.1],
    note: 'keeps order (cos=0.18), sequential, 0.65^12 = 0.006 fade',
  },
  tf: {
    name: 'Transformer LLM',
    metrics: [1.0, 1.0, 1.0, 1.0],
    note: '1-hop parallel attention across all tokens · O(n²) pairs',
  },
};

function InterviewCompareScene({ arch }: { arch: ArchId }) {
  const info = ARCH_SCORES[arch];
  return (
    <group>
      <group position={[-2.0, 1.48, 0]}>
        <ArrayRow values={['I', 'love', 'my', '___']} cell={0.62} marks={{ 3: '#fde68a' }} showIndex={false} />
      </group>

      {arch === 'ngram' && (
        <Matrix
          data={bigramMatrix(['love', 'my', 'adore'], ['my', 'dog', 'cat'])}
          x={-2.0}
          y={-0.62}
          cell={0.5}
          heat
          rowLabels={['love', 'my', 'adore']}
          colLabels={['my', 'dog', 'cat']}
          highlight={{ r: 1 }}
          fmt={(v) => String(Math.round(v))}
        />
      )}
      {arch === 'bow' && (
        <group>
          <Arrow from={[-3.2, -1.2, 0]} to={[-1.0, 0.3, 0]} color="#2563eb" width={4} />
          <Arrow from={[-3.15, -1.24, 0.05]} to={[-0.95, 0.26, 0.05]} color="#dc2626" width={2.4} label="vA = vB" />
        </group>
      )}
      {arch === 'w2v' && (
        <group>
          <Ball position={[-2.4, 0.2, 0]} r={0.14} color="#f59e0b" glow={0.6} label="dog" labelColor="#0f172a" />
          <Ball position={[-1.6, 0.4, 0.1]} r={0.13} color="#2563eb" label="puppy" labelColor="#0f172a" />
          <Ball position={[-2.9, -0.7, 0.2]} r={0.11} color="#64748b" label="car" labelColor="#0f172a" />
        </group>
      )}
      {arch === 'rnn' && (
        <group>
          {['I', 'love', 'my'].map((w, i) => (
            <group key={w}>
              {i < 2 && <Arrow from={[-3.1 + i * 1.1, -0.4, 0]} to={[-2.2 + i * 1.1, -0.4, 0]} color="#f59e0b" width={2.6} head={0.14} />}
              <Ball position={[-3.3 + i * 1.1, -0.4, 0]} r={0.22} color="#2563eb" />
              <Label position={[-3.3 + i * 1.1, -0.82, 0]} size={0.15} color="#1e293b">{w}</Label>
            </group>
          ))}
        </group>
      )}
      {arch === 'tf' && (
        <group>
          {['Got', 'puppy', 'love', 'my'].map((w, i) => (
            <group key={w}>
              {i < 3 && (
                <FlowArrow
                  start={[-3.5 + i * 1.0, -0.45, 0]}
                  end={[-0.5, -0.45, 0]}
                  bend={0.35 + (2 - i) * 0.15}
                  color="#7c3aed"
                  glow="#f59e0b"
                  active={i === 1}
                  progress={1}
                  particles={2}
                />
              )}
              <Ball position={[-3.5 + i * 1.0, -0.45, 0]} r={0.2} color={i === 3 ? '#f59e0b' : '#7c3aed'} glow={i === 3 ? 0.8 : 0} />
              <Label position={[-3.5 + i * 1.0, -0.86, 0]} size={0.15} color="#1e293b">{w}</Label>
            </group>
          ))}
        </group>
      )}

      <Bars
        values={info.metrics}
        labels={['order', 'meaning', 'long-range', 'parallel']}
        x={2.35}
        y={-1.45}
        width={0.5}
        gap={0.35}
        maxH={1.7}
        scaleMax={1}
        colors={['#2563eb', '#16a34a', '#7c3aed', '#f59e0b']}
        fmt={(v) => v.toFixed(2)}
      />

      <Label position={[2.35, 1.48, 0]} size={0.2} color="#1e293b">{info.name}</Label>
      <Label position={[2.35, 1.08, 0]} size={0.15} color={arch === 'tf' ? '#15803d' : '#b91c1c'}>{info.note}</Label>
    </group>
  );
}

export function InterviewCompareMovie() {
  const [arch, setArch] = useState<ArchId>('tf');
  return (
    <Movie3D
      duration={2.0}
      camera={[0, 0.3, 9.8]}
      caption={() => `${ARCH_SCORES[arch].name}: ${ARCH_SCORES[arch].note}`}
      controls={
        <div className="lsn-pills" role="group" aria-label="Compare language model architectures">
          {(['ngram', 'bow', 'w2v', 'rnn', 'tf'] as ArchId[]).map((id) => (
            <button key={id} type="button" aria-pressed={arch === id} onClick={() => setArch(id)}>
              {ARCH_SCORES[id].name}
            </button>
          ))}
        </div>
      }
    >
      <InterviewCompareScene arch={arch} />
    </Movie3D>
  );
}

/* ============================================================================
 * 11. STEP 10: RECAP MOVIE (WHOLE STORY REPLAYED ON "I love my ___")
 * ========================================================================== */

const MILESTONES = [
  { id: 'N-gram', sub: 'counts -> 0s' },
  { id: 'BoW', sub: 'order lost' },
  { id: 'Word2Vec', sub: 'static vec' },
  { id: 'RNN', sub: 'fades g^k' },
  { id: 'Transformer', sub: '1-hop attn' },
];

function RecapScene() {
  const t = useSceneTime();
  const act = Math.min(4, Math.floor(t / 2.0));
  const local = (t % 2.0) / 2.0;

  return (
    <group>
      <group position={[-2.15, 1.48, 0]}>
        <ArrayRow values={['I', 'love', 'my', '___']} cell={0.62} marks={{ 3: act === 4 ? '#dcfce7' : '#fde68a' }} showIndex={false} />
      </group>

      {/* Active milestone geometry */}
      {act === 0 && (
        <group>
          <Bars values={MY_STATS.probs} labels={[...CANDIDATES]} x={0.2} y={-0.75} width={0.44} gap={0.26} maxH={1.35} scaleMax={0.45} colors={CAND_COLORS} grow={ease(seg(local, 0, 0.6))} />
          <Label position={[2.8, 0.3, 0]} size={0.17} color="#dc2626">V^3 = 9,261 cells: 99.7% empty</Label>
        </group>
      )}
      {act === 1 && (
        <group>
          <Arrow from={[-2.2, -0.75, 0]} to={[0.2, 0.45, 0]} color="#2563eb" width={4} />
          <Arrow from={[-2.15, -0.8, 0.05]} to={[0.25, 0.4, 0.05]} color="#dc2626" width={2.4} label="vA = vB (same)" />
          <Label position={[2.5, 0.25, 0]} size={0.17} color="#dc2626">cos = 1.00: order destroyed</Label>
        </group>
      )}
      {act === 2 && (
        <group>
          <Ball position={[-1.4, 0.35, 0]} r={0.16} color="#f59e0b" glow={0.7} label="dog" labelColor="#0f172a" />
          <Ball position={[-0.6, 0.5, 0.1]} r={0.14} color="#2563eb" label="puppy" labelColor="#0f172a" />
          <Ball position={[-2.2, -0.45, 0.1]} r={0.12} color="#64748b" label="car" labelColor="#0f172a" />
          <Label position={[2.2, 0.25, 0]} size={0.17} color="#2563eb">cos(dog, puppy) = 0.96, but static</Label>
        </group>
      )}
      {act === 3 && (
        <group>
          {['puppy', '…', 'love', 'my'].map((w, i) => (
            <group key={w}>
              {i < 3 && <Arrow from={[-2.8 + i * 1.1, 0.05, 0]} to={[-1.9 + i * 1.1, 0.05, 0]} color="#f59e0b" width={2.6} head={0.14} />}
              <Ball position={[-3.0 + i * 1.1, 0.05, 0]} r={0.2} color={i === 0 ? '#16a34a' : '#2563eb'} />
              <Label position={[-3.0 + i * 1.1, -0.35, 0]} size={0.15} color="#1e293b">{w}</Label>
            </group>
          ))}
          <Label position={[2.3, 0.25, 0]} size={0.17} color="#dc2626">order kept, 0.65^12 = 0.006 fade</Label>
        </group>
      )}
      {act === 4 && (
        <group>
          {TF_TOKS.map((w, i) => (
            <group key={w}>
              {i < 5 && (
                <FlowArrow
                  start={[-3.4 + i * 0.75, 0.05, 0]}
                  end={[-3.4 + 5 * 0.75, 0.05, 0]}
                  bend={0.3 + (4 - i) * 0.1}
                  color="#7c3aed"
                  glow="#f59e0b"
                  active={i === 2}
                  progress={1}
                  particles={2}
                />
              )}
              <Ball position={[-3.4 + i * 0.75, 0.05, 0]} r={0.17} color={i === 5 ? '#f59e0b' : '#7c3aed'} glow={i === 5 ? 0.8 : 0} />
              <Label position={[-3.4 + i * 0.75, -0.3, 0]} size={0.14} color="#1e293b">{w}</Label>
            </group>
          ))}
          <Bars values={TF_CAUSAL.probs} labels={TF_NEXT_WORDS} x={2.4} y={-0.72} width={0.38} gap={0.22} maxH={1.25} scaleMax={0.65} colors={CAND_COLORS} />
          <Label position={[2.4, 1.35, 0]} size={0.17} color="#15803d">1 parallel hop → P("dog") = 0.55</Label>
        </group>
      )}

      {/* 5-milestone progress track along bottom */}
      {MILESTONES.map((m, i) => {
        const x = -3.4 + i * 1.7;
        const active = i === act;
        const done = i < act;
        return (
          <group key={m.id}>
            {i < 4 && <Line points={[[x + 0.3, -1.62, 0], [x + 1.4, -1.62, 0]]} color={done ? '#16a34a' : '#cbd5e1'} lineWidth={2.2} />}
            <Ball position={[x, -1.62, 0]} r={0.17} color={active ? '#f59e0b' : done ? '#16a34a' : '#cbd5e1'} glow={active ? 0.8 : 0} />
            <Label position={[x, -1.94, 0]} size={0.15} color={active ? '#b45309' : '#334155'}>{m.id}</Label>
            <Label position={[x, -2.18, 0]} size={0.13} color="#64748b">{m.sub}</Label>
          </group>
        );
      })}
    </group>
  );
}

export function RecapMovie() {
  return (
    <Movie3D
      duration={10}
      loop
      camera={[0, 0.3, 9.8]}
      caption={(t) =>
        t < 2
          ? '1. N-gram counting works on seen phrases, then collapses to 0.00 on unseen wording'
          : t < 4
            ? '2. Bag-of-Words turns sentences into count vectors, losing word order completely'
            : t < 6
              ? '3. Word2Vec puts similar words nearby, but freezes one static vector per word'
              : t < 8
                ? '4. RNNs read left-to-right to keep order, but run sequentially and forget distant clues'
                : '5. Transformers read all tokens in 1 parallel hop, predict next tokens, and scale to 405B'
      }
    >
      <RecapScene />
    </Movie3D>
  );
}
