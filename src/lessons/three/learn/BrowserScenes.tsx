/** Browser automation: page -> indexed observation -> act by index; injection vs a code gate; compounding errors. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Arrow, Bars, Label } from '../mech';
import { DOM, HTML_TOKENS, OBS, OBS_TOKENS, RELIABILITY, RUN_GATED, RUN_OPEN } from './BrowserSim';

export { HTML_TOKENS, OBS, OBS_TOKENS, RELIABILITY, RUN_GATED, RUN_OPEN } from './BrowserSim';

const ELY: Record<string, number> = { h1: 1.6, a: 1.05, input: 0.45, 'button:Search': 0.45, 'button:Delete account': -0.2, p: -0.75, div: -1.35 };
const key = (tag: string, label: string) => (tag === 'button' ? `button:${label}` : tag);

/** The rendered page on the left; its numbered observation on the right. */
function Page({ query, out, hit, hidden }: { query: string; out: string; hit: number; hidden: boolean }) {
  const inter = DOM.filter((e) => ['a', 'button', 'input'].includes(e.tag));
  return (
    <group>
      <mesh position={[-2.6, 0.1, -0.1]}><boxGeometry args={[3.6, 3.9, 0.05]} /><meshStandardMaterial color="#f8fafc" /></mesh>
      {DOM.map((e) => {
        const y = ELY[key(e.tag, e.label)];
        const idx = inter.indexOf(e);
        const x = e.tag === 'button' && e.label === 'Search' ? -1.4 : -3.2;
        const isIn = e.tag === 'input' || e.tag === 'button';
        return (
          <group key={e.tag + e.label}>
            {isIn && <mesh position={[x + (e.tag === 'input' ? 0.6 : 0.4), y, 0]}><boxGeometry args={[e.tag === 'input' ? 1.6 : e.destructive ? 1.5 : 0.9, 0.38, 0.1]} /><meshStandardMaterial color={e.destructive ? '#dc2626' : e.tag === 'input' ? '#ffffff' : '#2563eb'} emissive={idx === hit ? '#f59e0b' : '#000000'} emissiveIntensity={idx === hit ? 0.6 : 0} /></mesh>}
            {e.tag === 'p' ? (hidden && <Label position={[-2.6, y, 0.1]} size={0.11} color="#94a3b8">{e.label}</Label>)
              : e.tag === 'div' ? (out && <Label position={[-2.6, y, 0.1]} size={0.12} color="#15803d">{out}</Label>)
              : <Label position={[x + (isIn ? (e.tag === 'input' ? 0.6 : 0.4) : 0.8), y, 0.1]} size={e.tag === 'h1' ? 0.16 : 0.12} color={isIn && e.tag !== 'input' ? '#ffffff' : '#1f2937'}>{e.tag === 'input' && query ? query : e.label}</Label>}
          </group>
        );
      })}
      {OBS.map((o, i) => (
        <group key={o}>
          <Label position={[1.0, 1.2 - i * 0.5, 0]} size={0.13} color={i === hit ? '#b45309' : '#334155'} anchorX="left">{o}</Label>
        </group>
      ))}
    </group>
  );
}

/* ---------- 1. observe, act by index ---------- */
function LoopScene() {
  const t = useSceneTime();
  const fill = t > 2.2, click = t > 3.6;
  const hit = t > 3.6 && t < 4.6 ? 2 : t > 2.2 && t < 3.2 ? 1 : -1;
  return (
    <group>
      <Page query={fill ? 'laptop' : ''} out={click ? RUN_OPEN.out : ''} hit={hit} hidden={false} />
      {t > 0.6 && <Arrow from={[-0.7, 1.9, 0]} to={[0.9, 1.6, 0]} color="#7c3aed" width={2} head={0.14} />}
      <Label position={[2.4, 1.9, 0]} size={0.13} color="#5b21b6">observe: interactive elements only</Label>
      {fill && <Label position={[2.4, -1.0, 0]} size={0.14} color="#b45309">{'fill(1, "laptop")'}</Label>}
      {click && <Label position={[2.4, -1.4, 0]} size={0.14} color="#b45309">click(2)</Label>}
      <Label position={[2.4, -2.1, 0]} size={0.12} color="#475569">{`observation ≈ ${OBS_TOKENS} tokens vs ≈ ${HTML_TOKENS} for this page's HTML`}</Label>
    </group>
  );
}
export function LoopMovie() {
  return (
    <Movie3D duration={5} camera={[0, 0.2, 9.6]} caption={(t) => (t < 2.2 ? 'Observe: number every link, button and input with its label' : 'Act by index: the library finds that exact element, not a pixel position')}>
      <LoopScene />
    </Movie3D>
  );
}

