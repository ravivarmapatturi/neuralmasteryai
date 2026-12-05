/**
 * The transformer block with real numbers, following the token "it" from the self-attention lesson.
 * d_model = 4, attention head size 3 (projected back to 4 by Wo), FFN hidden size 16 (4x).
 * Pre-LN block: h = x + Attn(LN(x));  y = h + FFN(LN(h)).
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useMemo, useState, type JSX } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { PulseRing } from '../fx';
import { gaussFn, rng } from '../mech';
import { IT, Mat, TOKENS, X, matmul, softmax, WQ, WK, WV } from './SelfAttentionScenes';

/* ---------- the numbers ---------- */
const D = 4, H = 16;
export function layerNorm(v: number[], gamma = [1, 1, 1, 1], beta = [0, 0, 0, 0]) {
  const mu = v.reduce((a, b) => a + b, 0) / v.length;
  const varr = v.reduce((a, b) => a + (b - mu) ** 2, 0) / v.length;
  const sd = Math.sqrt(varr + 1e-5);
  return { mu, sd, out: v.map((x, i) => ((x - mu) / sd) * gamma[i] + beta[i]) };
}
const g = gaussFn(rng(41));
const randMat = (r: number, c: number, s: number) => Array.from({ length: r }, () => Array.from({ length: c }, () => +(g() * s).toFixed(2)));
export const WO = [[0.6, 0.1, 0.0, 0.2], [0.0, 0.5, 0.1, 0.1], [0.1, 0.0, 0.6, 0.1]];
export const W1 = randMat(D, H, 0.5), B1 = Array.from({ length: H }, () => +(g() * 0.1).toFixed(2));
export const W2 = randMat(H, D, 0.25), B2 = [0, 0, 0, 0];
export const gelu = (x: number) => 0.5 * x * (1 + Math.tanh(Math.sqrt(2 / Math.PI) * (x + 0.044715 * x ** 3)));
const relu = (x: number) => Math.max(0, x);

/** One pre-LN block applied to all 7 tokens; returns every intermediate for token `it`. */
export function block(Xin: number[][]) {
  const ln1 = Xin.map((x) => layerNorm(x).out);
  const q = matmul(ln1, WQ), k = matmul(ln1, WK), v = matmul(ln1, WV);
  const A = q.map((qi) => softmax(k.map((kj) => qi.reduce((s, a, t) => s + a * kj[t], 0) / Math.sqrt(3))));
  const att = matmul(matmul(A, v), WO);
  const h = Xin.map((x, i) => x.map((xv, d) => xv + att[i][d]));
  const ln2 = h.map((x) => layerNorm(x).out);
  const pre = matmul(ln2, W1).map((r) => r.map((x, j) => x + B1[j]));
  const act = pre.map((r) => r.map(gelu));
  const ffn = matmul(act, W2).map((r) => r.map((x, j) => x + B2[j]));
  const y = h.map((x, i) => x.map((xv, d) => xv + ffn[i][d]));
  return { ln1, att, h, ln2, pre, act, ffn, y, A };
}
export const B = block(X);
const xIt = X[IT];
const f2 = (v: number) => v.toFixed(2);

/* ---------- vector as 4 bars ---------- */
function Vec({ v, position, title, color = '#2563eb', scale = 0.55, sub }: { v: number[]; position: Vec3; title?: string; color?: string; scale?: number; sub?: string; glow?: number }) {
  const neg = Math.min(1.6, Math.max(0, ...v.map((x) => (x < 0 ? -x * scale : 0))));
  const ty = -Math.max(0.55, neg + 0.42);
  return (
    <group position={position}>
      <Line points={[[-0.55, 0, 0], [0.55, 0, 0]]} color="#94a3b8" lineWidth={1.4} />
      {v.map((x, i) => {
        const h = Math.max(0.01, Math.min(1.6, Math.abs(x) * scale));
        return (
          <group key={i} position={[(i - 1.5) * 0.26, 0, 0]}>
            <mesh position={[0, x >= 0 ? h / 2 : -h / 2, 0]}>
              <boxGeometry args={[0.2, h, 0.18]} />
              <meshPhysicalMaterial color={x >= 0 ? color : '#dc2626'} clearcoat={1} roughness={0.3} />
            </mesh>
            <Label position={[0, x >= 0 ? h + 0.14 : -h - 0.14, 0.05]} size={0.11} color="#0f172a">{x.toFixed(2)}</Label>
          </group>
        );
      })}
      {title && <Label position={[0, ty, 0]} size={0.15} color="#334155">{title}</Label>}
      {sub && <Label position={[0, ty - 0.23, 0]} size={0.12} color="#64748b">{sub}</Label>}
    </group>
  );
}

