/**
 * Movies that belong to the PCA lesson only (the main story and its first movies live in PcaStory.tsx).
 * Every number comes from pcaExtraData.ts / pcaStoryData.ts (seeded, exact).
 *  CenterMovie (an uncentred "PC1" points at the mean), ScalePitfallMovie (units decide PC1), EllipseMovie (covariance as an
 *  ellipse), SvdCircleMovie (rotate, stretch, rotate), ScreeKMovie (20 features, five rules for k), ImageReconMovie (8x8 pixels
 *  rebuilt from k components), KernelPcaMovie (two rings), WhiteStagesMovie (rotate, then divide by the spread).
 */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { nextOnEnd, startFirst } from './HandKit';
import { Label, type Vec3 } from '../parts';
import { at, Frame, Pills, type Box } from './ml1Plot';
import { CEN, ELL, IMG, KP, SCALE2, SK, SV2, WH2, type EllKey, type P2, type RuleKey, type ScaleKey } from './pcaExtraData';

const INK = '#0f172a', ORG = '#ea580c', BLU = '#2563eb', RED = '#dc2626', GRN = '#16a34a', VIO = '#7c3aed', SLATE = '#64748b';
const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3);
const pc = (v: number) => `${(v * 100).toFixed(1)}%`;
const sci = (v: number) => (Math.abs(v) >= 1e4 || Math.abs(v) < 1e-2 ? v.toExponential(1) : v.toFixed(1));
const Dot = ({ p, c = BLU, r = 0.07 }: { p: Vec3; c?: string; r?: number }) => <mesh position={p}><sphereGeometry args={[r, 12, 10]} /><meshStandardMaterial color={c} /></mesh>;
const Rect = ({ x0, y0, x1, y1, c, o = 1, z = 0.01 }: { x0: number; y0: number; x1: number; y1: number; c: string; o?: number; z?: number }) => (
  <mesh position={[(x0 + x1) / 2, (y0 + y1) / 2, z]}><planeGeometry args={[Math.max(0.001, Math.abs(x1 - x0)), Math.max(0.001, Math.abs(y1 - y0))]} /><meshBasicMaterial color={c} transparent opacity={o} toneMapped={false} /></mesh>
);
const Readout = ({ lines, p }: { lines: [string, string][]; p: Vec3 }) => (
  <group position={p}>{lines.map(([txt, c], i) => <Label key={i} position={[0, -i * 0.3, 0]} size={0.12} color={c} anchorX="left">{txt}</Label>)}</group>
);
/** a long line through a centre in direction (cos, sin of angle) clipped to +-len */
const axisLine = (b: Box, c: P2, u: number[], len: number, z = 0.04): Vec3[] => {
  const reach = (sgn: number) => Math.min(len, ...[0, 1].map((a) => { const d = u[a] * sgn, rg = a === 0 ? b.xr : b.yr; return d > 1e-9 ? (rg[1] - c[a]) / d : d < -1e-9 ? (rg[0] - c[a]) / d : Infinity; }));
  const tn = reach(-1), tp = reach(1);
  return [at(b, c[0] - u[0] * tn, c[1] - u[1] * tn, z), at(b, c[0] + u[0] * tp, c[1] + u[1] * tp, z)];
};

