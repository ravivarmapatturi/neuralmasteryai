/**
 * TF-IDF, computed on the Learn page's four documents: (1) documents as TF-IDF arrows in a 3-D (machine, learning, deep) space,
 * turning so the angles read; (2) score and cosine per document for three queries.
 */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { MsrArrow, MsrBars } from './MsrDraw';
import { MSR_DOCS, MSR_QUERIES, MSR_TABLE, msrIdf, msrTf } from './MsrTfIdfMath';
import { type Box } from './ml1Plot';

const AX = ['machine', 'learning', 'deep'];
const SC = 11;
const DCOL = ['#2563eb', '#ea580c', '#16a34a', '#94a3b8'];
function ArrowScene() {
  const t = useSceneTime();
  const ry = -0.5 + seg(t, 0.3, 6) * 1.0;
  const v = (d: number) => AX.map((w) => msrTf(d, w) * msrIdf(w) * SC) as [number, number, number];
  return (
    <group>
      <group position={[-1.6, -1.6, 0]} rotation={[0.25, ry, 0]}>
        {[[3.2, 0, 0], [0, 3.2, 0], [0, 0, 3.2]].map((e, i) => (
          <group key={`ax${i}`}>
            <Line points={[[0, 0, 0], e as [number, number, number]]} color="#94a3b8" lineWidth={1.2} />
            <Label position={[e[0] * 1.08, e[1] * 1.08 + 0.1, e[2] * 1.08]} size={0.13} color="#475569">{`${AX[i]} (tf·idf)`}</Label>
          </group>
        ))}
        {MSR_DOCS.map((_, d) => {
          const p = v(d), off = d === 2 ? 0.06 : 0;
          return d === 3 ? null : (
            <group key={`ar${d}`}>
              <MsrArrow from={[off, off, 0]} to={[p[0] + off, p[1] + off, p[2]]} color={DCOL[d]} />
              <Label position={[p[0] + 0.25 + off, p[1] + 0.15 + off * 3, p[2]]} size={0.13} color={DCOL[d]}>{MSR_DOCS[d].id}</Label>
            </group>
          );
        })}
      </group>
      {MSR_DOCS.map((d, i) => (
        <Label key={`dt${i}`} position={[3.0, 1.7 - i * 0.38, 0]} size={0.12} color={DCOL[i]}>{`${d.id}: ${d.text}`}</Label>
      ))}
      <Label position={[3.0, -0.2, 0]} size={0.12} color="#475569">{`idf: machine/learning ${msrIdf('machine').toFixed(3)}, deep ${msrIdf('deep').toFixed(3)}`}</Label>
      <Label position={[3.0, -0.55, 0]} size={0.12} color="#475569">D1 and D3 overlap (drawn offset);</Label>
      <Label position={[3.0, -0.85, 0]} size={0.12} color="#475569">D4 has none of these words</Label>
    </group>
  );
}
export function MsrTfArrowMovie() {
  return (
    <Movie3D duration={6.5} camera={[0, 0.2, 9.6]} caption={() => 'Each document is an arrow; rare words like "deep" get long axes, common ones short'}>
      <ArrowScene />
    </Movie3D>
  );
}

const SB: Box = { x0: -4.4, y0: -1.6, w: 4.0, h: 3.0, xr: [0, 4], yr: [0, 0.3] };
const CB: Box = { x0: 0.6, y0: -1.6, w: 3.8, h: 3.0, xr: [0, 4], yr: [0, 0.65] };
function ScoreScene({ qi }: { qi: number }) {
  const t = useSceneTime();
  const g = seg(t, 0.3, 2.5), R = MSR_TABLE[qi];
  return (
    <group>
      <MsrBars b={SB} vals={R.score.map((v) => v * g)} colors={DCOL} labels={MSR_DOCS.map((d) => d.id)} tops={R.score.map((v) => v.toFixed(4))} title="score = Σ tf × idf" />
      <MsrBars b={CB} vals={R.cos.map((v) => v * g)} colors={DCOL} labels={MSR_DOCS.map((d) => d.id)} tops={R.cos.map((v) => v.toFixed(3))} title="cosine(document, query)" />
      <Label position={[0, -2.35, 0]} size={0.13} color="#334155">{`query: "${R.q}"`}</Label>
    </group>
  );
}
export function MsrTfScoreMovie({ start = 0 }: { start?: number }) {
  const [q, setQ] = useState(start);
  return (
    <Movie3D key={q} duration={3} camera={[0, 0.2, 9.6]} caption={() => 'Same documents, three queries: the rarer the query word, the more it decides the ranking'}
      controls={<div className="lsn-pills" role="group" aria-label="Query">{MSR_QUERIES.map((s, i) => <button key={s} type="button" aria-pressed={q === i} onClick={() => setQ(i)}>{s}</button>)}</div>}>
      <ScoreScene qi={q} />
    </Movie3D>
  );
}
