/**
 * Mechanism primitives for first-principles 3D lessons.
 * Rule: the geometry IS the concept. Plot real numbers on real axes, draw real graphs, real arrays,
 * real matrices, real decision fields. Never put a paragraph of text in a box.
 * All positions are scene units; keep scenes inside x in [-5, 5], y in [-2.4, 2.6].
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useMemo } from 'react';
import { BufferAttribute, Color, PlaneGeometry, Quaternion, Vector3 } from 'three';
import { ease, lerp, seg } from './Movie3D';
import { Label, type Vec3 } from './parts';
import { Halo, PulseRing } from './fx';

export { FlowArrow, Halo, PulseRing } from './fx';
export { Label, type Vec3 } from './parts';

/* ---------- seeded data ---------- */
/** Deterministic random numbers so every learner sees the same numbers as the prose. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
export function gaussFn(r: () => number) {
  return () => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r());
}

/* ---------- 2D plot on a real coordinate system ---------- */
export interface Frame { ox: number; oy: number; sx: number; sy: number; xMin?: number; xMax: number; yMin?: number; yMax: number }
/** Map data (x, y) to scene coordinates. */
export const fp = (f: Frame, x: number, y: number, z = 0): Vec3 => [f.ox + (x - (f.xMin ?? 0)) * f.sx, f.oy + (y - (f.yMin ?? 0)) * f.sy, z];

/** default axis ticks: at most ~6 round values above lo (1, 2, 5 × 10^k steps) */
export function niceTicks(lo: number, hi: number) {
  const span = hi - lo;
  if (!(span > 0)) return [];
  const raw = span / 6, mag = 10 ** Math.floor(Math.log10(raw)), r = raw / mag;
  const step = (r <= 1 ? 1 : r <= 2 ? 2 : r <= 5 ? 5 : 10) * mag;
  const out: number[] = [];
  for (let v = Math.ceil((lo + 1e-9) / step) * step; v <= hi + 1e-9; v += step) out.push(+v.toFixed(10));
  return out;
}
export function Plot2D({ f, grow = 1, xLabel, yLabel, xTicks, yTicks, grid = true }: {
  f: Frame; grow?: number; xLabel?: string; yLabel?: string; xTicks?: number[]; yTicks?: number[]; grid?: boolean;
}) {
  const g = ease(grow);
  const x0 = f.xMin ?? 0, y0 = f.yMin ?? 0;
  const xt = xTicks ?? niceTicks(x0, f.xMax);
  const yt = yTicks ?? niceTicks(y0, f.yMax);
  return (
    <group>
      <Line points={[fp(f, x0, y0), fp(f, lerp(x0, f.xMax, g), y0)]} color="#334155" lineWidth={2.4} />
      <Line points={[fp(f, x0, y0), fp(f, x0, lerp(y0, f.yMax, g))]} color="#334155" lineWidth={2.4} />
      {g > 0.95 && (
        <>
          {xt.map((v) => (
            <group key={`x${v}`}>
              {grid && <Line points={[fp(f, v, y0, -0.01), fp(f, v, f.yMax, -0.01)]} color="#e2e8f0" lineWidth={1} />}
              <Label position={fp(f, v, y0, 0.05).map((c, i) => (i === 1 ? c - 0.25 : c)) as Vec3} size={0.15} color="#64748b">{String(+v.toFixed(2))}</Label>
            </group>
          ))}
          {yt.map((v) => (
            <group key={`y${v}`}>
              {grid && <Line points={[fp(f, x0, v, -0.01), fp(f, f.xMax, v, -0.01)]} color="#e2e8f0" lineWidth={1} />}
              <Label position={fp(f, x0, v, 0.05).map((c, i) => (i === 0 ? c - 0.1 : c)) as Vec3} size={0.15} color="#64748b" anchorX="right">{String(+v.toFixed(2))}</Label>
            </group>
          ))}
          {xLabel && <Label position={fp(f, (x0 + f.xMax) / 2, y0, 0.05).map((c, i) => (i === 1 ? c - 0.58 : c)) as Vec3} size={0.17} color="#334155">{xLabel}</Label>}
          {yLabel && <Label position={fp(f, x0, f.yMax, 0.05).map((c, i) => (i === 1 ? c + 0.28 : c)) as Vec3} size={0.17} color="#334155" anchorX="left">{yLabel}</Label>}
        </>
      )}
    </group>
  );
}

