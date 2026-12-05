/**
 * LLM inference: prefill vs decode, the KV cache, memory-bound decoding, batching and speculative decoding.
 * Sizes follow a Llama-2-7B-class model in fp16; the cost model is deliberately simple and stated in the text.
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useMemo, useState } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';

export const M = { params: 7e9, bytes: 2, layers: 32, kvHeads: 32, headDim: 128, bw: 2.0e12, flops: 3.12e14 }; // A100-80GB: ~2 TB/s, ~312 TFLOP/s fp16
export const WEIGHT_BYTES = M.params * M.bytes; // 14 GB
export const KV_PER_TOKEN = 2 * M.layers * M.kvHeads * M.headDim * M.bytes; // K and V: 524,288 bytes
/** seconds for one forward pass over `tokens` new tokens (roofline: max of compute time and weight-read time) */
export const passTime = (tokens: number) => Math.max((2 * M.params * tokens) / M.flops, WEIGHT_BYTES / M.bw);
const PROMPT = ['The', 'capital', 'of', 'France', 'is', 'a', 'city', 'called'];
const OUT = ['Paris', ',', 'known', 'for', 'the', 'Eiffel'];
const f1 = (v: number) => v.toFixed(1);

function Tok({ w, pos, col, edge }: { w: string; pos: Vec3; col: string; edge: string }) {
  return (
    <group position={pos}>
      <RoundedBox args={[0.92, 0.38, 0.18]} radius={0.06}><meshPhysicalMaterial color={col} clearcoat={0.5} /></RoundedBox>
      <Line points={[[-0.46, -0.19, 0.1], [0.46, -0.19, 0.1], [0.46, 0.19, 0.1], [-0.46, 0.19, 0.1], [-0.46, -0.19, 0.1]]} color={edge} lineWidth={1.4} />
      <Label position={[0, 0, 0.12]} size={0.14} color="#0f172a">{w}</Label>
    </group>
  );
}

/* ---------- 1. two phases ---------- */
function PhasesScene() {
  const t = useSceneTime();
  const pre = ease(seg(t, 0.4, 1.6));
  const k = Math.min(OUT.length, Math.floor(seg(t, 2.0, 7.4) * (OUT.length + 1)));
  const tPre = passTime(PROMPT.length) * 1000, tDec = passTime(1) * 1000;
  return (
    <group>
      {PROMPT.map((w, i) => <Tok key={i} w={w} pos={[-4.3 + i * 0.98, 1.6, 0]} col={pre > 0.5 ? '#fed7aa' : '#f8fafc'} edge={pre > 0.5 ? '#c2410c' : '#94a3b8'} />)}
      <Label position={[-0.9, 2.15, 0]} size={0.16} color="#c2410c">{pre > 0.5 ? 'PREFILL: all 8 prompt tokens in ONE forward pass' : 'prompt'}</Label>
      {OUT.slice(0, k).map((w, i) => <Tok key={i} w={w} pos={[-4.3 + i * 0.98, 0.3, 0]} col="#bae6fd" edge="#0369a1" />)}
      {k > 0 && <Label position={[-1.9, 0.85, 0]} size={0.16} color="#0369a1">{`DECODE: one forward pass per new token (${k} so far)`}</Label>}
      {/* timeline */}
      <group position={[-4.3, -1.4, 0]}>
        <Line points={[[0, 0, 0], [8.6, 0, 0]]} color="#334155" lineWidth={1.5} />
        <mesh position={[0.6 * pre / 2, 0.22, 0]}><boxGeometry args={[Math.max(0.01, 0.6 * pre), 0.36, 0.15]} /><meshStandardMaterial color="#fb923c" /></mesh>
        {Array.from({ length: k }, (_, i) => <mesh key={i} position={[0.7 + i * 1.25 + 0.5, 0.22, 0]}><boxGeometry args={[1.0, 0.36, 0.15]} /><meshStandardMaterial color="#38bdf8" /></mesh>)}
        <Label position={[0.3, -0.3, 0]} size={0.12} color="#c2410c">{`prefill ${f1(tPre)} ms`}</Label>
        {k > 0 && <Label position={[3.4, -0.3, 0]} size={0.12} color="#0369a1">{`each decode step ${f1(tDec)} ms`}</Label>}
        <Label position={[4.3, -0.65, 0]} size={0.13} color="#334155">{`time to first token ≈ ${f1(tPre + tDec)} ms · then ≈ ${Math.round(1000 / tDec)} tokens/s`}</Label>
      </group>
    </group>
  );
}
export function PhasesMovie() {
  return (
    <Movie3D duration={8} camera={[0, 0.2, 9.6]} caption={(t) => (t < 2 ? 'Prefill: read the whole prompt at once and build its cache' : 'Decode: produce one token per forward pass, each needing the previous one')}>
      <PhasesScene />
    </Movie3D>
  );
}

