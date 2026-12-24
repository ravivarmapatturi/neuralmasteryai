/**
 * Association rules as ONE continuous story (assocStoryData.ts), like RecStory / TreeStory.
 * The running picture is the 20 shopping baskets: item tokens in rows, then the same tokens as a 0/1 table.
 *  0 baskets appear row by row → 1 the rows become a transaction table
 * Plus stand-alone movies: support counting, confidence, lift / leverage / conviction, the itemset lattice,
 * Apriori level by level (candidates, prune, scan, keep), rules + thresholds, the FP-tree build, FP-Growth mining,
 * pitfalls and uses.
 */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { Bar3 } from './ml1Plot';
import {
  ABBR, ALL_SETS, AP, AP_COUNTED, AP_GENERATED, AP_SCANS, BASKETS, BIG, BIG_CUT, BIG_EXP, BIG_MANT, BIG_YEARS_EXP, CONF_OPTS, CONF_RULES, CONFOUND,
  FP_MATCHES_APRIORI, FP_MINED, FP_NODES, FP_ORDER, FP_REAL_NODES, FP_SCANS, FP_SORTED, FP_TOKENS, FP_ITEM, GRID, ICOL, ITEM_COUNT, ITEMS,
  LATTICE_LEVELS, LATTICE_TOTAL, LIFT_RULES, LOOSE, MIN_COUNT, MIN_SUP, N, NI, NOISE, REAL_LOOSE, RULE_SET, RULE_SPLITS, SKIPPED, SMALL,
  SUP_OPTS, SUP_SETS, TOTAL_TOKENS, abbrOf, cnt, fpCount, nameOf, pathOf, type Scores,
} from './assocStoryData';

const INK = '#0f172a', GREY = '#94a3b8', AMB = '#f59e0b', VIO = '#7c3aed', POS = '#16a34a', NEG = '#dc2626', BLUE = '#2563eb';
const f2 = (v: number) => v.toFixed(2);
const pct = (v: number) => `${Math.round(v * 100)}%`;
const CAM: [number, number, number] = [0, 0, 10.6];

const Readout = ({ lines, p = [-4.7, 1.7, 0], gap = 0.3, size = 0.12 }: { lines: [string, string][]; p?: Vec3; gap?: number; size?: number }) => (
  <group position={p}>{lines.map(([txt, c], i) => <Label key={i} position={[0, -i * gap, 0]} size={size} color={c} anchorX="left">{txt}</Label>)}</group>
);
const pills = <T extends string | number>(label: string, opts: readonly T[], value: NoInfer<T>, set: (v: NoInfer<T>) => void, name: (v: NoInfer<T>) => string) => (
  <div className="lsn-pills" role="group" aria-label={label}>{opts.map((o) => <button key={String(o)} type="button" aria-pressed={value === o} onClick={() => set(o)}>{name(o)}</button>)}</div>
);

/* ---------- basket tokens: rows (dense) <-> table (one column per item) ---------- */
const blockX = (i: number) => (i < 10 ? -5.3 : 0.6);
const rowY = (i: number) => 1.9 - (i % 10) * 0.37;
const colX = (i: number, c: number) => blockX(i) + 0.62 + c * 0.56;

function Tok({ p, item, s = 1, lit = 1, label = false }: { p: Vec3; item: number; s?: number; lit?: number; label?: boolean }) {
  if (s < 0.02) return null;
  return (
    <group position={p} scale={s}>
      <mesh><boxGeometry args={[0.5, 0.28, 0.1]} /><meshStandardMaterial color={ICOL[item]} transparent opacity={0.28 + 0.72 * lit} /></mesh>
      {label && <Label position={[0, 0, 0.07]} size={0.075} color={INK}>{ABBR[item]}</Label>}
    </group>
  );
}
const Zero = ({ p, s }: { p: Vec3; s: number }) => (s > 0.02 ? <mesh position={p} scale={s}><sphereGeometry args={[0.035, 8, 8]} /><meshStandardMaterial color="#cbd5e1" /></mesh> : null);

function Legend({ y = -2.6 }: { y?: number }) {
  return (
    <group>
      {ITEMS.map((n, i) => (
        <group key={n} position={[-5.6 + i * 1.45, y, 0]}>
          <mesh position={[0, 0, 0]}><boxGeometry args={[0.2, 0.16, 0.05]} /><meshStandardMaterial color={ICOL[i]} /></mesh>
          <Label position={[0.16, 0, 0]} size={0.1} color={INK} anchorX="left">{`${ABBR[i]} ${n}`}</Label>
        </group>
      ))}
    </group>
  );
}
function TableHeads({ a = 1 }: { a?: number }) {
  if (a < 0.05) return null;
  return (
    <group>
      {[0, 1].map((b) => ITEMS.map((_, c) => <Label key={`${b}${c}`} position={[colX(b * 10, c), 2.28, 0]} size={0.085} color={INK}>{ABBR[c]}</Label>))}
    </group>
  );
}
const RowNames = ({ upto = N }: { upto?: number }) => (
  <group>{BASKETS.map((_, i) => (i < upto ? <Label key={i} position={[blockX(i) + 0.2, rowY(i), 0]} size={0.09} color={GREY}>{`${i + 1}`}</Label> : null))}</group>
);