/* ================= 1. centring: an uncentred first direction points at the mean ================= */
const CB: Box = { x0: -4.9, y0: -1.7, w: 5.2, h: 3.9, xr: [-3.5, 6.9], yr: [-3.5, 4.3] };
function CenterScene({ centred }: { centred: boolean }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.5)), u = centred ? ease(seg(t, 0.6, 2.4)) : 0;
  const m = CEN.mean, off = (p: P2): P2 => [p[0] - m[0] * u, p[1] - m[1] * u];
  const mc = off(m);
  return (
    <group>
      <Frame b={CB} title={centred ? 'after subtracting the mean' : 'raw numbers, the cloud sits away from the origin'} />
      <Line points={[at(CB, CB.xr[0], 0, 0.02), at(CB, CB.xr[1], 0, 0.02)]} color="#cbd5e1" lineWidth={1} />
      <Line points={[at(CB, 0, CB.yr[0], 0.02), at(CB, 0, CB.yr[1], 0.02)]} color="#cbd5e1" lineWidth={1} />
      <Label position={[at(CB, 0, 0)[0] + 0.2, at(CB, 0, 0)[1] - 0.18, 0.05]} size={0.1} color={SLATE}>origin</Label>
      {CEN.pts.map((p, i) => { const q = off(p); return <Dot key={i} p={at(CB, q[0], q[1], 0.06)} c={BLU} r={0.06 * g} />; })}
      {!centred && <Line points={[at(CB, 0, 0, 0.05), at(CB, m[0], m[1], 0.05)]} color={RED} lineWidth={1.6} dashed dashSize={0.08} gapSize={0.06} />}
      <Dot p={at(CB, mc[0], mc[1], 0.08)} c={RED} r={0.1} />
      <Label position={[at(CB, mc[0], mc[1])[0] + 0.15, at(CB, mc[0], mc[1])[1] + 0.25, 0.1]} size={0.11} color={RED} anchorX="left">mean</Label>
      {!centred && <Line points={axisLine(CB, [0, 0], CEN.uRaw, 12)} color={ORG} lineWidth={3} />}
      {!centred && <Line points={axisLine(CB, m, CEN.uTrue, 4.6, 0.03)} color="#c4b5fd" lineWidth={1.4} dashed dashSize={0.08} gapSize={0.06} />}
      {centred && u > 0.9 && <Line points={axisLine(CB, [0, 0], CEN.uTrue, 12)} color={VIO} lineWidth={3} />}
      {!centred && <Label position={[-4.9, -2.05, 0]} size={0.115} color={ORG} anchorX="left">orange: first direction through the origin; pale purple: the real long axis</Label>}
      {centred && u > 0.9 && <Label position={[-4.9, -2.05, 0]} size={0.115} color={VIO} anchorX="left">purple: first direction, now through the middle of the cloud</Label>}
      <Readout p={[0.65, 1.9, 0]} lines={centred ? [
        [`direction found: ${f1(CEN.angTrue)}°`, VIO],
        [`it sees ${pc(CEN.spreadTrue)} of the spread`, VIO],
        [`variance along it ${f2(CEN.varTrue)}`, INK],
        ['the mean no longer pulls the answer', GRN],
      ] : [
        [`direction found: ${f1(CEN.angRaw)}°`, ORG],
        [`direction of the mean point: ${f1(CEN.angMean)}°`, RED],
        [`real long axis: ${f1(CEN.angTrue)}°, ${f1(CEN.gap)}° away`, SLATE],
        [`it sees only ${pc(CEN.spreadRaw)} of the spread`, ORG],
        [`variance along it ${f2(CEN.varRaw)}, best ${f2(CEN.varTrue)}`, INK],
        [`yet it claims ${pc(CEN.energyRaw)} of the "energy"`, RED],
      ]} />
    </group>
  );
}
export function CenterMovie() {
  const [c, setC] = useState(false);
  return (
    <Movie3D key={String(c)} duration={3} once onEnd={nextOnEnd(c, [false, true], setC)} camera={[0, 0, 10.4]} caption={() => (c ? 'Centred: the first direction follows the spread' : 'Not centred: the first direction just points at the mean')}
      controls={<Pills label="Centring" opts={['no', 'yes'] as const} value={c ? 'yes' : 'no'} set={(v) => setC(v === 'yes')} name={(v) => (v === 'yes' ? 'centred' : 'not centred')} />}>
      <CenterScene centred={c} />
    </Movie3D>
  );
}

/* ================= 2. the scale pitfall in real coordinates ================= */
const SB: Box = { x0: -4.9, y0: -1.8, w: 4.4, h: 3.8, xr: [-2.2, 2.2], yr: [-1.9, 1.9] };
function ScaleScene({ k }: { k: ScaleKey }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.5)), s = SCALE2.find((q) => q.key === k)!;
  const big = Math.max(...s.pts.map((p) => Math.max(Math.abs(p[0]), Math.abs(p[1])))), kk = 1.8 / big;
  const len = 2.1 / Math.max(Math.abs(s.u[0]), Math.abs(s.u[1]));
  return (
    <group>
      <Frame b={SB} title="the same houses, drawn to one common scale" />
      <Line points={[at(SB, SB.xr[0], 0, 0.02), at(SB, SB.xr[1], 0, 0.02)]} color="#cbd5e1" lineWidth={1} />
      <Line points={[at(SB, 0, SB.yr[0], 0.02), at(SB, 0, SB.yr[1], 0.02)]} color="#cbd5e1" lineWidth={1} />
      <Label position={[SB.x0 + SB.w - 0.1, at(SB, 0, 0)[1] - 0.2, 0.05]} size={0.1} color={SLATE} anchorX="right">size →</Label>
      <Label position={[at(SB, 0, 0)[0] + 0.1, SB.y0 + SB.h - 0.15, 0.05]} size={0.1} color={SLATE} anchorX="left">price ↑</Label>
      {s.pts.map((p, i) => <Dot key={i} p={at(SB, p[0] * kk * g, p[1] * kk * g, 0.06)} c={BLU} r={0.06} />)}
      <Line points={[at(SB, -s.u[0] * len, -s.u[1] * len, 0.08), at(SB, s.u[0] * len, s.u[1] * len, 0.08)]} color={VIO} lineWidth={3} />
      <Readout p={[0.0, 1.9, 0]} lines={[
        [s.label, INK],
        [`size variance ${sci(s.varX)}`, BLU],
        [`price variance ${sci(s.varY)}`, ORG],
        [`PC1 is ${f1(s.ang)}° from the size axis`, VIO],
        [`PC1 weights: size ${f3(s.w[0])}, price ${f3(s.w[1])}`, VIO],
        [`PC1 keeps ${pc(s.share)} of the variance`, INK],
      ]} />
      <Label position={[0.0, -0.4, 0]} size={0.115} color={k === 'rupee' ? RED : k === 'std' ? GRN : SLATE} anchorX="left">
        {k === 'rupee' ? 'rupees are huge numbers: size cannot register' : k === 'std' ? 'both start equal: only the pattern decides' : 'the feature with more variance leads PC1'}
      </Label>
      {k === 'rupee' && <Label position={[0.0, -0.7, 0]} size={0.115} color={RED} anchorX="left">the whole cloud is squashed onto a vertical line</Label>}
    </group>
  );
}
export function ScalePitfallMovie() {
  const [k, setK] = useState<ScaleKey>('lakh');
  return (
    <Movie3D key={k} duration={2.4} once onEnd={nextOnEnd(k, startFirst<typeof k>(['lakh', 'rupee', 'std'], 'lakh'), setK)} camera={[0, 0, 10.4]} caption={() => 'Change a unit and PC1 turns; standardise and it does not'}
      controls={<Pills label="Units" opts={['lakh', 'rupee', 'std'] as const} value={k} set={setK} name={(v) => SCALE2.find((q) => q.key === v)!.label} />}>
      <ScaleScene k={k} />
    </Movie3D>
  );
}

