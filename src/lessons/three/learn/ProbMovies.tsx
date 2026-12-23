/**
 * Probability story movies, part 1: events as areas, conditioning, Bayes with a counting grid, Bernoulli/binomial, the Gaussian,
 * softmax, expectation and variance as a see-saw, joint tables. Numbers come from probStoryData.ts.
 */
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { DataCard } from '../iso';
import { Label } from '../parts';
import { Pills } from './ml1Plot';
import { CycleMovie, StepCard, useHandLead } from './HandKit';
import { Area, Axes, COL, Curve, DotsI, f2, f3, Outline, pc, R, RD, Seg, bx, by, type Bx, type Tick } from './ProbKit';
import {
  BAYES, BAYES_HOME, BIN_N, BIN_P, CATS, COND, EVENTS, G_K, G_MU, G_SD, JOINT, LOGITS, MOS, N, N_BIG, P_BOTH, P_EITHER, P_FREE, P_SPAM,
  SOFT, TEMPS, CLASSES, binOf, gBand, jt, lk, pdfN, SENS, binomPmf,
  type EvKey, type GKey, type JKey, type LKey, type Rect,
} from './probStoryData';

const CAM: [number, number, number] = [0, 0, 7.9];
const CX = 3.3;
const nf = (v: number) => (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : f2(v));

/* ================= 1. sample space and events as areas ================= */
const MB = { x: -4.6, y: -1.65, w: 4.6, h: 3.3 };
const mr = (r: Rect) => ({ x: MB.x + r.x * MB.w, y: MB.y + r.y * MB.h, w: r.w * MB.w, h: r.h * MB.h });
const EVCOL: Record<EvKey, string> = { spam: COL.red, free: COL.amb, either: COL.vio, both: COL.teal, ham: COL.blu };
function EventScene({ k }: { k: EvKey }) {
  const t = useSceneTime(), a = ease(seg(t, 0.2, 1.4)), ev = EVENTS.find((e) => e.key === k)!;
  return (
    <group>
      {CATS.map((c) => {
        const q = mr(MOS[c.id]), on = ev.cats.includes(c.id);
        return (
          <group key={c.id}>
            <R {...q} color="#e2e8f0" z={0.02} />
            <R {...q} color={EVCOL[k]} opacity={on ? 0.55 * a : 0} z={0.03} />
            <Outline {...q} color="#475569" width={1.5} />
            <Label position={[q.x + q.w / 2, q.y + q.h / 2 + 0.1, 0.1]} size={0.17} color={COL.ink}>{`${c.n}`}</Label>
            <Label position={[q.x + q.w / 2, q.y + q.h / 2 - 0.14, 0.1]} size={0.1} color="#334155">{c.id === 'SF' ? 'spam + free' : c.id === 'S' ? 'spam only' : c.id === 'F' ? 'free' : 'good mail, no free'}</Label>
          </group>
        );
      })}
      <Label position={[MB.x + MB.w + 0.08, MB.y + MB.h * 0.9, 0.1]} size={0.12} color={COL.red} anchorX="left">spam 20%</Label>
      <Label position={[MB.x + MB.w + 0.08, MB.y + MB.h * 0.4, 0.1]} size={0.12} color={COL.blu} anchorX="left">good 80%</Label>
      <Label position={[MB.x + MB.w / 2, MB.y - 0.3, 0.1]} size={0.12} color="#475569">the whole inbox = area 1 (100 emails)</Label>
      <StepCard from={0.7} gap={0.6} position={[CX, 0.8, 0]} tone="rose" title={`event: ${ev.name}`}
        rows={[`coloured area = ${ev.count} of ${N} emails`, `P = ${ev.count} / ${N} = ${f2(ev.p)}`, k === 'either' ? `${f2(P_SPAM)} + ${f2(P_FREE)} − ${f2(P_BOTH)} = ${f2(P_EITHER)}` : k === 'ham' ? `1 − P(spam) = ${f2(1 - P_SPAM)}` : k === 'both' ? 'the overlap of the two events' : 'a region of the square']} />
      <DataCard position={[CX, -1.65, 0]} tone="slate" title="rules that fall out" rows={['P(whole square) = 1', 'P(A or B) = P(A) + P(B) − P(A and B)', 'P(not A) = 1 − P(A)']} />
    </group>
  );
}
export function EventsMovie() {
  return <CycleMovie<EvKey> keys={EVENTS.map((e) => e.key)} camera={CAM} label="Event" dur={() => 3.6} cap={() => 'Event = region; probability = its area'}
    name={(v) => EVENTS.find((e) => e.key === v)!.name} render={(k) => <EventScene k={k} />} />;
}

