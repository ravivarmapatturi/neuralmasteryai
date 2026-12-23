/**
 * Probability story movies, part 2: covariance, law of large numbers, central limit theorem, confidence intervals, a p-value,
 * maximum likelihood, MAP, entropy, cross-entropy. Numbers come from probStoryData.ts.
 */
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { DataCard } from '../iso';
import { Label } from '../parts';
import { Pills } from './ml1Plot';
import { CycleMovie, StepCard, useHandLead } from './HandKit';
import { Axes, COL, Curve, Dot, f2, f3, Poly, RD, Seg, bx, by, pc, type Bx, type Tick } from './ProbKit';
import {
  CE, CI_COUNT, CI_LEVELS, CI_SAMPLES, CI_TRUE, CLASSES, CLT_N, ENT, H_ALPHA, H_CRIT, H_MEAN, H_OBS, H_P0, H_PMF, H_SD, LLN_MAX, LLN_NS, LLN_PS,
  MAP_DATA, MLE_DATA, MODELS, PRIORS, RHOS, TRUTHS, cltOf, ciOf, hyp, llnOf, ll, mapOf, mleOf, pdfN, sc, type RKey, CLT_BASE, LLN_NS as LNS, H_N,
} from './probStoryData';

const CAM: [number, number, number] = [0, 0, 7.9];
const CX = 3.3;

/* ================= 9. covariance and correlation ================= */
function CovScene({ k, hand = false }: { k: RKey; hand?: boolean }) {
  const t = useSceneTime(), a = ease(seg(t, 0.2, 1.4)), q = ease(seg(t, 1.6, 2.6)), S = sc(k);
  const b: Bx = { x0: -4.6, y0: -1.7, w: 5.4, h: 3.3, xr: [0, 8], yr: [0, 60] };
  const shown = Math.floor(a * S.n);
  return (
    <group>
      <Axes b={b} title="48 emails: links and ALL-CAPS words" xl="links in the email" yl="% of words in capitals" xt={[0, 2, 4, 6, 8]} yt={[10, 20, 30, 40, 50]} grid={false}>
        <RD b={b} x0={S.mx} x1={8} y0={S.my} y1={60} color={COL.grn} opacity={0.08} z={0.01} />
        <RD b={b} x0={0} x1={S.mx} y0={0} y1={S.my} color={COL.grn} opacity={0.08} z={0.01} />
        <RD b={b} x0={0} x1={S.mx} y0={S.my} y1={60} color={COL.red} opacity={0.08} z={0.01} />
        <RD b={b} x0={S.mx} x1={8} y0={0} y1={S.my} color={COL.red} opacity={0.08} z={0.01} />
        <Seg a={[bx(b, S.mx), by(b, 0)]} b={[bx(b, S.mx), by(b, 60)]} color="#94a3b8" width={1.4} dashed />
        <Seg a={[bx(b, 0), by(b, S.my)]} b={[bx(b, 8), by(b, S.my)]} color="#94a3b8" width={1.4} dashed />
        {S.pts.map((p, i) => (i % 6 === 0 && q > 0 ? <RD key={`r${i}`} b={b} x0={Math.min(p.x, S.mx)} x1={Math.max(p.x, S.mx)} y0={Math.min(p.y, S.my)} y1={Math.max(p.y, S.my)} color={(p.x - S.mx) * (p.y - S.my) > 0 ? COL.grn : COL.red} opacity={0.22 * q} z={0.02} /> : null))}
        {S.pts.map((p, i) => (i < shown ? <Dot key={i} p={[bx(b, p.x), by(b, p.y)]} r={0.065} color={(p.x - S.mx) * (p.y - S.my) > 0 ? COL.grn : COL.red} /> : null))}
        <Dot p={[bx(b, S.mx), by(b, S.my)]} r={0.1} color={COL.ink} z={0.12} />
      </Axes>
      {hand ? (() => {
        const four = [0, 6, 12, 18].map((i) => S.pts[i]), mk = (v: number, m: number) => v - m;
        return (
          <StepCard position={[CX + 0.9, 1.0, 0]} tone="teal" title="covariance by hand: four emails" times={[0.3, 2.0, 2.6, 3.2, 3.8, 4.6]} rows={[
            `means: x̄ = ${f2(S.mx)} links, ȳ = ${f2(S.my)} % caps`,
            ...four.map((q, i) => `#${i + 1}: (${f2(q.x)}−${f2(S.mx)})·(${f2(q.y)}−${f2(S.my)}) = ${f2(mk(q.x, S.mx) * mk(q.y, S.my))}`),
            `average of all ${S.n} products = ${f2(S.cov)}`,
          ]} />
        );
      })() : (
      <DataCard position={[CX, 1.0, 0]} tone="teal" title="covariance and correlation"
        rows={['cov = average of (x − x̄)(y − ȳ)', `cov = ${f2(S.cov)}`, `σx = ${f2(S.sx)},  σy = ${f2(S.sy)}`, `ρ = cov / (σx σy) = ${f2(S.corr)}`]} />
      )}
      <DataCard position={[CX, -1.65, 0]} tone="slate" title="how to read it" rows={['green boxes: both above or both below', 'their mean: positive product', 'red boxes: opposite sides: negative', k === 'curve' ? 'ρ = 0, yet a clear curve' : 'ρ is always between −1 and 1']} />
    </group>
  );
}
type CovMv = 'hand' | RKey;
export function CovMovie() {
  return <CycleMovie<CovMv> keys={['hand', ...RHOS]} auto={['hand', '0.9', '0', '-0.9', 'curve']} camera={CAM} label="Relationship" dur={(k) => (k === 'hand' ? 6.4 : 3.4)}
    cap={(k) => (k === 'hand' ? '1 · Worked example: four emails, four products' : `Correlation ρ = ${f2(sc(k as RKey).corr)}`)}
    name={(k) => (k === 'hand' ? 'by hand' : k === 'curve' ? 'a curve' : `ρ = ${k}`)} render={(k) => <CovScene k={k === 'hand' ? '0.9' : (k as RKey)} hand={k === 'hand'} />} />;
}