/* ================= 3. covariance as an ellipse ================= */
const EB: Box = { x0: -4.9, y0: -1.8, w: 3.8, h: 3.8, xr: [-3.2, 3.2], yr: [-3.2, 3.2] };
function EllipseScene({ k }: { k: EllKey }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.6)), e = ELL.find((q) => q.key === k)!;
  const r1 = Math.sqrt(e.lam[0]), r2 = Math.sqrt(e.lam[1]);
  const ring = Array.from({ length: 73 }, (_, i) => { const a = (i / 72) * 2 * Math.PI, c = Math.cos(a) * r1 * 2, s = Math.sin(a) * r2 * 2; return at(EB, (c * e.u1[0] + s * e.u2[0]) * g, (c * e.u1[1] + s * e.u2[1]) * g, 0.05); });
  return (
    <group>
      <Frame b={EB} title="spread of the points: a 2-sd ellipse" xl="feature A" yl="feature B" />
      {e.pts.map((p, i) => <Dot key={i} p={at(EB, p[0], p[1], 0.06)} c={BLU} r={0.06} />)}
      <Line points={ring} color={VIO} lineWidth={2} />
      <Line points={[at(EB, -e.u1[0] * r1 * 2 * g, -e.u1[1] * r1 * 2 * g, 0.07), at(EB, e.u1[0] * r1 * 2 * g, e.u1[1] * r1 * 2 * g, 0.07)]} color={VIO} lineWidth={3} />
      <Line points={[at(EB, -e.u2[0] * r2 * 2 * g, -e.u2[1] * r2 * 2 * g, 0.07), at(EB, e.u2[0] * r2 * 2 * g, e.u2[1] * r2 * 2 * g, 0.07)]} color={ORG} lineWidth={3} />
      <Readout p={[-0.7, 1.9, 0]} lines={[
        [e.label, INK],
        [`covariance [ ${f2(e.cov[0][0])}  ${f2(e.cov[0][1])} ; ${f2(e.cov[1][0])}  ${f2(e.cov[1][1])} ]`, SLATE],
        [`eigenvalues ${f2(e.lam[0])} and ${f2(e.lam[1])} (sum ${f2(e.tr)})`, INK],
        [`purple axis: half-length ${f2(r1)} = √λ₁, ${f1(e.ang)}° tilt`, VIO],
        [`orange axis: half-length ${f2(r2)} = √λ₂, at 90°`, ORG],
      ]} />
      <Label position={[-0.7, 0.15, 0]} size={0.115} color={e.rho < 0.2 ? SLATE : GRN} anchorX="left">
        {e.rho < 0.2 ? 'no correlation: nearly a circle, no preferred axis' : `correlation ${f2(e.rho)}: the ellipse leans, the axes are the eigenvectors`}
      </Label>
      <Label position={[-0.7, -0.15, 0]} size={0.115} color={SLATE} anchorX="left">off-diagonal covariance = how far the ellipse tilts</Label>
    </group>
  );
}
export function EllipseMovie() {
  const [k, setK] = useState<EllKey>('houses');
  return (
    <Movie3D key={k} duration={2.4} once onEnd={nextOnEnd(k, startFirst<typeof k>(['none', 'mid', 'houses', 'strong'], 'houses'), setK)} camera={[0, 0, 10.4]} caption={() => 'Covariance is an ellipse; eigenvectors are its axes'}
      controls={<Pills label="Correlation" opts={['none', 'mid', 'houses', 'strong'] as const} value={k} set={setK} name={(v) => ELL.find((q) => q.key === v)!.label} />}>
      <EllipseScene k={k} />
    </Movie3D>
  );
}