/** Points that pop in one after another (show: 0..1). */
export function Scatter({ f, pts, colors, show = 1, size = 0.09, highlight = -1 }: {
  f: Frame; pts: [number, number][]; colors?: string[] | string; show?: number; size?: number; highlight?: number;
}) {
  return (
    <group>
      {pts.map(([x, y], i) => {
        const s = ease(seg(show * pts.length, i, i + 1));
        if (s <= 0.01) return null;
        const c = Array.isArray(colors) ? colors[i] : colors ?? '#2563eb';
        return (
          <mesh key={i} position={fp(f, x, y, 0.05)} scale={s * (i === highlight ? 1.6 : 1)}>
            <sphereGeometry args={[size, 18, 18]} />
            <meshPhysicalMaterial color={i === highlight ? '#f59e0b' : c} roughness={0.25} clearcoat={1} emissive={i === highlight ? '#f59e0b' : '#000'} emissiveIntensity={0.35} />
          </mesh>
        );
      })}
    </group>
  );
}

/** y = fn(x) drawn on the frame; draw (0..1) grows it left to right. Values outside the frame are clipped. */
export function Curve({ f, fn, color = '#dc2626', draw = 1, width = 3, samples = 120, from, to, dashed = false }: {
  f: Frame; fn: (x: number) => number; color?: string; draw?: number; width?: number; samples?: number; from?: number; to?: number; dashed?: boolean;
}) {
  const a = from ?? f.xMin ?? 0, b = lerp(a, to ?? f.xMax, ease(draw));
  const y0 = f.yMin ?? 0;
  const pts = useMemo(() => {
    const out: Vec3[] = [];
    for (let i = 0; i <= samples; i++) {
      const x = lerp(a, b, i / samples), y = fn(x);
      if (Number.isFinite(y)) out.push(fp(f, x, Math.max(y0 - 0.3, Math.min(f.yMax + 0.3, y)), 0.03));
    }
    return out;
  }, [a, b, fn, f, samples, y0]);
  if (draw <= 0.01 || pts.length < 2) return null;
  return <Line points={pts} color={color} lineWidth={width} dashed={dashed} dashSize={0.1} gapSize={0.06} />;
}

/** Vertical gap stick from (x, y1) to (x, y2) with optional value label: residuals, errors, margins. */
export function Stick({ f, x, y1, y2, color = '#ef4444', label, grow = 1 }: { f: Frame; x: number; y1: number; y2: number; color?: string; label?: string; grow?: number }) {
  if (grow <= 0.01) return null;
  const ye = lerp(y1, y2, ease(grow));
  return (
    <group>
      <Line points={[fp(f, x, y1, 0.06), fp(f, x, ye, 0.06)]} color={color} lineWidth={3} />
      {label && grow > 0.95 && <Label position={fp(f, x, (y1 + y2) / 2, 0.1).map((c, i) => (i === 0 ? c - 0.1 : c)) as Vec3} size={0.13} color={color} anchorX="right">{label}</Label>}
    </group>
  );
}