/* ---------- 2. without vs with the KV cache ---------- */
function CacheScene({ cached }: { cached: boolean }) {
  const t = useSceneTime();
  const n = Math.min(8, 1 + Math.floor(seg(t, 0.3, 6.5) * 8));
  const cell = 0.34;
  let total = 0;
  for (let s = 1; s <= n; s++) total += cached ? 1 : s;
  return (
    <group>
      <Label position={[-2.6, 2.25, 0]} size={0.16} color="#334155">{cached ? 'K and V rows computed (each only once)' : 'K and V rows computed at every step'}</Label>
      {Array.from({ length: n }, (_, step) => Array.from({ length: step + 1 }, (_, j) => {
        const fresh = j === step;
        const show = cached ? fresh : true;
        if (!show && cached) return null;
        return (
          <mesh key={`${step}-${j}`} position={[-4.4 + j * cell, 1.8 - step * cell * 1.05, 0]}>
            <boxGeometry args={[cell * 0.9, cell * 0.9, 0.1]} />
            <meshStandardMaterial color={fresh ? '#f59e0b' : cached ? '#ffffff' : '#fca5a5'} />
          </mesh>
        );
      }))}
      {cached && Array.from({ length: n }, (_, j) => (
        <group key={`c${j}`} position={[0.9, 1.8 - j * 0.34, 0]}>
          <mesh><boxGeometry args={[1.6, 0.28, 0.1]} /><meshStandardMaterial color={j === n - 1 ? '#fde68a' : '#e0f2fe'} /></mesh>
          <Label position={[0, 0, 0.07]} size={0.11} color="#0f172a">{`K, V of token ${j + 1}`}</Label>
        </group>
      ))}
      {cached && <Label position={[0.9, 2.25, 0]} size={0.15} color="#0369a1">KV cache</Label>}
      <group position={[3.6, 0.6, 0]}>
        <Label position={[0, 0.4, 0]} size={0.17} color="#334155">{`after ${n} tokens`}</Label>
        <Label position={[0, 0.0, 0]} size={0.2} color={cached ? '#15803d' : '#b91c1c'}>{`${total} K/V computations`}</Label>
        <Label position={[0, -0.4, 0]} size={0.13} color="#475569">{cached ? 'n: one new row per step' : 'n(n+1)/2: the whole past every step'}</Label>
        <Label position={[0, -0.75, 0]} size={0.13} color="#475569">{`at 4,096 tokens: ${cached ? '4,096' : '8.4 million'}`}</Label>
      </group>
    </group>
  );
}
export function CacheMovie() {
  const [cached, setCached] = useState(false);
  return (
    <Movie3D key={String(cached)} duration={7} camera={[0, 0.2, 9.6]} caption={() => (cached ? 'With a KV cache: store every token’s keys and values once; each step adds one row' : 'Without a cache: every new token recomputes keys and values for the whole history')}
      controls={
        <div className="lsn-pills" role="group" aria-label="Cache">
          <button type="button" aria-pressed={!cached} onClick={() => setCached(false)}>No cache</button>
          <button type="button" aria-pressed={cached} onClick={() => setCached(true)}>KV cache</button>
        </div>
      }>
      <CacheScene cached={cached} />
    </Movie3D>
  );
}