/* ================= 4. SVD of a 2x2 map: rotate, stretch, rotate ================= */
const VB: Box = { x0: -4.9, y0: -1.8, w: 3.8, h: 3.8, xr: [-1.6, 1.6], yr: [-1.6, 1.6] };
const SPOKES = Array.from({ length: 16 }, (_, i) => (i / 16) * 2 * Math.PI);
function SvdCircleScene({ stage }: { stage: number }) {
  const t = useSceneTime(), u = stage === 0 ? 1 : ease(seg(t, 0.4, 2.2));
  const a1 = stage > 1 ? 1 : stage === 1 ? u : 0, a2 = stage > 2 ? 1 : stage === 2 ? u : 0, a3 = stage > 3 ? 1 : stage === 3 ? u : 0;
  const map = (x: number, y: number): P2 => {
    const th1 = SV2.thV * a1, c1 = Math.cos(th1), s1 = Math.sin(th1);
    const px = c1 * x - s1 * y, py = s1 * x + c1 * y;
    const sx = px * lerp(1, SV2.s[0], a2), sy = py * lerp(1, SV2.s[1], a2);
    const th3 = SV2.thU * a3, c3 = Math.cos(th3), s3 = Math.sin(th3);
    return [c3 * sx - s3 * sy, s3 * sx + c3 * sy];
  };
  const circle = Array.from({ length: 97 }, (_, i) => { const a = (i / 96) * 2 * Math.PI, q = map(Math.cos(a), Math.sin(a)); return at(VB, q[0], q[1], 0.05); });
  const ghost = Array.from({ length: 97 }, (_, i) => { const a = (i / 96) * 2 * Math.PI; return at(VB, Math.cos(a), Math.sin(a), 0.03); });
  const [v1, v2] = [map(SV2.VT[0][0], SV2.VT[0][1]), map(SV2.VT[1][0], SV2.VT[1][1])];
  const titles = ['the unit circle', 'step 1: Vᵀ turns the circle', 'step 2: Σ stretches along the axes', 'step 3: U turns the result'];
  const rowsFor: [string, string][][] = [
    [[`start: every direction has length 1`, INK], [`the map A = [[1, 0], [${f2(SV2.rho)}, ${f2(Math.sqrt(1 - SV2.rho ** 2))}]]`, SLATE], [`it will turn the circle into the data ellipse`, SLATE]],
    [[`Vᵀ is a pure rotation by ${f1((SV2.thV * 180) / Math.PI)}°`, VIO], [`a circle stays a circle`, SLATE], [`but the two special directions (v₁ purple, v₂ orange)`, SLATE], [`now lie along the x and y axes`, SLATE]],
    [[`Σ = diag(${f3(SV2.s[0])}, ${f3(SV2.s[1])})`, VIO], [`x is stretched ×${f2(SV2.s[0])}, y squeezed ×${f2(SV2.s[1])}`, SLATE], [`the circle becomes an upright ellipse`, SLATE], [`area ×${f3(SV2.area)} = |det A|`, SLATE]],
    [[`U is a rotation by ${f1((SV2.thU * 180) / Math.PI)}°`, VIO], [`the ellipse tilts into its final place`, SLATE], [`check: σ² = ${f3(SV2.s[0] ** 2)}, ${f3(SV2.s[1] ** 2)} are the covariance eigenvalues`, GRN], [`(1 ± ρ with ρ = ${f3(SV2.rho)}; gap ${SV2.eigGap.toExponential(0)})`, GRN]],
  ];
  return (
    <group>
      <Frame b={VB} title={titles[stage]} />
      <Line points={[at(VB, -1.6, 0, 0.02), at(VB, 1.6, 0, 0.02)]} color="#e2e8f0" lineWidth={1} />
      <Line points={[at(VB, 0, -1.6, 0.02), at(VB, 0, 1.6, 0.02)]} color="#e2e8f0" lineWidth={1} />
      {stage > 0 && <Line points={ghost} color="#cbd5e1" lineWidth={1} dashed dashSize={0.08} gapSize={0.06} />}
      <Line points={circle} color={stage === 0 ? SLATE : VIO} lineWidth={2.4} />
      {SPOKES.map((a, i) => { const q = map(Math.cos(a), Math.sin(a)); return <Dot key={i} p={at(VB, q[0], q[1], 0.07)} c="#94a3b8" r={0.05} />; })}
      <Line points={[at(VB, 0, 0, 0.08), at(VB, v1[0], v1[1], 0.08)]} color={VIO} lineWidth={3} />
      <Line points={[at(VB, 0, 0, 0.08), at(VB, v2[0], v2[1], 0.08)]} color={ORG} lineWidth={3} />
      <Dot p={at(VB, v1[0], v1[1], 0.1)} c={VIO} r={0.09} />
      <Dot p={at(VB, v2[0], v2[1], 0.1)} c={ORG} r={0.09} />
      <Readout p={[-0.7, 1.7, 0]} lines={rowsFor[stage]} />
      <Label position={[-0.7, -1.4, 0]} size={0.115} color={INK} anchorX="left">A = U Σ Vᵀ: turn, stretch, turn</Label>
      <Label position={[-0.7, -1.7, 0]} size={0.1} color={SLATE} anchorX="left">grey dots: 16 directions on the circle, carried along</Label>
    </group>
  );
}
export function SvdCircleMovie() {
  const [s, setS] = useState<0 | 1 | 2 | 3>(0);
  const names = ['unit circle', 'Vᵀ (turn)', 'Σ (stretch)', 'U (turn)'];
  return (
    <Movie3D key={s} duration={2.8} once onEnd={nextOnEnd(s, startFirst<typeof s>([0, 1, 2, 3], 0), setS)} camera={[0, 0, 10.4]} caption={() => 'Any linear map = rotate, stretch along the axes, rotate'}
      controls={<Pills label="Step" opts={[0, 1, 2, 3] as const} value={s} set={setS} name={(v) => names[v]} />}>
      <SvdCircleScene stage={s} />
    </Movie3D>
  );
}

