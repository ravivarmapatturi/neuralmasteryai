/**
 * Probability & statistics from first principles, on one running example: an inbox of 100 emails, 20 of them spam.
 * Tiles you can count for probability, conditional probability and Bayes; bars for a distribution; a likelihood
 * curve for estimation; surprise bars for cross-entropy. Every number on the stage is computed here.
 */
import { Edges, Line } from '@react-three/drei';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { DataCard } from '../iso';
import { Curve, Frame, type Box } from './ml1Plot';

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const r = rng(11);
const order = Array.from({ length: 100 }, (_, i) => i).map((i) => ({ i, k: r() })).sort((a, b) => a.k - b.k).map((x) => x.i);
/** 100 emails: 20 spam; "free" appears in 15 spam and 10 normal emails; links per email 0–4 */
const LINKS = [...Array(30).fill(0), ...Array(35).fill(1), ...Array(20).fill(2), ...Array(10).fill(3), ...Array(5).fill(4)];
export const EMAILS = Array.from({ length: 100 }, (_, j) => {
  const i = order[j];
  const spam = j < 20, free = spam ? j < 15 : j < 30;
  return { pos: i, spam, free, links: LINKS[(j * 37) % 100] };
});
export const N = 100;
export const N_SPAM = EMAILS.filter((e) => e.spam).length;
export const N_FREE = EMAILS.filter((e) => e.free).length;
export const N_FREE_SPAM = EMAILS.filter((e) => e.free && e.spam).length;
export const P_SPAM = N_SPAM / N, P_FREE = N_FREE / N;
export const P_FREE_GIVEN_SPAM = N_FREE_SPAM / N_SPAM;
export const P_SPAM_GIVEN_FREE = N_FREE_SPAM / N_FREE;
export const LINK_COUNTS = [0, 1, 2, 3, 4].map((k) => EMAILS.filter((e) => e.links === k).length);
export const MEAN_LINKS = EMAILS.reduce((s, e) => s + e.links, 0) / N;
export const VAR_LINKS = EMAILS.reduce((s, e) => s + (e.links - MEAN_LINKS) ** 2, 0) / N;

const C = { spam: '#dc2626', spamFill: '#fecaca', ham: '#2563eb', hamFill: '#dbeafe', free: '#d97706', ink: '#0f172a', dim: '#e2e8f0' };
const f2 = (v: number) => v.toFixed(2);

/* a tile grid of the inbox */
const tilePos = (p: number, x0 = -4.6, y0 = 2.0, s = 0.42): Vec3 => [x0 + (p % 10) * s, y0 - Math.floor(p / 10) * s, 0];
function Tile({ at, spam, dim = false, ring = false, scale = 1 }: { at: Vec3; spam: boolean; dim?: boolean; ring?: boolean; scale?: number }) {
  return (
    <group position={at} scale={scale}>
      <mesh><boxGeometry args={[0.34, 0.26, 0.06]} /><meshStandardMaterial color={dim ? '#f1f5f9' : spam ? C.spamFill : C.hamFill} /><Edges color={dim ? '#cbd5e1' : spam ? C.spam : C.ham} /></mesh>
      {ring && <mesh position={[0, 0, 0.04]}><ringGeometry args={[0.16, 0.2, 24]} /><meshBasicMaterial color={C.free} /></mesh>}
    </group>
  );
}

/* 1. probability = favourable / total */
function InboxScene() {
  const t = useSceneTime();
  const shown = Math.floor(seg(t, 0.2, 1.6) * N);
  const lit = seg(t, 1.9, 2.4) > 0;
  return (
    <group>
      {EMAILS.map((e, j) => j < shown && <Tile key={j} at={tilePos(e.pos)} spam={lit ? e.spam : false} dim={!lit} />)}
      <Label position={[-2.7, -2.35, 0]} size={0.14} color="#475569">the inbox: 100 emails</Label>
      <DataCard position={[2.9, 1.0, 0]} title="probability = count ÷ total" tone="rose"
        rows={['red tiles: spam', `spam emails: ${N_SPAM}`, `all emails: ${N}`, `P(spam) = ${N_SPAM} ÷ ${N} = ${f2(P_SPAM)}`, 'pick one at random: 20% chance', 'it is spam']} />
    </group>
  );
}