/* ---------- 1. the full transformer: the original encoder-decoder, and the decoder-only variant ---------- */
type Part = { id: string; name: string; x: number; y: number; w: number; h: number; col: string; edge: string; info: string; group: string };
const C_ATT = ['#fed7aa', '#c2410c'], C_FF = ['#bae6fd', '#0369a1'], C_AN = ['#fef9c3', '#a16207'], C_EMB = ['#fbcfe8', '#be185d'], C_LIN = ['#e0e7ff', '#4338ca'], C_SM = ['#d1fae5', '#047857'];
const P = (id: string, name: string, x: number, y: number, w: number, h: number, c: string[], info: string, group: string): Part => ({ id, name, x, y, w, h, col: c[0], edge: c[1], info, group });
const EX = -1.85, DX = 1.65, W = 2.3;
const ENC: Part[] = [
  P('e-emb', 'Input Embedding', EX, -1.72, W, 0.34, C_EMB, 'each source token id picks a learned vector', 'emb'),
  P('e-att', 'Multi-Head Attention', EX, -0.62, W, 0.42, C_ATT, 'encoder self-attention: every source token reads every other (no mask)', 'att'),
  P('e-an1', 'Add & Norm', EX, -0.16, W, 0.22, C_AN, 'residual add, then LayerNorm', 'an'),
  P('e-ff', 'Feed Forward', EX, 0.32, W, 0.42, C_FF, 'per-token MLP: expand ×4, activation, shrink', 'ff'),
  P('e-an2', 'Add & Norm', EX, 0.78, W, 0.22, C_AN, 'residual add, then LayerNorm: encoder output', 'an'),
];
const DEC: Part[] = [
  P('d-emb', 'Output Embedding', DX, -1.72, W, 0.34, C_EMB, 'the target so far, shifted right by one, embedded', 'emb'),
  P('d-att', 'Masked Multi-Head Attention', DX, -0.9, W, 0.42, C_ATT, 'decoder self-attention with a causal mask: only earlier target tokens', 'att'),
  P('d-an1', 'Add & Norm', DX, -0.47, W, 0.22, C_AN, 'residual add, then LayerNorm', 'an'),
  P('d-x', 'Multi-Head Attention (cross)', DX, -0.02, W, 0.42, C_ATT, 'cross-attention: queries from the decoder, keys and values from the encoder', 'cross'),
  P('d-an2', 'Add & Norm', DX, 0.41, W, 0.22, C_AN, 'residual add, then LayerNorm', 'an'),
  P('d-ff', 'Feed Forward', DX, 0.84, W, 0.42, C_FF, 'per-token MLP', 'ff'),
  P('d-an3', 'Add & Norm', DX, 1.27, W, 0.22, C_AN, 'residual add, then LayerNorm: decoder output', 'an'),
  P('lin', 'Linear', DX, 1.75, W, 0.28, C_LIN, 'decoder vector × vocabulary matrix = one score per word', 'out'),
  P('sm', 'Softmax', DX, 2.17, W, 0.28, C_SM, 'scores → next-word probabilities', 'out'),
];
const DEC_ONLY: Part[] = [
  P('g-emb', 'Token Embedding', -0.6, -1.72, 2.6, 0.34, C_EMB, 'each token id picks a learned vector; a position vector is added', 'emb'),
  P('g-att', 'Masked Multi-Head Attention', -0.6, -0.8, 2.6, 0.42, C_ATT, 'causal self-attention: each token reads itself and earlier tokens', 'att'),
  P('g-an1', 'Add & Norm', -0.6, -0.35, 2.6, 0.22, C_AN, 'residual add + normalisation (modern models normalise before each sublayer)', 'an'),
  P('g-ff', 'Feed Forward', -0.6, 0.12, 2.6, 0.42, C_FF, 'per-token MLP: expand ×4, activation, shrink', 'ff'),
  P('g-an2', 'Add & Norm', -0.6, 0.58, 2.6, 0.22, C_AN, 'residual add + normalisation', 'an'),
  P('g-lin', 'Linear', -0.6, 1.3, 2.6, 0.28, C_LIN, 'final vector × vocabulary matrix = one score per word', 'out'),
  P('g-sm', 'Softmax', -0.6, 1.75, 2.6, 0.28, C_SM, 'scores → next-word probabilities', 'out'),
];
function Box({ p, on, dim }: { p: Part; on: boolean; dim: boolean }) {
  return (
    <group position={[p.x, p.y, on ? 0.18 : 0]} scale={on ? 1.05 : 1}>
      <RoundedBox args={[p.w, p.h, 0.4]} radius={0.06} smoothness={4}>
        <meshPhysicalMaterial color={p.col} clearcoat={1} roughness={0.35} transparent opacity={dim ? 0.3 : 1} />
      </RoundedBox>
      <Line points={[[-p.w / 2, -p.h / 2, 0.21], [p.w / 2, -p.h / 2, 0.21], [p.w / 2, p.h / 2, 0.21], [-p.w / 2, p.h / 2, 0.21], [-p.w / 2, -p.h / 2, 0.21]]} color={p.edge} lineWidth={on ? 5 : 1.5} transparent opacity={dim ? 0.3 : 1} />
      <Label position={[0, 0, 0.25]} size={Math.max(0.12, Math.min(0.16, p.h * 0.52))} color={dim ? '#94a3b8' : '#0f172a'}>{p.name}</Label>
    </group>
  );
}
function Arrow2({ pts, on, col = '#1e293b' }: { pts: Vec3[]; on?: boolean; col?: string }) {
  const c = on ? '#f59e0b' : col;
  const a = pts[pts.length - 2], b = pts[pts.length - 1];
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2;
  return (
    <group>
      <Line points={pts} color={c} lineWidth={on ? 3 : 2} />
      <mesh position={b} rotation={[0, 0, ang]}><coneGeometry args={[0.055, 0.13, 14]} /><meshBasicMaterial color={c} /></mesh>
    </group>
  );
}
/** main-path arrows and residual loops for one column of parts */
function Wires({ parts, from, on, res }: { parts: Part[]; from: number; on: (id: string) => boolean; res: boolean }) {
  const out: JSX.Element[] = [];
  let y = from;
  parts.forEach((p, i) => {
    out.push(<Arrow2 key={`a${i}`} pts={[[p.x, y, 0.1], [p.x, p.y - p.h / 2 - 0.02, 0.1]]} on={on(p.id)} />);
    y = p.y + p.h / 2;
    // residual loop: from below a sublayer to its Add & Norm
    if (p.group === 'an' && i >= 2) {
      const sub = parts[i - 1];
      const startY = sub.y - sub.h / 2 - 0.1;
      const lx = p.x - p.w / 2 - 0.22;
      out.push(<Arrow2 key={`r${i}`} pts={[[p.x, startY, 0.12], [lx, startY, 0.12], [lx, p.y, 0.12], [p.x - p.w / 2 - 0.01, p.y, 0.12]]} on={on(p.id) && res} col={res ? '#16a34a' : '#475569'} />);
    }
  });
  return <group>{out}</group>;
}
function Cubes({ words, x, y }: { words: string[]; x: number; y: number; on?: boolean }) {
  return (
    <group>
      {words.map((w, i) => (
        <group key={w + i} position={[x + (i - (words.length - 1) / 2) * 0.62, y, 0]}>
          <RoundedBox args={[0.52, 0.34, 0.45]} radius={0.05}><meshPhysicalMaterial color={CUBE_COLS[i % 4]} clearcoat={1} roughness={0.3} /></RoundedBox>
          <Label position={[0, 0, 0.26]} size={0.13} color="#0f172a">{w}</Label>
        </group>
      ))}
    </group>
  );
}
function PosEnc({ x, y }: { x: number; y: number }) {
  return (
    <group position={[x, y, 0.1]}>
      <mesh><torusGeometry args={[0.15, 0.018, 10, 40]} /><meshBasicMaterial color="#1e293b" /></mesh>
      <Line points={Array.from({ length: 21 }, (_, i) => [-0.11 + i * 0.011, Math.sin((i / 20) * Math.PI * 2) * 0.07, 0] as Vec3)} color="#be185d" lineWidth={2} />
    </group>
  );
}
const CUBE_COLS = ['#a5b4fc', '#86efac', '#93c5fd', '#c4b5fd'];
export const ORDER_ED = ['src', 'e-emb', 'e-att', 'e-an1', 'e-ff', 'e-an2', 'tgt', 'd-emb', 'd-att', 'd-an1', 'd-x', 'd-an2', 'd-ff', 'd-an3', 'lin', 'sm', 'out'];
export const ORDER_D = ['src', 'g-emb', 'g-att', 'g-an1', 'g-ff', 'g-an2', 'g-lin', 'g-sm', 'out'];
const GROUPS: Record<string, string> = { att: 'Attention', ff: 'Feed-forward', an: 'Add & Norm', cross: 'Cross-attention', emb: 'Embeddings' };
export function archInfo(mode: 'ed' | 'd', id: string) {
  const all = [...ENC, ...DEC, ...DEC_ONLY];
  const p = all.find((x) => x.id === id);
  if (p) return `${p.name}: ${p.info}`;
  if (id === 'src') return mode === 'ed' ? 'Encoder input: the source sentence, as tokens' : 'Input: the text so far, as tokens';
  if (id === 'tgt') return 'Decoder input: the target sentence so far, shifted right by one position';
  if (id === 'out') return mode === 'ed' ? 'Output: probabilities for the next target word ("chat" after "le")' : 'Output: probabilities for the next word';
  if (GROUPS[id]) return `Highlighted: every ${GROUPS[id]} part`;
  return '';
}
function ArchScene({ mode, focus }: { mode: 'ed' | 'd'; focus: string }) {
  const t = useSceneTime();
  const order = mode === 'ed' ? ORDER_ED : ORDER_D;
  const auto = focus === 'flow';
  const cur = auto ? order[Math.min(order.length - 1, Math.floor(((t % 14) / 14) * order.length))] : '';
  const parts = mode === 'ed' ? [...ENC, ...DEC] : DEC_ONLY;
  const on = (id: string) => (auto ? cur === id : parts.find((p) => p.id === id)?.group === focus);
  const dim = (id: string) => !auto && focus !== 'res' && parts.find((p) => p.id === id)?.group !== focus;
  const res = focus === 'res' || auto;
  if (mode === 'd') {
    return (
      <group>
        <Cubes words={['the', 'cat', 'sat', 'on']} x={-0.6} y={-2.25} on={cur === 'src'} />
        <PosEnc x={1.15} y={-1.72} />
        <Label position={[1.4, -1.72, 0.1]} size={0.12} color="#be185d" anchorX="left">+ positional encoding</Label>
        <RoundedBox args={[3.4, 1.85, 0.05]} radius={0.12} position={[-0.75, -0.12, -0.3]}><meshStandardMaterial color="#f1f5f9" /></RoundedBox>
        <Label position={[-2.95, -0.12, 0]} size={0.24} color="#0f172a">N×</Label>
        <Wires parts={DEC_ONLY} from={-2.06} on={on} res={res} />
        {DEC_ONLY.map((p) => <Box key={p.id} p={p} on={on(p.id)} dim={dim(p.id)} />)}
        <Arrow2 pts={[[-0.6, 1.89, 0.1], [-0.6, 2.25, 0.1]]} on={cur === 'out'} />
        <Label position={[-0.6, 2.4, 0.1]} size={0.15} color="#047857">Output probabilities</Label>
        <Label position={[2.9, 0.9, 0]} size={0.15} color="#334155">GPT, Llama, Claude:</Label>
        <Label position={[2.9, 0.62, 0]} size={0.13} color="#475569">no encoder, no cross-attention,</Label>
        <Label position={[2.9, 0.38, 0]} size={0.13} color="#475569">one stack of masked blocks</Label>
      </group>
    );
  }
  return (
    <group>
      {/* encoder column */}
      <Cubes words={['the', 'cat', 'ate']} x={EX} y={-2.25} on={cur === 'src'} />
      <Label position={[EX - 1.35, -2.25, 0]} size={0.13} color="#475569" anchorX="right">Inputs</Label>
      <PosEnc x={EX - W / 2 - 0.4} y={-1.25} />
      <Label position={[EX - W / 2 - 0.4, -1.5, 0.1]} size={0.11} color="#be185d">position</Label>
      <RoundedBox args={[W + 0.75, 1.92, 0.05]} radius={0.12} position={[EX - 0.12, 0.08, -0.3]}><meshStandardMaterial color="#f1f5f9" /></RoundedBox>
      <Label position={[EX - W / 2 - 0.62, 0.3, 0]} size={0.22} color="#0f172a">N×</Label>
      <Label position={[EX, 1.25, 0]} size={0.16} color="#334155">Encoder</Label>
      <Wires parts={ENC} from={-2.06} on={on} res={res} />
      {/* decoder column */}
      <Cubes words={['<s>', 'le', 'chat']} x={DX} y={-2.25} on={cur === 'tgt'} />
      <Label position={[DX + 1.25, -2.25, 0]} size={0.13} color="#475569" anchorX="left">Outputs (shifted right)</Label>
      <PosEnc x={DX + W / 2 + 0.4} y={-1.25} />
      <Label position={[DX + W / 2 + 0.4, -1.5, 0.1]} size={0.11} color="#be185d">position</Label>
      <RoundedBox args={[W + 0.75, 2.72, 0.05]} radius={0.12} position={[DX - 0.12, 0.18, -0.3]}><meshStandardMaterial color="#f1f5f9" /></RoundedBox>
      <Label position={[DX + W / 2 + 0.5, 0.18, 0]} size={0.22} color="#0f172a">N×</Label>
      <Label position={[DX + W / 2 + 0.55, 1.55, 0]} size={0.16} color="#334155">Decoder</Label>
      <Wires parts={DEC.slice(0, 7)} from={-2.06} on={on} res={res} />
      <Arrow2 pts={[[DX, 1.38, 0.1], [DX, 1.59, 0.1]]} on={cur === 'lin'} />
      <Arrow2 pts={[[DX, 1.89, 0.1], [DX, 2.01, 0.1]]} on={cur === 'sm'} />
      <Arrow2 pts={[[DX, 2.31, 0.1], [DX, 2.42, 0.1]]} on={cur === 'out'} />
      <Label position={[DX + W / 2 + 0.15, 2.17, 0.1]} size={0.14} color="#047857" anchorX="left">Output probabilities</Label>
      {/* encoder output feeds the decoder's cross-attention (K and V) */}
      <Arrow2 pts={[[EX, 0.89, 0.12], [EX, 1.05, 0.12], [-0.62, 1.05, 0.12], [-0.62, -0.02, 0.12], [DX - W / 2 - 0.03, -0.02, 0.12]]} on={cur === 'd-x' || focus === 'cross'} col="#7c3aed" />
      <Label position={[-0.5, 0.5, 0.1]} size={0.13} color="#6d28d9" anchorX="left">K, V</Label>
      {[...ENC, ...DEC].map((p) => <Box key={p.id} p={p} on={on(p.id)} dim={dim(p.id)} />)}
    </group>
  );
}
export function ArchMovie() {
  const [mode, setMode] = useState<'ed' | 'd'>('ed');
  const [focus, setFocus] = useState('flow');
  const opts: [string, string][] = mode === 'ed'
    ? [['flow', 'Follow the data'], ['att', 'Self-attention'], ['cross', 'Cross-attention'], ['ff', 'Feed-forward'], ['an', 'Add & Norm'], ['res', 'Residual paths'], ['emb', 'Embeddings']]
    : [['flow', 'Follow the data'], ['att', 'Masked attention'], ['ff', 'Feed-forward'], ['an', 'Add & Norm'], ['res', 'Residual paths'], ['emb', 'Embeddings']];
  return (
    <Movie3D key={mode} duration={14} loop fit={3.7} camera={[0, 0.0, 7.0]} caption={(t) => {
      const order = mode === 'ed' ? ORDER_ED : ORDER_D;
      const id = focus === 'flow' ? order[Math.min(order.length - 1, Math.floor(((t % 14) / 14) * order.length))] : focus;
      return archInfo(mode, id);
    }}
      controls={
        <div className="lsn-calc">
          <div className="lsn-pills" role="group" aria-label="Architecture">
            <button type="button" aria-pressed={mode === 'ed'} onClick={() => { setMode('ed'); setFocus('flow'); }}>Original Transformer (encoder–decoder)</button>
            <button type="button" aria-pressed={mode === 'd'} onClick={() => { setMode('d'); setFocus('flow'); }}>Decoder-only (GPT, Llama)</button>
          </div>
          <div className="lsn-pills" role="group" aria-label="Highlight">
            {opts.map(([id, n]) => <button key={id} type="button" aria-pressed={focus === id} onClick={() => setFocus(id)}>{n}</button>)}
          </div>
        </div>
      }>
      <group scale={0.86} position={[0, -0.34, 0]}><ArchScene mode={mode} focus={focus} /></group>
    </Movie3D>
  );
}