/* ================= 10. law of large numbers ================= */
/** worked by hand: the first emails, one at a time, and the running share of spam */
function LlnHandScene() {
  const t = useSceneTime(), p = 0.2, M = 7;
  const drawsOf = (run: [number, number][]) => Array.from({ length: M }, (_, i) => Math.round((i + 1) * run[LNS.indexOf(i + 1)][1] - i * (i === 0 ? 0 : run[LNS.indexOf(i)][1])));
  const all = llnOf(p).runs, spamIn = all.map((r) => drawsOf(r).reduce((a, c) => a + c, 0));
  const pick = Math.max(0, spamIn.findIndex((c) => c >= 2 && c <= 3) >= 0 ? spamIn.findIndex((c) => c >= 2 && c <= 3) : spamIn.findIndex((c) => c >= 1));
  const run = all[pick], draws = drawsOf(run);
  const mean = (n: number) => run[LNS.indexOf(n)][1];
  const b: Bx = { x0: -4.6, y0: -1.9, w: 5.4, h: 2.3, xr: [0.4, M + 0.6], yr: [0, 1] };
  const on = (i: number) => t >= 0.8 + i * 0.9;
  return (
    <group>
      {draws.map((d, i) => on(i) && (
        <group key={i}>
          <mesh position={[-4.2 + i * 0.75, 1.85, 0.05]}><circleGeometry args={[0.26, 24]} /><meshBasicMaterial color={d ? COL.red : COL.blu} toneMapped={false} /></mesh>
          <Label position={[-4.2 + i * 0.75, 1.45, 0.1]} size={0.11} color={d ? COL.red : COL.blu}>{d ? 'spam' : 'good'}</Label>
        </group>
      ))}
      <Axes b={b} title="share of spam so far" xl="emails seen" yl="share" xt={Array.from({ length: M }, (_, i) => i + 1)} yt={[0.5, 1]}>
        <Seg a={[bx(b, 0.4), by(b, p)]} b={[bx(b, M + 0.6), by(b, p)]} color={COL.ink} width={1.4} dashed />
        {draws.map((_, i) => (on(i) ? <Dot key={i} p={[bx(b, i + 1), by(b, mean(i + 1))]} r={0.08} color={COL.vio} /> : null))}
      </Axes>
      <StepCard position={[4.1, 0.2, 0]} tone="teal" title="running share, by hand" times={[0.3, ...draws.map((_, i) => 0.8 + i * 0.9), 0.8 + M * 0.9]} rows={[
        `true spam rate is ${p}, but we start blind`,
        ...draws.map((d, i) => `email ${i + 1}: ${d ? 'spam' : 'good'} → ${draws.slice(0, i + 1).reduce((a, c) => a + c, 0)}/${i + 1} = ${f2(mean(i + 1))}`),
        'early shares jump around; more emails calm them',
      ]} />
    </group>
  );
}
function LlnScene({ p, runs }: { p: number; runs: 1 | 5 }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 4.2)), nNow = Math.max(1, Math.round(Math.pow(10, Math.log10(LLN_MAX) * g)));
  const L = llnOf(p), b: Bx = { x0: -4.6, y0: -1.7, w: 5.4, h: 3.3, xr: [0, Math.log10(LLN_MAX)], yr: [0, 1] };
  const colors = [COL.vio, COL.org, COL.teal, COL.blu, COL.red];
  const idx = LLN_NS.filter((n) => n <= nNow).length;
  const band = (x: number) => p + 2 * Math.sqrt((p * (1 - p)) / Math.pow(10, x));
  const bandLo = (x: number) => p - 2 * Math.sqrt((p * (1 - p)) / Math.pow(10, x));
  const cur = L.runs.slice(0, runs).map((r) => r[Math.max(0, idx - 1)][1]);
  return (
    <group>
      <Axes b={b} title="running share of spam among the emails seen so far" xl="emails seen (log scale)" yl="share that is spam" ylr xt={[[0, '1'], [1, '10'], [2, '100'], [3, '1000']]} yt={[0.2, 0.4, 0.6, 0.8, 1]}>
        <Curve b={b} f={band} color="#cbd5e1" width={1.4} n={80} />
        <Curve b={b} f={bandLo} color="#cbd5e1" width={1.4} n={80} />
        <Seg a={[bx(b, 0), by(b, p)]} b={[bx(b, b.xr[1]), by(b, p)]} color={COL.ink} width={1.6} dashed />
        {L.runs.slice(0, runs).map((r, i) => <Poly key={i} b={b} xy={r.slice(0, idx).map(([n, m]): [number, number] => [Math.log10(n), m])} color={colors[i]} width={2.2} />)}
        <Label position={[bx(b, 3.3), by(b, p) + 0.14, 0.1]} size={0.11} color={COL.ink} anchorX="right">{`true rate ${p}`}</Label>
      </Axes>
      <DataCard position={[CX, 1.0, 0]} tone="teal" title="law of large numbers"
        rows={[`emails seen n = ${nNow}`, ...cur.slice(0, 1).map((m) => `share of run 1 = ${f3(m)}`), `grey band: ±2 √(p(1−p)/n)`, `band now: ± ${f3(2 * Math.sqrt((p * (1 - p)) / nNow))}`]} />
      <DataCard position={[CX, -1.65, 0]} tone="slate" title="what it promises" rows={['the average of n draws settles', `on the true value ${p}`, 'the wobble shrinks like 1/√n', 'no run is ever "due" to correct']} />
    </group>
  );
}
export function LlnMovie() {
  const [p, setP] = useState<number>(0.2);
  const [runs, setRuns] = useState<1 | 5>(5);
  const { hand, onEnd, pills } = useHandLead();
  if (hand) return <Movie3D key="hand" duration={9.4} once camera={CAM} onEnd={onEnd} caption={() => '1 · Worked example: the first seven emails'} controls={pills}><LlnHandScene /></Movie3D>;
  return (
    <Movie3D key={`${p}-${runs}`} duration={5.0} once camera={CAM} caption={() => 'More emails: runs squeeze to the true rate'}
      controls={<>{pills}<Pills label="True spam rate" opts={[...LLN_PS] as number[]} value={p} set={setP} name={(v) => `rate ${v}`} /><Pills label="Runs" opts={[1, 5] as const} value={runs} set={setRuns} name={(v) => (v === 1 ? 'one run' : 'five runs')} /></>}>
      <LlnScene p={p} runs={runs} />
    </Movie3D>
  );
}