/* ================= 5. scree with 20 features and five rules for k ================= */
const KB: Box = { x0: -4.9, y0: -1.3, w: 5.8, h: 3.0, xr: [0.5, 20.5], yr: [0, 5.2] };
const IB: Box = { x0: 2.0, y0: 0.45, w: 2.9, h: 1.25, xr: [0.5, 20.5], yr: [0, 1] };
const RULES: [RuleKey, string, string][] = [['elbow', 'elbow', 'elbow: farthest below the straight line'], ['k90', '90% variance', 'covers 90% of the variance'], ['k95', '95% variance', 'covers 95% of the variance'], ['kaiser', 'Kaiser', 'every eigenvalue above 1'], ['parallel', 'shuffle test', 'above the shuffled-column level']];
function ScreeKScene({ rule }: { rule: RuleKey }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.5)), k = SK.rules[rule];
  const bw = KB.w / 20;
  return (
    <group>
      <Frame b={KB} title="20 features: eigenvalue of every component" />
      <Label position={[KB.x0 + KB.w / 2, KB.y0 - 0.45, 0]} size={0.1} color={SLATE}>component number</Label>
      {SK.lam.map((l, i) => {
        const x = KB.x0 + (i + 0.5) * bw, h = (l / KB.yr[1]) * KB.h * g;
        return (
          <group key={i}>
            <Rect x0={x - bw * 0.36} y0={KB.y0} x1={x + bw * 0.36} y1={KB.y0 + h} c={i < k ? VIO : '#cbd5e1'} z={0.03} />
            {i % 2 === 0 && <Label position={[x, KB.y0 - 0.2, 0.05]} size={0.09} color={SLATE}>{String(i + 1)}</Label>}
          </group>
        );
      })}
      <Line points={[[KB.x0, at(KB, 0, 1)[1], 0.05], [KB.x0 + KB.w, at(KB, 0, 1)[1], 0.05]]} color={INK} lineWidth={1} dashed dashSize={0.08} gapSize={0.06} />
      <Label position={[KB.x0 + KB.w + 0.05, at(KB, 0, 1)[1], 0.05]} size={0.09} color={INK} anchorX="left">λ = 1</Label>
      <Line points={SK.b95.map((v, i) => at(KB, i + 1, v, 0.06))} color={RED} lineWidth={1.8} />
      <Line points={[[KB.x0 + k * bw, KB.y0, 0.08], [KB.x0 + k * bw, KB.y0 + KB.h, 0.08]]} color={GRN} lineWidth={2.4} />
      <Label position={[KB.x0 + k * bw + 0.08, KB.y0 + KB.h - 0.1, 0.1]} size={0.11} color={GRN} anchorX="left">{`keep ${k}`}</Label>
      <Frame b={IB} title="running total of variance">
        <Label position={[IB.x0 + IB.w / 2, IB.y0 - 0.2, 0]} size={0.09} color={SLATE}>number of components kept</Label>
      </Frame>
      <Line points={SK.cum.map((c, i) => at(IB, i + 1, c * g, 0.05))} color={RED} lineWidth={2} />
      <Dot p={at(IB, k, SK.cum[k - 1], 0.08)} c={GRN} r={0.09} />
      <Readout p={[1.9, -0.25, 0]} lines={[
        [`rule: ${RULES.find((r) => r[0] === rule)![2]}`, INK],
        [`gives k = ${k}, kept ${pc(SK.cum[k - 1])}`, GRN],
        [`20 numbers per row become ${k}`, VIO],
        [`built in: 3 hidden factors (k = 3)`, SLATE],
        [`the rules disagree: ${SK.rules.parallel} to ${SK.rules.k95}`, RED],
      ]} />
      <Label position={[-4.9, -2.05, 0]} size={0.115} color={INK} anchorX="left">
        {`3 big components, then a flat tail of noise: ${f2(SK.lam[0])}, ${f2(SK.lam[1])}, ${f2(SK.lam[2])}, then ${f2(SK.lam[3])} and below`}
      </Label>
      <Label position={[-4.9, -2.4, 0]} size={0.1} color={SLATE} anchorX="left">red line: 95th percentile of eigenvalues from shuffled columns; dashed: λ = 1</Label>
    </group>
  );
}
export function ScreeKMovie() {
  const [r, setR] = useState<RuleKey>('k90');
  return (
    <Movie3D key={r} duration={2.2} once onEnd={nextOnEnd(r, startFirst<typeof r>(RULES.map((q) => q[0]), 'k90'), setR)} camera={[0, 0, 10.4]} caption={() => 'Five rules, five answers for k'}
      controls={<Pills label="Rule" opts={RULES.map((q) => q[0])} value={r} set={setR} name={(v) => RULES.find((q) => q[0] === v)![1]} />}>
      <ScreeKScene rule={r} />
    </Movie3D>
  );
}