/** Coloured background field: fn(x, y) in [0, 1] becomes a colour (decision regions, probabilities, densities). */
export function Field({ f, fn, lo = '#bfdbfe', hi = '#fecaca', res = 48, opacity = 0.75 }: { f: Frame; fn: (x: number, y: number) => number; lo?: string; hi?: string; res?: number; opacity?: number }) {
  const geo = useMemo(() => {
    const x0 = f.xMin ?? 0, y0 = f.yMin ?? 0;
    const g = new PlaneGeometry(1, 1, res, res);
    const pos = g.attributes.position;
    const col = new Float32Array(pos.count * 3);
    const a = new Color(lo), b = new Color(hi);
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i) + 0.5, v = pos.getY(i) + 0.5;
      const x = lerp(x0, f.xMax, u), y = lerp(y0, f.yMax, v);
      const p = fp(f, x, y, -0.03);
      pos.setXYZ(i, p[0], p[1], p[2]);
      const c = a.clone().lerp(b, Math.max(0, Math.min(1, fn(x, y))));
      col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new BufferAttribute(col, 3));
    return g;
  }, [f, fn, lo, hi, res]);
  return (
    <mesh geometry={geo}>
      <meshBasicMaterial vertexColors transparent opacity={opacity} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/* ---------- 3D surfaces and vectors ---------- */
/** z = fn(a, b) as a coloured surface (loss landscapes, likelihoods). Returns a mesh centred at `center`. */
export function Surface({ fn, aRange, bRange, size = [4.6, 4.6], height = 2.6, center = [0, -2, 0], colors = ['#1e3a8a', '#14b8a6', '#fde047'], transform = Math.sqrt }: {
  fn: (a: number, b: number) => number; aRange: [number, number]; bRange: [number, number]; size?: [number, number]; height?: number; center?: Vec3; colors?: [string, string, string] | string[]; transform?: (v: number) => number;
}) {
  const geo = useMemo(() => {
    const g = new PlaneGeometry(1, 1, 48, 48);
    const pos = g.attributes.position;
    let mx = 0;
    const vals: number[] = [];
    for (let i = 0; i < pos.count; i++) {
      const v = transform(fn(lerp(aRange[0], aRange[1], pos.getX(i) + 0.5), lerp(bRange[0], bRange[1], pos.getY(i) + 0.5)));
      vals.push(v); mx = Math.max(mx, v);
    }
    const c0 = new Color(colors[0]), c1 = new Color(colors[1]), c2 = new Color(colors[2]);
    const col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const h = vals[i] / (mx || 1);
      pos.setXYZ(i, center[0] + pos.getX(i) * size[0], center[1] + h * height, center[2] - pos.getY(i) * size[1]);
      const c = h < 0.5 ? c0.clone().lerp(c1, h * 2) : c1.clone().lerp(c2, (h - 0.5) * 2);
      col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, [fn, aRange, bRange, size, height, center, colors, transform]);
  return (
    <mesh geometry={geo}>
      <meshPhysicalMaterial vertexColors side={2} roughness={0.35} clearcoat={0.6} transparent opacity={0.92} />
    </mesh>
  );
}

/** Straight 3D arrow from `from` to `to` with a cone head. */
export function Arrow({ from, to, color = '#dc2626', width = 3, label, head = 0.22 }: { from: Vec3; to: Vec3; color?: string; width?: number; label?: string; head?: number }) {
  const dir = new Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const len = dir.length();
  const q = useMemo(() => new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir.clone().normalize()), [dir.x, dir.y, dir.z]); // eslint-disable-line react-hooks/exhaustive-deps
  if (len < 0.02) return null;
  const base: Vec3 = [to[0] - (dir.x / len) * head, to[1] - (dir.y / len) * head, to[2] - (dir.z / len) * head];
  return (
    <group>
      <Line points={[from, base]} color={color} lineWidth={width} />
      <mesh position={[(base[0] + to[0]) / 2, (base[1] + to[1]) / 2, (base[2] + to[2]) / 2]} quaternion={q}>
        <coneGeometry args={[head * 0.42, head, 18]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.4} />
      </mesh>
      {label && <Label position={[to[0] + (dir.x / len) * 0.3, to[1] + (dir.y / len) * 0.3 + 0.1, to[2]]} size={0.18} color={color}>{label}</Label>}
    </group>
  );
}

/** Glossy ball: data point, node, neuron, token. */
/** readable text colour on a fill: dark ink on light fills, white on dark ones */
export function inkOn(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return '#ffffff';
  const n = parseInt(m[1], 16), lin = (c: number) => { const v = c / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const L = 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return L > 0.35 ? '#0f172a' : '#ffffff';
}
export function Ball({ position, color = '#2563eb', r = 0.12, glow = 0, label, labelColor, scale = 1 }: {
  position: Vec3; color?: string; r?: number; glow?: number; label?: string; labelColor?: string; scale?: number;
}) {
  if (scale <= 0.01) return null;
  return (
    <group position={position} scale={scale}>
      {glow > 0.01 && <Halo position={[0, 0, -0.1]} size={r * 7} color={color} strength={glow} />}
      <mesh>
        <sphereGeometry args={[r, 28, 28]} />
        <meshPhysicalMaterial color={color} roughness={0.2} clearcoat={1} emissive={color} emissiveIntensity={0.15 + glow * 0.5} />
      </mesh>
      {label && <Label position={[0, 0, r + 0.05]} size={Math.min(0.26, r * 1.3)} color={labelColor ?? inkOn(color)}>{label}</Label>}
    </group>
  );
}

/* ---------- node-link graphs (graphs, trees, neural networks, computation graphs) ---------- */
export interface GNode { id: string; pos: Vec3; label?: string; color?: string; r?: number }
export interface GEdge { a: string; b: string; color?: string; width?: number; label?: string; directed?: boolean }
/** A real graph. `active` nodes glow (visited / current), `activeEdges` are highlighted ("a-b"). */
export function Graph({ nodes, edges, active = [], done = [], activeEdges = [], nodeR = 0.32 }: {
  nodes: GNode[]; edges: GEdge[]; active?: string[]; done?: string[]; activeEdges?: string[]; nodeR?: number;
}) {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  return (
    <group>
      {edges.map((e) => {
        const A = byId.get(e.a), B = byId.get(e.b);
        if (!A || !B) return null;
        const on = activeEdges.includes(`${e.a}-${e.b}`) || (!e.directed && activeEdges.includes(`${e.b}-${e.a}`));
        const d = new Vector3(B.pos[0] - A.pos[0], B.pos[1] - A.pos[1], B.pos[2] - A.pos[2]);
        const L = d.length() || 1;
        const ra = A.r ?? nodeR, rb = B.r ?? nodeR;
        const from: Vec3 = [A.pos[0] + (d.x / L) * ra, A.pos[1] + (d.y / L) * ra, A.pos[2] + (d.z / L) * ra];
        const to: Vec3 = [B.pos[0] - (d.x / L) * rb, B.pos[1] - (d.y / L) * rb, B.pos[2] - (d.z / L) * rb];
        const col = on ? '#f59e0b' : e.color ?? '#94a3b8';
        return (
          <group key={`${e.a}-${e.b}`}>
            {e.directed ? <Arrow from={from} to={to} color={col} width={on ? 4 : e.width ?? 2} head={0.2} /> : <Line points={[from, to]} color={col} lineWidth={on ? 4.5 : e.width ?? 2} />}
            {e.label && <Label position={[(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + 0.18, 0.1]} size={0.15} color={on ? '#b45309' : '#475569'}>{e.label}</Label>}
          </group>
        );
      })}
      {nodes.map((n) => {
        const isA = active.includes(n.id), isD = done.includes(n.id);
        return <Ball key={n.id} position={n.pos} r={n.r ?? nodeR} color={isA ? '#f59e0b' : isD ? '#16a34a' : n.color ?? '#334155'} glow={isA ? 0.9 : 0} label={n.label ?? n.id} />;
      })}
    </group>
  );
}

/** Layered neural network: sizes like [2, 4, 1]. weights[l][i][j] = weight from neuron i in layer l to j in layer l+1 (thickness = |w|, colour = sign). acts[l][i] in [0,1] lights neurons. */
export function NeuralNet({ sizes, weights, acts, x0 = -3, x1 = 1, height = 3.6, labels }: {
  sizes: number[]; weights?: number[][][]; acts?: number[][]; x0?: number; x1?: number; height?: number; labels?: string[][];
}) {
  const pos = (l: number, i: number): Vec3 => {
    const n = sizes[l];
    const x = sizes.length === 1 ? x0 : lerp(x0, x1, l / (sizes.length - 1));
    const y = n === 1 ? 0.2 : lerp(height / 2, -height / 2, i / (n - 1)) + 0.2;
    return [x, y, 0];
  };
  return (
    <group>
      {sizes.slice(0, -1).map((n, l) => Array.from({ length: n }, (_, i) => Array.from({ length: sizes[l + 1] }, (_, j) => {
        const w = weights?.[l]?.[i]?.[j] ?? 0.5;
        return <Line key={`${l}-${i}-${j}`} points={[pos(l, i), pos(l + 1, j)]} color={w >= 0 ? '#2563eb' : '#dc2626'} lineWidth={0.6 + Math.min(5, Math.abs(w) * 2.2)} transparent opacity={0.75} />;
      })))}
      {sizes.map((n, l) => Array.from({ length: n }, (_, i) => {
        const a = acts?.[l]?.[i] ?? 0;
        return <Ball key={`n${l}-${i}`} position={pos(l, i)} r={0.24} color={a > 0.5 ? '#f59e0b' : '#334155'} glow={a} label={labels?.[l]?.[i]} />;
      }))}
    </group>
  );
}

/* ---------- arrays, pointers, matrices, bars ---------- */
/** Row of value cells with index labels; `pointers` places named arrows under cells; `marks` colours cells. */
export function ArrayRow({ values, x = 0, y = 0, cell = 0.7, pointers = {}, marks = {}, showIndex = true }: {
  values: (string | number)[]; x?: number; y?: number; cell?: number; pointers?: Record<string, number>; marks?: Record<number, string>; showIndex?: boolean;
}) {
  const left = x - ((values.length - 1) * cell) / 2;
  const byCell = new Map<number, string[]>();
  Object.entries(pointers).forEach(([name, idx]) => { if (idx >= 0 && idx < values.length) byCell.set(idx, [...(byCell.get(idx) ?? []), name]); });
  return (
    <group>
      {values.map((v, i) => {
        const cx = left + i * cell, c = marks[i];
        return (
          <group key={i}>
            <RoundedBox args={[cell * 0.92, cell * 0.92, 0.3]} radius={0.06} position={[cx, y, 0]}>
              <meshPhysicalMaterial color={c ?? '#f8fafc'} roughness={0.35} clearcoat={0.8} />
            </RoundedBox>
            <Label position={[cx, y, 0.2]} size={Math.min(0.26, cell * 0.38)} color={c ? '#0f172a' : '#1e293b'}>{String(v)}</Label>
            {showIndex && <Label position={[cx, y + cell * 0.68, 0]} size={0.13} color="#94a3b8">{String(i)}</Label>}
          </group>
        );
      })}
      {[...byCell.entries()].map(([idx, names]) => (
        <group key={idx} position={[left + idx * cell, y - cell * 0.62, 0.1]}>
          <Arrow from={[0, -0.42, 0]} to={[0, -0.02, 0]} color="#7c3aed" width={2.6} head={0.16} />
          <Label position={[0, -0.62, 0]} size={0.16} color="#6d28d9">{names.join(' ')}</Label>
        </group>
      ))}
    </group>
  );
}

/** Matrix of numbers as a grid of cells; values in `heat` mode colour the cell by magnitude. */
export function Matrix({ data, x = 0, y = 0, cell = 0.55, heat = false, title, highlight, rowLabels, colLabels, fmt }: {
  data: number[][]; x?: number; y?: number; cell?: number; heat?: boolean; title?: string; highlight?: { r?: number; c?: number }; rowLabels?: string[]; colLabels?: string[]; fmt?: (v: number, r: number, c: number) => string;
}) {
  const R = data.length, C = data[0]?.length ?? 0;
  const finite = data.flat().filter(Number.isFinite).map(Math.abs);
  const mx = Math.max(1e-9, ...finite);
  const topY = (R * cell) / 2 + (colLabels ? 0.58 : 0.3);
  return (
    <group position={[x, y, 0]}>
      {title && <Label position={[0, topY, 0]} size={0.18} color="#334155">{title}</Label>}
      {colLabels?.map((lbl, c) => (
        <Label key={`cl-${c}`} position={[(c - (C - 1) / 2) * cell, ((R - 1) / 2) * cell + cell * 0.72, 0.08]} size={Math.min(0.15, cell * 0.28)} color="#475569">{lbl}</Label>
      ))}
      {rowLabels?.map((lbl, r) => (
        <Label key={`rl-${r}`} position={[(-(C - 1) / 2) * cell - cell * 0.7, ((R - 1) / 2 - r) * cell, 0.08]} size={Math.min(0.15, cell * 0.28)} color={highlight?.r === r ? '#b45309' : '#475569'} anchorX="right">{lbl}</Label>
      ))}
      {data.map((row, r) => row.map((v, c) => {
        const px = (c - (C - 1) / 2) * cell, py = ((R - 1) / 2 - r) * cell;
        const hl = highlight && (highlight.r === r || highlight.c === c);
        const isFin = Number.isFinite(v);
        const k = isFin ? Math.min(1, Math.abs(v) / mx) : 0;
        const col = !isFin ? '#e2e8f0' : heat ? new Color(v >= 0 ? '#2563eb' : '#dc2626').lerp(new Color('#f8fafc'), 1 - k).getStyle() : hl ? '#fde68a' : '#f8fafc';
        const txt = fmt ? fmt(v, r, c) : !isFin ? (v < 0 ? '-∞' : '∞') : Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(2);
        return (
          <group key={`${r}-${c}`}>
            <mesh position={[px, py, 0]}>
              <boxGeometry args={[cell * 0.94, cell * 0.94, 0.12]} />
              <meshPhysicalMaterial color={col} clearcoat={0.6} roughness={0.4} emissive={hl && isFin ? '#f59e0b' : '#000'} emissiveIntensity={hl && isFin ? 0.22 : 0} />
            </mesh>
            <Label position={[px, py, 0.1]} size={Math.min(0.16, cell * 0.29)} color={!isFin ? '#94a3b8' : heat && k > 0.65 ? '#ffffff' : '#0f172a'}>{txt}</Label>
          </group>
        );
      }))}
    </group>
  );
}

/** Vertical bars with values: counts, probabilities, variance explained, attention weights. */
export function Bars({ values, labels, x = 0, y = -2, width = 0.5, gap = 0.25, maxH = 2.6, colors, grow = 1, fmt = (v: number) => v.toFixed(2), scaleMax }: {
  values: number[]; labels?: string[]; x?: number; y?: number; width?: number; gap?: number; maxH?: number; colors?: string[] | string; grow?: number; fmt?: (v: number, i: number) => string; scaleMax?: number;
}) {
  const mx = scaleMax ?? Math.max(1e-9, ...values.map(Math.abs));
  const total = values.length * width + (values.length - 1) * gap;
  return (
    <group>
      {values.map((v, i) => {
        const h = Math.max(0.02, Math.min(1, Math.abs(v) / mx) * maxH * ease(grow));
        const bx = x - total / 2 + width / 2 + i * (width + gap);
        const c = Array.isArray(colors) ? colors[i] : colors ?? '#2563eb';
        return (
          <group key={i}>
            <mesh position={[bx, y + h / 2, 0]}>
              <boxGeometry args={[width, h, 0.3]} />
              <meshPhysicalMaterial color={c} clearcoat={1} roughness={0.3} />
            </mesh>
            {grow > 0.95 && <Label position={[bx, y + h + 0.2, 0]} size={0.14} color="#334155">{fmt(v, i)}</Label>}
            {labels?.[i] && <Label position={[bx, y - 0.22, 0]} size={0.14} color="#475569">{labels[i]}</Label>}
          </group>
        );
      })}
    </group>
  );
}

/** "Something happened here" marker. */
export function Ping({ position, color = '#f59e0b', on = true }: { position: Vec3; color?: string; on?: boolean }) {
  return on ? <PulseRing position={position} color={color} radius={0.3} /> : null;
}