/* ================= 11. central limit theorem ================= */
const niceStep = (r: number) => { const raw = r / 6, m = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / m; return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * m; };
/** worked by hand: the sum of two emails from the one-email probabilities */
function CltHandScene() {
  const t = useSceneTime(), pb = CLT_BASE.p, pm = cltOf(2).pmf, K = 4;
  const b: Bx = { x0: -4.6, y0: -1.7, w: 5.4, h: 3.3, xr: [-0.7, 8.7], yr: [0, 0.4] };
  const shown = (k: number) => ease(seg(t, 2.2 + k * 1.0, 3.0 + k * 1.0));
  const term = (k: number) => Array.from({ length: pb.length }, (_, i) => [i, k - i] as [number, number]).filter(([, j]) => j >= 0 && j < pb.length);
  return (
    <group>
      <Axes b={b} title="total links in 2 emails" xl="sum of 2 draws" yl="probability" xt={[0, 1, 2, 3, 4, 5, 6, 7, 8]} yt={[0.1, 0.2, 0.3, 0.4]}>
        {pb.map((v, k) => <RD key={`o${k}`} b={b} x0={k - 0.42} x1={k - 0.05} y0={0} y1={v * ease(seg(t, 0.4, 1.4))} color="#94a3b8" opacity={0.6} />)}
        {pm.map((v, k) => (k <= K - 1 ? <RD key={k} b={b} x0={k + 0.05} x1={k + 0.42} y0={0} y1={v * shown(k)} color={COL.vio} opacity={0.8} /> : null))}
      </Axes>
      <Label position={[bx(b, 2.2), by(b, 0.37), 0.1]} size={0.11} color="#64748b" anchorX="left">grey: one email    purple: sum of two</Label>
      <StepCard position={[3.8, 0.6, 0]} tone="violet" title="P(sum of two = k), by hand" times={[0.3, ...Array.from({ length: K }, (_, k) => 2.2 + k * 1.0)]} rows={[
        `one email: ${pb.map((v, i) => `P(${i}) = ${f2(v)}`).slice(0, 3).join(', ')} …`,
        ...Array.from({ length: K }, (_, k) => `P(${k}) = ${term(k).map(([i, j]) => `${f2(pb[i])}·${f2(pb[j])}`).join(' + ')} = ${f2(pm[k])}`),
      ]} />
    </group>
  );
}
function CltScene({ n }: { n: number }) {
  const t = useSceneTime(), a = ease(seg(t, 0.3, 1.8)), c = ease(seg(t, 2.0, 3.0)), C = cltOf(n);
  const lo = C.mean - 4.2 * C.sd, hi = C.mean + 4.2 * C.sd, ymax = Math.ceil(Math.max(...C.pmf, pdfN(C.mean, C.mean, C.sd)) * 120) / 100;
  const b: Bx = { x0: -4.6, y0: -1.7, w: 5.4, h: 3.3, xr: [lo, hi], yr: [0, ymax] };
  const st = niceStep(hi - lo), xt: Tick[] = []; for (let v = Math.ceil(lo / st) * st; v <= hi; v += st) if (v >= 0) xt.push(Math.round(v));
  const yt = [0.1, 0.2, 0.3, 0.4].filter((v) => v < ymax);
  const w = Math.min(0.9, (b.w / (hi - lo)) * 0.9 * (hi - lo) / b.w);
  return (
    <group>
      <Axes b={b} title={`total number of links in ${n} email${n > 1 ? 's' : ''}`} xl={`sum of ${n} draws`} yl="probability" xt={xt} yt={yt}>
        {C.pmf.map((v, k) => (k >= lo - 1 && k <= hi + 1 ? <RD key={k} b={b} x0={Math.max(lo, k - w / 2)} x1={Math.min(hi, k + w / 2)} y0={0} y1={Math.min(ymax, v * a)} color={COL.vio} opacity={0.7} /> : null))}
        <Curve b={b} f={(x) => pdfN(x, C.mean, C.sd) * c} color={COL.red} width={2.6} n={160} />
      </Axes>
      <DataCard position={[CX, 1.0, 0]} tone="violet" title={`sum of n = ${n}`}
        rows={[`mean n·μ = ${f2(C.mean)}`, `sd σ√n = ${f2(C.sd)}`, `skew = ${f2(C.skew)} (0 = symmetric)`, `largest gap to the bell: ${f3(C.gap)}`]} />
      <DataCard position={[CX, -1.65, 0]} tone="slate" title="central limit theorem" rows={['one email: lopsided (many 0s)', 'add more and more: the total', 'turns into a bell, whatever the', 'shape you started with']} />
    </group>
  );
}
type CltMv = 'hand' | number;
export function CltMovie() {
  return <CycleMovie<CltMv> keys={['hand', ...CLT_N]} start="hand" camera={CAM} label="Emails added" dur={(k) => (k === 'hand' ? 8.0 : 3.4)}
    cap={(k) => (k === 'hand' ? '1 · Worked example: add two emails by hand, term by term' : `Sum of ${k}: bars exact, red = bell curve`)}
    name={(k) => (k === 'hand' ? 'by hand' : `n = ${k}`)} render={(k) => (k === 'hand' ? <CltHandScene /> : <CltScene n={k as number} />)} />;
}

