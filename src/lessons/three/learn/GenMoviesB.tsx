/**
 * Generative models, part B: GAN, normalizing flow, diffusion forward process. Arithmetic on ONE example first.
 */
import { Arrow, Axes, Bar, COL, Dot, Label, Mv, R, Seg, Slab, T, bx, by, card, phiN, seq, sigmoid, sp, useSceneTime, type Bx } from './GenKit';
import { Curve, Poly } from './ProbKit';
import { ABAR, ALPHA, BETA, COLLAPSE, DATA, DIFF, FLOW, GAN, T as TT, X1, abar, densAt, makeRng, n2, n3, sg2, sg3 } from './gmStoryData';

/* ================= 5. GAN ================= */
type GK = 'hand' | 'round' | 'loop' | 'collapse';
const G0 = GAN.first, GH = GAN.hand;
function GanHand() {
  const t = useSceneTime();
  return (
    <group>
      <Label position={[-3.0, 1.38, 0.1]} size={0.12} color="#64748b">one real number, one noise number; weights set by hand (untrained)</Label>
      <Slab x={-4.9} y={0.9 - 0.25} w={1.0} h={0.5} color="#ea580c" label={`real ${sg2(GAN.real)}`} size={0.12} />
      {t >= 0.8 && <><Slab x={-4.9} y={-1.0} w={0.7} h={0.45} color="#64748b" label={`z ${n2(GAN.zn)}`} size={0.12} /><Arrow a={[-4.15, -0.78]} b={[-3.75, -0.78]} /><Slab x={-3.7} y={-1.05} w={0.9} h={0.55} color="#16a34a" label="G" sub="a·z + b" /></>}
      {t >= 2.2 && <><Arrow a={[-2.75, -0.78]} b={[-2.35, -0.78]} /><Label position={[-1.8, -0.78, 0.1]} size={0.13} color={COL.ink}>{`fake ${sg2(G0.fake)}`}</Label></>}
      {t >= 3.0 && <>
        <Arrow a={[-3.85, 0.9]} b={[-1.05, 0.35]} /><Arrow a={[-1.4, -0.7]} b={[-1.05, -0.15]} />
        <Slab x={-1.0} y={-0.2} w={0.8} h={0.6} color="#dc2626" label="D" sub="σ(w·x + c)" />
        <Arrow a={[-0.15, 0.2]} b={[0.1, 0.2]} />
      </>}
      {t >= 4.4 && <Label position={[0.15, 0.3, 0.1]} size={0.11} color={COL.ink} anchorX="left">{`D(real) ${n3(G0.dr)}`}</Label>}
      {t >= 5.0 && <Label position={[0.15, 0.05, 0.1]} size={0.11} color={COL.ink} anchorX="left">{`D(fake) ${n3(G0.df)}`}</Label>}
      {card('one example, both losses', [
        `D(x) = σ(${G0.w}·x ${G0.c < 0 ? '−' : '+'} ${Math.abs(G0.c)})`, `D(real) = σ(${n2(G0.w * GAN.real + G0.c)}) = ${n3(G0.dr)}`, `fake = ${G0.a}·${GAN.zn} ${G0.b < 0 ? '−' : '+'} ${Math.abs(G0.b)} = ${sg2(G0.fake)}`,
        `D(fake) = σ(${sg2(G0.w * G0.fake + G0.c)}) = ${n3(G0.df)}`, `loss_D = −ln ${n3(G0.dr)} − ln(1 − ${n3(G0.df)})`, <>{'= '}{sp(COL.blu, n3(G0.lossD))}</>, `loss_G = −ln D(fake) = `,
        <>{'= '}{sp(COL.red, n3(G0.lossG))}</>,
      ], [1.2, 3.6, 2.4, 4.8, 5.6, 6.2, 6.8, 7.2].sort((a, b) => a - b), 'rose', 0.1)}
    </group>
  );
}
function GanRound() {
  const t = useSceneTime(), b: Bx = { x0: -4.8, y0: -1.3, w: 5.7, h: 2.5, xr: [-2, 3], yr: [0, 1] };
  const dcur = (w: number, c: number) => (x: number) => sigmoid(w * x + c);
  return (
    <group>
      <Axes b={b} title="D(x): probability the input is real" xt={[-2, -1, 0, 1, 2, 3]} yt={[0, 0.5, 1]} grid>
        <Curve b={b} f={dcur(G0.w, G0.c)} color="#94a3b8" width={2.4} />
        {t >= 3.0 && <Curve b={b} f={dcur(GH.w1, GH.c1)} color={COL.blu} width={3} />}
        <Dot p={[bx(b, GAN.real), by(b, 0.03)]} r={0.1} color={COL.org} />
        <Label position={[bx(b, GAN.real), by(b, 0.11), 0.1]} size={0.11} color={COL.org}>real</Label>
        <Dot p={[bx(b, G0.fake), by(b, 0.03)]} r={0.1} color={COL.grn} />
        <Label position={[bx(b, G0.fake), by(b, 0.11), 0.1]} size={0.11} color={COL.grn}>fake</Label>
        {t >= 6.0 && <><Dot p={[bx(b, GH.fake3), by(b, 0.03)]} r={0.1} color="#0f172a" z={0.12} /><Label position={[bx(b, GH.fake3), by(b, 0.3), 0.1]} size={0.11} color="#0f172a">fake after G step</Label></>}
      </Axes>
      {card(`one round, learning rate ${GAN.lr}`, [
        `D step: dw = −(1−D(real))·real + D(fake)·fake`, `dw = ${sg3(GH.dw)}, dc = ${sg3(GH.dc)}`, `w = ${G0.w} − ${GAN.lr}·${sg3(GH.dw)} = ${n3(GH.w1)}`, `now D(fake) = ${n3(GH.df2)}, loss_D = ${n3(GH.lossD2)}`,
        `G step: db = −(1−D(fake))·w = ${sg3(GH.db)}`, `b = ${G0.b} − ${GAN.lr}·${sg3(GH.db)} = ${n3(GH.b1)}`, <>{'fake moves to '}{sp(COL.red, sg3(GH.fake3))}{`, D(fake) ${n3(GH.df3)}`}</>,
      ], [1.0, 1.8, 2.6, 3.4, 4.4, 5.0, 6.0], 'violet', 0.1)}
    </group>
  );
}
function GanLoop() {
  const t = useSceneTime(), b: Bx = { x0: -4.8, y0: -1.3, w: 5.7, h: 2.5, xr: [0, 8], yr: [0, 1.6] };
  const n = Math.floor(T(t, 0.4, 6.5) * 8) + 1, R2 = GAN.rounds;
  const line = (f: (r: typeof G0) => number) => R2.slice(0, Math.min(R2.length, n + 1)).map((r, i) => [i, f(r)] as [number, number]);
  const last = R2[Math.min(R2.length - 1, n)];
  return (
    <group>
      <Axes b={b} title="the same round, repeated 8 times" xl="round" xt={[0, 2, 4, 6, 8]} yt={[0, 0.5, 1, 1.5]} grid>
        <Poly b={b} xy={line((r) => r.lossD)} color={COL.blu} width={3} />
        <Poly b={b} xy={line((r) => r.lossG)} color={COL.red} width={3} />
        <Poly b={b} xy={line((r) => r.df)} color={COL.grn} width={3} />
        <Label position={[bx(b, 7.9), by(b, 0.32), 0.1]} size={0.11} color={COL.blu} anchorX="right">loss_D (blue)</Label>
        <Label position={[bx(b, 7.9), by(b, 0.19), 0.1]} size={0.11} color={COL.red} anchorX="right">loss_G (red)</Label>
        <Label position={[bx(b, 7.9), by(b, 0.06), 0.1]} size={0.11} color={COL.grn} anchorX="right">D(fake) (green)</Label>
      </Axes>
      {card('the training loop', ['repeat:', ' 1. D step on a real and a fake', ' 2. G step to raise D(fake)', `fake after ${Math.min(8, n)} rounds: ${sg3(last.fake)}`, `real value = ${sg2(GAN.real)}; D keeps saying`, `bigger is more real, so G overshoots`], seq(0.8, 0.9, 6), 'amber', 0.1)}
    </group>
  );
}
function GanCollapse() {
  const t = useSceneTime(), sc = 0.2, bins = COLLAPSE.bins;
  const bar = (h: number[], x0: number, color: string, g: number) => h.map((c, i) => <R key={i} x={x0 + i * 0.5} y={-1.2} w={0.42} h={c * sc * g} color={color} opacity={0.9} z={0.05} />);
  const g1 = T(t, 0.4, 2.2), g2 = T(t, 3.0, 5.0);
  return (
    <group>
      <Label position={[-4.9, 1.38, 0.1]} anchorX="left" size={0.12} color={COL.red}>staged illustration: fake values drawn from one cluster on purpose</Label>
      <Label position={[-3.65, 0.95, 0.1]} size={0.12} color={COL.ink}>real data, x1 values in bins</Label>
      {bar(COLLAPSE.hr, -4.9, COL.org, g1)}
      <Label position={[-0.75, 0.95, 0.1]} size={0.12} color={COL.ink}>generator output</Label>
      {bar(COLLAPSE.hf, -2.0, COL.grn, g2)}
      {bins.map((v, i) => <group key={i}><Label position={[-4.9 + i * 0.5, -1.4, 0.1]} size={0.09} color="#64748b">{String(v)}</Label><Label position={[-2.0 + i * 0.5, -1.4, 0.1]} size={0.09} color="#64748b">{String(v)}</Label></group>)}
      {card('mode collapse', [`real: ${COLLAPSE.hr.join(' ')} (both clusters)`, `fake: ${COLLAPSE.hf.join(' ')} (one cluster)`, t >= 5.5 ? 'D sees the fakes look fine…' : ' ', t >= 6.2 ? '…so G has no reason to cover the left' : ' ', 'real GANs: fixes exist, not a proof'], [2.4, 5.0, 5.6, 6.4, 7.2], 'rose', 0.1)}
    </group>
  );
}
export function GanMovie() {
  return <Mv<GK> keys={['hand', 'round', 'loop', 'collapse']} dur={{ hand: 9, round: 9, loop: 9, collapse: 9 }}
    cap={{ hand: '1 · A discriminator and a generator on one real and one fake number: both losses by hand', round: '2 · One round: D learns to separate, then G moves its fake to look more real', loop: '3 · Repeat the round: the two networks take turns; there is no single loss to watch', collapse: '4 · The classic failure: the generator covers only one cluster (staged illustration, not a measured run)' }}
    names={{ hand: '1 two losses', round: '2 one round', loop: '3 the loop', collapse: '4 mode collapse' }} render={(k) => (k === 'hand' ? <GanHand /> : k === 'round' ? <GanRound /> : k === 'loop' ? <GanLoop /> : <GanCollapse />)} />;
}