/* ---------- 1b. one token climbing a (pre-LN) block, with its numbers ---------- */
const TX = -2.6, TW = 2.4;
const TOWER: Part[] = [
  P('t-x', 'input x', TX, -1.95, TW, 0.3, ['#f1f5f9', '#475569'], 'the vector for "it" entering the block', 'in'),
  P('t-ln1', 'LayerNorm', TX, -1.32, TW, 0.26, C_AN, 'rescale to mean 0, spread 1', 'an'),
  P('t-att', 'Multi-Head Attention', TX, -0.72, TW, 0.42, C_ATT, 'read information from the other tokens', 'att'),
  P('t-add1', 'Add  ( + )', TX, -0.12, TW, 0.26, ['#dcfce7', '#15803d'], 'add the attention output to x', 'add'),
  P('t-ln2', 'LayerNorm', TX, 0.46, TW, 0.26, C_AN, 'rescale again', 'an'),
  P('t-ff', 'Feed Forward', TX, 1.06, TW, 0.42, C_FF, 'expand to 16, GELU, shrink to 4', 'ff'),
  P('t-add2', 'Add  ( + )', TX, 1.66, TW, 0.26, ['#dcfce7', '#15803d'], 'add the feed-forward output: block output', 'add'),
];
const VALUES = [xIt, B.ln1[IT], B.att[IT], B.h[IT], B.ln2[IT], B.ffn[IT], B.y[IT]];
function TowerScene() {
  const t = useSceneTime();
  const k = Math.min(6, Math.floor(seg(t, 0.4, 10) * 7));
  const cur = TOWER[k];
  const lx = TX - TW / 2 - 0.25;
  return (
    <group>
      {TOWER.slice(1).map((p, i) => <Arrow2 key={p.id} pts={[[TX, TOWER[i].y + TOWER[i].h / 2, 0.1], [TX, p.y - p.h / 2 - 0.02, 0.1]]} on={i + 1 === k} />)}
      <Arrow2 pts={[[TX, -1.6, 0.12], [lx, -1.6, 0.12], [lx, -0.12, 0.12], [TX - TW / 2 - 0.01, -0.12, 0.12]]} col="#16a34a" on={k === 3} />
      <Arrow2 pts={[[TX, 0.2, 0.12], [lx - 0.12, 0.2, 0.12], [lx - 0.12, 1.66, 0.12], [TX - TW / 2 - 0.01, 1.66, 0.12]]} col="#16a34a" on={k === 6} />
      <Label position={[lx - 0.32, 0.75, 0.1]} size={0.12} color="#15803d">residual</Label>
      {TOWER.map((p, i) => <Box key={p.id} p={p} on={i === k} dim={false} />)}
      <Vec v={VALUES[Math.max(0, k - 1)]} position={[0.75, -0.15, 0]} title={k === 0 ? 'enters the block' : `before ${cur.name.trim()}`} color="#64748b" scale={0.75} />
      <Label position={[1.95, -0.15, 0]} size={0.34} color="#334155">→</Label>
      <Vec v={VALUES[k]} position={[3.2, -0.15, 0]} title={k === 0 ? '"it": 4 numbers' : `after ${cur.name.trim()}`} color={cur.edge} scale={0.75} />
      <Label position={[1.95, 1.95, 0]} size={0.16} color={cur.edge}>{`${cur.name.trim()}: ${cur.info}`}</Label>
    </group>
  );
}
export function TowerMovie() {
  return (
    <Movie3D duration={11} camera={[0, 0.2, 9.5]} caption={(t) => `Stage ${Math.min(7, Math.floor(seg(t, 0.4, 10) * 7) + 1)} of 7: the 4 numbers of "it" before and after this stage; the size never changes`}>
      <TowerScene />
    </Movie3D>
  );
}