/* ================= 2. conditional probability: zoom into a region ================= */
function CondScene({ k }: { k: GKey }) {
  const t = useSceneTime(), hi = ease(seg(t, 0.2, 1.0)), z = ease(seg(t, 1.4, 3.2)), c = COND.find((q) => q.key === k)!;
  return (
    <group>
      {CATS.map((cat) => {
        const inB = c.cats.includes(cat.id), from = MOS[cat.id], to = c.target[cat.id], yes = c.yes.includes(cat.id);
        const r: Rect = inB && to ? { x: lerp(from.x, to.x, z), y: lerp(from.y, to.y, z), w: lerp(from.w, to.w, z), h: lerp(from.h, to.h, z) } : from;
        const q = mr(r), fade = inB ? 1 : 1 - 0.85 * hi;
        if (!inB && z > 0.5) return null;
        return (
          <group key={cat.id}>
            <R {...q} color={inB ? (yes ? COL.org : '#cbd5e1') : '#e2e8f0'} opacity={(inB ? 0.2 + 0.4 * hi : 0.5) * (inB ? 1 : 1 - z)} z={0.02} />
            {(inB || z < 0.5) && <Outline {...q} color={inB ? (yes ? COL.org : '#475569') : '#94a3b8'} width={inB ? 2 : 1} />}
            {inB && z > 0.9 && <Label position={[q.x + q.w / 2, q.y + q.h / 2, 0.1]} size={0.15} color={COL.ink}>{`${yes ? c.ask : 'not'}: ${cat.n}`}</Label>}
            {!inB && z < 0.5 && fade > 0.3 && <Label position={[q.x + q.w / 2, q.y + q.h / 2, 0.1]} size={0.12} color="#94a3b8">{`${cat.n}`}</Label>}
          </group>
        );
      })}
      <Label position={[MB.x + MB.w / 2, MB.y - 0.28, 0.1]} size={0.12} color={COL.amb}>{z > 0.9 ? 'new whole square: only the emails in the region' : `given: ${c.given}`}</Label>
      <Label position={[MB.x + MB.w / 2, MB.y - 0.5, 0.1]} size={0.12} color={COL.org}>{`orange = ${c.ask}`}</Label>
      <StepCard times={[0.3, 1.0, 2.0, 3.0, 3.8]} position={[CX, 0.8, 0]} tone="amber" title={`P(${c.ask === 'spam' ? 'spam' : 'free'} | given)`}
        rows={[`given: ${c.given}`, `inside the region: ${c.nB} emails`, `${c.ask}: ${c.nAB} of them`, `P = ${c.nAB} / ${c.nB} = ${f2(c.p)}`, `before knowing: ${f2(c.prior)}`]} />
      <StepCard from={3.4} gap={0.5} position={[CX, -1.65, 0]} tone="slate" title="as areas" rows={[`P(A and B) = ${f2(c.nAB / N)}`, `P(B) = ${f2(c.nB / N)}`, `P(A | B) = ${f2(c.nAB / N)} / ${f2(c.nB / N)} = ${f2(c.p)}`]} />
    </group>
  );
}
export function CondMovie() {
  return <CycleMovie<GKey> keys={COND.map((c) => c.key)} start="free" auto={['free', 'spam', 'ham']} camera={CAM} label="Given" dur={() => 5.0} cap={() => 'Conditioning: zoom in, then measure again'}
    name={(v) => (v === 'free' ? 'given "free"' : v === 'spam' ? 'given spam' : 'given good mail')} render={(k) => <CondScene k={k} />} />;
}