/* ================= 6. normalizing flow ================= */
type FK = 'hand' | 'bend' | 'stack';
function FlowHand() {
  const t = useSceneTime(), b: Bx = { x0: -4.8, y0: -1.3, w: 5.7, h: 2.5, xr: [-5, 7], yr: [0, 0.45] };
  const A = FLOW.aff;
  return (
    <group>
      <Axes b={b} title="noise z ~ N(0,1) and the data x = 2z + 1" xt={[-4, -2, 0, 2, 4, 6]} yt={[0, 0.2, 0.4]} grid>
        <Curve b={b} f={phiN} color="#94a3b8" width={2.6} />
        {t >= 4.0 && <Curve b={b} f={(x) => phiN((x - 1) / 2) / 2} color={COL.blu} width={3} />}
        {t >= 1.0 && <><Dot p={[bx(b, FLOW.zq), by(b, FLOW.pz)]} r={0.09} color={COL.grn} /><Label position={[bx(b, FLOW.zq) - 0.1, by(b, FLOW.pz) + 0.14, 0.1]} size={0.11} color={COL.grn}>{`z = ${n2(FLOW.zq)}`}</Label></>}
        {t >= 4.0 && <><Dot p={[bx(b, FLOW.xq), by(b, FLOW.px)]} r={0.09} color={COL.red} /><Label position={[bx(b, FLOW.xq) + 0.1, by(b, FLOW.px) + 0.14, 0.1]} size={0.11} color={COL.red}>{`x = ${n2(FLOW.xq)}`}</Label></>}
      </Axes>
      {card('density of x from density of z', [
        `x = ${A.a}z + ${A.b}, so z = (x − ${A.b}) ÷ ${A.a}`, `x = ${n2(FLOW.xq)}:  z = ${n2(FLOW.zq)}`, `p_Z(${n2(FLOW.zq)}) = ${n3(FLOW.pz)}`, `stretch: dz/dx = 1 ÷ ${A.a} = ${n2(1 / A.a)}`,
        <>{`p_X = ${n3(FLOW.pz)} × ${n2(1 / A.a)} = `}{sp(COL.red, n3(FLOW.px))}</>, `check, Gaussian mean 1, sd 2: ${n3(FLOW.direct)}`,
      ], [1.0, 1.6, 2.4, 3.2, 4.2, 5.4], 'amber', 0.1)}
    </group>
  );
}
function FlowBend() {
  const t = useSceneTime(), b: Bx = { x0: -4.8, y0: -1.55, w: 5.7, h: 1.3, xr: [-3, 3], yr: [0, 0.6] };
  const zs = Array.from({ length: 13 }, (_, i) => -3 + i * 0.5), g = T(t, 0.5, 3.0);
  const yz = 1.1, yx = 0.3;
  return (
    <group>
      <Label position={[-4.9, yz + 0.2, 0.1]} size={0.11} color="#64748b" anchorX="left">z (noise), evenly spaced</Label>
      <Label position={[-4.9, yx - 0.14, 0.1]} size={0.11} color="#64748b" anchorX="left">x = g(z), bunched where g is flat; g is made up, not fitted</Label>
      <Seg a={[bx(b, -3), yz]} b={[bx(b, 3), yz]} color="#94a3b8" width={1.5} />
      <Seg a={[bx(b, -3), yx]} b={[bx(b, 3), yx]} color="#94a3b8" width={1.5} />
      {zs.map((z) => {
        const x = FLOW.G(z) * 1.0, cx = bx(b, Math.max(-3, Math.min(3, x)));
        return <group key={z}><Seg a={[bx(b, z), yz]} b={[bx(b, z) + (cx - bx(b, z)) * g, yz + (yx - yz) * g]} color="#0d9488" width={1.2} /><Dot p={[bx(b, z), yz]} r={0.04} color="#0d9488" /></group>;
      })}
      <Axes b={b} title="p_X(x) = p_Z(z) ÷ g′(z), exact for g(z) = 0.4z + 0.6√π·erf(z)" xt={[-2, -1, 0, 1, 2]} yt={[]} grid>
        {t >= 4.0 && <Curve b={b} f={FLOW.dens} color={COL.blu} width={3} />}
        {t >= 6.0 && <><Dot p={[bx(b, FLOW.xn), by(b, FLOW.pxn)]} r={0.09} color={COL.red} /></>}
      </Axes>
      {card(`one point, x = ${n2(FLOW.xn)}`, [`find z with g(z) = ${n2(FLOW.xn)}:  z = ${n3(FLOW.zn)}`, `p_Z = ${n3(FLOW.pzn)}`, `g′(z) = 0.4 + 1.2·e^(−z²) = ${n3(FLOW.jac)}`, <>{`p_X = ${n3(FLOW.pzn)} ÷ ${n3(FLOW.jac)} = `}{sp(COL.red, n3(FLOW.pxn))}</>, `area under the curve = ${n3(FLOW.area)}`], [1.0, 1.8, 2.6, 3.6, 6.4], 'teal', -0.35)}
    </group>
  );
}
function FlowStack() {
  const t = useSceneTime(), F = FLOW;
  const row = (y: number, name: string, v: string, color: string, at: number) => (t >= at ? <group key={name}><Slab x={-4.2} y={y - 0.25} w={1.5} h={0.5} color={color} label={name} size={0.12} /><Label position={[-2.5, y, 0.1]} size={0.13} color={COL.ink} anchorX="left">{v}</Label></group> : null);
  return (
    <group>
      <Label position={[-3.0, 1.38, 0.1]} size={0.12} color="#334155">two layers in a row: z → u → x</Label>
      {row(0.85, 'noise z', `z = ${n2(F.z0)}`, '#64748b', 0.6)}
      {t >= 1.6 && <Arrow a={[-3.45, 0.55]} b={[-3.45, 0.2]} />}
      {row(-0.1, 'layer 1', `u = 2z + 1 = ${n2(F.u)}`, '#2563eb', 1.8)}
      {t >= 3.0 && <Arrow a={[-3.45, -0.4]} b={[-3.45, -0.75]} />}
      {row(-1.05, 'layer 2', `x = g(u) = ${n3(F.x2)}`, '#d97706', 3.2)}
      {card('densities multiply back', [`p_Z(${n2(F.z0)}) = ${n3(phiN(F.z0))}`, `layer 1 stretch: ÷ 2`, `layer 2 stretch: g′(${n2(F.u)}) = ${n3(F.gp)}`, <>{`p_X = ${n3(phiN(F.z0))} ÷ (2 × ${n3(F.gp)}) = `}{sp(COL.red, n3(F.px2))}</>, 'in logs the stretches add: easy to train', 'every layer must be invertible'], [0.8, 2.0, 3.4, 4.6, 5.6, 6.4], 'violet', 0.1)}
    </group>
  );
}
export function FlowMovie() {
  return <Mv<FK> keys={['hand', 'bend', 'stack']} dur={{ hand: 9, bend: 9, stack: 9 }}
    cap={{ hand: '1 · Stretch the noise bell by a straight map: the density at a point is the old density divided by the stretch', bend: '2 · A bending map piles probability where it squeezes and thins it where it stretches', stack: '3 · Stack invertible layers: the stretches multiply, so the exact density stays computable' }}
    names={{ hand: '1 change of variables', bend: '2 a bending map', stack: '3 stacked layers' }} render={(k) => (k === 'hand' ? <FlowHand /> : k === 'bend' ? <FlowBend /> : <FlowStack />)} />;
}