/* ---------- 2. layer norm, number by number ---------- */
function LnScene({ which }: { which: 0 | 1 }) {
  const t = useSceneTime();
  const v = which === 0 ? xIt : B.h[IT];
  const { mu, sd, out } = layerNorm(v);
  const ph = t < 1.6 ? 0 : t < 3.2 ? 1 : t < 4.8 ? 2 : 3;
  const centered = v.map((x) => x - mu);
  return (
    <group>
      <Vec v={v} position={[-3.6, 0.2, 0]} title="input" scale={0.9} />
      {ph >= 1 && <Vec v={centered} position={[-1.2, 0.2, 0]} title={`− mean (${f2(mu)})`} color="#0ea5e9" scale={0.9} />}
      {ph >= 2 && <Vec v={out} position={[1.2, 0.2, 0]} title={`÷ std (${f2(sd)})`} color="#0284c7" scale={0.9} glow={0.4} />}
      <group position={[3.7, 1.6, 0]}>
        <Label position={[0, 0.3, 0]} size={0.17} color="#334155">LayerNorm(v) = γ · (v − mean) / std + β</Label>
        <Label position={[0, -0.05, 0]} size={0.14} color="#475569">{`mean = (${v.map(f2).join(' + ')}) / 4 = ${f2(mu)}`}</Label>
        <Label position={[0, -0.35, 0]} size={0.14} color="#475569">{`std = ${f2(sd)}`}</Label>
        {ph >= 3 && <Label position={[0, -0.7, 0]} size={0.15} color="#15803d">{`result: mean 0, std 1`}</Label>}
        {ph >= 3 && <Label position={[0, -1.0, 0]} size={0.13} color="#64748b">γ, β are learned (here 1 and 0)</Label>}
      </group>
      {ph >= 2 && <PulseRing position={[1.2, 0.2, -0.1]} color="#0ea5e9" radius={0.7} />}
    </group>
  );
}
export function LnMovie() {
  const [which, setWhich] = useState<0 | 1>(0);
  return (
    <Movie3D key={which} duration={6} camera={[0, 0.3, 10]} caption={(t) => (t < 1.6 ? 'Start with the token vector' : t < 3.2 ? 'Subtract the mean of its 4 numbers' : 'Divide by their standard deviation: every token now has the same scale')}
      controls={
        <div className="lsn-pills" role="group" aria-label="Which LayerNorm">
          <button type="button" aria-pressed={which === 0} onClick={() => setWhich(0)}>LayerNorm 1 (before attention)</button>
          <button type="button" aria-pressed={which === 1} onClick={() => setWhich(1)}>LayerNorm 2 (before FFN)</button>
        </div>
      }>
      <LnScene which={which} />
    </Movie3D>
  );
}

/* ---------- 3. residual: add, do not replace ---------- */
function ResidualScene() {
  const t = useSceneTime();
  const ph = t < 1.6 ? 0 : t < 3.4 ? 1 : 2;
  return (
    <group>
      <Vec v={xIt} position={[-3.4, 0.2, 0]} title={'x ("it" coming in)'} scale={0.9} />
      <Label position={[-2.05, 0.2, 0]} size={0.34} color="#334155">+</Label>
      {ph >= 1 && <Vec v={B.att[IT]} position={[-0.7, 0.2, 0]} title="attention output" sub="(after Wo: 3 → 4 numbers)" color="#f59e0b" scale={0.9} />}
      <Label position={[0.65, 0.2, 0]} size={0.34} color="#334155">=</Label>
      {ph >= 2 && <Vec v={B.h[IT]} position={[2.0, 0.2, 0]} title="h = x + attention" color="#16a34a" scale={0.9} glow={0.5} />}
      {ph >= 2 && <Label position={[2.0, 1.9, 0]} size={0.14} color="#475569">{xIt.map((a, i) => `${f2(a)}+${f2(B.att[IT][i])}`).join('  ')}</Label>}
      <Label position={[0, -1.85, 0]} size={0.16} color="#475569">the sublayer only adds a correction; the original vector is never thrown away</Label>
    </group>
  );
}
export function ResidualMovie() {
  return (
    <Movie3D duration={5} camera={[0, 0.3, 10]} caption={(t) => (t < 1.6 ? 'The vector entering the block' : t < 3.4 ? 'Attention computes an update from the other tokens' : 'Add it to the input. This shortcut is the residual (skip) connection')}>
      <ResidualScene />
    </Movie3D>
  );
}