/* ================= 3. Bayes: base-rate fallacy with a counting grid ================= */
const BS = 0.075, BC = 36;
const BLOCK = { TP: [-4.7, 1.3], FN: [-1.7, 1.3], FP: [-4.7, -0.05], TN: [-1.7, -0.05] } as const;
function BayesScene({ bi }: { bi: number }) {
  const t = useSceneTime(), col = ease(seg(t, 0.4, 1.1)), mv = ease(seg(t, 1.5, 3.4)), B = BAYES[bi];
  const cls = (i: number) => (i < B.tp ? 'TP' : i < B.tp + B.fn ? 'FN' : i < B.tp + B.fn + B.fp ? 'FP' : 'TN') as keyof typeof BLOCK;
  const first = { TP: 0, FN: B.tp, FP: B.tp + B.fn, TN: B.tp + B.fn + B.fp };
  const pos = (i: number): [number, number, string] => {
    const s = BAYES_HOME[i], hx = -4.7 + (s % 50) * 0.11, hy = 1.4 - Math.floor(s / 50) * 0.16;
    const c = cls(i), j = i - first[c], tx = BLOCK[c][0] + (j % BC) * BS, ty = BLOCK[c][1] - Math.floor(j / BC) * BS;
    const spam = c === 'TP' || c === 'FN';
    return [lerp(hx, tx, mv), lerp(hy, ty, mv), col > 0.5 ? (spam ? COL.red : COL.blu) : '#94a3b8'];
  };
  return (
    <group>
      <DotsI n={N_BIG} pos={pos} r={0.032} />
      {mv > 0.85 && <Label position={[-3.3, 1.55, 0.1]} size={0.13} color={COL.org}>flagged by the filter</Label>}
      {mv > 0.85 && <Label position={[-0.3, 1.55, 0.1]} size={0.13} color="#475569">not flagged</Label>}
      {mv > 0.85 && <Seg a={[-4.7, 0.1]} b={[1.0, 0.1]} color="#94a3b8" width={1} dashed />}
      {mv > 0.85 && <Label position={[1.0, 0.25, 0.1]} size={0.11} color="#475569" anchorX="right">above the line: truly spam, below: good mail</Label>}
      {mv < 0.2 && <Label position={[-1.6, -2.1, 0.1]} size={0.12} color="#475569">{`1000 emails, ${B.nS} are spam (${pc(B.base, 0)})`}</Label>}
      <StepCard times={[1.8, 2.4, 3.0, 3.6, 4.2]} position={[CX, 1.0, 0]} tone="violet" title={`filter on a ${pc(B.base, 0)} spam inbox`}
        rows={[<span key="a" style={{ color: COL.red }}>{`spam caught: ${B.tp}  missed: ${B.fn}`}</span>, <span key="b" style={{ color: COL.blu }}>{`good flagged: ${B.fp}  passed: ${B.tn}`}</span>, `flagged in all: ${B.flagged}`, `P(spam | flagged) = ${B.tp} / ${B.flagged}`, `= ${f2(B.post)}`]} />
      <StepCard from={4.6} gap={0.4} position={[CX, -1.65, 0]} tone="slate" title="Bayes' rule, same answer"
        rows={[`prior P(spam) = ${f2(B.base)}`, `likelihood P(flag | spam) = ${f2(SENS)}`, `evidence P(flag) = ${f3(B.flagged / N_BIG)}`, `${f2(SENS)} × ${f2(B.base)} / ${f3(B.flagged / N_BIG)} = ${f2(B.post)}`]} />
    </group>
  );
}
export function BayesGridMovie() {
  return <CycleMovie<number> keys={[0, 1, 2]} camera={CAM} label="Spam rate in the inbox" dur={() => 6.4} cap={(bi) => `A flag means spam only ${pc(BAYES[bi].post, 0)} of the time`}
    name={(v) => `${pc(BAYES[v].base, 0)} of mail is spam`} render={(bi) => <BayesScene bi={bi} />} />;
}