/* ---------- the story (phases 0, 1) ---------- */
const CAPS = ['20 baskets: what was bought together?', 'The same baskets as a 0 / 1 transaction table'];
const DUR = [5.6, 5.2];
function Story({ phase }: { phase: number }) {
  const t = useSceneTime();
  const m = phase === 0 ? 0 : ease(seg(t, 0.4, 2.2)), z = phase === 0 ? 0 : ease(seg(t, 1.8, 3.2));
  const ones = TOTAL_TOKENS, zeros = N * NI - TOTAL_TOKENS;
  return (
    <group>
      <RowNames upto={phase === 0 ? Math.floor(seg(t, 0.2, 4.0) * N + 0.99) : N} />
      {BASKETS.map((b, i) => {
        const appear = phase === 0 ? ease(seg(t, 0.2 + i * 0.17, 0.55 + i * 0.17)) : 1;
        return (
          <group key={i}>
            {b.map((item, k) => <Tok key={item} p={[colX(i, lerp(k, item, m)), rowY(i), 0.02]} item={item} s={appear} label={m < 0.4} />)}
            {ITEMS.map((_, c) => (!b.includes(c) ? <Zero key={c} p={[colX(i, c), rowY(i), 0.02]} s={z} /> : null))}
          </group>
        );
      })}
      <TableHeads a={m} />
      <Legend />
      {phase === 0 && t > 4.2 && <Label position={[0, -2.15, 0]} size={0.125} color={INK}>{`${N} baskets, ${NI} kinds of item, ${(TOTAL_TOKENS / N).toFixed(1)} items per basket on average`}</Label>}
      {phase === 1 && z > 0.8 && <Label position={[0, -2.15, 0]} size={0.125} color={INK}>{`a ${N} × ${NI} table: ${ones} ones (bought) and ${zeros} zeros (not bought)`}</Label>}
    </group>
  );
}
export const AssocStoryMovie = ({ phase }: { phase: number }) => (
  <Movie3D key={phase} duration={DUR[phase]} once camera={CAM} caption={() => CAPS[phase]}><Story phase={phase} /></Movie3D>
);

/* ---------- support ---------- */
function SupportScene({ i }: { i: number }) {
  const t = useSceneTime(), set = SUP_SETS[i];
  const prog = seg(t, 0.4, 0.4 + N * 0.16), shown = Math.floor(prog * N + 0.999);
  const hit = BASKETS.map((b) => set.every((x) => b.includes(x)));
  const so = hit.slice(0, shown).filter(Boolean).length, done = shown >= N;
  return (
    <group>
      <RowNames />
      {BASKETS.map((b, r) => {
        const seen = r < shown, on = seen && hit[r], lit = !seen ? 0.7 : on ? 1 : 0.18;
        return (
          <group key={r}>
            {on && <mesh position={[blockX(r) + 0.62 + 1.96, rowY(r), -0.02]}><planeGeometry args={[4.9, 0.33]} /><meshBasicMaterial color="#bbf7d0" /></mesh>}
            {b.map((item) => <Tok key={item} p={[colX(r, item), rowY(r), 0.02]} item={item} lit={lit} />)}
            {ITEMS.map((_, c) => (!b.includes(c) ? <Zero key={c} p={[colX(r, c), rowY(r), 0.02]} s={1} /> : null))}
          </group>
        );
      })}
      <TableHeads />
      <Label position={[6.9, 1.9, 0]} size={0.13} color={INK}>count</Label>
      <Label position={[6.9, 1.4, 0]} size={0.4} color={POS}>{`${so}`}</Label>
      <Label position={[6.9, 0.9, 0]} size={0.11} color={GREY}>{`of ${shown} seen`}</Label>
      <Readout p={[-4.7, -2.0, 0]} gap={0.3} lines={[
        [`itemset ${nameOf(set)}: a basket counts only if it has every item of it`, INK],
        done ? [`support = ${cnt(set)} / ${N} = ${f2(cnt(set) / N)}  (${pct(cnt(set) / N)} of all baskets)`, POS] : ['counting basket by basket...', GREY],
      ]} />
    </group>
  );
}
export function SupportMovie() {
  const [i, setI] = useState(0);
  return (
    <Movie3D key={i} duration={4.8} once camera={CAM} fit={8.4} caption={() => 'Support = share of baskets that contain the whole itemset'}
      controls={pills('Itemset', SUP_SETS.map((_, k) => k), i, setI, (k) => abbrOf(SUP_SETS[k]))}>
      <SupportScene i={i} />
    </Movie3D>
  );
}