/* 2. a distribution: links per email; mean = balance point, variance = spread */
function DistScene() {
  const t = useSceneTime();
  const a = ease(seg(t, 0.2, 1.6));
  const m = ease(seg(t, 2.0, 2.8));
  const bx = (k: number) => -3.8 + k * 1.15, H = 0.075;
  const sd = Math.sqrt(VAR_LINKS);
  return (
    <group position={[0, -0.2, 0]}>
      <Line points={[[-4.5, -1.6, 0], [1.0, -1.6, 0]]} color="#64748b" lineWidth={1.4} />
      {LINK_COUNTS.map((c, k) => (
        <group key={k}>
          <mesh position={[bx(k), -1.6 + (c * H * a) / 2, 0]}><boxGeometry args={[0.8, Math.max(0.01, c * H * a), 0.3]} /><meshStandardMaterial color="#c7d2fe" /><Edges color="#4f46e5" /></mesh>
          <Label position={[bx(k), -1.6 + c * H * a + 0.2, 0.1]} size={0.14} color="#4338ca">{`${c}`}</Label>
          <Label position={[bx(k), -1.85, 0]} size={0.14} color={C.ink}>{`${k}`}</Label>
        </group>
      ))}
      <Label position={[bx(2), -2.2, 0]} size={0.13} color="#475569">number of links in the email</Label>
      {m > 0 && (
        <group>
          <mesh position={[lerp(bx(0), bx(0) + MEAN_LINKS * 1.15, m), -1.78, 0.1]} rotation={[0, 0, Math.PI]}><coneGeometry args={[0.14, 0.26, 3]} /><meshStandardMaterial color="#dc2626" /></mesh>
          {m > 0.95 && <Label position={[bx(0) + MEAN_LINKS * 1.15, 2.3, 0.1]} size={0.14} color="#dc2626">{`mean = ${MEAN_LINKS}`}</Label>}
          {m > 0.95 && <Line points={[[bx(0) + (MEAN_LINKS - sd) * 1.15, 2.0, 0.1], [bx(0) + (MEAN_LINKS + sd) * 1.15, 2.0, 0.1]]} color="#16a34a" lineWidth={3} />}
          {m > 0.95 && <Label position={[bx(0) + MEAN_LINKS * 1.15 + 2.0, 2.0, 0.1]} size={0.12} color="#16a34a">{`typical spread ± ${f2(sd)}`}</Label>}
        </group>
      )}
      <DataCard position={[3.2, 0.9, 0]} title="a distribution" tone="violet"
        rows={['bar height = how many emails', `mean (expected value) = ${MEAN_LINKS}`, '= sum of value × share', `variance = ${f2(VAR_LINKS)}`, `standard deviation = ${f2(sd)}`]} />
    </group>
  );
}

/* 3–4. conditional probability and Bayes: zoom into the emails that contain "free" */
function FreeScene({ bayes = false }: { bayes?: boolean }) {
  const t = useSceneTime();
  const ring = seg(t, 0.4, 1.0) > 0;
  const gather = ease(seg(t, 1.4, 2.8));
  const free = EMAILS.filter((e) => e.free);
  const spamFirst = [...free].sort((a, b) => Number(b.spam) - Number(a.spam));
  return (
    <group>
      {EMAILS.map((e, j) => {
        if (!e.free) return <Tile key={j} at={tilePos(e.pos)} spam={e.spam} dim={gather > 0.2} />;
        const k = spamFirst.indexOf(e);
        const to: Vec3 = [-1.0 + (k % 5) * 0.48, 1.6 - Math.floor(k / 5) * 0.4, 0.1];
        const from = tilePos(e.pos);
        return <Tile key={j} at={[lerp(from[0], to[0], gather), lerp(from[1], to[1], gather), lerp(0, 0.1, gather)]} spam={e.spam} ring={ring} />;
      })}
      {gather > 0.95 && <Label position={[0, 2.25, 0]} size={0.14} color={C.free}>{`the ${N_FREE} emails with "free"`}</Label>}
      {gather > 0.95 && <Label position={[0, -0.55, 0]} size={0.14} color={C.spam}>{`${N_FREE_SPAM} of them are spam`}</Label>}
      {!bayes ? (
        <DataCard position={[3.3, 0.9, 0]} title="P(spam | free)" tone="amber"
          rows={['"|" means "given that"', 'only look inside the "free" group:', `${N_FREE_SPAM} spam ÷ ${N_FREE} with "free"`, `= ${f2(P_SPAM_GIVEN_FREE)}`, `before seeing "free": ${f2(P_SPAM)}`]} />
      ) : (
        <DataCard position={[3.3, 0.9, 0]} title="Bayes: same answer, other route" tone="violet"
          rows={[`P(free | spam) = ${N_FREE_SPAM} ÷ ${N_SPAM} = ${f2(P_FREE_GIVEN_SPAM)}`, `P(spam) = ${f2(P_SPAM)}`, `P(free) = ${N_FREE} ÷ ${N} = ${f2(P_FREE)}`, `P(spam | free) = ${f2(P_FREE_GIVEN_SPAM)} × ${f2(P_SPAM)} ÷ ${f2(P_FREE)}`, `= ${f2((P_FREE_GIVEN_SPAM * P_SPAM) / P_FREE)}`]} />
      )}
    </group>
  );
}