/* ================= 7. diffusion, forward ================= */
type DK = 'hand' | 'paths' | 'dist';
const D = DIFF;
function DiffHand() {
  const t = useSceneTime(), b: Bx = { x0: -4.8, y0: -1.3, w: 5.7, h: 2.5, xr: [0, TT], yr: [0, 1.1] };
  const idx = Array.from({ length: TT + 1 }, (_, i) => i);
  return (
    <group>
      <Axes b={b} title="how much data and how much noise at step t" xl="step t" xt={[0, 2, 4, 6, 8, 10]} yt={[0, 0.5, 1]} grid>
        <Poly b={b} xy={idx.map((i) => [i, Math.sqrt(abar(i))] as [number, number])} color={COL.org} width={3} />
        <Poly b={b} xy={idx.map((i) => [i, Math.sqrt(1 - abar(i))] as [number, number])} color={COL.blu} width={3} />
        <Label position={[bx(b, 9.8), by(b, 0.14), 0.1]} size={0.11} color={COL.org} anchorX="right">√ᾱ (data share)</Label>
        <Label position={[bx(b, 9.8), by(b, 1.02), 0.1]} size={0.11} color={COL.blu} anchorX="right">√(1−ᾱ) (noise share)</Label>
        {t >= 4.0 && <><Seg a={[bx(b, D.t), b.y0]} b={[bx(b, D.t), by(b, 1.05)]} color={COL.red} width={1.6} dashed /><Dot p={[bx(b, D.t), by(b, D.sa)]} r={0.08} color={COL.org} /><Dot p={[bx(b, D.t), by(b, D.sn)]} r={0.08} color={COL.blu} /></>}
      </Axes>
      {card(`noise one value to step ${D.t}`, [
        `ᾱ_${D.t} = ${ALPHA.slice(0, D.t).map(n2).join(' × ')}`, `= ${n3(D.ab)}`, `√ᾱ = ${n3(D.sa)}   √(1−ᾱ) = ${n3(D.sn)}`, `x0 = ${sg2(D.x0)}, draw ε = ${sg2(D.eps)}`,
        <>{`x_${D.t} = ${n3(D.sa)}·${sg2(D.x0)} + ${n3(D.sn)}·${sg2(D.eps)} = `}{sp(COL.red, sg3(D.xt))}</>,
      ], [1.0, 1.8, 2.6, 3.6, 4.6], 'amber', 0.1)}
    </group>
  );
}
const PATHS = (() => { const r = makeRng(53); return X1.map((x0) => { const e = r.g(); return Array.from({ length: TT + 1 }, (_, k) => Math.sqrt(abar(k)) * x0 + Math.sqrt(1 - abar(k)) * e); }); })();
function DiffPaths() {
  const t = useSceneTime(), b: Bx = { x0: -4.8, y0: -1.3, w: 5.7, h: 2.5, xr: [0, TT], yr: [-3.5, 3.5] };
  const to = TT * T(t, 0.4, 6.0);
  return (
    <group>
      <Axes b={b} title="12 training values, each jumped to step t in one move" xl="step t" xt={[0, 2, 4, 6, 8, 10]} yt={[-2, 0, 2]} grid>
        {PATHS.map((p, i) => <Poly key={i} b={b} xy={p.map((v, k) => [k, v] as [number, number]).filter(([k]) => k <= to + 1e-6)} color={DATA[i].x < 0 ? COL.blu : COL.org} width={1.6} />)}
      </Axes>
      {card('one jump = t small steps', [`4 small steps multiply the data share:`, `√0.95·√0.90·√0.85·√0.80 = ${n3(D.prodSqrt)}`, `one jump: √ᾱ_4 = √${n3(D.ab)} = ${n3(D.sa)}`, 'the same number, so training can', 'jump to any t without simulating', 'paths drawn: independent ε per value'], seq(1.4, 0.9, 6), 'teal', 0.1)}
    </group>
  );
}
function DiffDist() {
  const t = useSceneTime(), b: Bx = { x0: -4.8, y0: -1.3, w: 5.7, h: 2.5, xr: [-4, 4], yr: [0, 0.5] };
  const ts = [2, 4, 6, 8, 10], cols = ['#d97706', '#16a34a', '#0d9488', '#2563eb', '#7c3aed'];
  return (
    <group>
      <Axes b={b} title="exact density of x_t (mixture of 12 bells)" xt={[-3, -2, -1, 0, 1, 2, 3]} yt={[]} grid>
        <Curve b={b} f={phiN} color="#cbd5e1" width={2} />
        {ts.map((tt, i) => (t >= 0.5 + i * 1.3 ? <Curve key={tt} b={b} f={(x) => densAt(tt, x)} color={cols[i]} width={2.8} n={200} /> : null))}
        {ts.map((tt, i) => <Label key={tt} position={[bx(b, -3.9), by(b, 0.47 - i * 0.055), 0.1]} size={0.1} color={cols[i]} anchorX="left">{`t = ${tt}, √ᾱ = ${n2(Math.sqrt(abar(tt)))}`}</Label>)}
      </Axes>
      {card('two clusters melt to one bell', ts.map((tt) => `t = ${String(tt).padStart(2)}: data share ${n2(Math.sqrt(abar(tt)))}, noise ${n2(Math.sqrt(1 - abar(tt)))}`).concat([`grey: N(0,1), the end point`, `ᾱ_${TT} = ${n3(ABAR[TT - 1])}: nearly all noise`]), seq(1.6, 1.0, 6), 'violet', 0.1)}
    </group>
  );
}
export function DiffFwdMovie() {
  return <Mv<DK> keys={['hand', 'paths', 'dist']} dur={{ hand: 9, paths: 9, dist: 9 }}
    cap={{ hand: '1 · Noise one value in one jump with the closed form: a data share and a noise share that sum their squares to 1', paths: '2 · The same jump for all twelve values: each drifts toward its own random noise as t grows', dist: '3 · Seen as densities: two clusters melt into one broad bell, exactly (curves for t = 2 to 10)' }}
    names={{ hand: '1 one jump', paths: '2 twelve values', dist: '3 the densities' }} render={(k) => (k === 'hand' ? <DiffHand /> : k === 'paths' ? <DiffPaths /> : <DiffDist />)} />;
}
void Bar; void BETA;