/* ---------- confidence ---------- */
function Squares({ n, hot, x0, y, tShow, hotCol = POS, size = 0.19 }: { n: number; hot: number; x0: number; y: number; tShow: number; hotCol?: string; size?: number }) {
  return (
    <group>
      {Array.from({ length: n }, (_, k) => {
        const a = ease(seg(tShow, k * 0.04, k * 0.04 + 0.3));
        return a > 0.02 ? <mesh key={k} position={[x0 + k * (size + 0.03), y, 0]} scale={a}><boxGeometry args={[size, size, 0.08]} /><meshStandardMaterial color={k < hot ? hotCol : '#cbd5e1'} /></mesh> : null;
      })}
    </group>
  );
}
function ConfScene({ i }: { i: number }) {
  const t = useSceneTime(), s = CONF_RULES[i];
  const base = s.nY / N;
  return (
    <group>
      <Label position={[-4.7, 2.2, 0]} size={0.16} color={INK} anchorX="left">{`rule  ${nameOf(s.x)} → ${nameOf(s.y)}`}</Label>
      <Label position={[-4.7, 1.45, 0]} size={0.115} color={INK} anchorX="left">{`the ${s.nX} baskets that contain ${nameOf(s.x)}  (green = also contain ${nameOf(s.y)})`}</Label>
      <Squares n={s.nX} hot={s.nXY} x0={-4.6} y={1.1} tShow={t - 0.3} />
      {t > 2.2 && <Label position={[-4.7, 0.65, 0]} size={0.13} color={POS} anchorX="left">{`confidence = ${s.nXY} / ${s.nX} = ${f2(s.conf)}`}</Label>}
      <Label position={[-4.7, -0.15, 0]} size={0.115} color={INK} anchorX="left">{`all ${N} baskets  (green = contain ${nameOf(s.y)})`}</Label>
      <Squares n={N} hot={s.nY} x0={-4.6} y={-0.5} tShow={t - 2.6} hotCol={AMB} />
      {t > 4.6 && <Label position={[-4.7, -0.95, 0]} size={0.13} color="#b45309" anchorX="left">{`base rate of ${nameOf(s.y)} = ${s.nY} / ${N} = ${f2(base)}`}</Label>}
      {t > 5.6 && (
        <Readout p={[-4.7, -1.55, 0]} gap={0.3} lines={[
          [`The rule moves the chance of ${nameOf(s.y)} from ${pct(base)} to ${pct(s.conf)}.`, INK],
          [s.conf - base > 0.3 ? 'A real boost: knowing X tells us a lot about Y.' : s.conf - base > 0.08 ? 'A modest boost. Confidence alone looks bigger than it is.' : 'Almost no boost: Y is popular anyway, so confidence flatters the rule.', s.conf - base > 0.3 ? POS : '#b45309'],
        ]} />
      )}
    </group>
  );
}
export function ConfMovie() {
  const [i, setI] = useState(1);
  return (
    <Movie3D key={i} duration={6.4} once camera={CAM} caption={() => 'Confidence ignores how popular the result already is'}
      controls={pills('Rule', CONF_RULES.map((_, k) => k), i, setI, (k) => `${abbrOf(CONF_RULES[k].x)} → ${abbrOf(CONF_RULES[k].y)}`)}>
      <ConfScene i={i} />
    </Movie3D>
  );
}

/* ---------- lift, leverage, conviction ---------- */
const convTxt = (v: number) => (Number.isFinite(v) ? f2(v) : '∞');
function LiftScene({ i }: { i: number }) {
  const t = useSceneTime(), { tag, s } = LIFT_RULES[i];
  const a = ease(seg(t, 0.4, 1.4)), sy = s.nY / N, sx = s.nX / N;
  const nl = { x0: 0.0, w: 4.8, y: -1.7 };
  const lx = (v: number) => nl.x0 + nl.w * (Math.log2(Math.max(0.5, Math.min(4, v)) / 0.5) / 3);
  const verdict = s.lift > 1.05 ? 'bought together more often than chance' : s.lift >= 0.95 ? 'no real link: just chance' : 'bought together less often than chance';
  const vc = s.lift > 1.05 ? POS : s.lift >= 0.95 ? '#b45309' : NEG;
  return (
    <group>
      <Label position={[-4.7, 2.25, 0]} size={0.15} color={INK} anchorX="left">{`${nameOf(s.x)} → ${nameOf(s.y)}   (${tag})`}</Label>
      <Readout p={[-4.7, 1.7, 0]} gap={0.36} size={0.115} lines={[
        [`support(X∪Y) = ${s.nXY}/${N} = ${f2(s.supp)}`, INK],
        [`confidence = ${s.nXY}/${s.nX} = ${f2(s.conf)}`, INK],
        [`support(Y) = ${s.nY}/${N} = ${f2(sy)}`, '#b45309'],
        [`lift = ${f2(s.conf)} / ${f2(sy)} = ${f2(s.lift)}`, VIO],
        [`leverage = ${f2(s.supp)} − ${f2(sx)} × ${f2(sy)} = ${s.leverage.toFixed(3)}`, BLUE],
        [`conviction = (1 − ${f2(sy)}) / (1 − ${f2(s.conf)}) = ${convTxt(s.conviction)}`, '#0f766e'],
      ]} />
      {/* conf vs base-rate bars */}
      <Bar3 x={1.0} y0={-0.9} h={s.conf * 2.6 * a} w={0.7} color={POS} top={f2(s.conf)} bottom="confidence" />
      <Bar3 x={2.6} y0={-0.9} h={sy * 2.6 * a} w={0.7} color={AMB} top={f2(sy)} bottom="support(Y)" />
      <Label position={[4.0, 0.6, 0]} size={0.11} color={vc}>{`lift ${f2(s.lift)}`}</Label>
      {/* lift number line */}
      <Line points={[[nl.x0, nl.y, 0], [nl.x0 + nl.w, nl.y, 0]]} color="#64748b" lineWidth={2} />
      {[0.5, 1, 2, 4].map((v) => (
        <group key={v}>
          <Line points={[[lx(v), nl.y - 0.07, 0], [lx(v), nl.y + 0.07, 0]]} color="#64748b" lineWidth={1.5} />
          <Label position={[lx(v), nl.y - 0.26, 0]} size={0.1} color={GREY}>{String(v)}</Label>
        </group>
      ))}
      <Line points={[[lx(1), nl.y - 0.3, 0], [lx(1), nl.y + 0.45, 0]]} color={INK} lineWidth={2.5} dashed dashSize={0.06} gapSize={0.05} />
      <mesh position={[lerp(lx(1), lx(s.lift), a), nl.y, 0.05]}><sphereGeometry args={[0.1, 14, 14]} /><meshStandardMaterial color={vc} /></mesh>
      <Label position={[lx(1), nl.y + 0.62, 0]} size={0.1} color={INK}>1 = independent</Label>
      {t > 1.8 && <Label position={[-4.7, -2.45, 0]} size={0.125} color={vc} anchorX="left">{`lift ${f2(s.lift)}: ${verdict}`}</Label>}
    </group>
  );
}
export function LiftMovie() {
  const [i, setI] = useState(0);
  return (
    <Movie3D key={i} duration={2.6} once camera={CAM} caption={() => 'Lift compares the rule with what chance alone would give'}
      controls={pills('Rule', LIFT_RULES.map((_, k) => k), i, setI, (k) => LIFT_RULES[k].tag)}>
      <LiftScene i={i} />
    </Movie3D>
  );
}