/* ---------- 3. memory-bound decode, batching ---------- */
function RooflineScene({ batch }: { batch: number }) {
  const tC = (2 * M.params * batch) / M.flops * 1000, tM = (WEIGHT_BYTES / M.bw) * 1000;
  const step = Math.max(tC, tM);
  const tps = (batch / step) * 1000;
  const mx = Math.max(tC, tM, 7.5);
  const bar = (v: number, x: number, col: string, label: string) => (
    <group position={[x, -1.6, 0]}>
      <mesh position={[0, (v / mx) * 3 / 2, 0]}><boxGeometry args={[0.9, Math.max(0.02, (v / mx) * 3), 0.25]} /><meshPhysicalMaterial color={col} clearcoat={0.5} /></mesh>
      <Label position={[0, (v / mx) * 3 + 0.2, 0]} size={0.14} color="#0f172a">{`${v.toFixed(2)} ms`}</Label>
      <Label position={[0, -0.25, 0]} size={0.13} color="#334155">{label}</Label>
    </group>
  );
  return (
    <group>
      {bar(tM, -3.2, '#0ea5e9', 'read 14 GB of weights')}
      {bar(tC, -1.6, '#f97316', `math for ${batch} token${batch > 1 ? 's' : ''}`)}
      <group position={[2.3, 1.2, 0]}>
        <Label position={[0, 0.6, 0]} size={0.17} color="#334155">{`batch of ${batch} sequence${batch > 1 ? "s" : ""}`}</Label>
        <Label position={[0, 0.2, 0]} size={0.16} color="#475569">{`step time = max(${tM.toFixed(2)}, ${tC.toFixed(2)}) ms`}</Label>
        <Label position={[0, -0.2, 0]} size={0.2} color="#15803d">{`${Math.round(tps).toLocaleString()} tokens/s total`}</Label>
        <Label position={[0, -0.6, 0]} size={0.14} color={tM > tC ? '#0369a1' : '#c2410c'}>{tM > tC ? 'memory-bound: the GPU mostly waits for weights' : 'compute-bound: the math is now the limit'}</Label>
      </group>
    </group>
  );
}
export function RooflineMovie() {
  const [batch, setBatch] = useState(1);
  return (
    <Movie3D key={batch} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Every decode step must read all the weights once. Batching shares that read across many users'}
      controls={
        <label className="m3d-range">batch size <b>{batch}</b>
          <input type="range" min={0} max={9} step={1} value={Math.log2(batch)} onChange={(e) => setBatch(2 ** Number(e.target.value))} />
        </label>
      }>
      <RooflineScene batch={batch} />
    </Movie3D>
  );
}

/* ---------- 4. KV cache memory ---------- */
function KvMemScene({ ctx, users }: { ctx: number; users: number }) {
  const gpu = 80e9, kv = KV_PER_TOKEN * ctx * users;
  const scale = 7.6 / gpu;
  const fits = WEIGHT_BYTES + kv <= gpu;
  return (
    <group>
      <group position={[-3.8, 0.6, 0]}>
        <mesh position={[3.8, 0, -0.05]}><boxGeometry args={[7.7, 0.7, 0.08]} /><meshStandardMaterial color="#f1f5f9" /></mesh>
        <mesh position={[(WEIGHT_BYTES * scale) / 2, 0, 0]}><boxGeometry args={[WEIGHT_BYTES * scale, 0.6, 0.2]} /><meshStandardMaterial color="#818cf8" /></mesh>
        <mesh position={[WEIGHT_BYTES * scale + Math.min(kv * scale, 7.6) / 2, 0, 0]}><boxGeometry args={[Math.max(0.01, Math.min(kv * scale, 7.6)), 0.6, 0.2]} /><meshStandardMaterial color={fits ? '#f59e0b' : '#dc2626'} /></mesh>
        <Label position={[(WEIGHT_BYTES * scale) / 2, 0, 0.15]} size={0.13} color="#ffffff">weights 14 GB</Label>
        <Label position={[3.8, 0.65, 0]} size={0.15} color="#334155">GPU memory: 80 GB</Label>
      </group>
      <group position={[0, -0.9, 0]}>
        <Label position={[0, 0.3, 0]} size={0.16} color="#334155">{'KV per token = 2 × layers × KV heads × head dim × bytes = 2·32·32·128·2 = 0.5 MB'}</Label>
        <Label position={[0, -0.1, 0]} size={0.2} color={fits ? '#b45309' : '#b91c1c'}>{`${users} user${users > 1 ? 's' : ''} × ${ctx.toLocaleString()} tokens = ${(kv / 1e9).toFixed(1)} GB of KV cache`}</Label>
        <Label position={[0, -0.55, 0]} size={0.15} color={fits ? '#15803d' : '#b91c1c'}>{fits ? `fits (${((WEIGHT_BYTES + kv) / 1e9).toFixed(1)} GB used)` : 'does not fit: fewer users, shorter context, GQA, or a quantised cache'}</Label>
      </group>
    </group>
  );
}
export function KvMemMovie() {
  const [ctx, setCtx] = useState(4096);
  const [users, setUsers] = useState(8);
  return (
    <Movie3D key={`${ctx}-${users}`} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'The KV cache grows with context length × number of users and can outgrow the model itself'}
      controls={
        <div className="lsn-calc">
          <label className="m3d-range">context length <b>{ctx.toLocaleString()}</b><input type="range" min={9} max={15} step={1} value={Math.log2(ctx)} onChange={(e) => setCtx(2 ** Number(e.target.value))} /></label>
          <label className="m3d-range">users at once <b>{users}</b><input type="range" min={1} max={64} step={1} value={users} onChange={(e) => setUsers(Number(e.target.value))} /></label>
        </div>
      }>
      <KvMemScene ctx={ctx} users={users} />
    </Movie3D>
  );
}