/* ================= 6. rebuilding 8x8 images from k components ================= */
const CELL = 0.31;
const shade = (v: number) => { const a = Math.max(0, Math.min(1, v)), c = Math.round(255 - a * 215); return `rgb(${c},${c},${Math.min(255, c + 12)})`; };
const diverge = (v: number, sc: number) => { const a = Math.min(1, Math.abs(v) / sc), c = Math.round(255 - a * 190); return v >= 0 ? `rgb(255,${c},${c})` : `rgb(${c},${c + 10 > 255 ? 255 : c + 10},255)`; };
function PixGrid({ x0, y0, vals, color, cell = CELL, title, size = 0.115 }: { x0: number; y0: number; vals: number[]; color: (v: number) => string; cell?: number; title?: string; size?: number }) {
  const S = IMG.S;
  return (
    <group>
      {vals.map((v, i) => { const cx = x0 + (i % S) * cell, cy = y0 + (S - 1 - Math.floor(i / S)) * cell; return <Rect key={i} x0={cx} y0={cy} x1={cx + cell * 0.94} y1={cy + cell * 0.94} c={color(v)} z={0.02} />; })}
      {title && <Label position={[x0 + (S * cell) / 2, y0 + S * cell + 0.17, 0.03]} size={size} color={INK}>{title}</Label>}
    </group>
  );
}
function ImageReconScene({ ex, ki }: { ex: number; ki: number }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.4));
  const q = IMG.ex[ex], k = IMG.ks[ki], rec = q.rec[ki], av = IMG.avg[ki];
  const mixv = rec.map((v, j) => lerp(IMG.mu[j], v, g));
  return (
    <group>
      <PixGrid x0={-4.8} y0={-0.3} vals={q.img} color={shade} title={`original (${IMG.kinds[q.kind]})`} />
      <PixGrid x0={-1.7} y0={-0.3} vals={mixv} color={shade} title={`rebuilt from k = ${k}`} />
      <PixGrid x0={1.4} y0={-0.3} vals={q.img.map((v, j) => (v - rec[j]) * g)} color={(v) => diverge(v, 0.6)} title="what is missing" />
      <Readout p={[-4.8, -0.55, 0]} lines={[
        [`k = ${k}: ${k === 0 ? 'only the average image' : `${pc(av.kept)} of all variance kept`}; this image's error ${f3(IMG.exMse[ex][ki])}`, INK],
        [`all ${IMG.n} images: mean squared error ${f3(av.mse)}  (k = 0 gives ${f3(IMG.avg[0].mse)})`, VIO],
      ]} />
      <PixGrid x0={-4.8} y0={-2.8} vals={IMG.mu} color={shade} cell={0.16} title="mean" size={0.1} />
      {IMG.vecs.slice(0, 4).map((v, c) => <PixGrid key={c} x0={-3.0 + c * 1.75} y0={-2.8} vals={v} color={(x) => diverge(x, 0.4)} cell={0.16} title={`comp ${c + 1}`} size={0.1} />)}
      <Label position={[-4.8, -3.1, 0.03]} size={0.1} color={SLATE} anchorX="left">{`bottom: mean and first 4 components; 95% needs k = ${IMG.k95}`}</Label>
    </group>
  );
}
export function ImageReconMovie() {
  const [ex, setEx] = useState<0 | 1 | 2 | 3>(0), [ki, setKi] = useState<0 | 1 | 2 | 3 | 4 | 5 | 6>(2);
  return (
    <Movie3D key={`${ex}-${ki}`} duration={2.2} once camera={[0, 0, 10.4]} caption={() => 'Each extra component sharpens the rebuilt picture'}
      controls={<>
        <Pills label="Image" opts={[0, 1, 2, 3] as const} value={ex} set={setEx} name={(v) => IMG.kinds[v]} />
        <Pills label="Components kept" opts={[0, 1, 2, 3, 4, 5, 6] as const} value={ki} set={setKi} name={(v) => `k = ${IMG.ks[v]}`} />
      </>}>
      <ImageReconScene ex={ex} ki={ki} />
    </Movie3D>
  );
}