/* ================= 4. Bernoulli and binomial ================= */
/** worked by hand: three emails, each spam with chance 0.2 */
function BinHandScene() {
  const t = useSceneTime(), n = 3, p = 0.2, pmf = binomPmf(n, p), C = [1, 3, 3, 1];
  const b: Bx = { x0: -4.6, y0: -1.7, w: 5.4, h: 3.3, xr: [-0.7, n + 0.7], yr: [0, 0.6] };
  const grow = (k: number) => ease(seg(t, 1.4 + k * 1.3, 2.4 + k * 1.3));
  return (
    <group>
      <Axes b={b} title="number of spam among 3 emails" xl="k = number of spam" yl="P(k)" xt={[0, 1, 2, 3]} yt={[0.2, 0.4, 0.6]}>
        {pmf.map((v, k) => <RD key={k} b={b} x0={k - 0.35} x1={k + 0.35} y0={0} y1={v * grow(k)} color={COL.vio} opacity={0.75} />)}
        {pmf.map((v, k) => (grow(k) > 0.95 ? <Label key={`l${k}`} position={[bx(b, k), by(b, v) + 0.14, 0.1]} size={0.11} color={COL.ink}>{v.toFixed(3)}</Label> : null))}
      </Axes>
      <StepCard position={[4.1, 0.5, 0]} tone="violet" title="P(k spam among 3), by hand" times={[0.3, 1.4, 2.7, 4.0, 5.3, 6.6]} rows={[
        `each email is spam with chance p = ${p}`,
        ...pmf.map((v, k) => `P(${k}) = ${C[k]} · ${p}^${k} · ${f2(1 - p)}^${n - k} = ${v.toFixed(3)}`),
        `add them up: ${pmf.reduce((a, c) => a + c, 0).toFixed(3)}`,
      ]} />
    </group>
  );
}
function BinScene({ n, p }: { n: number; p: number }) {
  const t = useSceneTime(), a = ease(seg(t, 0.3, 1.8)), m = ease(seg(t, 2.0, 2.9)), d = binOf(n, p);
  const ymax = Math.min(1, Math.ceil(Math.max(...d.pmf) * 10 + 1) / 10);
  const b: Bx = { x0: -4.6, y0: -1.7, w: 5.4, h: 3.3, xr: [-0.7, n + 0.7], yr: [0, ymax] };
  const xt: Tick[] = Array.from({ length: n + 1 }, (_, k) => k);
  const yt: Tick[] = Array.from({ length: Math.round(ymax * 10) / (ymax > 0.5 ? 2 : 1) + 1 }, (_, i) => +(i * (ymax > 0.5 ? 0.2 : 0.1)).toFixed(1)).filter((v) => v <= ymax + 1e-9);
  const w = Math.min(0.8, 4.5 / (n + 1));
  return (
    <group>
      <Axes b={b} title={`number of spam among ${n} email${n > 1 ? 's' : ''}`} xl="k = number of spam" yl="P(k)" xt={xt} yt={yt}>
        {d.pmf.map((v, k) => <RD key={k} b={b} x0={k - w / 2} x1={k + w / 2} y0={0} y1={v * a} color={COL.vio} opacity={0.75} />)}
        {d.pmf.map((v, k) => (n <= 10 && v >= 0.01 ? <Label key={`l${k}`} position={[bx(b, k), by(b, v * a) + 0.14, 0.1]} size={0.1} color={COL.ink}>{v.toFixed(3)}</Label> : null))}
        {m > 0 && <Seg a={[bx(b, d.mean * 1), by(b, 0)]} b={[bx(b, d.mean), by(b, ymax)]} color={COL.red} width={2} dashed />}
        {m > 0.9 && <Label position={[bx(b, d.mean) + 0.1, by(b, ymax) - 0.1, 0.1]} size={0.12} color={COL.red} anchorX="left">{`mean ${nf(d.mean)}`}</Label>}
      </Axes>
      <DataCard position={[CX, 1.0, 0]} tone="violet" title={n === 1 ? 'Bernoulli: one email' : `Binomial: ${n} emails, chance ${p}`}
        rows={n === 1 ? ['one email: spam = 1, not = 0', `P(1) = p = ${p}`, `P(0) = 1 − p = ${f2(1 - p)}`] : [`k spam among ${n} emails`, 'P(k) = C(n,k) p^k (1−p)^(n−k)', `mean = n p = ${nf(d.mean)}`, `sd = √(n p (1−p)) = ${f2(d.sd)}`]} />
      <DataCard position={[CX, -1.65, 0]} tone="slate" title="a random variable" rows={['a rule that turns an outcome', 'into a number: "is it spam?" → 0 or 1;', 'the count of spam in n emails is the', 'sum of n such 0/1 variables']} />
    </group>
  );
}
export function BinomMovie() {
  const [n, setN] = useState<number>(10);
  const [p, setP] = useState<number>(0.2);
  const { hand, onEnd, pills } = useHandLead();
  if (hand) return <Movie3D key="hand" duration={8.4} once camera={CAM} onEnd={onEnd} caption={() => '1 · Worked example: all four outcomes of three emails'} controls={pills}><BinHandScene /></Movie3D>;
  return (
    <Movie3D key={`${n}-${p}`} duration={3.2} once camera={CAM} caption={() => (n === 1 ? 'One 0/1 outcome: Bernoulli' : `Add up ${n} of them: a binomial`)}
      controls={<>{pills}<Pills label="Emails n" opts={[...BIN_N] as number[]} value={n} set={setN} name={(v) => `n = ${v}`} /><Pills label="Spam chance p" opts={[...BIN_P] as number[]} value={p} set={setP} name={(v) => `p = ${v}`} /></>}>
      <BinScene n={n} p={p} />
    </Movie3D>
  );
}