/* ================= 12. sampling and confidence intervals ================= */
/** worked by hand: one sample of 100 emails, one interval */
function CiHandScene() {
  const t = useSceneTime(), n = 100, L = ciOf(n).levels[1], v = L.iv[0], se = Math.sqrt((v.ph * (1 - v.ph)) / n), h = L.z * se;
  const b: Bx = { x0: -4.6, y0: -1.7, w: 5.4, h: 3.3, xr: [-0.05, 0.65], yr: [0, 4] };
  const d = ease(seg(t, 0.8, 1.6)), w = ease(seg(t, 3.6, 4.8));
  return (
    <group>
      <Axes b={b} title="one study of 100 emails" xl="estimated rate (dashed = true 0.20)" xt={[0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6]} grid={false}>
        <Seg a={[bx(b, CI_TRUE), by(b, 0)]} b={[bx(b, CI_TRUE), by(b, 4)]} color={COL.ink} width={1.8} dashed />
        {d > 0 && <Dot p={[bx(b, v.ph), by(b, 2) ]} r={0.12 * d} color={COL.org} />}
        {w > 0 && <Seg a={[bx(b, v.ph - h * w), by(b, 2)]} b={[bx(b, v.ph + h * w), by(b, 2)]} color={v.hit ? COL.grn : COL.red} width={4} />}
        {d > 0.9 && <Label position={[bx(b, v.ph), by(b, 2) + 0.3, 0.1]} size={0.12} color={COL.org}>{`p̂ = ${f2(v.ph)}`}</Label>}
      </Axes>
      <StepCard position={[4.1, 0.5, 0]} tone="teal" title="a 95% interval, by hand" times={[0.3, 0.9, 2.2, 3.4, 4.8, 5.6]} rows={[
        `${n} emails, ${Math.round(v.ph * n)} are spam`,
        `p̂ = ${Math.round(v.ph * n)} / ${n} = ${f2(v.ph)}`,
        `se = √(p̂(1−p̂)/n) = √(${f2(v.ph)}·${f2(1 - v.ph)}/${n}) = ${f3(se)}`,
        `margin = 1.96 × ${f3(se)} = ${f3(h)}`,
        `interval ${f2(v.ph)} ± ${f3(h)} = ${f2(v.lo)} to ${f2(v.hi)}`,
        v.hit ? `contains the true 0.20: this study caught it` : `misses the true 0.20: this study missed it`,
      ]} />
    </group>
  );
}
function CiScene({ n, li }: { n: number; li: number }) {
  const t = useSceneTime(), a = ease(seg(t, 0.3, 3.0)), shown = Math.floor(a * CI_COUNT), C = ciOf(n), L = C.levels[li];
  const b: Bx = { x0: -4.6, y0: -1.7, w: 5.4, h: 3.3, xr: [-0.05, 0.65], yr: [0, CI_COUNT + 1] };
  const cl = (v: number) => Math.max(b.xr[0], Math.min(b.xr[1], v));
  const hits = L.iv.slice(0, shown).filter((v) => v.hit).length;
  return (
    <group>
      <Axes b={b} title={`${CI_COUNT} samples of ${n} emails each`} xl="estimated rate (dashed = true 0.20)" xt={[0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6]} grid={false}>
        <Seg a={[bx(b, CI_TRUE), by(b, 0)]} b={[bx(b, CI_TRUE), by(b, CI_COUNT + 1)]} color={COL.ink} width={1.8} dashed />
        {L.iv.map((v, i) => (i < shown ? (
          <group key={i}>
            <Seg a={[bx(b, cl(v.lo)), by(b, i + 1)]} b={[bx(b, cl(v.hi)), by(b, i + 1)]} color={v.hit ? COL.grn : COL.red} width={1.6} />
            <Dot p={[bx(b, v.ph), by(b, i + 1)]} r={0.03} color={v.hit ? COL.grn : COL.red} />
          </group>
        ) : null))}
      </Axes>
      <DataCard position={[CX, 1.0, 0]} tone="teal" title={`${L.name} confidence interval`}
        rows={[`estimate ± ${L.z} × √(p̂(1−p̂)/n)`, `typical width ${f2(L.width)}`, `green = contains 0.20, red = misses`, `so far: ${hits} of ${shown} contain it`, `all 40: ${L.covered} contain it (${pc(L.covered / CI_COUNT, 0)})`]} />
      <DataCard position={[CX, -1.65, 0]} tone="slate" title="what 95% means" rows={['not "95% sure about this one"', 'but: a method that covers the truth', 'in about 95 of 100 repeated studies', 'more emails: narrower intervals']} />
    </group>
  );
}
export function CiMovie() {
  const [n, setN] = useState<number>(100);
  const [li, setLi] = useState(1);
  const { hand, onEnd, pills } = useHandLead();
  if (hand) return <Movie3D key="hand" duration={8.0} once camera={CAM} onEnd={onEnd} caption={() => '1 · Worked example: one study, one interval'} controls={pills}><CiHandScene /></Movie3D>;
  return (
    <Movie3D key={`${n}-${li}`} duration={3.6} once camera={CAM} caption={() => `Forty studies: ${CI_LEVELS[li].name} intervals catch the truth`}
      controls={<>{pills}<Pills label="Sample size" opts={[...CI_SAMPLES] as number[]} value={n} set={setN} name={(v) => `${v} emails`} /><Pills label="Confidence" opts={[0, 1, 2] as number[]} value={li} set={setLi} name={(v) => CI_LEVELS[v].name} /></>}>
      <CiScene n={n} li={li} />
    </Movie3D>
  );
}

