/**
 * Naive Bayes / LDA / QDA as ONE continuous story (bayesStoryData.ts), same pattern as LogRegStory / KnnStory.
 *  0 listings → 1 split, then the training listings fly onto a (price gap, size) plot → 2 priors from class counts
 *  → 3 one bell curve per class per feature → 4 their product: axis-aligned contours → 5 posterior heat map + boundary
 *  → 6 predict a new listing, then check the held-out ones.
 * Plus stand-alone movies: Bayes' rule counted on a yes/no clue, where independence fails, text counts with Laplace
 * smoothing, the NB / LDA / QDA pills, and LDA as a projection.
 */
import { Edges, Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { nextOnEnd, startFirst } from './HandKit';
import { Label, type Vec3 } from '../parts';
import { at, Frame, Heat, mx, my, Pills, type Box } from './ml1Plot';
import {
  ACC, ALPHAS, BLIST, BOUNDARY, BTEST, BTRAIN, BVAL, CORNER, FAST, GAP_RANGE, HAM_MAILS, LR, LR_BOUNDARY, MODEL_KEYS, MODEL_NAME, NEW, NEWCALC,
  PROJ, POOLED, RULE, SIZE_RANGE, SLOW, SPAM_MAILS, TXT, VOCAB, MSG, diagCov, ellipse, pdf1, pFast, textScore, type BL, type Cls, type Cov, type ModelKey,
} from './bayesStoryData';

const INK = '#0f172a', POS = '#16a34a', NEG = '#dc2626', VIO = '#7c3aed', AMB = '#f59e0b', GREY = '#64748b';
const COL = (y: number) => (y ? POS : NEG), FILL = (y: number) => (y ? '#bbf7d0' : '#fecaca');
const B: Box = { x0: -0.3, y0: -0.5, w: 5.0, h: 2.6, xr: GAP_RANGE, yr: SIZE_RANGE };
const mix = (a: Vec3, b: Vec3, u: number): Vec3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const gridP = (i: number): Vec3 => [-4.2 + (i % 8) * 1.2, 1.15 - Math.floor(i / 8) * 1.25, 0];
const partIdx = (l: BL) => BLIST.filter((x) => x.part === l.part).indexOf(l);
const splitP = (l: BL): Vec3 => { const k = partIdx(l); return l.part === 'train' ? [-4.5 + (k % 4) * 1.0, 1.25 - Math.floor(k / 4) * 1.0, 0] : [l.part === 'val' ? 0.6 : 2.6, 1.25 - k * 1.0, 0]; };
const asideP = (l: BL): Vec3 => [l.part === 'val' ? -4.6 : -3.6, 1.55 - partIdx(l) * 0.5, 0];
const plotP = (l: BL, z = 0.05): Vec3 => at(B, l.gap, l.size, z);
const sg = (v: number) => `${v > 0 ? '+' : ''}${v}`;

/* bell-curve geometry: gap bells sit under the plot, size bells to its left; heights share one scale per axis */
const GAP_PEAK = Math.max(...[FAST, SLOW].map((c) => pdf1(c.mu[0], c.mu[0], c.vg)));
const SIZE_PEAK = Math.max(...[FAST, SLOW].map((c) => pdf1(c.mu[1], c.mu[1], c.vs)));
const BASE_Y = -2.2, BASE_X = B.x0 - 0.1, BELL_H = 0.8, BELL_W = 1.4;
const gapBell = (c: Cls, grow: number): Vec3[] => Array.from({ length: 91 }, (_, i) => { const g = GAP_RANGE[0] + (i / 90) * (GAP_RANGE[1] - GAP_RANGE[0]); return [mx(B, g), BASE_Y + (pdf1(g, c.mu[0], c.vg) / GAP_PEAK) * BELL_H * grow, 0.04] as Vec3; });
const sizeBell = (c: Cls, grow: number): Vec3[] => Array.from({ length: 91 }, (_, i) => { const s = SIZE_RANGE[0] + (i / 90) * (SIZE_RANGE[1] - SIZE_RANGE[0]); return [BASE_X - (pdf1(s, c.mu[1], c.vs) / SIZE_PEAK) * BELL_W * grow, my(B, s), 0.04] as Vec3; });

const HEAT: Record<ModelKey, (g: number, s: number) => number> = { nb: (g, s) => 1 - pFast('nb', g, s), lda: (g, s) => 1 - pFast('lda', g, s), qda: (g, s) => 1 - pFast('qda', g, s) };

function Card({ p, l, dot = 0, label = true, dim = false, scale = 1 }: { p: Vec3; l: BL; dot?: number; label?: boolean; dim?: boolean; scale?: number }) {
  const s = (0.32 + (l.size / 190) * 0.26) * scale * (1 - dot);
  return (
    <group position={p}>
      {s > 0.01 && (
        <group scale={s}>
          <mesh position={[0, 0.3, 0]}><boxGeometry args={[0.9, 0.6, 0.5]} /><meshStandardMaterial color={FILL(l.y)} transparent opacity={dim ? 0.35 : 1} /><Edges color={COL(l.y)} /></mesh>
          <mesh position={[0, 0.82, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[0.7, 0.45, 4]} /><meshStandardMaterial color="#e2e8f0" transparent opacity={dim ? 0.35 : 1} /></mesh>
        </group>
      )}
      {dot > 0 && <mesh position={[0, 0, 0.02]} scale={dot}><sphereGeometry args={[0.075, 16, 16]} /><meshStandardMaterial color={COL(l.y)} /></mesh>}
      {label && dot < 0.5 && <><Label position={[0, -0.14, 0.05]} size={0.085} color={INK}>{`${sg(l.gap)}%`}</Label><Label position={[0, -0.32, 0.05]} size={0.085} color={INK}>{`${l.size} m²`}</Label></>}
    </group>
  );
}
const Readout = ({ lines, p = [-4.8, -0.3, 0], size = 0.115 }: { lines: [string, string][]; p?: Vec3; size?: number }) => (
  <group position={p}>{lines.map(([txt, c], i) => <Label key={i} position={[0, -i * 0.28, 0]} size={size} color={c} anchorX="left">{txt}</Label>)}</group>
);
const Segs = ({ segs, b = B, color = INK, width = 2.4, dashed = false }: { segs: [number, number, number, number][]; b?: Box; color?: string; width?: number; dashed?: boolean }) => (
  segs.length ? <Line segments points={segs.flatMap((s) => [at(b, s[0], s[1], 0.05), at(b, s[2], s[3], 0.05)])} color={color} lineWidth={width} dashed={dashed} dashSize={0.08} gapSize={0.06} /> : null
);
const Ell = ({ mu, cov, k, color, grow = 1, width = 2, dashed = false }: { mu: [number, number]; cov: Cov; k: number; color: string; grow?: number; width?: number; dashed?: boolean }) => (
  <Line points={ellipse(mu, cov, k * grow).map(([g, s]) => at(B, g, s, 0.06))} color={color} lineWidth={width} dashed={dashed} dashSize={0.07} gapSize={0.05} />
);
function PlotFrame({ title }: { title: string }) {
  return (
    <Frame b={B} title={title}>
      <Label position={[B.x0 + B.w / 2, B.y0 - 0.55, 0]} size={0.11} color="#475569">asking price over estimate (%)</Label>
      {[-5, 5, 15, 25].map((v) => <Label key={v} position={[mx(B, v), B.y0 - 0.25, 0]} size={0.095} color="#64748b">{`${v}`}</Label>)}
      {[50, 100, 150].map((v) => <Label key={v} position={[B.x0 - 0.08, my(B, v), 0]} size={0.095} color="#64748b" anchorX="right">{`${v}`}</Label>)}
      <Label position={[B.x0 - 0.1, B.y0 + B.h + 0.55, 0]} size={0.11} color="#475569" anchorX="right">size (m²)</Label>
    </Frame>
  );
}
const Bells = ({ grow = 1 }: { grow?: number }) => (
  <group>
    {[FAST, SLOW].map((c) => (
      <group key={c.name}>
        <Line points={gapBell(c, grow)} color={COL(c.y)} lineWidth={2.4} />
        <Line points={sizeBell(c, grow)} color={COL(c.y)} lineWidth={2.4} />
      </group>
    ))}
    <Line points={[[mx(B, GAP_RANGE[0]), BASE_Y, 0.03], [mx(B, GAP_RANGE[1]), BASE_Y, 0.03]]} color="#cbd5e1" lineWidth={1} />
    <Line points={[[BASE_X, my(B, SIZE_RANGE[0]), 0.03], [BASE_X, my(B, SIZE_RANGE[1]), 0.03]]} color="#cbd5e1" lineWidth={1} />
  </group>
);

const f2 = (v: number) => v.toFixed(2), f1 = (v: number) => v.toFixed(1), pc = (v: number) => `${Math.round(v * 100)}%`;
const CAPS = ['24 listings: did each sell within 30 days?', 'Split first, then listings become points', 'The prior: how common is each class?', 'Each class gets a bell curve for each feature', 'Multiply the two bells: a cloud per class', 'Bayes\' rule everywhere: the posterior map', 'Predict a new listing, then check'];
const DUR = [2.4, 5.0, 3.2, 4.4, 4.0, 3.6, 5.0];

function Story({ phase }: { phase: number }) {
  const t = useSceneTime();
  const u1 = phase === 1 ? ease(seg(t, 0.3, 1.6)) : 1, u2 = phase === 1 ? ease(seg(t, 2.6, 4.2)) : 1;
  const plotIn = phase === 1 ? ease(seg(t, 2.6, 3.4)) : phase > 1 ? 1 : 0;
  const held = phase === 6 ? ease(seg(t, 2.4, 3.8)) : 0;
  const bell = phase === 3 ? ease(seg(t, 0.3, 2.2)) : 1, ell = phase === 4 ? ease(seg(t, 0.3, 2.0)) : 1;
  const pred = phase === 6 ? ease(seg(t, 0.3, 1.5)) : 0;
  const title = phase >= 5 ? 'P(sold fast | features): green side = fast' : 'training listings: green = sold fast, red = slow';
  return (
    <group>
      {phase >= 1 && (
        <group scale={[1, plotIn, 1]} position={[0, (1 - plotIn) * -1.6, 0]}>
          <PlotFrame title={title} />
          {phase >= 5 && <Heat b={B} f={HEAT.nb} res={64} />}
        </group>
      )}
      {BLIST.map((l, i) => {
        let p: Vec3 = gridP(i), dot = 0, dim = false, label = true;
        if (phase >= 1) p = mix(gridP(i), splitP(l), u1);
        if (phase >= 1 && l.part === 'train') { p = mix(mix(gridP(i), splitP(l), u1), plotP(l), u2); dot = u2; label = u2 < 0.5; }
        if (phase >= 1 && l.part !== 'train') {
          p = mix(mix(gridP(i), splitP(l), u1), asideP(l), u2); dim = u2 > 0.5; label = u2 < 0.5;
          if (held > 0) { p = mix(asideP(l), plotP(l), held); dot = held; dim = false; label = false; }
        }
        return <Card key={l.id} p={p} l={l} dot={dot} dim={dim} label={label} scale={phase >= 1 && l.part !== 'train' ? 0.8 : 1} />;
      })}
      {phase === 1 && u1 > 0.6 && t < 2.6 && <>
        <Label position={[-3.0, 1.95, 0]} size={0.14} color={INK}>{`training: ${BTRAIN.length} listings`}</Label>
        <Label position={[0.6, 1.95, 0]} size={0.14} color="#b45309">{`validation: ${BVAL.length}`}</Label>
        <Label position={[2.6, 1.95, 0]} size={0.14} color="#15803d">{`test: ${BTEST.length}`}</Label>
      </>}
      {phase >= 1 && u2 > 0.5 && <Label position={[-4.1, 1.95, 0]} size={0.12} color="#64748b">held out (not trained on)</Label>}

      {phase === 2 && (() => {
        const g = ease(seg(t, 0.4, 1.6));
        return <>
          {[FAST, SLOW].map((c, k) => (
            <group key={c.name} position={[-4.8, -0.5 - k * 0.55, 0]}>
              <mesh position={[(c.n * 0.17 * g) / 2, 0, 0]}><boxGeometry args={[Math.max(0.01, c.n * 0.17 * g), 0.28, 0.1]} /><meshStandardMaterial color={COL(c.y)} /></mesh>
              <Label position={[c.n * 0.17 + 0.12, 0, 0]} size={0.12} color={INK} anchorX="left">{`${c.name}: ${c.n}`}</Label>
            </group>
          ))}
          <Readout p={[-4.8, -1.75, 0]} lines={[[`P(fast) = ${FAST.n}/${BTRAIN.length} = ${f2(FAST.prior)}`, POS], [`P(slow) = ${SLOW.n}/${BTRAIN.length} = ${f2(SLOW.prior)}`, NEG]]} />
        </>;
      })()}
      {phase >= 3 && <Bells grow={bell} />}
      {phase === 3 && bell > 0.9 && <>
        {[FAST, SLOW].map((c) => (
          <group key={c.name}>
            <Line points={[at(B, c.mu[0], SIZE_RANGE[0], 0.04), at(B, c.mu[0], SIZE_RANGE[1], 0.04)]} color={COL(c.y)} lineWidth={1} dashed dashSize={0.07} gapSize={0.05} />
            <Line points={[at(B, GAP_RANGE[0], c.mu[1], 0.04), at(B, GAP_RANGE[1], c.mu[1], 0.04)]} color={COL(c.y)} lineWidth={1} dashed dashSize={0.07} gapSize={0.05} />
          </group>
        ))}
        <Label position={[mx(B, FAST.mu[0]), BASE_Y - 0.17, 0]} size={0.09} color={POS}>fast mean</Label>
        <Label position={[mx(B, SLOW.mu[0]), BASE_Y - 0.17, 0]} size={0.09} color={NEG}>slow mean</Label>
      </>}
      {phase === 3 && <Readout p={[-4.8, -0.5, 0]} size={0.105} lines={[['mean μ and variance σ²:', INK], [`fast, gap:  μ ${f1(FAST.mu[0])}%   σ² ${f1(FAST.vg)}`, POS], [`fast, size: μ ${f1(FAST.mu[1])}   σ² ${Math.round(FAST.vs)}`, POS], [`slow, gap:  μ ${f1(SLOW.mu[0])}%   σ² ${f1(SLOW.vg)}`, NEG], [`slow, size: μ ${f1(SLOW.mu[1])}   σ² ${Math.round(SLOW.vs)}`, NEG]]} />}
      {phase >= 4 && phase <= 5 && [FAST, SLOW].map((c) => (
        <group key={c.name}>
          <Ell mu={c.mu} cov={diagCov(c)} k={1} color={COL(c.y)} grow={ell} />
          <Ell mu={c.mu} cov={diagCov(c)} k={2} color={COL(c.y)} grow={ell} width={1.2} />
        </group>
      ))}
      {phase === 4 && <Readout p={[-4.8, -0.5, 0]} size={0.105} lines={[['p(x | class) = p(gap | class) × p(size | class)', INK], ['inner ring: 1 standard deviation', GREY], ['outer ring: 2 standard deviations', GREY], ['rings stay upright: no tilt, because', GREY], ['the two bells are simply multiplied', GREY]]} />}
      {phase >= 5 && <Segs segs={BOUNDARY.nb} />}
      {phase === 5 && <Readout p={[-4.8, -0.5, 0]} size={0.105} lines={[['each pixel: Bayes\' rule with the', INK], ['two cloud densities and the priors', INK], ['green side = P(fast) above 0.5', POS], ['red side = P(slow) above 0.5', NEG], ['black line: P(fast) = 0.5', INK], [`train accuracy ${pc(ACC.nb.train)} (${ACC.nb.trainN}/${BTRAIN.length})`, INK]]} />}
      {phase === 6 && <>
        <Line points={[at(B, NEW.gap, SIZE_RANGE[0], 0.04), at(B, NEW.gap, NEW.size, 0.04)]} color={AMB} lineWidth={1.2} dashed dashSize={0.07} gapSize={0.05} />
        <Line points={[at(B, GAP_RANGE[0], NEW.size, 0.04), at(B, NEW.gap, NEW.size, 0.04)]} color={AMB} lineWidth={1.2} dashed dashSize={0.07} gapSize={0.05} />
        <mesh position={at(B, NEW.gap, NEW.size, 0.08)} scale={ease(pred)}><octahedronGeometry args={[0.14]} /><meshStandardMaterial color={AMB} /></mesh>
        <Readout p={[-4.8, -0.5, 0]} lines={[[`new listing: ${sg(NEW.gap)}%, ${NEW.size} m²`, INK], [`P(fast) = ${f2(NEWCALC.pF)}   P(slow) = ${f2(NEWCALC.pS)}`, INK], [NEWCALC.pred ? 'predict: sells fast' : 'predict: will not sell fast', COL(NEWCALC.pred)], ...(held > 0.5 ? [[`validation ${ACC.nb.valN}/${BVAL.length} · test ${ACC.nb.testN}/${BTEST.length} correct`, INK]] as [string, string][] : [])]} />
      </>}
    </group>
  );
}
export function BayesStoryMovie({ phase }: { phase: number }) {
  return <Movie3D key={phase} duration={DUR[phase]} once camera={[0, 0, 10.6]} caption={() => CAPS[phase]}><Story phase={phase} /></Movie3D>;
}

/* ---------- Bayes' rule on one yes/no clue, counted from the 24 listings ---------- */
const RULE_ORDER = [...BLIST].sort((a, b) => b.y - a.y || a.id - b.id);
function RuleScene() {
  const t = useSceneTime(), show = ease(seg(t, 0.2, 1.0)), rings = ease(seg(t, 1.2, 2.2)), tl = seg(t, 2.2, 4.2);
  const pos = (i: number): Vec3 => [-4.3 + (i % 6) * 0.75, 1.5 - Math.floor(i / 6) * 0.8, 0];
  const lines: [string, string][] = [
    [`P(fast) = ${RULE.nF}/${RULE.n} = ${f2(RULE.prior)}`, INK],
    [`P(clue | fast) = ${RULE.eF}/${RULE.nF} = ${f2(RULE.likF)}`, POS],
    [`P(clue | slow) = ${RULE.eS}/${RULE.nS} = ${f2(RULE.likS)}`, NEG],
    [`P(clue) = ${f2(RULE.prior)}×${f2(RULE.likF)} + ${f2(1 - RULE.prior)}×${f2(RULE.likS)} = ${f2(RULE.pE)}`, INK],
    [`P(fast | clue) = ${f2(RULE.prior * RULE.likF)} / ${f2(RULE.pE)} = ${f2(RULE.post)}`, VIO],
  ];
  return (
    <group>
      <Label position={[-2.0, 2.2, 0]} size={0.13} color="#334155">green = sold fast · red = slow · ring = priced under 5% over the estimate</Label>
      {RULE_ORDER.map((l, i) => (
        <group key={l.id} position={pos(i)} scale={show}>
          <mesh><sphereGeometry args={[0.13, 16, 16]} /><meshStandardMaterial color={COL(l.y)} /></mesh>
          {RULE.isE(l) && rings > 0 && <mesh scale={rings}><torusGeometry args={[0.2, 0.025, 8, 28]} /><meshBasicMaterial color={INK} /></mesh>}
        </group>
      ))}
      <Label position={[-4.3, -1.5, 0]} size={0.1} color={INK} anchorX="left">{`${RULE.eF + RULE.eS} of ${RULE.n} listings carry the clue; ${RULE.eF} of those ${RULE.eF + RULE.eS} sold fast = ${f2(RULE.direct)}`}</Label>
      <group position={[0.7, 1.3, 0]}>
        {lines.map(([txt, c], i) => tl * lines.length > i && <Label key={i} position={[0, -i * 0.42, 0]} size={0.125} color={c} anchorX="left">{txt}</Label>)}
      </group>
    </group>
  );
}
export const BayesRuleMovie = () => <Movie3D duration={4.6} once camera={[0, 0, 10.6]} caption={() => 'Bayes\' rule, counted on 24 real listings'}><RuleScene /></Movie3D>;

/* ---------- where the naive assumption breaks ---------- */
function NaiveFailScene() {
  const t = useSceneTime(), a = ease(seg(t, 0.3, 1.6)), b = ease(seg(t, 1.8, 3.2)), c = seg(t, 3.2, 3.8);
  return (
    <group>
      <PlotFrame title="naive rings (colour) vs the real tilted clouds (dashed)" />
      {BTRAIN.map((l) => <mesh key={l.id} position={plotP(l)}><sphereGeometry args={[0.075, 14, 14]} /><meshStandardMaterial color={COL(l.y)} /></mesh>)}
      {[FAST, SLOW].map((cl) => (
        <group key={cl.name}>
          <Ell mu={cl.mu} cov={diagCov(cl)} k={1} color={COL(cl.y)} grow={a} />
          <Ell mu={cl.mu} cov={cl.cov} k={1} color={INK} grow={b} dashed width={1.8} />
        </group>
      ))}
      {c > 0 && CORNER.map((q) => (
        <mesh key={q.name} position={at(B, q.g, q.s, 0.08)}><octahedronGeometry args={[0.12]} /><meshStandardMaterial color={AMB} /><Edges color={INK} /></mesh>
      ))}
      <Readout p={[-4.8, 1.5, 0]} size={0.105} lines={[[`correlation inside fast: ${f2(FAST.corr)}`, POS], [`correlation inside slow: ${f2(SLOW.corr)}`, NEG], ['naive rings assume it is 0', GREY], ...(c > 0 ? [['orange: 1σ right, 1σ below mean', AMB], [`fast: naive says ${CORNER[0].ratio.toFixed(0)}× too likely`, POS], [`slow: naive says ${CORNER[1].ratio.toFixed(0)}× too likely`, NEG]] as [string, string][] : [])]} />
    </group>
  );
}
export const NaiveFailMovie = () => <Movie3D duration={4.4} once camera={[0, 0, 10.6]} caption={() => 'Independent bells vs the real, tilted clouds'}><NaiveFailScene /></Movie3D>;

/* ---------- text: counts, Laplace smoothing, multinomial naive Bayes ---------- */
function TextScene({ a }: { a: number }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.2)), r = textScore(a);
  const SPAM_C = NEG, HAM_C = '#2563eb';
  return (
    <group>
      <Label position={[-2.4, 2.2, 0]} size={0.13} color="#334155">{`word counts: ${SPAM_MAILS.length} spam mails (red, ${TXT.tS} words) and ${HAM_MAILS.length} normal mails (blue, ${TXT.tH} words)`}</Label>
      {VOCAB.map((w, i) => {
        const x = -4.8 + i * 0.62, inMsg = MSG.includes(w);
        return (
          <group key={w}>
            {[[TXT.spam[w], -0.07, SPAM_C], [TXT.ham[w], 0.09, HAM_C]].map(([n, dx, col], k) => (
              <group key={k}>
                <mesh position={[x + (dx as number), 0.1 + (Math.max(0.02, (n as number) * 0.3 * g)) / 2, 0]}><boxGeometry args={[0.14, Math.max(0.02, (n as number) * 0.3 * g), 0.1]} /><meshStandardMaterial color={col as string} /></mesh>
                {(n as number) === 0 && <Label position={[x + (dx as number), 0.27, 0.06]} size={0.09} color={col as string}>0</Label>}
              </group>
            ))}
            <Label position={[x, -0.1 - (i % 2) * 0.3, 0]} size={0.085} color={inMsg ? INK : '#94a3b8'}>{w}</Label>
          </group>
        );
      })}
      <Line points={[[-5.0, 0.1, 0], [1.6, 0.1, 0]]} color="#94a3b8" lineWidth={1} />
      <group position={[2.0, 1.5, 0]}>
        <Label position={[0, 0, 0]} size={0.12} color={INK} anchorX="left">{`message: ${MSG.join(' · ')}   (smoothing α = ${a})`}</Label>
        {r.probs.map((p, i) => <Label key={p.w} position={[0, -0.34 - i * 0.28, 0]} size={0.105} color="#334155" anchorX="left">{`${p.w}: spam ${p.s.toFixed(3)} · normal ${p.h.toFixed(3)}`}</Label>)}
        <Label position={[0, -1.3, 0]} size={0.11} color={SPAM_C} anchorX="left">{`score spam = ${r.s === 0 ? '0' : r.s.toExponential(2)}`}</Label>
        <Label position={[0, -1.58, 0]} size={0.11} color={HAM_C} anchorX="left">{`score normal = ${r.h === 0 ? '0' : r.h.toExponential(2)}`}</Label>
        <Label position={[0, -1.95, 0]} size={0.125} color={VIO} anchorX="left">{r.post === null ? 'both are 0: no answer possible' : `P(spam | message) = ${f2(r.post)}`}</Label>
      </group>
    </group>
  );
}
export function TextMovie() {
  const [a, setA] = useState<(typeof ALPHAS)[number]>(0);
  return (
    <Movie3D key={a} duration={1.6} once onEnd={nextOnEnd(a, startFirst<typeof a>(ALPHAS, 0), setA)} camera={[0, 0, 10.6]} caption={() => (a === 0 ? 'No smoothing: one unseen word wipes out a class' : `Add ${a} to every count: nothing is impossible`)}
      controls={<Pills label="Smoothing" opts={ALPHAS} value={a} set={setA} name={(v) => `α = ${v}`} />}>
      <TextScene a={a} />
    </Movie3D>
  );
}