/* ================= 5. Gaussian ================= */
/** worked by hand: one score, its z-value and the area within one width */
function GaussHandScene() {
  const t = useSceneTime(), mu = 1, sd = 2, x = 3, a = ease(seg(t, 0.3, 1.4)), m = ease(seg(t, 2.6, 3.4)), w = ease(seg(t, 5.0, 6.2)), z = (x - mu) / sd;
  const b: Bx = { x0: -4.6, y0: -1.7, w: 5.4, h: 3.3, xr: [-6, 6], yr: [0, 0.3] };
  const f = (v: number) => pdfN(v, mu, sd) * a;
  return (
    <group>
      <Axes b={b} title="the filter's score for good mail" xl="score" yl="density" xt={[-6, -4, -2, 0, 2, 4, 6]} yt={[0.1, 0.2, 0.3]}>
        {w > 0 && <Area b={b} f={f} from={mu - sd * w} to={mu + sd * w} color={COL.vio} opacity={0.35} />}
        <Curve b={b} f={f} color={COL.vio} width={3} n={160} />
        {m > 0 && <Seg a={[bx(b, x), by(b, 0)]} b={[bx(b, x), by(b, pdfN(x, mu, sd) * m)]} color={COL.org} width={2.4} />}
        {m > 0.9 && <Label position={[bx(b, x) + 0.1, by(b, 0) + 0.2, 0.1]} size={0.12} color={COL.org} anchorX="left">{`x = ${x}`}</Label>}
        <Seg a={[bx(b, mu), by(b, 0)]} b={[bx(b, mu), by(b, pdfN(mu, mu, sd) * a)]} color={COL.red} width={1.6} dashed />
      </Axes>
      <StepCard position={[4.1, 0.5, 0]} tone="violet" title="how unusual is a score of 3?" times={[0.4, 2.6, 3.8, 4.6, 6.0]} rows={[
        `good mail scores: centre μ = ${mu}, width σ = ${sd}`,
        `z = (x − μ) / σ = (${x} − ${mu}) / ${sd} = ${f2(z)}`,
        `so x is ${f2(z)} width above the centre`,
        `shade from μ−σ = ${mu - sd} to μ+σ = ${mu + sd}`,
        `that band holds ${pc(gBand(1))} of all scores`,
      ]} />
    </group>
  );
}
function GaussScene({ mu, sd, kk }: { mu: number; sd: number; kk: number }) {
  const t = useSceneTime(), a = ease(seg(t, 0.3, 1.6)), w = ease(seg(t, 1.8, 3.0));
  const b: Bx = { x0: -4.6, y0: -1.7, w: 5.4, h: 3.3, xr: [-6, 6], yr: [0, 0.85] };
  const f = (x: number) => pdfN(x, mu, sd) * a;
  const lo = mu - kk * sd * w, hi = mu + kk * sd * w, area = gBand(kk);
  return (
    <group>
      <Axes b={b} title="the filter's score for good mail" xl="score" yl="density" xt={[-6, -4, -2, 0, 2, 4, 6]} yt={[0.2, 0.4, 0.6, 0.8]}>
        <Area b={b} f={f} from={Math.max(-6, lo)} to={Math.min(6, hi)} color={COL.vio} opacity={0.38} />
        <Curve b={b} f={f} color={COL.vio} width={3} n={160} />
        <Seg a={[bx(b, mu), by(b, 0)]} b={[bx(b, mu), by(b, pdfN(mu, mu, sd) * a)]} color={COL.red} width={1.6} dashed />
        {w > 0.95 && <Label position={[bx(b, mu - kk * sd), by(b, 0) + 0.15, 0.1]} size={0.11} color={COL.vio}>{`μ−${kk}σ`}</Label>}
        {w > 0.95 && <Label position={[bx(b, mu + kk * sd), by(b, 0) + 0.15, 0.1]} size={0.11} color={COL.vio}>{`μ+${kk}σ`}</Label>}
      </Axes>
      <DataCard position={[CX, 1.0, 0]} tone="violet" title={`Gaussian: centre ${mu}, width ${sd}`}
        rows={[`peak height 1/(σ√2π) = ${f2(pdfN(0, 0, sd))}`, `shaded: within ${kk}σ of the mean`, `area = ${pc(area)} of all scores`, `scores from ${nf(mu - kk * sd)} to ${nf(mu + kk * sd)}`]} />
      <DataCard position={[CX, -1.65, 0]} tone="slate" title="the 68 - 95 - 99.7 rule" rows={[`±1σ: ${pc(gBand(1))}`, `±2σ: ${pc(gBand(2))}`, `±3σ: ${pc(gBand(3), 2)}`, 'μ slides it, σ widens it']} />
    </group>
  );
}
export function GaussMovie() {
  const [mu, setMu] = useState<number>(0);
  const [sd, setSd] = useState<number>(1);
  const [kk, setKk] = useState<number>(1);
  const { hand, onEnd, pills } = useHandLead();
  if (hand) return <Movie3D key="hand" duration={8.0} once camera={CAM} onEnd={onEnd} caption={() => '1 · Worked example: z-value and the one-width band'} controls={pills}><GaussHandScene /></Movie3D>;
  return (
    <Movie3D key={`${mu}-${sd}-${kk}`} duration={3.2} once camera={CAM} caption={() => 'Area under the curve = probability'}
      controls={<>{pills}<Pills label="Mean" opts={[...G_MU] as number[]} value={mu} set={setMu} name={(v) => `μ = ${v}`} /><Pills label="Spread" opts={[...G_SD] as number[]} value={sd} set={setSd} name={(v) => `σ = ${v}`} /><Pills label="Band" opts={[...G_K] as number[]} value={kk} set={setKk} name={(v) => `±${v}σ`} /></>}>
      <GaussScene mu={mu} sd={sd} kk={kk} />
    </Movie3D>
  );
}