/* ---------- the itemset lattice ---------- */
const FREQ_KEYS = new Set(AP.frequent.map((f) => f.set.join(',')));
function LatticeScene() {
  const t = useSceneTime(), fin = ease(seg(t, 6.2, 7.4));
  return (
    <group>
      {LATTICE_LEVELS.map((c, k) => {
        const x = -4.5 + k * 1.28, a = ease(seg(t, 0.4 + k * 0.6, 1.0 + k * 0.6));
        const sets = ALL_SETS.filter((s) => s.length === k + 1);
        return (
          <group key={k}>
            <Label position={[x, 2.45, 0]} size={0.12} color={INK}>{`${k + 1} item${k ? 's' : ''}`}</Label>
            <Label position={[x, 2.18, 0]} size={0.14} color={VIO}>{`${c}`}</Label>
            {sets.map((s, j) => {
              const fr = FREQ_KEYS.has(s.join(','));
              const y = 0.4 + (j - (c - 1) / 2) * 0.045;
              return (
                <mesh key={j} position={[x + ((j % 3) - 1) * 0.12, y, 0]} scale={a}>
                  <sphereGeometry args={[0.032, 8, 8]} />
                  <meshStandardMaterial color={fin > 0.5 && fr ? POS : fin > 0.5 ? '#e2e8f0' : '#64748b'} />
                </mesh>
              );
            })}
          </group>
        );
      })}
      {t > 5.2 && <Label position={[0, -1.85, 0]} size={0.13} color={INK}>{`${NI} items: 2^${NI} − 1 = ${LATTICE_TOTAL} itemsets to test`}</Label>}
      {t > 5.6 && <Label position={[0, -2.2, 0]} size={0.13} color={NEG}>{`1000 items: 2^1000 − 1 ≈ ${BIG_MANT.toFixed(2)} × 10^${BIG_EXP} itemsets, about 10^${Math.round(BIG_YEARS_EXP)} years at a billion per second`}</Label>}
      {fin > 0.5 && <Label position={[0, -2.55, 0]} size={0.125} color={POS}>{`only ${AP.frequent.length} of the ${LATTICE_TOTAL} are frequent at min support ${MIN_COUNT} of ${N}: we need to find them without testing the rest`}</Label>}
    </group>
  );
}
export const LatticeMovie = () => <Movie3D duration={8.4} once camera={CAM} caption={() => 'Every subset of the items is a candidate itemset'}><LatticeScene /></Movie3D>;