/* ================= 13. hypothesis test and p-value ================= */
function HypScene({ obs, hand = false }: { obs: number; hand?: boolean }) {
  const t = useSceneTime(), a = ease(seg(t, 0.3, 1.5)), tail = ease(seg(t, 1.8, 2.8)), Hh = hyp(obs);
  const b: Bx = { x0: -4.6, y0: -1.7, w: 5.4, h: 3.3, xr: [28.4, 50.6], yr: [0, 0.16] };
  return (
    <group>
      <Axes b={b} title="if nothing changed (still 80% caught)" xl="spam caught out of 50" yl="probability" xt={[30, 35, 40, 45, 50]} yt={[0.04, 0.08, 0.12, 0.16]}>
        {H_PMF.map((v, k) => (k >= 29 ? <RD key={k} b={b} x0={k - 0.4} x1={k + 0.4} y0={0} y1={v * a} color={hand ? (k >= obs && t >= 1.8 + (k - obs) * 0.9 ? COL.red : '#94a3b8') : k >= obs ? COL.red : '#94a3b8'} opacity={hand ? 0.8 : k >= obs ? 0.4 + 0.5 * tail : 0.7} /> : null))}
        <Seg a={[bx(b, obs - 0.5), by(b, 0)]} b={[bx(b, obs - 0.5), by(b, 0.16)]} color={COL.org} width={2.4} />
        <Label position={[bx(b, obs - 0.5) + 0.08, by(b, 0.15), 0.1]} size={0.12} color={COL.org} anchorX="left">{`seen: ${obs}`}</Label>
        <Seg a={[bx(b, H_CRIT - 0.5), by(b, 0)]} b={[bx(b, H_CRIT - 0.5), by(b, 0.16)]} color={COL.ink} width={1.4} dashed />
        <Label position={[bx(b, H_CRIT - 0.5) - 0.08, by(b, 0.15), 0.1]} size={0.11} color={COL.ink} anchorX="right">{`5% tail from ${H_CRIT}`}</Label>
      </Axes>
      {hand ? (() => {
        const ks = Array.from({ length: H_N - obs + 1 }, (_, i) => obs + i);
        return (
          <StepCard position={[CX + 0.8, 0.45, 0]} tone="rose" title={`p-value of ${obs} caught, by hand`} times={[0.3, ...ks.map((_, i) => 1.8 + i * 0.9), 1.8 + ks.length * 0.9, 2.6 + ks.length * 0.9]} rows={[
            `if nothing changed, P(k) from the binomial`,
            ...ks.map((k) => `P(${k}) = ${H_PMF[k].toFixed(4)}`),
            `p = P(≥ ${obs}) = ${f3(Hh.p)}`,
            Hh.reject ? `below ${H_ALPHA}: reject the null` : `above ${H_ALPHA}: not convincing`,
          ]} />
        );
      })() : (
      <DataCard position={[CX, 1.0, 0]} tone={Hh.reject ? 'rose' : 'teal'} title="the p-value"
        rows={[`null: success rate stays ${H_P0}`, `expected ${H_MEAN} ± ${f2(H_SD)}`, `seen ${obs} (${pc(Hh.rate, 0)})`, `p = P(${obs} or more | null) = ${f3(Hh.p)}`, Hh.reject ? `below ${H_ALPHA}: reject the null` : `above ${H_ALPHA}: not convincing`]} />
      )}
      {!hand && (
        <DataCard position={[CX, -1.65, 0]} tone="slate" title="careful" rows={['red area = how often chance alone', 'looks this good or better', 'it is NOT the chance the null is true']} />
      )}
    </group>
  );
}
type HypMv = 'hand' | number;
export function HypMovie() {
  return <CycleMovie<HypMv> keys={['hand', ...H_OBS]} auto={['hand', 42, 44, 46, 48]} camera={CAM} label="Spam caught" dur={(k) => (k === 'hand' ? 8.0 : 3.6)}
    cap={(k) => (k === 'hand' ? '1 · Worked example: add up the tail for 46 of 50' : `Red tail: chance of ${k}+ if nothing changed`)}
    name={(k) => (k === 'hand' ? 'by hand' : `${k} of 50`)} render={(k) => <HypScene obs={k === 'hand' ? 46 : (k as number)} hand={k === 'hand'} />} />;
}

