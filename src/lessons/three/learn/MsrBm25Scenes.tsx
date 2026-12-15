/**
 * BM25, computed: (1) the saturating TF factor vs term count for three document lengths, k₁ selectable, against TF-IDF's
 * straight line; (2) four documents ranked by raw TF-IDF, BM25 and BM25 without length normalisation.
 */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { MsrBars } from './MsrDraw';
import { MSR_BM_DOCS, MSR_BM_TABLE, msrBmTf } from './MsrBm25Math';
import { Curve, Dots, Frame, Pills, type Box } from './ml1Plot';

const K1S = [0.5, 1.2, 2.0];
const LENS = [{ len: 50, c: '#16a34a' }, { len: 100, c: '#2563eb' }, { len: 300, c: '#a855f7' }];
const SB: Box = { x0: -4.4, y0: -1.9, w: 5.4, h: 3.8, xr: [0, 20], yr: [0, 3.2] };
function SatScene({ k }: { k: number }) {
  const t = useSceneTime();
  const k1 = K1S[k], tf = seg(t, 0.3, 5) * 20;
  return (
    <group>
      <Frame b={SB} xl="term count tf in the document" yl="TF part" />
      {[10, 20].map((x) => <Label key={`bx${x}`} position={[SB.x0 + (SB.w * x) / 20, SB.y0 + 0.14, 0]} size={0.11} color="#64748b">{String(x)}</Label>)}
      {[1, 2, 3].map((y) => <Label key={`by${y}`} position={[SB.x0 - 0.1, SB.y0 + (SB.h * y) / 3.2, 0]} size={0.11} color="#64748b" anchorX="right">{String(y)}</Label>)}
      <Curve b={SB} f={(x) => x / 5} color="#cbd5e1" width={1.4} />
      {LENS.map((L) => <Curve key={`l${L.len}`} b={SB} f={(x) => msrBmTf(x, L.len, k1)} to={Math.max(0.01, tf)} color={L.c} width={2.6} z={0.06} />)}
      <Dots b={SB} pts={LENS.map((L) => ({ x: tf, y: msrBmTf(tf, L.len, k1) }))} r={0.06} colorOf={(i) => LENS[i].c} />
      <Label position={[3.0, 1.7, 0]} size={0.15} color="#0f172a">{`k₁ = ${k1}, b = 0.75, avgdl = 100`}</Label>
      <Label position={[3.0, 1.25, 0]} size={0.13} color="#334155">{`tf = ${tf.toFixed(1)}; ceiling k₁ + 1 = ${(k1 + 1).toFixed(1)}`}</Label>
      {LENS.map((L, i) => (
        <Label key={`ll${L.len}`} position={[3.0, 0.7 - i * 0.35, 0]} size={0.13} color={L.c}>{`${L.len}-word doc: ${msrBmTf(tf, L.len, k1).toFixed(3)}`}</Label>
      ))}
      <Label position={[3.0, -0.6, 0]} size={0.12} color="#64748b">grey: TF-IDF style, keeps growing</Label>
    </group>
  );
}
export function MsrSatMovie() {
  const [k, setK] = useState(1);
  return (
    <Movie3D key={k} duration={5.5} camera={[0, 0, 10.4]} caption={() => 'BM25 saturates; long docs need more mentions'}
      controls={<Pills label="k1" opts={[0, 1, 2] as number[]} value={k} set={setK} name={(v) => `k₁ = ${K1S[v]}`} />}>
      <SatScene k={k} />
    </Movie3D>
  );
}

type Sc = 'tfidf' | 'bm25' | 'bm25b0';
const NAME: Record<Sc, string> = { tfidf: 'raw-count TF-IDF', bm25: 'BM25 (k₁ 1.2, b 0.75)', bm25b0: 'BM25, b = 0' };
const RB: Box = { x0: -4.4, y0: -1.5, w: 4.6, h: 3.2, xr: [0, 4], yr: [0, 1.18] };
function RankScene({ s }: { s: Sc }) {
  const t = useSceneTime();
  const g = seg(t, 0.3, 2.5), v = MSR_BM_TABLE.map((r) => r[s]), mx = Math.max(...v);
  const order = [...v.keys()].sort((a, b) => v[b] - v[a]);
  return (
    <group>
      <MsrBars b={RB} vals={v.map((x) => (x / mx) * g)} colors={['#2563eb', '#ef4444', '#16a34a', '#a855f7']} labels={MSR_BM_DOCS.map((d) => d.id)} tops={v.map((x) => x.toFixed(2))} title={`${NAME[s]} for "neural ranking"`} />
      {MSR_BM_DOCS.map((d, i) => (
        <Label key={`bd${i}`} position={[3.2, 1.5 - i * 0.36, 0]} size={0.12} color="#334155">{`${d.id}: ${d.note}, ${d.len} words, tf ${d.tf.join('/')}`}</Label>
      ))}
      <Label position={[3.2, -0.3, 0]} size={0.14} color="#0f172a">{`ranking: ${order.map((i) => MSR_BM_DOCS[i].id).join(' > ')}`}</Label>
      <Label position={[3.2, -0.75, 0]} size={0.12} color="#475569">idf: neural (df 50), ranking (df 200)</Label>
      <Label position={[3.2, -1.05, 0]} size={0.12} color="#475569">N = 1000 documents</Label>
    </group>
  );
}
export function MsrBmRankMovie({ start = 'tfidf' as Sc }) {
  const [s, setS] = useState<Sc>(start);
  return (
    <Movie3D key={s} duration={3} camera={[0, 0, 10.4]} caption={() => 'Three scoring functions, three winners'}
      controls={<Pills label="Scoring" opts={['tfidf', 'bm25', 'bm25b0'] as Sc[]} value={s} set={setS} name={(v) => NAME[v]} />}>
      <RankScene s={s} />
    </Movie3D>
  );
}