/* ---------- Apriori ---------- */
const stCol = { frequent: '#bbf7d0', infrequent: '#fecaca', 'subset-pruned': '#fde68a' } as const;
const stEdge = { frequent: POS, infrequent: NEG, 'subset-pruned': AMB } as const;
function FunnelTable({ cur, p = [1.5, 1.95, 0] as Vec3 }: { cur: number; p?: Vec3 }) {
  const cols = [0, 0.9, 1.95, 3.1, 4.1], heads = ['level', 'made', 'skipped', 'scanned', 'kept'];
  return (
    <group position={p}>
      {heads.map((h, c) => <Label key={h} position={[cols[c], 0, 0]} size={0.095} color={GREY}>{h}</Label>)}
      {AP.levels.map((l, r) => {
        const hot = l.k === cur, col = hot ? INK : GREY;
        const vals = [`${l.k}`, `${l.generated}`, `${l.subsetPruned}`, `${l.counted}`, `${l.kept}`];
        return vals.map((v, c) => <Label key={`${r}${c}`} position={[cols[c], -0.3 - r * 0.28, 0]} size={0.115} color={c === 2 && l.subsetPruned ? '#b45309' : col}>{v}</Label>);
      })}
      <Label position={[0, -0.3 - AP.levels.length * 0.28 - 0.1, 0]} size={0.1} color={INK} anchorX="left">{`${AP_GENERATED} made, ${AP_COUNTED} counted in ${AP_SCANS} passes`}</Label>
      <Label position={[0, -0.3 - AP.levels.length * 0.28 - 0.38, 0]} size={0.1} color={GREY} anchorX="left">{`brute force: ${LATTICE_TOTAL} itemsets`}</Label>
    </group>
  );
}
function AprioriScene({ k }: { k: number }) {
  const t = useSceneTime(), lv = AP.levels[k - 1];
  const cols = k <= 1 ? 4 : k === 2 ? 7 : 3, cw = k <= 1 ? 1.3 : k === 2 ? 0.8 : 1.75, pitch = cw + 0.07, ch = 0.5;
  const made = (j: number) => ease(seg(t, 0.3 + j * 0.06, 0.6 + j * 0.06));
  const tPrune = 0.5 + lv.cands.length * 0.06 + 0.5, tScan = tPrune + 1.0;
  const keep = ease(seg(t, tScan + 0.9, tScan + 1.4));
  return (
    <group>
      <Label position={[-4.7, 2.3, 0]} size={0.14} color={INK} anchorX="left">{`level ${k}: ${lv.generated} candidate ${k}-itemset${lv.generated > 1 ? 's' : ''}`}</Label>
      {lv.cands.map((c, j) => {
        const x = -4.35 + (j % cols) * pitch + cw / 2 - 0.17, y = 1.85 - Math.floor(j / cols) * 0.6;
        const pruned = c.status === 'subset-pruned', pr = t > tPrune, sc = t > tScan;
        const known = pruned ? pr : sc;
        const fill = !known ? '#e2e8f0' : stCol[c.status];
        const edge = !known ? '#94a3b8' : stEdge[c.status];
        return (
          <group key={j} position={[x, y, 0]} scale={made(j)}>
            <mesh><boxGeometry args={[cw, ch, 0.06]} /><meshStandardMaterial color={fill} /></mesh>
            <Line points={[[-cw / 2, -ch / 2, 0.04], [cw / 2, -ch / 2, 0.04], [cw / 2, ch / 2, 0.04], [-cw / 2, ch / 2, 0.04], [-cw / 2, -ch / 2, 0.04]]} color={edge} lineWidth={known ? 2 : 1} />
            <Label position={[0, 0.09, 0.06]} size={k >= 3 ? 0.095 : 0.085} color={INK}>{abbrOf(c.set)}</Label>
            <Label position={[0, -0.12, 0.06]} size={0.09} color={known ? (pruned ? '#92400e' : c.status === 'frequent' ? '#166534' : '#991b1b') : GREY}>{!known ? '?' : pruned ? 'skip, no scan' : `${c.count} / ${N}`}</Label>
          </group>
        );
      })}
      <Readout p={[-4.7, -1.55, 0]} gap={0.27} size={0.108} lines={[
        t > tPrune ? [lv.subsetPruned ? `${lv.subsetPruned} skipped by the Apriori property (a smaller part was infrequent), never counted` : 'nothing to skip yet: all smaller parts were frequent', lv.subsetPruned ? '#b45309' : GREY] : ['join the frequent smaller sets into candidates', GREY],
        t > tScan ? [`${lv.counted} counted in one pass over the baskets (min support ${MIN_COUNT} of ${N} = ${pct(MIN_SUP)})`, INK] : ['', GREY],
        keep > 0.5 ? [`kept ${lv.kept} frequent ${k}-itemset${lv.kept === 1 ? '' : 's'}${lv.kept ? '' : ': stop'}`, POS] : ['', GREY],
        keep > 0.5 && k === SKIPPED?.level && SKIPPED ? [`e.g. ${abbrOf(SKIPPED.cand.set)} skipped: ${abbrOf(SKIPPED.cand.badSubset ?? [])} has only ${cnt(SKIPPED.cand.badSubset ?? [])}`, '#b45309'] : ['', GREY],
      ]} />
      <FunnelTable cur={k} />
    </group>
  );
}
export function AprioriMovie({ levels }: { levels: number[] }) {
  const [k, setK] = useState(levels[0]);
  return (
    <Movie3D key={k} duration={9.5 + AP.levels[k - 1].cands.length * 0.06} once camera={CAM} caption={() => `Apriori level ${k}: generate, prune, count, keep`}
      controls={pills('Apriori level', levels, k, setK, (v) => `level ${v}`)}>
      <AprioriScene k={k} />
    </Movie3D>
  );
}

/* ---------- rules and thresholds ---------- */
function RuleScene({ ms, mc }: { ms: number; mc: number }) {
  const t = useSceneTime(), a = ease(seg(t, 0.2, 1.4)), g = GRID.find((x) => x.minCount === ms)!, ci = CONF_OPTS.indexOf(mc as (typeof CONF_OPTS)[number]);
  const sp = [...RULE_SPLITS].sort((p, q) => q.conf - p.conf), bx = -2.2, bw = 3.0;
  const mx = Math.max(...g.byConf.map((v, i) => (i >= 0 ? v : 0)), 1);
  return (
    <group>
      <Label position={[-4.7, 2.3, 0]} size={0.12} color={INK} anchorX="left">{`every way to split ${abbrOf(RULE_SET.set)} (in ${RULE_SET.count} baskets) into X → Y`}</Label>
      {sp.map((s, r) => {
        const y = 1.95 - r * 0.265, ok = s.conf >= mc - 1e-9;
        return (
          <group key={r}>
            <Label position={[-4.7, y, 0]} size={0.088} color={ok ? INK : GREY} anchorX="left">{`${abbrOf(s.x)} → ${abbrOf(s.y)}`}</Label>
            <mesh position={[bx + (bw * s.conf * a) / 2, y, 0]}><boxGeometry args={[Math.max(0.01, bw * s.conf * a), 0.15, 0.05]} /><meshStandardMaterial color={ok ? POS : '#cbd5e1'} /></mesh>
            <Label position={[bx + bw * s.conf * a + 0.08, y, 0]} size={0.085} color={ok ? POS : GREY} anchorX="left">{f2(s.conf)}</Label>
          </group>
        );
      })}
      <Line points={[[bx + bw * mc, 2.1, 0.03], [bx + bw * mc, 1.95 - (sp.length - 1) * 0.265 - 0.15, 0.03]]} color={VIO} lineWidth={3} />
      <Label position={[bx + bw * mc, 1.95 - (sp.length - 1) * 0.265 - 0.4, 0]} size={0.095} color={VIO}>{`min conf ${f2(mc)}`}</Label>
      <Readout p={[2.0, 1.95, 0]} gap={0.3} size={0.108} lines={[
        [`min support ${ms} of ${N} baskets`, BLUE],
        [`frequent itemsets: ${g.itemsets}`, INK],
        [`with 2+ items: ${g.multi}`, INK],
        [`rules at confidence ${f2(mc)}: ${g.byConf[ci]}`, POS],
      ]} />
      {CONF_OPTS.map((c, i) => <Bar3 key={c} x={2.35 + i * 1.05} y0={-2.0} h={(g.byConf[i] / mx) * 2.0 * a} w={0.55} color={i === ci ? POS : '#94a3b8'} top={`${g.byConf[i]}`} bottom={`${f2(c)}`} />)}
      <Label position={[3.4, 0.45, 0]} size={0.095} color={GREY}>rules found per min confidence</Label>
    </group>
  );
}
export function RuleMovie() {
  const [ms, setMs] = useState<number>(MIN_COUNT), [mc, setMc] = useState<number>(0.7);
  return (
    <Movie3D key={`${ms}-${mc}`} duration={1.8} once camera={CAM} caption={() => 'Two thresholds decide how many rules survive'}
      controls={<>
        {pills('Minimum support', SUP_OPTS, ms as (typeof SUP_OPTS)[number], setMs, (v) => `min support ${v}/${N}`)}
        {pills('Minimum confidence', CONF_OPTS, mc as (typeof CONF_OPTS)[number], setMc, (v) => `min confidence ${f2(v)}`)}
      </>}>
      <RuleScene ms={ms} mc={mc} />
    </Movie3D>
  );
}