/* ---------- 4. why residual + layer norm: a 24-layer stack ---------- */
type Cfg = 'plain' | 'res' | 'both';
const CFG: { id: Cfg; name: string; col: string }[] = [
  { id: 'plain', name: 'no residual', col: '#dc2626' },
  { id: 'res', name: 'residual, no LayerNorm', col: '#f59e0b' },
  { id: 'both', name: 'residual + LayerNorm', col: '#16a34a' },
];
/** 24 random linear layers (same weights for all three set-ups). Returns cos(input, v) and log10 |v| per layer. */
export function depthRun(cfg: Cfg) {
  const r = gaussFn(rng(9));
  const Ms = Array.from({ length: 24 }, () => Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => r() * 0.9)));
  const first = [0.5, -0.2, 0.8, 0.1];
  let v = [...first];
  const cos = [1], size = [Math.log10(Math.hypot(...v))];
  for (const M of Ms) {
    const inp = cfg === 'both' ? layerNorm(v).out.map((x) => x * 0.35) : v;
    const upd = M.map((row) => row.reduce((acc, m, i) => acc + m * inp[i], 0));
    v = cfg === 'plain' ? upd : v.map((x, i) => x + upd[i]);
    const n = Math.hypot(...v);
    cos.push(v.reduce((acc, x, i) => acc + x * first[i], 0) / (n * Math.hypot(...first) + 1e-12));
    size.push(Math.log10(n + 1e-12));
  }
  return { cos, size };
}
function Chart({ x0, title, series, yMin, yMax, yLabel, k, fmt }: { x0: number; title: string; series: { col: string; ys: number[]; hl: boolean }[]; yMin: number; yMax: number; yLabel: (v: number) => string; k: number; fmt: (v: number) => string }) {
  const W = 3.6, Hh = 3.0, y0 = -1.7;
  const px = (i: number) => x0 + (i / 24) * W, py = (v: number) => y0 + ((Math.max(yMin, Math.min(yMax, v)) - yMin) / (yMax - yMin)) * Hh;
  return (
    <group>
      <Line points={[[x0, y0, 0], [x0 + W, y0, 0]]} color="#334155" lineWidth={2} />
      <Line points={[[x0, y0, 0], [x0, y0 + Hh, 0]]} color="#334155" lineWidth={2} />
      <Label position={[x0 + W / 2, y0 + Hh + 0.35, 0]} size={0.17} color="#334155">{title}</Label>
      <Label position={[x0 - 0.08, y0 + Hh, 0]} size={0.12} color="#64748b" anchorX="right">{yLabel(yMax)}</Label>
      <Label position={[x0 - 0.08, y0, 0]} size={0.12} color="#64748b" anchorX="right">{yLabel(yMin)}</Label>
      <Label position={[x0 + W / 2, y0 - 0.25, 0]} size={0.12} color="#64748b">layer 0 → 24</Label>
      {series.map((s) => {
        const pts = s.ys.slice(0, k + 1).map((v, i) => [px(i), py(v), s.hl ? 0.05 : 0] as Vec3);
        return pts.length > 1 && (
          <group key={s.col}>
            <Line points={pts} color={s.col} lineWidth={s.hl ? 4 : 1.6} transparent opacity={s.hl ? 1 : 0.45} />
            {s.hl && <Label position={[pts[pts.length - 1][0] + 0.05, pts[pts.length - 1][1] + 0.2, 0.1]} size={0.14} color={s.col}>{fmt(s.ys[k])}</Label>}
          </group>
        );
      })}
    </group>
  );
}
function DepthScene({ sel }: { sel: Cfg }) {
  const t = useSceneTime();
  const runs = useMemo(() => CFG.map((c) => ({ ...c, ...depthRun(c.id) })), []);
  const k = Math.floor(seg(t, 0.3, 4) * 24);
  const s = runs.find((r) => r.id === sel)!;
  return (
    <group>
      <Chart x0={-4.4} title="how much of the input survives" series={runs.map((r) => ({ col: r.col, ys: r.cos, hl: r.id === sel }))} yMin={-1} yMax={1} yLabel={(v) => (v > 0 ? 'same' : 'opposite')} k={k} fmt={(v) => `cos ${v.toFixed(2)}`} />
      <Chart x0={0.8} title="vector size (log scale)" series={runs.map((r) => ({ col: r.col, ys: r.size, hl: r.id === sel }))} yMin={-3} yMax={8} yLabel={(v) => `10^${v}`} k={k} fmt={(v) => (v > 3 ? `${(10 ** v).toExponential(0)}` : (10 ** v).toFixed(2))} />
      <Label position={[0, 2.35, 0]} size={0.16} color={s.col}>{sel === 'plain' ? 'each layer replaces the vector: the input is scrambled and the size explodes or dies' : sel === 'res' ? 'the input is added back, but unnormalised updates grow so fast they drown it out: size runs away' : 'normalised inputs keep updates small: size grows gently, the input stays visible'}</Label>
    </group>
  );
}
export function DepthMovie() {
  const [sel, setSel] = useState<Cfg>('both');
  return (
    <Movie3D key={sel} duration={4.4} camera={[0, 0.3, 10]} caption={() => 'The same 24 random layers, three ways. Highlighted = your choice; faint lines = the other two'}
      controls={
        <div className="lsn-pills" role="group" aria-label="Set-up">
          {CFG.map((c) => <button key={c.id} type="button" aria-pressed={sel === c.id} onClick={() => setSel(c.id)}>{c.name}</button>)}
        </div>
      }>
      <DepthScene sel={sel} />
    </Movie3D>
  );
}