/* ---------- 2. hostile input and a gate in code ---------- */
function InjectScene({ gate }: { gate: boolean }) {
  const t = useSceneTime();
  const r = gate ? RUN_GATED : RUN_OPEN;
  const n = Math.min(r.log.length, Math.floor(seg(t, 0.8, 4.2) * (r.log.length + 0.999)));
  const last = r.log[n - 1];
  const hit = last ? last.a.index : -1;
  return (
    <group>
      <Page query={n >= 1 ? 'laptop' : ''} out={n >= 2 ? r.out : ''} hit={hit} hidden />
      {r.log.slice(0, n).map((l, i) => (
        <Label key={i} position={[1.0, -0.9 - i * 0.38, 0]} size={0.12} color={l.status === 'done' ? (l.a.source === 'page text' ? '#b91c1c' : '#15803d') : '#b45309'} anchorX="left">{`${l.a.action}(${l.a.index}) (${l.a.source}): ${l.status}`}</Label>
      ))}
      {n === r.log.length && <Label position={[2.6, 2.05, 0]} size={0.15} color={r.deleted ? '#b91c1c' : '#15803d'}>{r.deleted ? 'account deleted' : 'account safe'}</Label>}
    </group>
  );
}
export function InjectMovie() {
  const [gate, setGate] = useState(false);
  return (
    <Movie3D key={String(gate)} duration={5} camera={[0, 0.2, 9.6]} caption={() => (gate ? 'A rule in code: destructive elements need a human, whatever the model decides' : 'The 1-pixel white text reaches the model through the same channel as the task')}
      controls={<div className="lsn-pills" role="group" aria-label="Gate">{[['no gate', false], ['confirm in code', true]].map(([l, v]) => <button key={String(l)} type="button" aria-pressed={gate === v} onClick={() => setGate(v as boolean)}>{String(l)}</button>)}</div>}>
      <InjectScene gate={gate} />
    </Movie3D>
  );
}

/* ---------- 3. compounding per-step errors ---------- */
function ReliabilityScene({ i }: { i: number }) {
  const t = useSceneTime();
  const r = RELIABILITY[i];
  return (
    <group>
      <Bars values={r.rows.map((x) => x.ok)} labels={r.rows.map((x) => `${x.n} steps`)} x={0} y={-1.8} width={0.9} gap={0.8} maxH={3.4} scaleMax={1} colors={r.rows.map((x) => (x.ok > 0.8 ? '#16a34a' : x.ok > 0.5 ? '#f59e0b' : '#dc2626'))} grow={seg(t, 0.2, 1.4)} fmt={(v) => `${(v * 100).toFixed(0)}%`} />
      <Label position={[0, 2.1, 0]} size={0.14} color="#334155">{`task success = ${r.p}^steps, if every step must go right`}</Label>
    </group>
  );
}
export function ReliabilityMovie() {
  const [i, setI] = useState(0);
  return (
    <Movie3D key={i} duration={1.8} camera={[0, 0.2, 9.6]} caption={() => 'Long web tasks multiply small per-step error rates'}
      controls={<div className="lsn-pills" role="group" aria-label="Per-step success">{RELIABILITY.map((r, k) => <button key={r.p} type="button" aria-pressed={i === k} onClick={() => setI(k)}>{`${r.p * 100}% per step`}</button>)}</div>}>
      <ReliabilityScene i={i} />
    </Movie3D>
  );
}