/* ---------- FP-tree ---------- */
type Area = { x0: number; w: number; top: number; dy: number };
const LEAVES = FP_NODES.filter((n) => n.id > 0 && !n.kids.length).length;
const POS_U: number[] = (() => {
  const u = new Array<number>(FP_NODES.length).fill(0.5);
  let k = 0;
  const rec = (id: number): number => {
    const n = FP_NODES[id];
    if (!n.kids.length) { u[id] = LEAVES > 1 ? k++ / (LEAVES - 1) : 0.5; return u[id]; }
    const cs = n.kids.map(rec);
    u[id] = id === 0 ? 0.5 : (cs[0] + cs[cs.length - 1]) / 2;
    return u[id];
  };
  rec(0);
  return u;
})();
const DEPTH = FP_NODES.map((_, id) => (id === 0 ? 0 : pathOf(id).length));
const nodeXY = (id: number, a: Area): [number, number] => [a.x0 + a.w * (0.05 + 0.9 * POS_U[id]), a.top - DEPTH[id] * a.dy];
function FpTree({ a, k, hot, hotPath, cur }: { a: Area; k: number; hot?: Set<number>; hotPath?: Set<number>; cur?: Set<number> }) {
  const vis = FP_NODES.filter((n) => n.first <= k && (n.id === 0 || n.first >= 0));
  return (
    <group>
      {vis.filter((n) => n.id > 0).map((n) => {
        const [px, py] = nodeXY(n.parent, a), [cx, cy] = nodeXY(n.id, a), on = hotPath?.has(n.id);
        return <Line key={`e${n.id}`} points={[[px, py - 0.22, -0.01], [cx, cy + 0.27, -0.01]]} color={on ? AMB : cur?.has(n.id) ? VIO : '#94a3b8'} lineWidth={on || cur?.has(n.id) ? 3 : 1.3} />;
      })}
      {vis.map((n) => {
        const [x, y] = nodeXY(n.id, a), isHot = hot?.has(n.id), isCur = cur?.has(n.id);
        const grow = n.id === 0 ? 1 : ease(seg(k - n.first + 1, 0, 0.6));
        return (
          <group key={n.id} position={[x, y, 0]} scale={Math.max(0.01, grow)}>
            <mesh><boxGeometry args={[0.56, 0.44, 0.05]} /><meshStandardMaterial color={n.id === 0 ? '#f1f5f9' : isHot ? '#fde68a' : isCur ? '#ddd6fe' : '#f8fafc'} /></mesh>
            <mesh position={[0, 0.25, 0]}><boxGeometry args={[0.56, 0.04, 0.06]} /><meshStandardMaterial color={n.id === 0 ? GREY : ICOL[n.item]} /></mesh>
            <Label position={[0, 0.1, 0.05]} size={0.07} color={INK}>{n.id === 0 ? 'root' : ABBR[n.item]}</Label>
            {n.id > 0 && <Label position={[0, -0.12, 0.05]} size={0.08} color={INK}>{`${fpCount(n.id, k)}`}</Label>}
          </group>
        );
      })}
    </group>
  );
}
const AREA_BUILD: Area = { x0: 0.0, w: 7.0, top: 2.15, dy: 0.62 };
function FpBuildScene() {
  const t = useSceneTime(), per = 0.85, k = Math.min(N - 1, Math.floor((t - 0.5) / per)), kk = t < 0.5 ? -1 : k;
  const b = kk >= 0 ? FP_SORTED[kk] : [], st = kk >= 0 ? FP_NODES.filter((n) => n.basketsThrough.includes(kk)).map((n) => n.id) : [];
  const done = t > 0.5 + N * per;
  const made = kk >= 0 ? FP_NODES.filter((n) => n.first >= 0 && n.first <= kk && n.id > 0).length : 0;
  const reused = kk >= 0 ? FP_SORTED.slice(0, kk + 1).reduce((s, r) => s + r.length, 0) - made : 0;
  return (
    <group>
      <Label position={[-4.7, 2.3, 0]} size={0.115} color={INK} anchorX="left">item order: most common first</Label>
      {FP_ORDER.map((it, r) => (
        <group key={it} position={[-4.7, 1.95 - r * 0.27, 0]}>
          <mesh position={[0.1, 0, 0]}><boxGeometry args={[0.2, 0.16, 0.05]} /><meshStandardMaterial color={ICOL[it]} /></mesh>
          <Label position={[0.3, 0, 0]} size={0.1} color={INK} anchorX="left">{`${ABBR[it]}  ${ITEM_COUNT[it]}`}</Label>
        </group>
      ))}
      {kk >= 0 && (
        <group>
          <Label position={[-4.7, -0.4, 0]} size={0.115} color={VIO} anchorX="left">{`basket ${kk + 1} of ${N}, re-sorted:`}</Label>
          {b.map((it, j) => <Tok key={it} p={[-4.5 + j * 0.45, -0.8, 0]} item={it} label />)}
          <Label position={[-4.7, -1.3, 0]} size={0.1} color={INK} anchorX="left">{`walk down from the root: reuse a node`}</Label>
          <Label position={[-4.7, -1.55, 0]} size={0.1} color={INK} anchorX="left">{`if the item is there (+1), else add one`}</Label>
        </group>
      )}
      <FpTree a={AREA_BUILD} k={kk} cur={new Set(st)} />
      {kk >= 0 && <Label position={[3.5, -2.05, 0]} size={0.11} color={INK}>{`${made} nodes made, ${reused} item visits reused a node`}</Label>}
      {done && <Label position={[0, -2.65, 0]} size={0.125} color={POS}>{`${FP_TOKENS} item occurrences squeezed into ${FP_REAL_NODES} nodes: shared prefixes are stored once`}</Label>}
    </group>
  );
}
export const FpBuildMovie = () => <Movie3D duration={0.5 + N * 0.85 + 1.6} once camera={CAM} fit={8.4} caption={() => 'FP-tree: baskets inserted one by one, shared starts merge'}><FpBuildScene /></Movie3D>;