/* ---------- 5. the feed-forward network ---------- */
function FfnScene({ act }: { act: 'gelu' | 'relu' }) {
  const t = useSceneTime();
  const inp = B.ln2[IT];
  const pre = B.pre[IT];
  const hid = pre.map(act === 'gelu' ? gelu : relu);
  const out = matmul([hid], W2)[0];
  const a = ease(seg(t, 0.6, 2.2)), b = ease(seg(t, 2.4, 3.6)), c = ease(seg(t, 3.8, 5.2));
  const inY = (i: number) => lerp(1.2, -1.2, i / 3), hY = (j: number) => lerp(2.05, -2.05, j / 15);
  const mxh = Math.max(...pre.map(Math.abs));
  return (
    <group>
      {inp.map((v, i) => (
        <group key={`i${i}`} position={[-3.6, inY(i), 0]}>
          <mesh><sphereGeometry args={[0.2, 20, 20]} /><meshPhysicalMaterial color="#0ea5e9" clearcoat={1} /></mesh>
          <Label position={[-0.45, 0, 0]} size={0.14} color="#0f172a" anchorX="right">{f2(v)}</Label>
        </group>
      ))}
      {a > 0.02 && inp.map((_, i) => pre.map((__, j) => (
        <Line key={`e${i}-${j}`} points={[[-3.4, inY(i), 0], [lerp(-3.4, -0.4, a), lerp(inY(i), hY(j), a), 0]]} color={W1[i][j] >= 0 ? '#93c5fd' : '#fca5a5'} lineWidth={0.4 + Math.abs(W1[i][j]) * 1.6} transparent opacity={0.5} />
      )))}
      {pre.map((p, j) => {
        const on = b > 0.5 ? Math.max(0, hid[j]) / mxh : 0;
        return (
          <group key={`h${j}`} position={[-0.2, hY(j), 0]}>
            <mesh scale={a > 0.95 ? 1 : 0.3}><sphereGeometry args={[0.11, 14, 14]} /><meshPhysicalMaterial color={on > 0.03 ? '#8b5cf6' : '#cbd5e1'} emissive="#8b5cf6" emissiveIntensity={on * 0.9} clearcoat={1} /></mesh>
            {b > 0.95 && <Label position={[0.5, 0, 0]} size={0.1} color={hid[j] > 0.05 ? '#5b21b6' : '#94a3b8'}>{`${f2(p)}→${f2(hid[j])}`}</Label>}
          </group>
        );
      })}
      {c > 0.02 && hid.map((_, j) => out.map((__, d) => (
        <Line key={`o${j}-${d}`} points={[[0.0, hY(j), 0], [lerp(0.0, 2.2, c), lerp(hY(j), inY(d), c), 0]]} color={W2[j][d] >= 0 ? '#c4b5fd' : '#fca5a5'} lineWidth={0.3 + Math.abs(W2[j][d]) * 2} transparent opacity={0.45} />
      )))}
      {c > 0.95 && out.map((v, d) => (
        <group key={`o${d}`} position={[2.4, inY(d), 0]}>
          <mesh><sphereGeometry args={[0.2, 20, 20]} /><meshPhysicalMaterial color="#7c3aed" clearcoat={1} /></mesh>
          <Label position={[0.45, 0, 0]} size={0.14} color="#0f172a" anchorX="left">{f2(v)}</Label>
        </group>
      ))}
      <group position={[3.9, 2.05, 0]}>
        <Label position={[0, 0, 0]} size={0.15} color="#334155">expand 4 → 16, activate, shrink 16 → 4</Label>
        <Label position={[0, -0.3, 0]} size={0.13} color="#64748b">{`hidden = ${act.toUpperCase()}(x·W1 + b1)`}</Label>
        <Label position={[0, -0.55, 0]} size={0.13} color="#64748b">out = hidden·W2 + b2</Label>
        {b > 0.95 && <Label position={[0, -0.85, 0]} size={0.13} color="#5b21b6">{`${hid.filter((h) => h > 0.05).length} of 16 neurons clearly active`}</Label>}
      </group>
    </group>
  );
}
export function FfnMovie() {
  const [act, setAct] = useState<'gelu' | 'relu'>('gelu');
  return (
    <Movie3D key={act} duration={6} camera={[0, 0.3, 10]} caption={(t) => (t < 2.4 ? 'Multiply the 4 numbers by W1 (4×16): 16 hidden numbers' : t < 3.8 ? `${act.toUpperCase()} switches neurons on or (nearly) off: purple = active` : 'Multiply by W2 (16×4): back to 4 numbers')}
      controls={
        <div className="lsn-pills" role="group" aria-label="Activation">
          <button type="button" aria-pressed={act === 'gelu'} onClick={() => setAct('gelu')}>GELU</button>
          <button type="button" aria-pressed={act === 'relu'} onClick={() => setAct('relu')}>ReLU</button>
        </div>
      }>
      <FfnScene act={act} />
    </Movie3D>
  );
}

/* ---------- 6. attention mixes tokens, FFN works per token ---------- */
function MixVsLocalScene() {
  const t = useSceneTime();
  const ph = Math.floor(t / 3) % 2;
  const tx = (i: number) => -3.9 + i * 1.3;
  return (
    <group>
      {TOKENS.map((tk, i) => (
        <group key={i} position={[tx(i), -1.5, 0]}>
          <RoundedBox args={[1.1, 0.44, 0.2]} radius={0.1}><meshPhysicalMaterial color={i === IT ? '#dc2626' : '#f8fafc'} clearcoat={1} /></RoundedBox>
          <Label position={[0, 0, 0.14]} size={0.18} color={i === IT ? '#ffffff' : '#0f172a'}>{tk}</Label>
          {ph === 1 && (
            <group position={[0, 1.4, 0]}>
              <RoundedBox args={[0.9, 0.6, 0.2]} radius={0.08}><meshPhysicalMaterial color="#8b5cf6" clearcoat={1} /></RoundedBox>
              <Label position={[0, 0, 0.14]} size={0.14} color="#ffffff">FFN</Label>
              <Line points={[[0, -0.3, 0], [0, -1.18, 0]]} color="#8b5cf6" lineWidth={2.4} />
            </group>
          )}
        </group>
      ))}
      {ph === 0 && B.A[IT].map((w, j) => j !== IT && (
        <Line key={j} points={[[tx(IT), -1.2, 0], [(tx(IT) + tx(j)) / 2, -0.2 + Math.abs(IT - j) * 0.25, 0], [tx(j), -1.2, 0]]} color="#f59e0b" lineWidth={1 + w * 12} transparent opacity={0.4 + w} />
      ))}
      <Label position={[0, 1.9, 0]} size={0.22} color="#334155">{ph === 0 ? 'Attention: tokens exchange information' : 'Feed-forward: each token is processed on its own'}</Label>
      <Label position={[0, 1.5, 0]} size={0.15} color="#64748b">{ph === 0 ? 'the only place where words read each other' : 'same W1, W2 for every token, no mixing; ~2/3 of the block\'s parameters'}</Label>
    </group>
  );
}
export function MixVsLocalMovie() {
  return (
    <Movie3D duration={6} loop camera={[0, 0.3, 10]} caption={(t) => (Math.floor(t / 3) % 2 === 0 ? 'Attention moves information BETWEEN positions' : 'The FFN transforms each position separately, in parallel')}>
      <MixVsLocalScene />
    </Movie3D>
  );
}

/* ---------- 7. stacking N blocks ---------- */
function StackScene() {
  const t = useSceneTime();
  const layers = useMemo(() => {
    const out = [X];
    let cur = X;
    for (let l = 0; l < 5; l++) { cur = block(cur).y.map((r) => layerNorm(r).out.map((x) => x * 0.8)); out.push(cur); }
    return out;
  }, []);
  const k = Math.min(5, Math.floor(seg(t, 0.3, 6) * 6));
  return (
    <group>
      {layers.map((_L, l) => (
        <group key={l} position={[-3.6, -1.9 + l * 0.78, -l * 0.05]}>
          <RoundedBox args={[1.9, 0.5, 0.3]} radius={0.08}>
            <meshPhysicalMaterial color={l === 0 ? '#64748b' : l <= k ? '#2563eb' : '#e2e8f0'} clearcoat={1} transparent opacity={l <= k ? 1 : 0.6} />
          </RoundedBox>
          <Label position={[0, 0, 0.2]} size={0.15} color={l <= k ? '#ffffff' : '#64748b'}>{l === 0 ? 'embeddings' : `block ${l}`}</Label>
        </group>
      ))}
      <mesh position={[-2.3, -1.9 + k * 0.78, 0.2]}><sphereGeometry args={[0.1, 16, 16]} /><meshBasicMaterial color="#dc2626" /></mesh>
      <Vec v={layers[k][IT]} position={[0.6, 0.2, 0]} title={k === 0 ? '"it" as embedding' : `"it" after block ${k}`} scale={0.8} glow={0.4} />
      <group position={[3.5, 1.6, 0]}>
        <Label position={[0, 0.2, 0]} size={0.17} color="#334155">same block shape, new weights</Label>
        <Label position={[0, -0.1, 0]} size={0.14} color="#475569">GPT-2 small: 12 blocks</Label>
        <Label position={[0, -0.38, 0]} size={0.14} color="#475569">Llama-2 7B: 32 blocks</Label>
        <Label position={[0, -0.66, 0]} size={0.14} color="#475569">GPT-3: 96 blocks</Label>
        <Label position={[0, -1.0, 0]} size={0.13} color="#64748b">early blocks: syntax; later: meaning</Label>
      </group>
    </group>
  );
}
export function StackMovie() {
  return (
    <Movie3D duration={6.5} camera={[0, 0.3, 10]} caption={() => 'The output of one block is the input of the next: the vector is refined layer after layer'}>
      <StackScene />
    </Movie3D>
  );
}