/* ================= 14. maximum likelihood ================= */
const MLE_TRY = [0.1, 0.2, 0.4];
function MleScene({ n, log, hand = false }: { n: number; log: boolean; hand?: boolean }) {
  const t = useSceneTime(), M = mleOf(n), th = hand ? MLE_TRY[Math.min(2, Math.floor(Math.max(0, t - 1.0) / 1.8))] : lerp(0.03, M.theta, ease(seg(t, 0.6, 3.2)));
  const b: Bx = { x0: -4.6, y0: -1.7, w: 5.4, h: 3.3, xr: [0, 0.6], yr: log ? [-8, 0.4] : [0, 1.05] };
  const fy = (x: number) => (log ? Math.max(-8, ll(M.k, M.n, Math.max(1e-6, Math.min(1 - 1e-6, x))) - M.best) : M.rel(x));
  const yt: Tick[] = log ? [-6, -4, -2, 0] : [0.25, 0.5, 0.75, 1];
  return (
    <group>
      <Axes b={b} title={`how well each spam rate θ explains ${M.k} spam in ${M.n} emails`} xl="guessed spam rate θ" yl={log ? 'log-likelihood (best = 0)' : 'likelihood (best = 1)'} ylr xt={[0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6]} yt={yt}>
        <Curve b={b} f={fy} color={COL.vio} width={3} n={240} />
        <Seg a={[bx(b, th), by(b, b.yr[0])]} b={[bx(b, th), by(b, fy(th))]} color={COL.org} width={1.4} dashed />
        <Dot p={[bx(b, th), by(b, fy(th))]} r={0.1} color={COL.org} />
        <Seg a={[bx(b, M.theta), by(b, b.yr[0])]} b={[bx(b, M.theta), by(b, b.yr[1])]} color={COL.grn} width={1.2} dashed />
      </Axes>
      {hand ? (
        <StepCard position={[CX + 0.9, 1.0, 0]} tone="violet" title="how well does each θ explain the data?" times={[0.3, 1.0, 2.8, 4.6, 6.0]} rows={[
          `data: ${M.k} spam in ${M.n} emails`,
          ...MLE_TRY.map((q) => `θ = ${q}: ${q}^${M.k} · ${f2(1 - q)}^${M.n - M.k} = ${(q ** M.k * (1 - q) ** (M.n - M.k)).toFixed(4)}`),
          `best is θ = ${M.k}/${M.n} = ${f2(M.theta)}`,
        ]} />
      ) : (
        <DataCard position={[CX, 1.0, 0]} tone="violet" title="maximum likelihood"
        rows={[`try θ = ${f2(th)}`, log ? `log-likelihood = ${f2(ll(M.k, M.n, th) - M.best)}` : `likelihood = ${f2(M.rel(th))}`, `peak at θ = ${M.k}/${M.n} = ${f2(M.theta)}`, `curve is above half within ± ${f3(M.half)}`]} />
      )}
      <DataCard position={[CX, -1.65, 0]} tone="slate" title="why the log" rows={['L(θ) = θ^k (1−θ)^(n−k) is a product;', 'the log turns it into a sum, same peak', 'training a model maximises this', 'more data: a sharper peak']} />
    </group>
  );
}
export function MleMovie() {
  const [n, setN] = useState<number>(100);
  const [log, setLog] = useState(false);
  const { hand, onEnd, pills } = useHandLead();
  if (hand) return <Movie3D key="hand" duration={8.0} once camera={CAM} onEnd={onEnd} caption={() => '1 · Worked example: three values of θ, 2 spam in 10'} controls={pills}><MleScene n={10} log={false} hand /></Movie3D>;
  return (
    <Movie3D key={`${n}-${log}`} duration={3.6} once camera={CAM} caption={() => 'Slide θ to the most likely value'}
      controls={<>{pills}<Pills label="Data" opts={MLE_DATA.map((d) => d.n as number)} value={n} set={setN} name={(v) => `${mleOf(v).k} spam in ${v}`} /><Pills label="Curve" opts={['lik', 'log'] as const} value={log ? 'log' : 'lik'} set={(v) => setLog(v === 'log')} name={(v) => (v === 'lik' ? 'likelihood' : 'log-likelihood')} /></>}>
      <MleScene n={n} log={log} />
    </Movie3D>
  );
}