/* ---------- 5. static vs continuous batching ---------- */
const REQS = [5, 2, 8, 3, 6, 2, 4]; // output lengths (decode steps)
export function schedule(cont: boolean, slots = 3) {
  const lanes: { req: number; start: number; len: number }[] = [];
  if (!cont) {
    let t0 = 0;
    for (let i = 0; i < REQS.length; i += slots) {
      const group = REQS.slice(i, i + slots);
      group.forEach((len, j) => lanes.push({ req: i + j, start: t0, len }));
      t0 += Math.max(...group);
    }
    return { lanes, end: t0 };
  }
  const free = Array(slots).fill(0);
  REQS.forEach((len, i) => { const s = free.indexOf(Math.min(...free)); lanes.push({ req: i, start: free[s], len }); free[s] += len; });
  return { lanes, end: Math.max(...free) };
}
function BatchScene({ cont }: { cont: boolean }) {
  const t = useSceneTime();
  const { lanes, end } = useMemo(() => schedule(cont), [cont]);
  const now = seg(t, 0.3, 5.5) * end;
  const busy = REQS.reduce((a, b) => a + b, 0);
  const slotOf = (i: number) => (cont ? (() => { const free = [0, 0, 0]; let s = 0; for (let j = 0; j <= i; j++) { s = free.indexOf(Math.min(...free)); free[s] += REQS[j]; } return s; })() : i % 3);
  const X0 = -4.0, U = 8.0 / 18;
  return (
    <group>
      {[0, 1, 2].map((s) => <Label key={s} position={[X0 - 0.2, 1.3 - s * 0.9, 0]} size={0.13} color="#475569" anchorX="right">{`slot ${s + 1}`}</Label>)}
      {lanes.map((l) => {
        const s = slotOf(l.req);
        const w = Math.max(0, Math.min(l.len, now - l.start)) * U;
        return (
          <group key={l.req}>
            {w > 0.01 && <mesh position={[X0 + l.start * U + w / 2, 1.3 - s * 0.9, 0]}><boxGeometry args={[w - 0.03, 0.55, 0.15]} /><meshStandardMaterial color={['#93c5fd', '#86efac', '#fcd34d', '#f9a8d4', '#c4b5fd', '#fdba74', '#5eead4'][l.req]} /></mesh>}
            {w > 0.3 && <Label position={[X0 + l.start * U + 0.2, 1.3 - s * 0.9, 0.1]} size={0.12} color="#0f172a" anchorX="left">{`req ${l.req + 1}`}</Label>}
          </group>
        );
      })}
      <Line points={[[X0 + now * U, 1.8, 0.1], [X0 + now * U, -0.6, 0.1]]} color="#dc2626" lineWidth={2} />
      <Label position={[0, -1.3, 0]} size={0.18} color="#334155">{`all 7 requests done after ${end} steps · GPU slots busy ${Math.round((busy / (end * 3)) * 100)}% of the time`}</Label>
      <Label position={[0, -1.75, 0]} size={0.14} color="#475569">{cont ? 'a finished request’s slot is refilled immediately' : 'each batch waits for its longest request; short ones leave slots idle'}</Label>
    </group>
  );
}
export function BatchMovie() {
  const [cont, setCont] = useState(false);
  return (
    <Movie3D key={String(cont)} duration={6} camera={[0, 0.2, 9.6]} caption={() => (cont ? 'Continuous batching: new requests join as soon as any slot frees up' : 'Static batching: 3 requests start together and the batch ends when the longest finishes')}
      controls={
        <div className="lsn-pills" role="group" aria-label="Batching">
          <button type="button" aria-pressed={!cont} onClick={() => setCont(false)}>Static batching</button>
          <button type="button" aria-pressed={cont} onClick={() => setCont(true)}>Continuous batching</button>
        </div>
      }>
      <BatchScene cont={cont} />
    </Movie3D>
  );
}