/* ---------- NB / LDA / QDA pills ---------- */
function ModelScene({ m }: { m: ModelKey }) {
  const t = useSceneTime(), show = ease(seg(t, 0.2, 1.2));
  const covOf = (c: Cls): Cov => (m === 'nb' ? diagCov(c) : m === 'lda' ? POOLED : c.cov);
  const a = ACC[m];
  const names: Record<ModelKey, string> = { nb: 'bells multiplied: upright rings, curved boundary', lda: 'one shared tilted shape: straight boundary', qda: 'own shape per class: curved boundary' };
  return (
    <group>
      <PlotFrame title={`${MODEL_NAME[m]}: ${names[m]}`} />
      {show > 0 && <Heat b={B} f={HEAT[m]} res={64} />}
      {[FAST, SLOW].map((c) => (
        <group key={c.name}>
          <Ell mu={c.mu} cov={covOf(c)} k={1} color={COL(c.y)} grow={show} />
          <Ell mu={c.mu} cov={covOf(c)} k={2} color={COL(c.y)} grow={show} width={1.1} />
        </group>
      ))}
      <Segs segs={BOUNDARY[m]} />
      {m === 'lda' && <Segs segs={LR_BOUNDARY} color={VIO} width={1.8} dashed />}
      {[...BTRAIN, ...BVAL, ...BTEST].map((l) => <mesh key={l.id} position={plotP(l, 0.07)}>{l.part === 'train' ? <sphereGeometry args={[0.075, 14, 14]} /> : <octahedronGeometry args={[0.11]} />}<meshStandardMaterial color={COL(l.y)} /></mesh>)}
      <Readout p={[-4.8, 1.5, 0]} size={0.105} lines={[[`train ${pc(a.train)} (${a.trainN}/${BTRAIN.length})`, INK], [`validation ${pc(a.val)} (${a.valN}/${BVAL.length})`, INK], [`test ${pc(a.test)} (${a.testN}/${BTEST.length})`, INK], ['diamonds = validation / test', GREY], ...(m === 'lda' ? [['dashed purple: logistic regression', VIO], [`it scores ${pc(LR.train)} / ${pc(LR.val)} / ${pc(LR.test)}`, VIO]] as [string, string][] : [])]} />
    </group>
  );
}
export function ModelMovie({ start }: { start: ModelKey }) {
  const [m, setM] = useState<ModelKey>(start);
  return (
    <Movie3D key={m} duration={1.6} once onEnd={nextOnEnd(m, startFirst<typeof m>(MODEL_KEYS, start), setM)} camera={[0, 0, 10.6]} caption={() => `${MODEL_NAME[m]}: the same listings, a different cloud model`}
      controls={<Pills label="Model" opts={MODEL_KEYS} value={m} set={setM} name={(v) => MODEL_NAME[v]} />}>
      <ModelScene m={m} />
    </Movie3D>
  );
}