/* ================= 15. MAP and priors ================= */
function MapScene({ pk, n, hand = false }: { pk: string; n: number; hand?: boolean }) {
  const t = useSceneTime(), M = mapOf(pk, n), pr = PRIORS.find((p) => p.key === pk)!;
  const g1 = seg(t, 0.2, 1.1), g2 = seg(t, 1.3, 2.2), g3 = seg(t, 2.4, 3.4);
  const b: Bx = { x0: -4.6, y0: -1.7, w: 5.4, h: 3.3, xr: [0, 1], yr: [0, 1.15] };
  const F = M.f;
  return (
    <group>
      <Axes b={b} title="belief about the spam rate θ (each curve scaled to its own peak)" xl="spam rate θ" xt={[0, 0.2, 0.4, 0.6, 0.8, 1]} yt={[]}>
        <Curve b={b} f={(x) => F(x).pr * M.scalePr} to={ease(g1)} color="#94a3b8" width={3} n={200} />
        <Curve b={b} f={(x) => F(x).lik} to={ease(g2)} color={COL.blu} width={3} n={200} />
        <Curve b={b} f={(x) => F(x).po * M.scalePo} to={ease(g3)} color={COL.vio} width={3.6} n={200} />
        {g3 > 0.99 && <Seg a={[bx(b, M.map), by(b, 0)]} b={[bx(b, M.map), by(b, 1.1)]} color={COL.vio} width={1.6} dashed />}
        {g2 > 0.99 && <Seg a={[bx(b, M.mle), by(b, 0)]} b={[bx(b, M.mle), by(b, 1.05)]} color={COL.blu} width={1.2} dashed />}
        <Label position={[bx(b, 0.98), by(b, 1.1), 0.1]} size={0.11} color="#64748b" anchorX="right">prior (before the data)</Label>
        <Label position={[bx(b, 0.98), by(b, 1.0), 0.1]} size={0.11} color={COL.blu} anchorX="right">likelihood (the data)</Label>
        <Label position={[bx(b, 0.98), by(b, 0.9), 0.1]} size={0.11} color={COL.vio} anchorX="right">posterior (prior × likelihood)</Label>
      </Axes>
      {hand ? (() => {
        const pts = [M.priorMode, M.map, M.mle];
        return (
          <StepCard position={[CX + 0.9, 1.0, 0]} tone="violet" title="prior × likelihood, by hand" times={[0.3, 1.5, 2.8, 4.0, 4.8]} rows={[
            `data: ${M.k} spam in ${M.n}, prior: ${pr.name}`,
            ...pts.map((q, i) => { const v = M.f(q); return `θ = ${f2(q)}: ${f2(v.pr)} × ${f2(v.lik)} = ${f2(v.pr * v.lik)}${i === 0 ? '  (prior peak)' : i === 2 ? '  (data peak)' : '  (best)'}`; }),
            `the largest product is the MAP: ${f2(M.map)}`,
          ]} />
        );
      })() : (
        <DataCard position={[CX, 1.0, 0]} tone="violet" title={`prior: ${pr.name}`}
        rows={[`data: ${M.k} spam in ${M.n}`, `MLE = ${M.k}/${M.n} = ${f2(M.mle)}`, `MAP = ${f2(M.map)}`, pr.key === 'flat' ? 'a flat prior: MAP = MLE' : `prior peak = ${f2(M.priorMode)}`, pr.note]} />
      )}
      <DataCard position={[CX, -1.65, 0]} tone="slate" title="regularisation is a prior" rows={['MAP = argmax likelihood × prior', 'a Gaussian prior on weights adds', 'an L2 penalty (weight decay)', 'more data: the prior fades']} />
    </group>
  );
}
export function MapMovie() {
  const [pk, setPk] = useState('weak');
  const [n, setN] = useState<number>(10);
  const { hand, onEnd, pills } = useHandLead();
  if (hand) return <Movie3D key="hand" duration={7.4} once camera={CAM} onEnd={onEnd} caption={() => '1 · Worked example: prior × likelihood, three values'} controls={pills}><MapScene pk="weak" n={10} hand /></Movie3D>;
  return (
    <Movie3D key={`${pk}-${n}`} duration={3.8} once camera={CAM} caption={() => 'Posterior sits between prior and data'}
      controls={<>{pills}<Pills label="Prior" opts={PRIORS.map((p) => p.key)} value={pk} set={setPk} name={(v) => PRIORS.find((p) => p.key === v)!.name} /><Pills label="Data" opts={MAP_DATA.map((d) => d.n as number)} value={n} set={setN} name={(v) => `${MAP_DATA.find((d) => d.n === v)!.k} spam in ${v}`} /></>}>
      <MapScene pk={pk} n={n} />
    </Movie3D>
  );
}

/* ================= 16. entropy ================= */
function EntScene({ ek }: { ek: string }) {
  const t = useSceneTime(), a = ease(seg(t, 0.3, 1.5)), s = ease(seg(t, 1.8, 3.0)), E = ENT.find((e) => e.key === ek)!;
  const b1: Bx = { x0: -4.7, y0: -1.7, w: 2.4, h: 3.1, xr: [-0.6, 3.6], yr: [0, 1] };
  const b2: Bx = { x0: -1.9, y0: -1.7, w: 2.6, h: 3.1, xr: [-0.6, 3.6], yr: [0, 0.7] };
  const xt = CLASSES.map((c, k): Tick => [k, c]);
  return (
    <group>
      <Axes b={b1} title="how likely each class" ts={0.085} xt={xt} yt={[0.25, 0.5, 0.75, 1]}>
        {E.p.map((v, k) => <RD key={k} b={b1} x0={k - 0.32} x1={k + 0.32} y0={0} y1={v * a} color={COL.vio} opacity={0.75} />)}
        {E.p.map((v, k) => <Label key={`l${k}`} position={[bx(b1, k), by(b1, v * a) + 0.13, 0.1]} size={0.11} color={COL.ink}>{f2(v)}</Label>)}
      </Axes>
      <Axes b={b2} title="p × surprise (bits)" ts={0.085} xt={xt} yt={[0.2, 0.4, 0.6]}>
        {E.parts.map((v, k) => <RD key={k} b={b2} x0={k - 0.32} x1={k + 0.32} y0={0} y1={v * s} color={COL.org} opacity={0.8} />)}
        {E.parts.map((v, k) => (s > 0.9 ? <Label key={`l${k}`} position={[bx(b2, k), by(b2, v) + 0.13, 0.1]} size={0.11} color={COL.ink}>{f2(v)}</Label> : null))}
      </Axes>
      <StepCard times={[0.4, 1.0, 2.4, 3.0]} position={[CX, 1.0, 0]} tone="amber" title={`H = ${f2(E.H)} bits`}
        rows={['surprise of a class: −log₂ p', E.surprise.map((v) => f2(v)).join('   '), 'entropy = average surprise', E.parts.map((v) => f2(v)).join(' + ') + ` = ${f2(E.H)}`]} />
      <DataCard position={[CX, -1.65, 0]} tone="slate" title="reading it" rows={['0 bits: no uncertainty at all', '2 bits: four equal classes', 'also the fewest yes/no questions', 'needed to name the class']} />
    </group>
  );
}
export function EntropyMovie() {
  return <CycleMovie<string> keys={ENT.map((e) => e.key)} camera={CAM} label="Distribution" dur={() => 4.8} cap={() => 'Entropy = average surprise'}
    name={(v) => ENT.find((e) => e.key === v)!.name} render={(k) => <EntScene ek={k} />} />;
}