/* ================= 6. categorical and softmax ================= */
function SoftScene({ ti, hand = false }: { ti: number; hand?: boolean }) {
  const t = useSceneTime(), a = ease(seg(t, 0.3, 1.5)), s = ease(seg(t, 1.8, 3.0)), S = SOFT[ti];
  const b1: Bx = { x0: -4.7, y0: -1.7, w: 2.2, h: 3.1, xr: [-0.6, 3.6], yr: [0, 4.2] };
  const b2: Bx = { x0: -1.2, y0: -1.7, w: 2.2, h: 3.1, xr: [-0.6, 3.6], yr: [0, 1] };
  const ZZ = LOGITS.map((v) => Math.max(0.02, v / S.T));
  return (
    <group>
      <Axes b={b1} title={`scores ÷ T (T = ${S.T})`} ts={0.075} xt={CLASSES.map((c, k): Tick => [k, c === 'social' ? 'soc.' : c])} yt={[1, 2, 3, 4]}>
        {ZZ.map((v, k) => <RD key={k} b={b1} x0={k - 0.32} x1={k + 0.32} y0={0} y1={Math.min(4.2, v) * a} color={COL.slate} opacity={0.75} />)}
      </Axes>
      <Axes b={b2} title="probabilities (softmax)" ts={0.075} xt={CLASSES.map((c, k): Tick => [k, c === 'social' ? 'soc.' : c])} yt={[0.25, 0.5, 0.75, 1]}>
        {S.p.map((v, k) => <RD key={k} b={b2} x0={k - 0.32} x1={k + 0.32} y0={0} y1={v * s} color={COL.org} opacity={0.8} />)}
        {S.p.map((v, k) => (s > 0.9 ? <Label key={`l${k}`} position={[bx(b2, k), by(b2, v) + 0.14, 0.1]} size={0.11} color={COL.ink}>{f2(v)}</Label> : null))}
      </Axes>
      {hand ? (() => {
        const ex = LOGITS.map((v) => Math.exp(v)), sm = ex.reduce((x, y) => x + y, 0), pr = SOFT[1].p;
        return (
          <StepCard position={[CX + 0.7, 1.0, 0]} tone="amber" title="softmax by hand (T = 1)" times={[0.3, 1.9, 2.5, 3.1, 3.8]} rows={[
            `scores z = ${LOGITS.map((v) => f2(v)).join(', ')}`,
            `exp(z) = ${ex.map((v) => f2(v)).join(', ')}`,
            `their sum = ${f2(sm)}`,
            `p = exp(z) / ${f2(sm)} = ${pr.map((v) => f2(v)).join(', ')}`,
            `the four add to ${f2(pr.reduce((x, y) => x + y, 0))}`,
          ]} />
        );
      })() : (
      <DataCard position={[CX, 1.0, 0]} tone="amber" title="categorical: one of 4 classes"
        rows={['p_i = exp(z_i / T) / Σ exp(z_j / T)', `sum of the four = ${f2(S.p.reduce((x, y) => x + y, 0))}`, `T = ${S.T}: top class gets ${pc(S.p[0], 0)}`, `uncertainty H = ${f2(S.H)} bits`]} />
      )}
      <DataCard position={[CX, -1.65, 0]} tone="slate" title="temperature" rows={['low T: sharper, one class wins', 'high T: flatter, more mixed', 'T → ∞ gives 0.25 each']} />
    </group>
  );
}
type SoftMv = 'hand' | number;
export function SoftmaxMovie() {
  return <CycleMovie<SoftMv> keys={['hand', ...TEMPS.map((_, i) => i)]} start="hand" camera={CAM} label="Temperature" dur={(k) => (k === 'hand' ? 5.6 : 3.4)}
    cap={(k) => (k === 'hand' ? '1 · Worked example: exp, sum, divide' : 'Softmax: scores in, probabilities out')} name={(k) => (k === 'hand' ? 'by hand' : `T = ${TEMPS[k as number]}`)}
    render={(k) => (k === 'hand' ? <SoftScene ti={1} hand /> : <SoftScene ti={k as number} />)} />;
}