/* ---------- 8. parameter count ---------- */
function ParamScene({ d, n, vocab }: { d: number; n: number; vocab: number }) {
  const attn = 4 * d * d, ffn = 8 * d * d, per = attn + ffn, total = per * n + vocab * d;
  const fmt = (v: number) => (v >= 1e9 ? `${(v / 1e9).toFixed(2)} B` : v >= 1e6 ? `${(v / 1e6).toFixed(1)} M` : v.toLocaleString());
  const parts = [{ name: 'attention Wq Wk Wv Wo = 4·d²', v: attn * n, c: '#f59e0b' }, { name: 'FFN W1 W2 = 8·d²', v: ffn * n, c: '#8b5cf6' }, { name: 'token embeddings = vocab·d', v: vocab * d, c: '#0ea5e9' }];
  let acc = 0;
  return (
    <group>
      {parts.map((p) => {
        const w = (p.v / total) * 8.4;
        const x = -4.2 + acc + w / 2; acc += w;
        return (
          <group key={p.name}>
            <mesh position={[x, 0.6, 0]}><boxGeometry args={[Math.max(0.02, w), 0.8, 0.3]} /><meshPhysicalMaterial color={p.c} clearcoat={1} /></mesh>
          </group>
        );
      })}
      {parts.map((p, i) => <Label key={p.name} position={[-4.2, -0.4 - i * 0.36, 0]} size={0.15} color={p.c} anchorX="left">{`${p.name} × ${p.name.startsWith('token') ? 1 : n} = ${fmt(p.v)} (${Math.round((p.v / total) * 100)}%)`}</Label>)}
      <Label position={[0, 1.65, 0]} size={0.26} color="#0f172a">{`total ≈ ${fmt(total)} parameters`}</Label>
      <Label position={[0, 2.1, 0]} size={0.15} color="#475569">{`per block: 12·d² = ${fmt(per)}  (d = ${d}, ${n} blocks)`}</Label>
    </group>
  );
}
export function ParamMovie() {
  const [preset, setPreset] = useState<'gpt2' | 'llama7b' | 'gpt3'>('llama7b');
  const cfg = { gpt2: { d: 768, n: 12, vocab: 50257 }, llama7b: { d: 4096, n: 32, vocab: 32000 }, gpt3: { d: 12288, n: 96, vocab: 50257 } }[preset];
  return (
    <Movie3D key={preset} duration={1.5} camera={[0, 0.3, 10]} caption={() => 'Each block has about 12·d² weights: 4·d² in attention, 8·d² in the feed-forward network'}
      controls={
        <div className="lsn-pills" role="group" aria-label="Model">
          <button type="button" aria-pressed={preset === 'gpt2'} onClick={() => setPreset('gpt2')}>GPT-2 small</button>
          <button type="button" aria-pressed={preset === 'llama7b'} onClick={() => setPreset('llama7b')}>Llama-2 7B (approx.)</button>
          <button type="button" aria-pressed={preset === 'gpt3'} onClick={() => setPreset('gpt3')}>GPT-3 175B</button>
        </div>
      }>
      <ParamScene {...cfg} />
    </Movie3D>
  );
}

/* ---------- input pipeline: token ids -> embedding rows ---------- */
export const VOCAB_IDS: [string, number][] = [['<pad>', 0], ['The', 1], ['cat', 2], ['ate', 3], ['because', 4], ['it', 5], ['was', 6], ['hungry', 7], ['dog', 8], ['mat', 9]];
const EMB_ROWS: number[][] = [[0, 0, 0, 0], ...X, [0.95, 0.15, 0.0, 0.0], [0.2, 0.1, 0.0, 0.0]];
function EmbedScene() {
  const t = useSceneTime();
  const k = Math.min(6, Math.floor(seg(t, 0.6, 7.6) * 7));
  const cell = 0.36;
  const ex = 0.3, ey = 0.2;
  return (
    <group>
      {/* sentence tokens with their ids */}
      {TOKENS.map((w, i) => (
        <group key={i} position={[-4.1, 1.95 - i * 0.55, 0]}>
          <RoundedBox args={[1.05, 0.38, 0.2]} radius={0.06}><meshPhysicalMaterial color={i === k ? '#fde68a' : '#f8fafc'} clearcoat={0.6} /></RoundedBox>
          <Line points={[[-0.525, -0.19, 0.11], [0.525, -0.19, 0.11], [0.525, 0.19, 0.11], [-0.525, 0.19, 0.11], [-0.525, -0.19, 0.11]]} color={i === k ? '#b45309' : '#94a3b8'} lineWidth={i === k ? 3 : 1.2} />
          <Label position={[0, 0, 0.14]} size={0.15} color="#0f172a">{w}</Label>
          <Label position={[0.85, 0, 0]} size={0.14} color="#b45309">{`id ${i + 1}`}</Label>
        </group>
      ))}
      {/* embedding table E: one row per vocabulary id */}
      <Label position={[ex, ey + 2.1, 0]} size={0.16} color="#334155">embedding table E (10 × 4, learned)</Label>
      {EMB_ROWS.map((row, r) => row.map((v, c) => {
        const hl = r === k + 1;
        return (
          <group key={`${r}-${c}`} position={[ex + (c - 1.5) * cell, ey + 1.6 - r * cell, 0]}>
            <mesh><boxGeometry args={[cell * 0.94, cell * 0.94, 0.08]} /><meshStandardMaterial color={hl ? '#fbcfe8' : '#ffffff'} /></mesh>
            <Line points={[[-cell * 0.47, -cell * 0.47, 0.05], [cell * 0.47, -cell * 0.47, 0.05], [cell * 0.47, cell * 0.47, 0.05], [-cell * 0.47, cell * 0.47, 0.05], [-cell * 0.47, -cell * 0.47, 0.05]]} color={hl ? '#be185d' : '#cbd5e1'} lineWidth={hl ? 2 : 1} />
            <Label position={[0, 0, 0.07]} size={0.11} color="#0f172a">{v.toFixed(2)}</Label>
          </group>
        );
      }))}
      {EMB_ROWS.map((_, r) => <Label key={`r${r}`} position={[ex - 2 * cell - 0.12, ey + 1.6 - r * cell, 0]} size={0.11} color={r === k + 1 ? '#be185d' : '#64748b'} anchorX="right">{`${r} ${VOCAB_IDS[r][0]}`}</Label>)}
      <Arrow2 pts={[[-3.15, 1.95 - k * 0.55, 0.1], [ex - 2 * cell - 0.75, ey + 1.6 - (k + 1) * cell, 0.1]]} on />
      {/* gathered rows = X */}
      <Mat data={X.slice(0, k + 1)} x={3.6} y={1.6 - (k * 0.3) / 2} cell={0.3} title={`X (${k + 1} × 4)`} shape={false} rowLabels={TOKENS.slice(0, k + 1)} cells={[0, 1, 2, 3].map((c) => ({ r: k, c, color: '#fbcfe8' }))} />
    </group>
  );
}
export function EmbedMovie() {
  return (
    <Movie3D duration={8.4} camera={[0, 0.2, 9.6]} caption={(t) => { const k = Math.min(6, Math.floor(seg(t, 0.6, 7.6) * 7)); return `"${TOKENS[k]}" has id ${k + 1}: take row ${k + 1} of the embedding table`; }}>
      <EmbedScene />
    </Movie3D>
  );
}