/* ================= 7. kernel PCA on two rings ================= */
const KA: Box = { x0: -4.9, y0: -0.9, w: 3.1, h: 3.1, xr: [-3, 3], yr: [-3, 3] };
const KE: Box = { x0: -1.5, y0: -0.9, w: 3.1, h: 3.1, xr: [-1.15, 1.15], yr: [-1.15, 1.15] };
const norm1 = (v: number[]) => { const m = Math.max(...v.map(Math.abs)); return v.map((x) => x / m); };
function KernelScene({ mode }: { mode: 'linear' | 0 | 1 | 2 }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.5));
  let a: number[], b: number[], best: number, accs: number[], cut: number, head: string, note: string;
  if (mode === 'linear') {
    a = KP.lin.p1; b = KP.lin.p2; const c1 = KP.lin.cut1, c2 = KP.lin.cut2;
    best = c1.acc >= c2.acc ? 0 : 1; accs = [c1.acc, c2.acc]; cut = best === 0 ? c1.cut : c2.cut;
    head = 'linear PCA'; note = 'turning never pulls the rings apart';
  } else {
    const kk = KP.kern[mode]; a = kk.c[0]; best = [0, 1, 2].reduce((m, i) => (kk.cuts[i].acc > kk.cuts[m].acc ? i : m), 0); b = kk.c[best]; accs = kk.cuts.map((c) => c.acc); cut = kk.cuts[best].cut;
    head = `kernel PCA, γ = ${KP.gammas[mode]}`; note = `component ${best + 1} separates the rings`;
  }
  const na = norm1(a), nb = norm1(b), sc = Math.max(...(mode === 'linear' ? (best === 0 ? a : b) : b).map(Math.abs));
  const strip = mode === 'linear' ? (best === 0 ? a : b) : b;
  const sy = -1.95, sx = (v: number) => -4.5 + ((v / sc + 1) / 2) * 9;
  return (
    <group>
      <Frame b={KA} title="the data: two rings" />
      {KP.pts.map((p, i) => <Dot key={i} p={at(KA, p[0], p[1], 0.06)} c={KP.cls[i] ? ORG : BLU} r={0.06} />)}
      {mode === 'linear' && <Line points={axisLine(KA, [0, 0], KP.lin.u1, 3)} color={VIO} lineWidth={2.4} />}
      <Frame b={KE} title={mode === 'linear' ? 'PC1 against PC2' : `kernel PC1 against PC${best + 1}`} />
      {KP.pts.map((_, i) => <Dot key={i} p={at(KE, na[i] * g, mode === 'linear' ? nb[i] * g : nb[i] * g, 0.06)} c={KP.cls[i] ? ORG : BLU} r={0.06} />)}
      <Line points={[[-4.5, sy, 0.02], [4.5, sy, 0.02]]} color="#94a3b8" lineWidth={1.2} />
      {KP.pts.map((_, i) => <Dot key={i} p={[sx(strip[i]) * g + (1 - g) * 0, sy + (KP.cls[i] ? 0.12 : 0.24), 0.05]} c={KP.cls[i] ? ORG : BLU} r={0.055} />)}
      <Line points={[[sx(cut), sy - 0.15, 0.08], [sx(cut), sy + 0.45, 0.08]]} color={GRN} lineWidth={2.2} />
      <Label position={[-4.5, sy - 0.3, 0]} size={0.1} color={SLATE} anchorX="left">one number per point (the component that separates best); green = best cut</Label>
      <Readout p={[1.85, 2.0, 0]} lines={[
        [head, INK],
        [mode === 'linear' ? `PC1 keeps ${pc(KP.lin.share)} of the spread` : `top 3 share ${KP.kern[mode].share.map((s) => `${(s * 100).toFixed(0)}%`).join(' ')}`, SLATE],
        [mode === 'linear' ? `cut on PC1: ${pc(accs[0])}` : `cut on component 1: ${pc(accs[0])}`, accs[0] > 0.9 ? GRN : RED],
        [mode === 'linear' ? `cut on PC2: ${pc(accs[1])}` : `cut on component 2: ${pc(accs[1])}`, accs[1] > 0.9 ? GRN : RED],
        ...(mode === 'linear' ? [] : [[`cut on component 3: ${pc(accs[2])}`, accs[2] > 0.9 ? GRN : RED] as [string, string]]),
        [note, mode === 'linear' ? RED : GRN],
      ]} />
    </group>
  );
}
export function KernelPcaMovie() {
  const [m, setM] = useState<'linear' | 0 | 1 | 2>('linear');
  return (
    <Movie3D key={String(m)} duration={2.4} once onEnd={nextOnEnd<'linear' | 0 | 1 | 2>(m, ['linear', 0, 1, 2], setM)} camera={[0, 0, 10.4]} caption={() => 'Kernel PCA: PCA on pairwise similarities'}
      controls={<Pills label="Method" opts={['linear', 0, 1, 2] as const} value={m} set={setM} name={(v) => (v === 'linear' ? 'linear PCA' : `kernel γ = ${KP.gammas[v]}`)} />}>
      <KernelScene mode={m} />
    </Movie3D>
  );
}