/* ================= 7. expectation and variance: a see-saw ================= */
function SeeSawScene({ k }: { k: LKey }) {
  const t = useSceneTime(), a = ease(seg(t, 0.2, 1.2)), f = ease(seg(t, 1.4, 3.4)), v = ease(seg(t, 3.6, 4.4)), L = lk(k);
  const X = (q: number) => -4.0 + q * 1.0, bY = -1.0, H = 4.2;
  const fx = lerp(X(0), X(L.mean), f), theta = Math.max(-0.35, Math.min(0.35, -(L.mean - (fx - X(0)) / 1.0) * 0.14));
  return (
    <group>
      <group position={[fx, bY, 0]} rotation={[0, 0, theta]}>
        <group position={[-fx, -bY, 0]}>
          <R x={X(-0.5)} y={bY - 0.06} w={X(4.5) - X(-0.5)} h={0.06} color="#475569" z={0.05} />
          {L.p.map((p, q) => <R key={q} x={X(q) - 0.36} y={bY} w={0.72} h={Math.max(0.005, p * H * a)} color={COL.vio} opacity={0.8} z={0.04} />)}
          {L.p.map((p, q) => <Label key={`l${q}`} position={[X(q), bY + p * H * a + 0.13, 0.1]} size={0.11} color={COL.ink}>{f2(p)}</Label>)}
          {L.p.map((_, q) => <Label key={`n${q}`} position={[X(q), bY - 0.25, 0.1]} size={0.12} color={COL.ink}>{`${q}`}</Label>)}
        </group>
      </group>
      <mesh position={[fx, bY - 0.3, 0.06]} rotation={[0, 0, Math.PI]}><coneGeometry args={[0.22, 0.4, 3]} /><meshBasicMaterial color={COL.red} toneMapped={false} /></mesh>
      <Label position={[-2.0, -2.15, 0.1]} size={0.12} color="#475569">links in the email</Label>
      {f > 0.98 && <Label position={[fx, bY - 0.7, 0.1]} size={0.13} color={COL.red}>{`balance point = ${f2(L.mean)}`}</Label>}
      {v > 0 && <Seg a={[X(L.mean - L.sd * v), 1.55]} b={[X(L.mean + L.sd * v), 1.55]} color={COL.grn} width={4} />}
      {v > 0.95 && <Label position={[X(L.mean), 1.8, 0.1]} size={0.13} color={COL.grn}>{`spread ± ${f2(L.sd)}`}</Label>}
      <StepCard times={[1.2, 2.8, 3.2, 3.6]} position={[CX, 1.0, 0]} tone="violet" title={`${k === 'all' ? 'all emails' : k === 'spam' ? 'spam only' : 'good mail only'}: E[X]`}
        rows={[L.p.map((p, q) => `${q}·${f2(p)}`).join(' + '), `E[X] = ${f2(L.mean)} links`, 'weighted average = the point', 'where the see-saw balances']} />
      <StepCard from={3.8} gap={0.4} position={[CX, -1.65, 0]} tone="rose" title="variance"
        rows={['Var = E[(X − mean)²]', `= E[X²] − mean² = ${f2(L.ex2)} − ${f2(L.mean * L.mean)}`, `= ${f2(L.variance)}`, `sd = √Var = ${f2(L.sd)} links`]} />
    </group>
  );
}
export function SeeSawMovie() {
  return <CycleMovie<LKey> keys={['all', 'spam', 'ham']} camera={CAM} label="Which emails" dur={() => 6.0} cap={() => 'The see-saw balances at the mean'}
    name={(v) => (v === 'all' ? 'all 100' : v === 'spam' ? 'spam (20)' : 'good mail (80)')} render={(k) => <SeeSawScene k={k} />} />;
}