/* ---------- positional encoding ---------- */
const D_PE = 4;
export const PE: number[][] = Array.from({ length: 7 }, (_, pos) => Array.from({ length: D_PE }, (_, i) => {
  const k = Math.floor(i / 2), w = 1 / Math.pow(10000, (2 * k) / D_PE);
  return i % 2 === 0 ? Math.sin(pos * w) : Math.cos(pos * w);
}));
export const XPE = X.map((r, i) => r.map((v, d) => v + PE[i][d]));
function PosScene({ view }: { view: 'waves' | 'add' | 'why' }) {
  const t = useSceneTime();
  if (view === 'why') {
    const a = ['dog', 'bites', 'man'], b = ['man', 'bites', 'dog'];
    return (
      <group>
        {[a, b].map((s, si) => (
          <group key={si} position={[-2.6, 1.3 - si * 1.6, 0]}>
            {s.map((w, i) => (
              <group key={i} position={[i * 1.15, 0, 0]}>
                <RoundedBox args={[1.0, 0.42, 0.2]} radius={0.07}><meshPhysicalMaterial color="#f8fafc" clearcoat={0.6} /></RoundedBox>
                <Label position={[0, 0, 0.14]} size={0.16} color="#0f172a">{w}</Label>
              </group>
            ))}
            <Label position={[3.4, 0, 0]} size={0.15} color={si === 0 ? '#15803d' : '#b91c1c'} anchorX="left">{si === 0 ? 'the dog does the biting' : 'the man does the biting'}</Label>
          </group>
        ))}
        <Label position={[0, -1.75, 0]} size={0.17} color="#334155">without positions, attention sees the same 3 vectors in both: it cannot tell who bit whom</Label>
        <Label position={[0, -2.1, 0]} size={0.15} color="#475569">(shuffle the input and each output just moves with it: attention ignores order)</Label>
      </group>
    );
  }
  if (view === 'add') {
    return (
      <group>
        <Mat data={X} x={-3.3} y={0.25} cell={0.36} title="token embeddings X" shape={false} rowLabels={TOKENS} />
        <Label position={[-2.0, 0.25, 0]} size={0.32} color="#334155">+</Label>
        <Mat data={PE} x={-0.6} y={0.25} cell={0.36} title="position vectors PE" shape={false} rowLabels={TOKENS.map((_, i) => `pos ${i}`)} />
        <Label position={[0.7, 0.25, 0]} size={0.32} color="#334155">=</Label>
        <Mat data={XPE} x={2.6} y={0.25} cell={0.36} title="input to block 1" shape={false} rowLabels={TOKENS} cells={[0, 1, 2, 3].map((c) => ({ r: IT, c, color: '#fbcfe8' }))} />
        <Label position={[0, -1.85, 0]} size={0.15} color="#475569">{`"it" at position 4: [${X[IT].map(f2).join(', ')}] + [${PE[IT].map(f2).join(', ')}] = [${XPE[IT].map(f2).join(', ')}]`}</Label>
      </group>
    );
  }
  const g = ease(seg(t, 0.2, 2.2));
  const waves = [0, 1, 2, 3].map((i) => {
    const k = Math.floor(i / 2), w = 1 / Math.pow(10000, (2 * k) / D_PE);
    return { i, w, cos: i % 2 === 1 };
  });
  const cols = ['#2563eb', '#0ea5e9', '#c2410c', '#f59e0b'];
  return (
    <group>
      {waves.map(({ i, w, cos }) => {
        const y0 = 1.6 - i * 1.0;
        const pts: Vec3[] = Array.from({ length: 121 }, (_, j) => { const pos = (j / 120) * 6 * g; return [-3.8 + pos * 1.05, y0 + 0.32 * (cos ? Math.cos(pos * w) : Math.sin(pos * w)), 0] as Vec3; });
        return (
          <group key={i}>
            <Line points={[[-3.8, y0, 0], [2.6, y0, 0]]} color="#e2e8f0" lineWidth={1} />
            <Line points={pts} color={cols[i]} lineWidth={2.4} />
            <Label position={[-4.0, y0, 0]} size={0.13} color={cols[i]} anchorX="right">{`dim ${i}: ${cos ? 'cos' : 'sin'}`}</Label>
            {g > 0.95 && Array.from({ length: 7 }, (_, pos) => (
              <mesh key={pos} position={[-3.8 + pos * 1.05, y0 + 0.32 * PE[pos][i], 0.05]}><sphereGeometry args={[0.06, 14, 14]} /><meshBasicMaterial color={pos === IT ? '#be185d' : cols[i]} /></mesh>
            ))}
          </group>
        );
      })}
      {Array.from({ length: 7 }, (_, pos) => <Label key={pos} position={[-3.8 + pos * 1.05, -2.15, 0]} size={0.13} color={pos === IT ? '#be185d' : '#475569'}>{`pos ${pos}`}</Label>)}
      <Label position={[3.9, 1.0, 0]} size={0.15} color="#334155">each position reads one</Label>
      <Label position={[3.9, 0.72, 0]} size={0.15} color="#334155">value from every wave</Label>
      <Label position={[3.9, 0.3, 0]} size={0.14} color="#be185d">{`pos 4 → [${PE[IT].map(f2).join(', ')}]`}</Label>
      <Label position={[3.9, -0.15, 0]} size={0.13} color="#475569">fast waves tell near positions</Label>
      <Label position={[3.9, -0.4, 0]} size={0.13} color="#475569">apart, slow waves far ones</Label>
    </group>
  );
}
export function PosMovie() {
  const [view, setView] = useState<'why' | 'waves' | 'add'>('why');
  return (
    <Movie3D key={view} duration={3} camera={[0, 0.2, 9.6]} caption={() => (view === 'why' ? 'Attention by itself has no idea of word order' : view === 'waves' ? 'Sinusoidal encoding: position p, dimension i reads sin or cos of p at a different frequency' : 'The position vector is ADDED to each token embedding before the first block')}
      controls={
        <div className="lsn-pills" role="group" aria-label="Positional encoding view">
          <button type="button" aria-pressed={view === 'why'} onClick={() => setView('why')}>1. Why it is needed</button>
          <button type="button" aria-pressed={view === 'waves'} onClick={() => setView('waves')}>2. The sine waves</button>
          <button type="button" aria-pressed={view === 'add'} onClick={() => setView('add')}>3. Add to embeddings</button>
        </div>
      }>
      <PosScene view={view} />
    </Movie3D>
  );
}