/* ---------- FP mining ---------- */
const MINE_ITEMS = FP_ITEM.filter((x) => x.base.length > 0);
const AREA_MINE: Area = { x0: -5.4, w: 5.2, top: 2.0, dy: 0.62 };
function FpMineScene({ it }: { it: number }) {
  const t = useSceneTime(), a = ease(seg(t, 0.3, 1.2)), d = FP_ITEM.find((x) => x.item === it)!;
  const hot = new Set(d.nodes), path = new Set(d.nodes.flatMap((id) => pathOf(id)));
  const txt = (items: number[]) => (items.length ? items.map((i) => ABBR[i]).join(' ') : '(root)');
  return (
    <group>
      <FpTree a={AREA_MINE} k={N} hot={hot} hotPath={path} />
      <Label position={[-2.6, -2.15, 0]} size={0.11} color={INK}>{`${ABBR[it]} sits in ${d.nodes.length} node${d.nodes.length > 1 ? 's' : ''} (amber); walk up from each`}</Label>
      <Readout p={[0.0, 2.2, 0]} gap={0.26} size={0.1} lines={[
        [`conditional pattern base of ${ABBR[it]}: the paths above it`, INK],
        ...d.base.map((p): [string, string] => [`   ${txt(p.items)}  : ${p.count}`, a > 0.5 ? '#92400e' : GREY]),
        [`counts inside that base:  ${d.counts.map(([i, c]) => `${ABBR[i]} ${c}`).join(' · ') || 'none'}`, INK],
        [`keep items with count ≥ ${MIN_COUNT}: ${d.counts.filter(([, c]) => c >= MIN_COUNT).map(([i]) => ABBR[i]).join(' ') || 'none'}`, BLUE],
        [`itemsets ending in ${ABBR[it]}: ${d.found.length ? d.found.map((f) => `${abbrOf(f.set)} (${f.count})`).join(', ') : 'only the single item'}`, POS],
      ]} />
      <Label position={[0, -2.7, 0]} size={0.108} color={INK}>{`Apriori: ${AP_SCANS} passes, ${AP_COUNTED} candidates counted  ·  FP-Growth: ${FP_SCANS} passes, no candidates  ·  same ${FP_MINED.length} itemsets: ${FP_MATCHES_APRIORI ? 'yes' : 'NO'}`}</Label>
    </group>
  );
}
export function FpMineMovie() {
  const [it, setIt] = useState(MINE_ITEMS[3].item);
  return (
    <Movie3D key={it} duration={2.0} once camera={CAM} caption={() => 'FP-Growth: mine each item from the paths above it, no candidate list'}
      controls={pills('Item to mine', MINE_ITEMS.map((x) => x.item), it, setIt, (v) => ABBR[v])}>
      <FpMineScene it={it} />
    </Movie3D>
  );
}