/* ================= 8. joint, marginal and independence ================= */
type JView = 'joint' | 'marg' | 'indep';
const CW = 1.35, CH = 1.0, TX = -3.6, TY = 0.35;
function JointScene({ jk, view }: { jk: JKey; view: JView }) {
  const t = useSceneTime(), a = ease(seg(t, 0.2, 1.2)), J = jt(jk);
  const cell = (r: number, c: number) => ({ x: TX + c * CW, y: TY - r * CH });
  const shade = (i: number) => {
    if (view === 'indep') { const d = J.p[i] - J.exp[i]; return d > 0.005 ? COL.red : d < -0.005 ? COL.blu : '#cbd5e1'; }
    return COL.org;
  };
  const alpha = (i: number) => (view === 'indep' ? Math.min(0.75, 0.15 + Math.abs(J.p[i] - J.exp[i]) * 4) : 0.12 + J.p[i] * 0.75);
  return (
    <group>
      {[0, 1, 2, 3].map((i) => { const c = cell(Math.floor(i / 2), i % 2); return (
        <group key={i}>
          <R x={c.x} y={c.y} w={CW} h={CH} color={shade(i)} opacity={alpha(i) * a} />
          <Outline x={c.x} y={c.y} w={CW} h={CH} color="#64748b" width={1.2} />
          <Label position={[c.x + CW / 2, c.y + CH / 2 + 0.1, 0.1]} size={0.19} color={COL.ink}>{f2(J.p[i])}</Label>
          <Label position={[c.x + CW / 2, c.y + CH / 2 - 0.17, 0.1]} size={0.1} color="#475569">{view === 'indep' ? `if independent: ${f2(J.exp[i])}` : `${J.c[i]} of 100`}</Label>
        </group>
      ); })}
      <Label position={[TX + CW / 2, TY + CH + 0.2, 0.1]} size={0.13} color={COL.ink}>{J.colName}</Label>
      <Label position={[TX + CW * 1.5, TY + CH + 0.2, 0.1]} size={0.13} color={COL.ink}>{J.colNo}</Label>
      <Label position={[TX - 0.08, TY + CH / 2, 0.1]} size={0.13} color={COL.red} anchorX="right">spam</Label>
      <Label position={[TX - 0.08, TY - CH / 2, 0.1]} size={0.13} color={COL.blu} anchorX="right">good</Label>
      {view !== 'joint' && (
        <group>
          {[J.rS, J.rH].map((v, r) => { const c = cell(r, 2); return (
            <group key={`r${r}`}><R x={c.x} y={c.y} w={CW} h={CH} color={COL.teal} opacity={0.25} /><Outline x={c.x} y={c.y} w={CW} h={CH} color={COL.teal} width={1.4} /><Label position={[c.x + CW / 2, c.y + CH / 2, 0.1]} size={0.19} color={COL.teal}>{f2(v)}</Label></group>
          ); })}
          {[J.cY, J.cN].map((v, cc) => { const c = cell(2, cc); return (
            <group key={`c${cc}`}><R x={c.x} y={c.y} w={CW} h={CH} color={COL.teal} opacity={0.25} /><Outline x={c.x} y={c.y} w={CW} h={CH} color={COL.teal} width={1.4} /><Label position={[c.x + CW / 2, c.y + CH / 2, 0.1]} size={0.19} color={COL.teal}>{f2(v)}</Label></group>
          ); })}
          <Label position={[TX + 2.5 * CW, TY + CH + 0.2, 0.1]} size={0.12} color={COL.teal}>total</Label>
        </group>
      )}
      <StepCard from={0.6} gap={0.5} position={[CX, 1.0, 0]} tone={view === 'joint' ? 'amber' : view === 'marg' ? 'teal' : 'rose'}
        title={view === 'joint' ? 'joint P(spam, ' + J.colName + ')' : view === 'marg' ? 'marginals = row and column sums' : 'independent?'}
        rows={view === 'joint' ? ['each cell: both things at once', 'the four cells add to 1.00', `P(spam and ${J.colName}) = ${f2(J.p[0])}`] : view === 'marg' ? [`P(spam) = ${f2(J.p[0])} + ${f2(J.p[1])} = ${f2(J.rS)}`, `P(${J.colName}) = ${f2(J.p[0])} + ${f2(J.p[2])} = ${f2(J.cY)}`, 'summing a variable out gives', 'the distribution of the other'] : [`if independent: ${f2(J.rS)} × ${f2(J.cY)} = ${f2(J.exp[0])}`, `actual: ${f2(J.p[0])}`, `lift = ${f2(J.lift)} (1.00 means independent)`, J.lift > 1.05 ? 'red cells: more than chance' : 'every cell matches: no link']} />
      <DataCard position={[CX, -1.65, 0]} tone="slate" title="independence" rows={['A and B independent when', 'P(A and B) = P(A) × P(B)', 'then knowing B tells you', 'nothing about A']} />
    </group>
  );
}
const J_SEQ: [JKey, JView][] = [['free', 'joint'], ['free', 'marg'], ['free', 'indep'], ['week', 'joint'], ['week', 'marg'], ['week', 'indep']];
export function JointMovie() {
  const [jk, setJk] = useState<JKey>('free');
  const [view, setView] = useState<JView>('joint');
  const onEnd = () => {
    const i = J_SEQ.findIndex(([a, c]) => a === jk && c === view);
    if (i >= 0 && i < J_SEQ.length - 1) setTimeout(() => { setJk((cj) => (cj === jk ? J_SEQ[i + 1][0] : cj)); setView((cv) => (cv === view ? J_SEQ[i + 1][1] : cv)); }, 1800);
  };
  return (
    <Movie3D key={`${jk}-${view}`} duration={3.4} once camera={CAM} onEnd={onEnd} caption={() => (view === 'indep' ? 'Cell vs the product of its margins' : view === 'marg' ? 'Marginals: sum a row or column' : 'Joint table: both facts at once')}
      controls={<><Pills label="Pair" opts={JOINT.map((j) => j.key)} value={jk} set={setJk} name={(v) => (v === 'free' ? 'spam × "free"' : 'spam × weekday')} /><Pills label="View" opts={['joint', 'marg', 'indep'] as const} value={view} set={setView} name={(v) => (v === 'joint' ? 'joint' : v === 'marg' ? 'marginals' : 'independent?')} /></>}>
      <JointScene jk={jk} view={view} />
    </Movie3D>
  );
}