/* ---------- 6. speculative decoding ---------- */
export const specSpeedup = (alpha: number, k: number, c = 0.1) => (1 - Math.pow(alpha, k + 1)) / ((1 - alpha) * (k * c + 1));
function SpecScene({ alpha }: { alpha: number }) {
  const t = useSceneTime();
  const draft = ['known', 'for', 'its', 'tower'];
  const accepted = alpha >= 0.85 ? 4 : alpha >= 0.7 ? 3 : alpha >= 0.5 ? 2 : 1;
  const a = ease(seg(t, 0.3, 1.5)), b = ease(seg(t, 1.8, 3.0));
  return (
    <group>
      <Label position={[-4.3, 1.75, 0]} size={0.15} color="#7c3aed" anchorX="left">small draft model guesses 4 tokens (cheap)</Label>
      {draft.map((w, i) => <group key={i} scale={Math.max(0.001, a)}><Tok w={w} pos={[-3.8 + i * 1.05, 1.2, 0]} col="#ede9fe" edge="#7c3aed" /></group>)}
      <Label position={[-4.3, 0.35, 0]} size={0.15} color="#0369a1" anchorX="left">big model checks all 4 in ONE forward pass</Label>
      {b > 0.01 && draft.map((w, i) => (
        <group key={`v${i}`}>
          <Tok w={i < accepted ? w : i === accepted ? 'the' : '·'} pos={[-3.8 + i * 1.05, -0.2, 0]} col={i < accepted ? '#dcfce7' : i === accepted ? '#fee2e2' : '#f8fafc'} edge={i < accepted ? '#15803d' : '#b91c1c'} />
          <Label position={[-3.8 + i * 1.05, -0.62, 0]} size={0.12} color={i < accepted ? '#15803d' : '#b91c1c'}>{i < accepted ? '✓ kept' : i === accepted ? '✗ replaced' : 'dropped'}</Label>
        </group>
      ))}
      <group position={[2.9, 0.5, 0]}>
        <Label position={[0, 0.5, 0]} size={0.16} color="#334155">{`acceptance rate α = ${alpha.toFixed(2)}`}</Label>
        <Label position={[0, 0.1, 0]} size={0.2} color="#15803d">{`≈ ${specSpeedup(alpha, 4).toFixed(2)}× faster`}</Label>
        <Label position={[0, -0.3, 0]} size={0.13} color="#475569">same output distribution as the big model</Label>
      </group>
      <Label position={[0, -1.7, 0]} size={0.14} color="#475569">decode is memory-bound, so checking 4 tokens costs about as much as generating 1</Label>
    </group>
  );
}
export function SpecMovie() {
  const [alpha, setAlpha] = useState(0.75);
  return (
    <Movie3D key={alpha} duration={3.4} camera={[0, 0.2, 9.6]} caption={() => 'Speculative decoding: guess cheaply, verify in parallel, keep the longest correct prefix'}
      controls={
        <label className="m3d-range">how often the draft is right (α) <b>{alpha.toFixed(2)}</b>
          <input type="range" min={0.3} max={0.95} step={0.05} value={alpha} onChange={(e) => setAlpha(Number(e.target.value))} />
        </label>
      }>
      <SpecScene alpha={alpha} />
    </Movie3D>
  );
}