/* ================= 8. whitening in stages ================= */
const WB: Box = { x0: -4.9, y0: -1.8, w: 3.8, h: 3.8, xr: [-3.2, 3.2], yr: [-3.2, 3.2] };
function WhiteStagesScene({ stage }: { stage: number }) {
  const t = useSceneTime(), u = stage === 0 ? 1 : ease(seg(t, 0.4, 2.2));
  const from = WH2.stages[Math.max(0, stage - 1)], to = WH2.stages[stage], cv = WH2.covs[stage];
  const titles = ['standardised: a tilted, narrow cloud', 'rotated onto PC1 and PC2: uncorrelated', 'divided by √λ: round, spread 1 each'];
  const ring = (rx: number, ry: number) => Array.from({ length: 73 }, (_, i) => { const a = (i / 72) * 2 * Math.PI; return at(WB, Math.cos(a) * rx, Math.sin(a) * ry, 0.04); });
  const l1 = WH2.lam[0], l2 = WH2.lam[1];
  const ell = stage === 0
    ? Array.from({ length: 73 }, (_, i) => { const a = (i / 72) * 2 * Math.PI, c = Math.cos(a) * Math.sqrt(l1), s = Math.sin(a) * Math.sqrt(l2); return at(WB, c * WH2.u1[0] + s * WH2.u2[0], c * WH2.u1[1] + s * WH2.u2[1], 0.04); })
    : stage === 1 ? ring(Math.sqrt(l1), Math.sqrt(l2)) : ring(1, 1);
  return (
    <group>
      <Frame b={WB} title={titles[stage]} />
      <Line points={[at(WB, -3.2, 0, 0.02), at(WB, 3.2, 0, 0.02)]} color="#e2e8f0" lineWidth={1} />
      <Line points={[at(WB, 0, -3.2, 0.02), at(WB, 0, 3.2, 0.02)]} color="#e2e8f0" lineWidth={1} />
      {stage > 0 && <Line points={ring(1, 1)} color="#cbd5e1" lineWidth={1} dashed dashSize={0.08} gapSize={0.06} />}
      <Line points={ell} color={VIO} lineWidth={2.2} />
      {to.map((p, i) => <Dot key={i} p={at(WB, lerp(from[i][0], p[0], u), lerp(from[i][1], p[1], u), 0.06)} c={stage === 2 ? ORG : BLU} r={0.06} />)}
      <Readout p={[-0.7, 1.9, 0]} lines={[
        [`covariance after this step`, INK],
        [`[ ${f3(cv[0][0])}  ${f3(cv[0][1])} ]`, VIO],
        [`[ ${f3(cv[1][0])}  ${f3(cv[1][1])} ]`, VIO],
        [stage === 0 ? `correlation ${f3(cv[0][1])}: the features overlap` : stage === 1 ? `off-diagonal ${Math.abs(cv[0][1]).toExponential(0)}: uncorrelated, spreads ${f2(l1)} and ${f2(l2)}` : `identity matrix: every direction has spread 1`, stage === 0 ? RED : GRN],
      ]} />
      <Label position={[-0.7, 0.45, 0]} size={0.115} color={SLATE} anchorX="left">dashed circle: spread 1 in every direction</Label>
      <Label position={[-0.7, -0.15, 0]} size={0.115} color={INK} anchorX="left">the price, in the full 3-feature data:</Label>
      <Label position={[-0.7, -0.45, 0]} size={0.115} color={INK} anchorX="left">{`PC1 ×${f2(WH2.amp3[0])}, PC2 ×${f2(WH2.amp3[1])}, PC3 ×${f2(WH2.amp3[2])}`}</Label>
      <Label position={[-0.7, -0.75, 0]} size={0.115} color={RED} anchorX="left">{`the faintest direction (spread ${f2(WH2.sd3[2])}) is blown up the most`}</Label>
    </group>
  );
}
export function WhiteStagesMovie() {
  const [s, setS] = useState<0 | 1 | 2>(0);
  const names = ['standardised', 'rotate (PCA)', 'divide by √λ'];
  return (
    <Movie3D key={s} duration={2.8} once onEnd={nextOnEnd(s, startFirst<typeof s>([0, 1, 2], 0), setS)} camera={[0, 0, 10.4]} caption={() => 'Whitening: rotate, then give each axis spread 1'}
      controls={<Pills label="Stage" opts={[0, 1, 2] as const} value={s} set={setS} name={(v) => names[v]} />}>
      <WhiteStagesScene stage={s} />
    </Movie3D>
  );
}
