/**
 * Dynamic tool discovery, computed: (1) the Learn page's token-overlap router scoring 5 tools for a task, top-k lifted into
 * context; (2) static schema injection cost for 10 / 50 / 200 tools against a 128K window.
 */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { Pills } from './ml1Plot';
import { MISC_PROMPTS, MISC_TOOLS, miscRoute, miscStatic, miscToolScores } from './MiscToolsMath';

const TCOL = ['#ea580c', '#16a34a', '#2563eb', '#a855f7', '#db2777'];
function RouteScene({ pi }: { pi: number }) {
  const t = useSceneTime();
  const prompt = MISC_PROMPTS[pi], sc = miscToolScores(prompt), pinned = pi === 0 ? ['git_diff'] : [];
  const r = miscRoute(prompt, 2, pinned), grow = seg(t, 0.4, 2), lift = seg(t, 2.4, 3.6);
  return (
    <group>
      <Label position={[0, 1.95, 0]} size={0.13} color="#0f172a">{`task: "${prompt}"`}</Label>
      {MISC_TOOLS.map((tool, i) => {
        const x = -3.6 + i * 1.8, s = sc[i].score, chosen = r.names.includes(tool.name);
        const h = 0.05 + s * 4 * grow, y0 = -1.6 + (chosen ? lift * 0.5 : 0);
        return (
          <group key={`tl${tool.name}`}>
            <mesh position={[x, y0 + h / 2, 0]}><boxGeometry args={[0.8, h, 0.4]} /><meshStandardMaterial color={chosen && lift > 0 ? TCOL[i] : '#cbd5e1'} /></mesh>
            <Label position={[x, y0 + h + 0.2, 0.2]} size={0.13} color="#0f172a">{s.toFixed(3)}</Label>
            <Label position={[x, -1.85, 0]} size={0.12} color="#334155">{tool.name}</Label>
            <Label position={[x, -2.15, 0]} size={0.11} color="#64748b">{`${tool.cost} tok`}</Label>
            {sc[i].hits.length > 0 && <Label position={[x, 1.45, 0]} size={0.11} color="#64748b">{sc[i].hits.slice(0, 3).join(', ')}</Label>}
          </group>
        );
      })}
      {lift > 0.9 && <Label position={[0, 1.1, 0]} size={0.14} color="#0f172a">{`in context: ${r.names.join(' + ')} = ${r.cost} of ${r.total} tokens (−${((1 - r.cost / r.total) * 100).toFixed(1)}%)`}</Label>}
    </group>
  );
}
export function MiscRouteMovie() {
  const [pi, setPi] = useState<number>(0);
  return (
    <Movie3D key={pi} duration={4} camera={[0, 0.2, 9.6]} caption={() => 'Score every tool against the task, inject only the top k (plus pinned)'}
      controls={<Pills label="Task" opts={[0, 1] as number[]} value={pi} set={setPi} name={(v) => (v === 0 ? 'tests + diff (git_diff pinned)' : 'upload + alert')} />}>
      <RouteScene pi={pi} />
    </Movie3D>
  );
}

const NS = [10, 50, 200];
function BloatScene({ n }: { n: number }) {
  const t = useSceneTime();
  const s = miscStatic(n), d = miscStatic(4), g = seg(t, 0.3, 2.5);
  const W = 8.4, x0 = -4.2;
  return (
    <group>
      <Label position={[0, 1.95, 0]} size={0.14} color="#0f172a">128K-token context window, per turn</Label>
      {[{ y: 0.9, used: s.perTurn, name: `static: ${n} tools × 250`, col: '#dc2626' }, { y: -0.5, used: d.perTurn, name: 'dynamic: top 4 tools', col: '#16a34a' }].map((row, i) => (
        <group key={`row${i}`}>
          <mesh position={[0, row.y, -0.05]}><boxGeometry args={[W, 0.6, 0.1]} /><meshStandardMaterial color="#f1f5f9" /></mesh>
          <mesh position={[x0 + ((row.used / 128000) * W * g) / 2, row.y, 0.05]}><boxGeometry args={[Math.max(0.01, (row.used / 128000) * W * g), 0.6, 0.25]} /><meshStandardMaterial color={row.col} /></mesh>
          <Label position={[x0, row.y + 0.5, 0]} size={0.13} color="#334155" anchorX="left">{`${row.name} = ${row.used.toLocaleString('en-US')} tokens (${((row.used / 128000) * 100).toFixed(1)}%)`}</Label>
        </group>
      ))}
      <Label position={[0, -1.5, 0]} size={0.13} color="#0f172a">{`15-turn run: ${s.run.toLocaleString('en-US')} schema tokens ≈ $${s.usd.toFixed(2)} at $3 / M input`}</Label>
      <Label position={[0, -1.9, 0]} size={0.12} color="#475569">{`budget rule: tool schemas ≤ 15% of input; static is ${s.ctxFrac > 0.15 ? 'over' : 'under'} it`}</Label>
    </group>
  );
}
export function MiscBloatMovie() {
  const [n, setN] = useState<number>(200);
  return (
    <Movie3D key={n} duration={3} camera={[0, 0.2, 9.6]} caption={() => 'Static injection pays for every schema on every turn'}
      controls={<Pills label="Catalog" opts={NS} value={n} set={setN} name={(v) => `${v} tools`} />}>
      <BloatScene n={n} />
    </Movie3D>
  );
}