/* ================= 17. cross-entropy, KL and log loss ================= */
function CeScene({ tk, mk, hand = false }: { tk: string; mk: string; hand?: boolean }) {
  const t = useSceneTime(), a = ease(seg(t, 0.3, 1.5)), s = ease(seg(t, 1.8, 3.0)), C = CE.find((c) => c.truth === tk && c.model === mk)!;
  const b1: Bx = { x0: -4.7, y0: -1.7, w: 2.6, h: 3.1, xr: [-0.6, 3.6], yr: [0, 1] };
  const b2: Bx = { x0: -1.4, y0: -1.7, w: 2.2, h: 3.1, xr: [-0.6, 2.6], yr: [0, 6] };
  const xt = CLASSES.map((c, k): Tick => [k, c]);
  return (
    <group>
      <Axes b={b1} title="p grey, q orange" ts={0.085} xt={xt} yt={[0.25, 0.5, 0.75, 1]}>
        {C.p.map((v, k) => <RD key={`p${k}`} b={b1} x0={k - 0.34} x1={k - 0.02} y0={0} y1={v * a} color="#64748b" opacity={0.8} />)}
        {C.q.map((v, k) => <RD key={`q${k}`} b={b1} x0={k + 0.02} x1={k + 0.34} y0={0} y1={v * a} color={COL.org} opacity={0.85} />)}
      </Axes>
      <Axes b={b2} title="the bill, in bits" xt={[[0, 'H(p)'], [1, 'KL'], [2, 'CE']]} yt={[1, 2, 3, 4, 5, 6]}>
        <RD b={b2} x0={-0.32} x1={0.32} y0={0} y1={C.H * s} color={COL.vio} opacity={0.8} />
        <RD b={b2} x0={0.68} x1={1.32} y0={0} y1={C.kl * s} color={COL.red} opacity={0.8} />
        <RD b={b2} x0={1.68} x1={2.32} y0={0} y1={C.H * s} color={COL.vio} opacity={0.8} />
        <RD b={b2} x0={1.68} x1={2.32} y0={C.H * s} y1={(C.H + C.kl) * s} color={COL.red} opacity={0.8} />
        {s > 0.9 && <Label position={[bx(b2, 2), by(b2, C.ce) + 0.14, 0.1]} size={0.12} color={COL.ink}>{f2(C.ce)}</Label>}
      </Axes>
      {hand ? (
        <StepCard position={[CX + 0.9, 0.6, 0]} tone="rose" title={`${MODELS[mk].name}: CE term by term`} times={[0.4, 1.0, 1.6, 2.2, 2.8, 3.6, 4.4]} rows={[
          'CE = −Σ p · log₂ q, one class at a time',
          ...C.p.map((pv, k) => `${CLASSES[k]}: −${f2(pv)}·log₂(${f2(C.q[k])}) = ${f2(pv > 0 ? -pv * Math.log2(C.q[k]) : 0)}`),
          `CE = ${f2(C.ce)} bits`,
          `H(p) = ${f2(C.H)}, so KL = ${f2(C.ce)} − ${f2(C.H)} = ${f2(C.kl)}`,
        ]} />
      ) : (
        <DataCard position={[CX, 1.0, 0]} tone="rose" title={MODELS[mk].name}
        rows={['CE = −Σ p log₂ q', `H(p) = ${f2(C.H)}  (floor)`, `KL(p ‖ q) = ${f2(C.kl)}  (the extra)`, `cross-entropy = ${f2(C.ce)} bits`]} />
      )}
      {!hand && (
        <DataCard position={[CX, -1.65, 0]} tone="slate" title={tk === 'one' ? 'one email = log loss' : 'over the whole inbox'}
        rows={tk === 'one' ? ['p is one-hot, so H = 0 and', `CE = −log q(spam) = ${f2(-Math.log2(C.q[0]))} bits`, `= ${f2(-Math.log(C.q[0]))} nats: the log loss`, 'a library reports'] : ['CE = H + KL, so the loss never', 'goes below the entropy; the gap', 'above it is the model\'s error', 'minimise CE = minimise KL']} />
      )}
    </group>
  );
}
export function CeMovie() {
  const [tk, setTk] = useState('inbox');
  const [mk, setMk] = useState('wrong');
  const { hand, onEnd, pills } = useHandLead();
  if (hand) return <Movie3D key="hand" duration={7.0} once camera={CAM} onEnd={onEnd} caption={() => '1 · Worked example: cross-entropy, class by class'} controls={pills}><CeScene tk="inbox" mk="unsure" hand /></Movie3D>;
  return (
    <Movie3D key={`${tk}-${mk}`} duration={3.4} once camera={CAM} caption={() => 'Cross-entropy = entropy + price of error'}
      controls={<>{pills}<Pills label="Truth" opts={TRUTHS.map((x) => x.key)} value={tk} set={setTk} name={(v) => TRUTHS.find((x) => x.key === v)!.name} /><Pills label="Model" opts={Object.keys(MODELS)} value={mk} set={setMk} name={(v) => MODELS[v].name} /></>}>
      <CeScene tk={tk} mk={mk} />
    </Movie3D>
  );
}