/* ---------- LDA as a projection: three rulers ---------- */
function ProjScene() {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.8));
  const rails: { name: string; y: number; f: (l: BL) => number; J: number }[] = [
    { name: 'LDA direction', y: 1.3, f: (l) => PROJ.proj(l.gap, l.size), J: PROJ.J },
    { name: 'price gap only', y: 0, f: (l) => l.gap, J: PROJ.Jgap },
    { name: 'size only', y: -1.3, f: (l) => l.size, J: PROJ.Jsize },
  ];
  return (
    <group>
      <Label position={[0, 2.2, 0]} size={0.13} color="#334155">16 training listings flattened onto one line</Label>
      {rails.map((r) => {
        const v = BTRAIN.map(r.f), lo = Math.min(...v), hi = Math.max(...v);
        return (
          <group key={r.name}>
            <Line points={[[-3.4, r.y, 0], [3.0, r.y, 0]]} color="#cbd5e1" lineWidth={1.5} />
            <Label position={[-4.8, r.y, 0]} size={0.11} color={INK} anchorX="left">{r.name}</Label>
            {BTRAIN.map((l) => {
              const x = -3.4 + ((r.f(l) - lo) / (hi - lo)) * 6.4;
              return <mesh key={l.id} position={[lerp(0, x, g), r.y + (l.y ? 0.12 : -0.12), 0.05]}><sphereGeometry args={[0.09, 14, 14]} /><meshStandardMaterial color={COL(l.y)} /></mesh>;
            })}
            <Label position={[3.3, r.y, 0]} size={0.1} color={VIO} anchorX="left">{`separation ${r.J.toFixed(1)}`}</Label>
          </group>
        );
      })}
    </group>
  );
}
export const ProjMovie = () => <Movie3D duration={2.6} once camera={[0, 0, 10.6]} caption={() => 'LDA picks the line that keeps the classes apart'}><ProjScene /></Movie3D>;