/* 5. estimating the spam rate: likelihood of θ given 20 spam in 100 */
export const loglik = (th: number) => N_SPAM * Math.log(th) + (N - N_SPAM) * Math.log(1 - th);
const LB: Box = { x0: -4.4, y0: -1.6, w: 6.0, h: 3.5, xr: [0, 0.6], yr: [0, 1.05] };
function LikScene() {
  const t = useSceneTime();
  const th = lerp(0.05, 0.2, ease(seg(t, 0.6, 3.2)));
  const best = loglik(0.2);
  const rel = (x: number) => Math.exp(loglik(Math.max(1e-4, x)) - best);
  const X = (x: number) => LB.x0 + (x / 0.6) * LB.w, Y = (v: number) => LB.y0 + (v / 1.05) * LB.h;
  return (
    <group>
      <Frame b={LB} title="how well does each spam rate θ explain 20 spam in 100?" />
      <Curve b={LB} f={rel} color="#7c3aed" width={3} n={160} />
      {[0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6].map((x) => <Label key={x} position={[X(x), LB.y0 - 0.14, 0.02]} size={0.11} color="#64748b">{x.toFixed(1)}</Label>)}
      <Label position={[LB.x0 + LB.w / 2, LB.y0 - 0.42, 0.02]} size={0.13} color="#475569">guessed spam rate θ</Label>
      <mesh position={[X(th), Y(rel(th)), 0.1]}><sphereGeometry args={[0.1, 16, 12]} /><meshStandardMaterial color="#ea580c" /></mesh>
      <Line points={[[X(th), LB.y0, 0.05], [X(th), Y(rel(th)), 0.05]]} color="#ea580c" lineWidth={1.4} dashed dashSize={0.07} gapSize={0.05} />
      <DataCard position={[3.6, 0.8, 0]} title="maximum likelihood" tone="violet"
        rows={[`try θ = ${f2(th)}`, `likelihood = θ²⁰ × (1 − θ)⁸⁰`, `(shown relative to the best)`, `= ${f2(rel(th))}`, th > 0.199 ? 'highest at θ = 20/100 = 0.2' : 'climbing…']} />
    </group>
  );
}

/* 7. surprise and cross-entropy: the loss a spam filter pays */
export const PREDS = [0.9, 0.6, 0.3, 0.05];
function SurpriseScene() {
  const t = useSceneTime();
  const a = ease(seg(t, 0.3, 1.8));
  return (
    <group position={[0, -0.2, 0]}>
      <Line points={[[-4.5, -1.6, 0], [0.8, -1.6, 0]]} color="#64748b" lineWidth={1.4} />
      {PREDS.map((p, k) => {
        const loss = -Math.log(p), h = loss * 1.05 * a, x = -3.8 + k * 1.35;
        return (
          <group key={k}>
            <mesh position={[x, -1.6 + h / 2, 0]}><boxGeometry args={[0.8, Math.max(0.01, h), 0.3]} /><meshStandardMaterial color={p >= 0.5 ? '#bbf7d0' : '#fecaca'} /><Edges color={p >= 0.5 ? '#16a34a' : '#dc2626'} /></mesh>
            <Label position={[x, -1.6 + h + 0.2, 0.1]} size={0.14} color={C.ink}>{`loss ${f2(loss)}`}</Label>
            <Label position={[x, -1.85, 0]} size={0.13} color={C.ink}>{`p = ${p}`}</Label>
          </group>
        );
      })}
      <Label position={[-1.8, -2.25, 0]} size={0.13} color="#475569">the filter's P(spam) for an email that IS spam</Label>
      <DataCard position={[3.2, 0.9, 0]} title="surprise = −log p" tone="rose"
        rows={['confident and right: small loss', 'confident and wrong: huge loss', `p = 0.9 → ${f2(-Math.log(0.9))}`, `p = 0.05 → ${f2(-Math.log(0.05))}`, 'average over emails = cross-entropy']} />
    </group>
  );
}

const movie = (node: React.ReactNode, dur: number, cap: string) => (
  <Movie3D duration={dur} camera={[0, 0, 9.6]} fit={5.8} caption={() => cap}>{node}</Movie3D>
);
export const InboxMovie = () => movie(<InboxScene />, 2.8, 'Probability = how many out of how many');
export const DistMovie = () => movie(<DistScene />, 3.2, 'A distribution: how often each value appears');
export const FreeMovie = () => movie(<FreeScene />, 3.2, 'Conditional probability: zoom into one group, then count');
export const BayesMovie = () => movie(<FreeScene bayes />, 3.2, "Bayes' rule turns P(free | spam) into P(spam | free)");
export const LikMovie = () => movie(<LikScene />, 3.6, 'Maximum likelihood: the θ that makes the data most likely');
export const SurpriseMovie = () => movie(<SurpriseScene />, 2.4, 'The loss a classifier pays is its surprise at the truth');