/* ---------- pitfalls ---------- */
const VIEWS = ['hidden factor', 'rules from noise', 'too many rules'] as const;
function PitScene({ v }: { v: number }) {
  const t = useSceneTime(), a = ease(seg(t, 0.3, 1.5));
  const c = CONFOUND;
  const bars: { name: string; sub: string; h: number; col: string; top: string }[][] = [
    [
      { name: 'all baskets', sub: `${N} baskets`, h: c.all.lift, col: VIO, top: f2(c.all.lift) },
      { name: `big shops`, sub: `${BIG.length} baskets, ${BIG_CUT}+ items`, h: c.big.lift, col: '#94a3b8', top: f2(c.big.lift) },
      { name: 'small shops', sub: `${SMALL.length} baskets`, h: c.small.lift, col: '#94a3b8', top: f2(c.small.lift) },
    ],
    [
      { name: 'real baskets', sub: 'rules', h: REAL_LOOSE.rules, col: BLUE, top: `${REAL_LOOSE.rules}` },
      { name: 'random baskets', sub: 'rules', h: NOISE.rules, col: NEG, top: `${NOISE.rules}` },
      { name: 'real baskets', sub: 'lift ≥ 1.5', h: REAL_LOOSE.strong, col: BLUE, top: `${REAL_LOOSE.strong}` },
      { name: 'random baskets', sub: 'lift ≥ 1.5', h: NOISE.strong, col: NEG, top: `${NOISE.strong}` },
    ],
    [
      ...GRID.map((g) => ({ name: `min support ${g.minCount}`, sub: 'conf ≥ 0.5', h: g.byConf[0], col: BLUE, top: `${g.byConf[0]}` })),
      { name: 'min support 2', sub: 'any conf', h: LOOSE.rules, col: NEG, top: `${LOOSE.rules}` },
    ],
  ];
  const bs = bars[v], mx = Math.max(...bs.map((b) => b.h), 1.2), pitch = 7.6 / bs.length;
  const notes: [string, string][][] = [
    [
      [`${nameOf([c.x])} → ${nameOf([c.y])}: lift ${f2(c.all.lift)} overall, but ${f2(c.big.lift)} inside big shops and ${f2(c.small.lift)} inside small shops.`, INK],
      ['Basket size drives both items: big shops buy more of everything. Split by the hidden factor before trusting a rule.', '#b45309'],
    ],
    [
      [`Baskets made at random with the same item popularity still give ${NOISE.rules} rules at the same loose settings.`, INK],
      ['More possible rules means more lucky ones. Keep support high enough, and check on fresh baskets.', '#b45309'],
    ],
    [
      [`${NI} items, 20 baskets: lowering min support makes the rule list grow fast (up to ${LOOSE.rules}).`, INK],
      ['A list nobody can read is useless: filter by lift, then by leverage, then look at the top rules.', '#b45309'],
    ],
  ];
  return (
    <group>
      <Label position={[0, 2.4, 0]} size={0.14} color={INK}>{VIEWS[v]}</Label>
      {bs.map((b, i) => <Bar3 key={i} x={-3.8 + pitch * (i + 0.5) - 0.0 + (v === 0 ? 0.6 : 0)} y0={-1.2} h={(b.h / mx) * 2.8 * a} w={0.7} color={b.col} top={b.top} bottom={b.name} sub={b.sub} />)}
      <Readout p={[-4.7, -2.25, 0]} gap={0.27} size={0.105} lines={notes[v]} />
    </group>
  );
}
export function PitfallMovie() {
  const [v, setV] = useState(0);
  return (
    <Movie3D key={v} duration={1.8} once camera={CAM} caption={() => `Pitfall: ${VIEWS[v]}`}
      controls={pills('Pitfall', [0, 1, 2] as number[], v, setV, (k) => VIEWS[k])}>
      <PitScene v={v} />
    </Movie3D>
  );
}

/* ---------- uses beyond shopping ---------- */
const USES: { title: string; rows: string[][]; rule: string; col: string }[] = [
  { title: 'shop baskets', rows: [['bread', 'butter', 'milk'], ['tea', 'sugar'], ['rice', 'lentils']], rule: 'bread → butter: place them side by side', col: AMB },
  { title: 'patient records', rows: [['fever', 'cough', 'fatigue'], ['cough', 'sore throat'], ['fever', 'fatigue']], rule: 'fever + cough → fatigue: symptoms that travel together', col: NEG },
  { title: 'browsing sessions', rows: [['home', 'laptops', 'reviews'], ['home', 'laptops', 'cart'], ['laptops', 'reviews']], rule: 'laptops → reviews: link them from one page', col: BLUE },
];
function UsesScene() {
  const t = useSceneTime();
  return (
    <group>
      {USES.map((u, r) => {
        const a = ease(seg(t, 0.3 + r * 0.9, 1.1 + r * 0.9)), y = 1.7 - r * 1.35;
        return (
          <group key={u.title} scale={[1, Math.max(0.01, a), 1]} position={[0, y, 0]}>
            <Label position={[-4.7, 0.4, 0]} size={0.13} color={u.col} anchorX="left">{`each transaction is one ${u.title.replace(/s$/, '')}`}</Label>
            {u.rows.map((row, j) => (
              <group key={j} position={[-4.6 + j * 3.1, 0, 0]}>
                {row.map((w, k) => (
                  <group key={w} position={[0, -0.0 - k * 0.0, 0]}>
                    <mesh position={[k * 0.95 - 0.0, 0, 0]}><boxGeometry args={[0.88, 0.26, 0.05]} /><meshStandardMaterial color={u.col} transparent opacity={0.28} /></mesh>
                    <Label position={[k * 0.95, 0, 0.05]} size={0.085} color={INK}>{w}</Label>
                  </group>
                ))}
              </group>
            ))}
            <Label position={[-4.7, -0.4, 0]} size={0.115} color={INK} anchorX="left">{u.rule}</Label>
          </group>
        );
      })}
    </group>
  );
}
export const UsesMovie = () => <Movie3D duration={4.4} once camera={CAM} caption={() => 'Anything made of "sets that occur together" can be mined'}><UsesScene /></Movie3D>;

void (null as unknown as Scores);
