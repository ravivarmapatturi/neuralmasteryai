/**
 * Autoencoder movies, part 3: the variational autoencoder. Reparameterisation by hand, the KL term, interpolation and
 * sampling, and the beta knob. One encoded image (a bar down) is worked through with every number shown.
 */
import { Arrow, Axes, C, CARD, Curve, Dot, FNT, Grid, KIND_COLORS, KindDot, Label, Movie, Poly, R, Seg, StepCard, T, bx, by, circle, lerp, mapBox, sp, useSceneTime, type Bx } from './AeKit';
import {
  AE_GEN, ALPHAS, BETAS, EPS_HAND, SAMPLE_DIST, HAND_IMG, INTERP_A, INTERP_B, INTERP_HAND, KIND, N, SAMPLE_Z, TRAIN, V1, VAE, VAE_HAND, f2, f3, f4, sg, vaeLoss,
} from './aeStoryData';

const kk = (k: number) => KIND_COLORS[k];
const ttl = (x: number, y: number, s: string, c = '#334155') => <Label position={[x, y, 0.1]} size={0.13} color={c}>{s}</Label>;
const H = VAE_HAND;
const gx = (z: number, m: number, s: number) => Math.exp(-0.5 * ((z - m) / s) ** 2) / (s * Math.sqrt(2 * Math.PI));

/* ================= 9. reparameterisation, by hand ================= */
type RpK = 'hand' | 'why' | 'cloud';
const ZB = (x0: number, y0: number, w: number, h: number): Bx => ({ x0, y0, w, h, xr: [0.55, 2.35], yr: [-0.15, 1.45] });
function RpScene({ k }: { k: RpK }) {
  const t = useSceneTime();
  if (k === 'hand') {
    const B = ZB(-3.3, -1.4, 3.0, 2.8), s = [0.4, 1.4, 2.8, 4.2, 5.4, 6.6], on = (i: number) => t >= s[i];
    const P = (z: number[]): [number, number] => [bx(B, z[0]), by(B, z[1])];
    const ell = circle(0, 0, 1, 1, 48).map(([a, b]) => [H.mu[0] + a * H.sd[0], H.mu[1] + b * H.sd[1]] as [number, number]);
    return (
      <group>
        {ttl(-4.15, 1.75, 'input image')}
        <Grid x={-4.9} y={0.1} cell={0.3} v={TRAIN[HAND_IMG]} frame={kk(KIND[HAND_IMG])} show={on(0) ? 1 : 0} />
        <Axes b={B} title="the 2-D latent space (zoomed)" xl="z1" yl="z2" xt={[1, 1.5, 2]} yt={[0, 0.5, 1]}>
          {on(1) && <Dot p={P(H.mu)} r={0.09} color={C.blu} z={0.12} />}
          {on(1) && <Label position={[P(H.mu)[0] - 0.14, P(H.mu)[1] + 0.2, 0.2]} size={0.12} color={C.blu} anchorX="right">μ</Label>}
          {on(2) && <Poly b={B} xy={ell} color={C.blu} width={2.2} />}
          {on(2) && <Label position={[P(H.mu)[0] + 0.55, P(H.mu)[1] - 0.45, 0.2]} size={0.11} color={C.blu} anchorX="left">±σ ellipse</Label>}
          {on(3) && <Seg a={P(H.mu)} b={[lerp(P(H.mu)[0], P(H.z)[0], T(t, s[3], s[3] + 1.0)), lerp(P(H.mu)[1], P(H.z)[1], T(t, s[3], s[3] + 1.0))]} color={C.org} width={2.4} z={0.1} />}
          {on(4) && <Dot p={P(H.z)} r={0.1} color={C.org} z={0.14} />}
          {on(4) && <Label position={[P(H.z)[0] + 0.15, P(H.z)[1] + 0.12, 0.2]} size={0.12} color={C.org} anchorX="left">z</Label>}
        </Axes>
        {on(5) && <Arrow a={[-0.2, 0.2]} b={[0.15, 0.2]} color={C.slate} />}
        {ttl(0.7, 1.0, 'decoder(z)')}
        <Grid x={0.2} y={-0.3} cell={0.2} v={H.out} frame="#16a34a" show={on(5) ? 1 : 0} />
        <StepCard position={CARD} tone="violet" title="one sample, step by step" times={[0.4, 1.4, 2.8, 3.6, 4.4, 5.4, 6.6]} rows={[
          <>{'encoder says μ = ('}{sp(C.blu, `${f3(H.mu[0])}, ${f3(H.mu[1])}`)}{')'}</>,
          <>{'and log σ² = ('}{f2(H.lv[0])}{', '}{f2(H.lv[1])}{')'}</>, <>{'σ = e^(log σ² / 2) = ('}{sp(C.blu, `${f3(H.sd[0])}, ${f3(H.sd[1])}`)}{')'}</>,
          <>{'roll dice: ε = ('}{EPS_HAND.map((e) => sg(e)).join(', ')}{')'}</>,
          <>{`z₁ = ${f3(H.mu[0])} + ${f3(H.sd[0])}·${f2(H.eps[0])} = `}{sp(C.org, f3(H.z[0]))}</>, <>{`z₂ = ${f3(H.mu[1])} + ${f3(H.sd[1])}·(${sg(H.eps[1])}) = `}{sp(C.org, f3(H.z[1]))}</>,
          'decoder turns z into pixels']} />
      </group>
    );
  }
  if (k === 'why') {
    const s = [0.4, 1.4, 2.6, 3.8, 5.0], on = (i: number) => t >= s[i];
    const box = (x: number, y: number, w: number, nm: string, col: string) => (
      <group>
        <R x={x} y={y} w={w} h={0.42} color={col} z={0.05} />
        <Label position={[x + w / 2, y + 0.21, 0.1]} size={0.12} color={FNT}>{nm}</Label>
      </group>
    );
    const X = [[-4.9, 0.6], [-4.2, 0.6], [-3.4, 1.3], [-1.8, 0.5], [-1.1, 1.0], [0.0, 0.6]] as const;
    const arrows = (y: number) => [[X[0][0] + 0.6, X[2][0]], [X[1][0] + 0.6, X[2][0]], [X[2][0] + 1.3, X[3][0]], [X[3][0] + 0.5, X[4][0]], [X[4][0] + 1.0, X[5][0]]].map(([a, b], i) => <Arrow key={i} a={[a + 0.02, y]} b={[b - 0.02, y]} color="#64748b" width={1.8} />);
    return (
      <group>
        {ttl(-2.4, 1.9, 'A: draw z at random from N(μ, σ²)', C.red)}
        {box(X[0][0], 0.9, X[0][1], 'μ', '#dbeafe')}{box(X[1][0], 0.9, X[1][1], 'σ', '#dbeafe')}{box(X[2][0], 0.9, X[2][1], 'random draw', '#fecaca')}{box(X[3][0], 0.9, X[3][1], 'z', '#fde68a')}{box(X[4][0], 0.9, X[4][1], 'decoder', '#e2e8f0')}{box(X[5][0], 0.9, X[5][1], 'loss', '#fecaca')}
        {on(0) && arrows(1.11)}
        {on(1) && <Label position={[-2.6, 0.6, 0.2]} size={0.12} color={C.red}>{'gradient stops at the random draw ✕'}</Label>}
        {on(1) && <Seg a={[-1.9, 0.82]} b={[-3.3, 0.82]} color={C.red} dashed width={2} z={0.09} />}
        {ttl(-2.4, -0.15, 'B: z = μ + σ · ε, with ε drawn first', C.grn)}
        {box(X[0][0], -1.2, X[0][1], 'μ', '#dbeafe')}{box(X[1][0], -1.2, X[1][1], 'σ', '#dbeafe')}{box(-3.4, -1.9, 0.9, 'ε (dice)', '#e5e7eb')}
        {box(X[2][0], -1.2, X[2][1], 'μ + σ · ε', '#bbf7d0')}{box(X[3][0], -1.2, X[3][1], 'z', '#fde68a')}{box(X[4][0], -1.2, X[4][1], 'decoder', '#e2e8f0')}{box(X[5][0], -1.2, X[5][1], 'loss', '#fecaca')}
        {on(2) && arrows(-0.99)}
        {on(2) && <Arrow a={[-2.95, -1.5]} b={[-2.95, -1.22]} color="#94a3b8" width={1.6} />}
        {on(3) && <Seg a={[0.3, -0.68]} b={[-4.6, -0.68]} color={C.grn} dashed width={2.4} z={0.09} />}
        {on(3) && <Label position={[-2.2, -0.5, 0.2]} size={0.12} color={C.grn}>gradient flows back to μ and σ ✓</Label>}
        <StepCard position={CARD} tone="violet" title="why write it this way" times={[0.6, 1.6, 2.8, 4.0, 5.2]} rows={[
          'training needs d(loss)/d(μ, σ)', 'a random draw has no slope: stuck', <>{'z = μ + σ·ε is plain arithmetic'}</>,
          <>{'∂z/∂μ = 1,  ∂z/∂σ = ε = '}{sp(C.grn, f2(H.eps[0]))}</>, 'ε is an input, it needs no gradient']} />
      </group>
    );
  }
  const B = ZB(-4.9, -1.5, 3.5, 3.1), cl = V1.cloud, pts = [{ z: H.zRun, img: H.out }, ...cl.map((c) => ({ z: c.z, img: c.img }))];
  const n = Math.floor(T(t, 0.4, 5.0) * pts.length + 0.99);
  const ell = circle(0, 0, 1, 1, 48).map(([a, b]) => [H.mu[0] + a * H.sd[0], H.mu[1] + b * H.sd[1]] as [number, number]);
  const wide: Bx = { ...B, xr: [0.0, 2.9], yr: [-0.9, 1.7] };
  return (
    <group>
      <Axes b={wide} title="seven dice rolls for the same image" xl="z1" yl="z2" xt={[0.5, 1, 1.5, 2, 2.5]} yt={[-0.5, 0, 0.5, 1, 1.5]}>
        <Poly b={wide} xy={ell} color={C.blu} width={2} />
        <Dot p={[bx(wide, H.mu[0]), by(wide, H.mu[1])]} r={0.08} color={C.blu} z={0.12} />
        {pts.map((p, i) => i < n && (
          <group key={i}>
            <Dot p={[bx(wide, p.z[0]), by(wide, p.z[1])]} r={0.075} color={C.org} z={0.14} />
            <Label position={[bx(wide, p.z[0]) + 0.13, by(wide, p.z[1]) + 0.13, 0.2]} size={0.11} color={FNT}>{String(i + 1)}</Label>
          </group>
        ))}
      </Axes>
      {pts.map((p, i) => (
        <group key={i}>
          <Grid x={-1.0 + (i % 3) * 0.75} y={0.95 - Math.floor(i / 3) * 1.0} cell={0.1} v={p.img} frame={i < n ? kk(KIND[HAND_IMG]) : '#e2e8f0'} show={i < n ? 1 : 0} />
          {i < n && <Label position={[-1.0 + (i % 3) * 0.75 + 0.25, 0.95 - Math.floor(i / 3) * 1.0 - 0.14, 0.1]} size={0.11} color={FNT}>{String(i + 1)}</Label>}
        </group>
      ))}
      <StepCard position={CARD} tone="violet" title="the code is a cloud" times={[0.6, 2.0, 3.6, 5.4]} rows={[
        'same image, seven different ε', <>{'z lands anywhere inside the ±σ ellipse'}</>, 'every z decodes to a bar down, a little different', 'the encoder describes a region, not a point']} />
    </group>
  );
}
export function ReparamMovie() {
  return (
    <Movie<RpK> order={['hand', 'why', 'cloud']} dur={{ hand: 8.4, why: 7, cloud: 7 }}
      cap={{ hand: '1 · Encode, roll the dice, build z, decode', why: '2 · Why z is written as μ + σ·ε', cloud: '3 · Many dice rolls, many nearby codes' }}
      names={{ hand: '1 by hand', why: '2 the trick', cloud: '3 the cloud' }} render={(k) => <RpScene k={k} />} />
  );
}

/* ================= 10. the KL term ================= */
type KlK = 'hand' | 'pull' | 'terms';
function KlScene({ k }: { k: KlK }) {
  const t = useSceneTime();
  if (k === 'hand') {
    const s = [0.4, 2.4, 4.4, 6.2], on = (i: number) => t >= s[i];
    const plots = [0, 1].map((d) => ({ d, B: { x0: -4.9, y0: d === 0 ? 0.4 : -1.6, w: 6.0, h: 1.2, xr: [-1.5, 3.2], yr: [0, d === 0 ? 1.25 : 2.7] } as Bx }));
    return (
      <group>
        {plots.map(({ d, B }) => (
          <Axes key={d} b={B} title={`dimension ${d + 1}: the encoder N(${f2(H.mu[d])}, ${f2(H.sd[d])}²) vs the target N(0, 1)`} xt={[-1, 0, 1, 2, 3]} yt={[]}>
            {on(d === 0 ? 0 : 1) && <Curve b={B} f={(x) => gx(x, 0, 1)} color="#64748b" width={2.4} />}
            {on(d === 0 ? 0 : 1) && <Curve b={B} f={(x) => gx(x, H.mu[d], H.sd[d])} color={C.org} width={2.8} />}
            {on(d === 0 ? 0 : 1) && <Seg a={[bx(B, H.mu[d]), B.y0]} b={[bx(B, H.mu[d]), B.y0 + B.h * 0.9]} color={C.org} dashed width={1.4} z={0.06} />}
          </Axes>
        ))}
        <StepCard position={CARD} tone="violet" title="KL per dimension" times={[0.4, 1.0, 2.4, 4.4, 6.2]} rows={[
          'KL = ½ (σ² + μ² − 1 − ln σ²)',
          <>{'dim 1: ½('}{f3(H.sd[0] ** 2)}{' + '}{f3(H.mu[0] ** 2)}{' − 1 + '}{f3(-H.lv[0])}{') = '}{sp(C.org, f3(H.kl[0]))}</>,
          <>{'dim 2: ½('}{f3(H.sd[1] ** 2)}{' + '}{f3(H.mu[1] ** 2)}{' − 1 + '}{f3(-H.lv[1])}{') = '}{sp(C.org, f3(H.kl[1]))}</>,
          <>{'KL of this image = '}{sp(C.red, f3(H.klSum))}</>, 'zero only if it is exactly N(0, 1)']} />
      </group>
    );
  }
  if (k === 'pull') {
    const B = mapBox(-4.9, -1.6, 3.3, 3.3, [-4.5, -4.5], [3.0, 3.0]);
    const u = T(t, 0.6, 7.0) * (VAE.length - 1), a = Math.min(VAE.length - 2, Math.floor(u)), f = u - a, e = f * f * (3 - 2 * f), cur = Math.round(u);
    const mu = (i: number) => [lerp(VAE[a].mu[i][0], VAE[a + 1].mu[i][0], e), lerp(VAE[a].mu[i][1], VAE[a + 1].mu[i][1], e)];
    const sd = (i: number) => [0, 1].map((q) => Math.exp(0.5 * lerp(VAE[a].lv[i][q], VAE[a + 1].lv[i][q], e)));
    const v = VAE[cur], L = vaeLoss(v);
    return (
      <group>
        <Axes b={B} title="the latent map of the 40 images" xl="z1" yl="z2" xt={[-4, -2, 0, 2]} yt={[-4, -2, 0, 2]}>
          <Poly b={B} xy={circle(0, 0, 1, 1)} color="#64748b" width={2.2} />
          <Poly b={B} xy={circle(0, 0, 2, 2)} color="#cbd5e1" width={1.4} />
          {Array.from({ length: N }, (_, i) => i % 4 === 0 && <Poly key={`e${i}`} b={B} xy={circle(mu(i)[0], mu(i)[1], sd(i)[0], sd(i)[1], 24)} color={kk(KIND[i])} width={1.4} />)}
          {Array.from({ length: N }, (_, i) => <KindDot key={i} k={KIND[i]} p={[bx(B, mu(i)[0]), by(B, mu(i)[1])]} r={0.055} />)}
        </Axes>
        <Label position={[-1.2, 1.5, 0.1]} size={0.12} color="#475569" anchorX="left">grey ring = N(0, 1)</Label>
        {[0, 8, 16, 24].map((im, j) => (
          <group key={im}>
            <Grid x={-1.2 + (j % 2) * 1.2} y={0.3 - Math.floor(j / 2) * 1.3} cell={0.18} v={v.recon[im]} frame={kk(KIND[im])} />
          </group>
        ))}
        <Label position={[-0.2, -1.5, 0.1]} size={0.11} color={C.slate}>rebuilt with the current β</Label>
        <StepCard position={CARD} tone="violet" title={`beta = ${v.beta}`} times={[0.4, 0.4, 0.4, 2.0, 5.0]} rows={[
          <>{'weight on KL: β = '}{sp(C.vio, String(v.beta))}</>, <>{'KL (average): '}{sp(C.org, f2(v.kl))}</>, <>{'rebuild error ×10: '}{sp(C.red, f2(L.rec))}</>,
          'β = 0: groups fly apart, far from the ring', 'bigger β: pulled into the ring, pictures blur']} />
      </group>
    );
  }
  const L = BETAS.map((b) => vaeLoss(VAE[BETAS.indexOf(b)]));
  const u = T(t, 0.5, 3.0), B: Bx = { x0: -4.9, y0: -1.4, w: 6.0, h: 3.0, xr: [0, 4], yr: [0, 8] };
  return (
    <group>
      <Axes b={B} title="the two terms of the loss" xl="" xt={[]} yt={[0, 2, 4, 6, 8]}>
        {BETAS.map((b, i) => {
          const x = bx(B, i) + 0.2, w = B.w / 4 - 0.4, rec = Math.min(8, L[i].rec), kl = Math.min(8 - rec, b * L[i].kl);
          return (
            <group key={b}>
              <R x={x} y={B.y0} w={w} h={(rec / 8) * B.h * u} color={C.red} z={0.05} />
              <R x={x} y={B.y0 + (rec / 8) * B.h * u} w={w} h={(kl / 8) * B.h * u} color={C.blu} z={0.05} />
              <Label position={[x + w / 2, B.y0 - 0.17, 0.1]} size={0.12} color={FNT}>{`β = ${b}`}</Label>
            </group>
          );
        })}
      </Axes>
      <Label position={[-4.7, 1.25, 0.1]} size={0.12} color={C.red} anchorX="left">red: rebuild error ×10</Label>
      <Label position={[-4.7, 0.95, 0.1]} size={0.12} color={C.blu} anchorX="left">blue: β · KL</Label>
      <StepCard position={CARD} tone="violet" title="rebuild plus beta times KL" times={[0.6, 2.0, 3.2, 4.4]} rows={[
        'two forces pull on the code', 'rebuild: keep each image distinguishable', 'KL: keep the cloud near N(0, 1)',
        <>{'β = 1: '}{f2(L[2].rec)}{' + '}{f2(L[2].kl)}{' = '}{sp(C.red, f2(L[2].total))}</>]} />
    </group>
  );
}
export function KlMovie() {
  return (
    <Movie<KlK> order={['hand', 'pull', 'terms']} dur={{ hand: 8, pull: 8, terms: 6.4 }}
      cap={{ hand: '1 · The KL term for one image, dimension by dimension', pull: '2 · The KL term pulls the whole map toward N(0, 1)', terms: '3 · Two terms, one loss' }}
      names={{ hand: '1 by hand', pull: '2 the pull', terms: '3 two terms' }} render={(k) => <KlScene k={k} />} />
  );
}

/* ================= 11. interpolation and sampling ================= */
type InK = 'hand' | 'strip' | 'sample';
function InScene({ k }: { k: InK }) {
  const t = useSceneTime();
  const A = INTERP_HAND.za, Bz = INTERP_HAND.zb, Z = INTERP_HAND.z;
  if (k === 'hand') {
    const cx = (A[0] + Bz[0]) / 2, cy = (A[1] + Bz[1]) / 2;
    const B: Bx = { x0: -4.9, y0: -1.5, w: 2.8, h: 3.0, xr: [cx - 1.15, cx + 1.15], yr: [cy - 1.4, cy + 1.4] };
    const s = [0.4, 1.4, 2.6, 4.0, 5.4], on = (i: number) => t >= s[i];
    const u = T(t, s[3], s[3] + 1.2), P = (z: number[]): [number, number] => [bx(B, z[0]), by(B, z[1])];
    return (
      <group>
        <Axes b={B} title="straight line in the map" xl="z1" yl="z2" xt={[]} yt={[]}>
          {on(0) && <Dot p={P(A)} r={0.1} color={kk(KIND[INTERP_A])} z={0.12} />}
          {on(0) && <Label position={[P(A)[0] + 0.15, P(A)[1] - 0.2, 0.2]} size={0.13} color={FNT}>A</Label>}
          {on(1) && <Dot p={P(Bz)} r={0.1} color={kk(KIND[INTERP_B])} z={0.12} />}
          {on(1) && <Label position={[P(Bz)[0] + 0.15, P(Bz)[1] + 0.12, 0.2]} size={0.13} color={FNT}>B</Label>}
          {on(2) && <Seg a={P(A)} b={P(Bz)} color="#94a3b8" dashed width={1.8} z={0.08} />}
          {on(3) && <Dot p={[lerp(P(A)[0], P(Z)[0], u), lerp(P(A)[1], P(Z)[1], u)]} r={0.1} color={C.org} z={0.14} />}
        </Axes>
        <Grid x={-1.8} y={0.85} cell={0.16} v={TRAIN[INTERP_A]} frame={kk(KIND[INTERP_A])} show={on(0) ? 1 : 0} />
        <Label position={[-1.4, 0.65, 0.1]} size={0.12} color={FNT}>image A</Label>
        <Grid x={-0.2} y={0.85} cell={0.16} v={TRAIN[INTERP_B]} frame={kk(KIND[INTERP_B])} show={on(1) ? 1 : 0} />
        <Label position={[0.2, 0.65, 0.1]} size={0.12} color={FNT}>image B</Label>
        <Grid x={-1.8} y={-1.3} cell={0.26} v={INTERP_HAND.img} frame={C.org} show={on(4) ? 1 : 0} />
        {on(4) && <Label position={[-1.1, 0.3, 0.1]} size={0.12} color={C.org}>decoder(z), α = 0.25</Label>}
        <StepCard position={CARD} tone="violet" title="a point a quarter of the way" times={[0.4, 1.4, 2.6, 3.4, 4.0, 5.4]} rows={[
          <>{'A = ('}{f3(A[0])}{', '}{f3(A[1])}{')  (bar across)'}</>, <>{'B = ('}{f3(Bz[0])}{', '}{f3(Bz[1])}{')  (bar down)'}</>, 'z = (1 − α)·A + α·B, with α = 0.25',
          <>{`z₁ = 0.75·${f3(A[0])} + 0.25·${f3(Bz[0])} = `}{sp(C.org, f3(Z[0]))}</>, <>{`z₂ = 0.75·(${sg(A[1], 3)}) + 0.25·${f3(Bz[1])} = `}{sp(C.org, sg(Z[1], 3))}</>, 'decode z: the picture in the middle']} />
      </group>
    );
  }
  const row = (lbl: string, imgs: number[][], y: number, col: string, n: number) => (
    <group>
      {ttl(-2.3, y + 0.95, lbl, col)}
      {imgs.map((im, i) => <Grid key={i} x={-4.4 + i * 1.15} y={y} cell={0.15} v={im} frame={col} show={i < n ? 1 : 0} />)}
    </group>
  );
  if (k === 'strip') {
    const n = Math.floor(T(t, 0.4, 5.0) * 5 + 0.99);
    return (
      <group>
        {row('plain autoencoder: decode points along the line', AE_GEN.interp, 0.6, C.amb, n)}
        {row('variational autoencoder: the same walk', V1.interp, -1.0, C.vio, n)}
        {ALPHAS.map((a, i) => i < n && <Label key={a} position={[-4.4 + i * 1.15 + 0.375, -1.28, 0.1]} size={0.12} color={FNT}>{`α = ${a}`}</Label>)}
        <StepCard position={CARD} tone="violet" title="walking from A to B" times={[0.6, 2.0, 4.0, 5.6]} rows={[
          'α runs 0, ¼, ½, ¾, 1', 'at each α: decode (1 − α)·A + α·B', 'both ends are real images', 'the middle images are inventions']} />
      </group>
    );
  }
  const nS = Math.floor(T(t, 0.4, 5.6) * SAMPLE_Z.length + 0.99);
  const draw = (lbl: string, imgs: number[][], y: number, col: string) => (
    <group>
      {ttl(-2.4, y + 0.75, lbl, col)}
      {imgs.map((im, i) => <Grid key={i} x={-4.7 + i * 0.7} y={y} cell={0.09} v={im} frame={col} show={i < nS ? 1 : 0} />)}
    </group>
  );
  return (
    <group>
      {draw('plain autoencoder, decoding 8 random codes', AE_GEN.samples, 0.75, C.amb)}
      {draw('variational autoencoder, the same 8 codes', V1.samples, -0.55, C.vio)}
      {SAMPLE_Z.map((z, i) => i < nS && <Label key={i} position={[-4.7 + i * 0.7 + 0.225, -0.7, 0.1]} size={0.1} color={C.slate}>{sg(z[0], 1)}</Label>)}
      {SAMPLE_Z.map((z, i) => i < nS && <Label key={i} position={[-4.7 + i * 0.7 + 0.225, -0.85, 0.1]} size={0.1} color={C.slate}>{sg(z[1], 1)}</Label>)}
      <Label position={[-4.85, -0.7, 0.1]} size={0.09} color={C.slate} anchorX="right">z1</Label>
      <Label position={[-4.85, -0.85, 0.1]} size={0.09} color={C.slate} anchorX="right">z2</Label>
      <Label position={[-2.4, -1.15, 0.1]} size={0.11} color={C.slate}>codes (z1, z2), the same in both rows</Label>
      <StepCard position={CARD} tone="violet" title="making up new images" times={[0.6, 2.0, 3.4, 4.4, 5.4]} rows={[
        'pick z from N(0, 1), decode it', 'distance to the closest real glyph:', <>{'plain AE, average: '}{sp(C.amb, f4(SAMPLE_DIST.ae))}</>, <>{'VAE, average: '}{sp(C.vio, f4(SAMPLE_DIST.vae[2]))}</>,
        'smaller = looks more like a real glyph']} />
    </group>
  );
}
export function InterpMovie() {
  return (
    <Movie<InK> order={['hand', 'strip', 'sample']} dur={{ hand: 7.6, strip: 7, sample: 7.2 }}
      cap={{ hand: '1 · One step along the path from A to B', strip: '2 · The whole walk, two networks', sample: '3 · Eight random codes, two networks' }}
      names={{ hand: '1 by hand', strip: '2 the walk', sample: '3 new samples' }} render={(k) => <InScene k={k} />} />
  );
}

/* ================= 12. the beta knob ================= */
type BtK = 'hand' | 'knob' | 'trade';
function BtScene({ k }: { k: BtK }) {
  const t = useSceneTime();
  const L = VAE.map(vaeLoss);
  if (k === 'hand') {
    const B: Bx = { x0: -4.9, y0: -1.4, w: 6.0, h: 3.0, xr: [0, 4], yr: [0, 8] }, u = T(t, 0.6, 3.6);
    return (
      <group>
        <Axes b={B} title="loss = rebuild + β · KL, averaged over 40 images" xt={[]} yt={[0, 2, 4, 6, 8]}>
          {VAE.map((v, i) => {
            const x = bx(B, i) + 0.2, w = B.w / 4 - 0.4, rec = L[i].rec, kl = Math.min(8 - rec, v.beta * v.kl);
            return (
              <group key={v.beta}>
                <R x={x} y={B.y0} w={w} h={(rec / 8) * B.h * u} color={C.red} z={0.05} />
                <R x={x} y={B.y0 + (rec / 8) * B.h * u} w={w} h={(kl / 8) * B.h * u} color={C.blu} z={0.05} />
                <Label position={[x + w / 2, B.y0 - 0.17, 0.1]} size={0.12} color={FNT}>{`β = ${v.beta}`}</Label>
              </group>
            );
          })}
        </Axes>
        <StepCard position={CARD} tone="violet" title="the beta knob in numbers" times={[0.6, 2.0, 3.2, 4.4, 5.6]} rows={[
          <>{'β = 0:  '}{f2(L[0].rec)}{' + 0 × '}{f2(VAE[0].kl)}{' = '}{f2(L[0].total)}</>, <>{'β = 0.25:  '}{f2(L[1].rec)}{' + 0.25 × '}{f2(VAE[1].kl)}{' = '}{sp(C.vio, f2(L[1].total))}</>,
          <>{'β = 1:  '}{f2(L[2].rec)}{' + 1 × '}{f2(VAE[2].kl)}{' = '}{sp(C.vio, f2(L[2].total))}</>, <>{'β = 4:  '}{f2(L[3].rec)}{' + 4 × '}{f2(VAE[3].kl)}{' = '}{sp(C.vio, f2(L[3].total))}</>,
          'larger β: KL counts more, rebuilding less']} />
      </group>
    );
  }
  if (k === 'knob') {
    const nOn = Math.min(4, Math.floor((t - 0.4) / 1.5) + 1), cw = 1.22;
    return (
      <group>
        {[['map', 1.1], ['rebuilt', 0.2], ['samples', -0.55]].map(([nm, y]) => <Label key={nm as string} position={[-4.95, y as number, 0.1]} size={0.1} color={C.slate} anchorX="left">{nm as string}</Label>)}
        {VAE.map((v, i) => {
          const x0 = -4.25 + i * cw, B = mapBox(x0, 0.5, 1.12, 1.2, [-4.5, -4.5], [3.0, 3.0]);
          return i < nOn && (
            <group key={v.beta}>
              <Label position={[x0 + 0.6, 1.95, 0.1]} size={0.13} color={C.vio}>{`β = ${v.beta}`}</Label>
              <Axes b={B} title="" xt={[]} yt={[]} grid={false}>
                <Poly b={B} xy={circle(0, 0, 1, 1, 24)} color="#94a3b8" width={1.4} />
                {Array.from({ length: N }, (_, q) => <KindDot key={q} k={KIND[q]} p={[bx(B, v.mu[q][0]), by(B, v.mu[q][1])]} r={0.03} />)}
              </Axes>
              <Grid x={x0 + 0.02} y={-0.1} cell={0.11} v={v.recon[8]} frame={kk(1)} />
              <Grid x={x0 + 0.65} y={-0.1} cell={0.11} v={v.recon[24]} frame={kk(3)} />
              {[0, 1, 2, 3].map((q) => <Grid key={q} x={x0 + (q % 2) * 0.63 + 0.02} y={-0.8 - Math.floor(q / 2) * 0.68} cell={0.11} v={v.samples[[1, 2, 3, 5][q]]} frame={C.vio} />)}
            </group>
          );
        })}
        <StepCard position={CARD} tone="violet" title="four settings of the knob" times={[0.6, 1.2, 2.6, 4.0, 5.4]} rows={[
          'distance of samples to a real glyph:', <>{'β = 0: '}{sp(C.red, SAMPLE_DIST.vae[0].toFixed(3))}{' (sharp, junk samples)'}</>, <>{'β = 0.25: '}{sp(C.org, SAMPLE_DIST.vae[1].toFixed(3))}</>,
          <>{'β = 1: '}{sp(C.grn, SAMPLE_DIST.vae[2].toFixed(3))}{' (best)'}</>, <>{'β = 4: '}{sp(C.org, SAMPLE_DIST.vae[3].toFixed(3))}{' (blurry)'}</>]} />
      </group>
    );
  }
  const B: Bx = { x0: -4.9, y0: -1.4, w: 6.0, h: 2.9, xr: [0, 11], yr: [0, 1.7] };
  const u = T(t, 0.5, 4.0), nP = Math.min(4, Math.floor(u * 4.99) + 1);
  const order = [3, 2, 1, 0];
  return (
    <group>
      <Axes b={B} title="rebuild error ×10 (up) against KL (across)" xl="KL (average)" xt={[0, 2, 4, 6, 8, 10]} yt={[0, 0.5, 1, 1.5]}>
        {nP > 1 && <Poly b={B} xy={order.slice(0, nP).map((i) => [VAE[i].kl, L[i].rec] as [number, number])} color={C.vio} width={2} />}
        {order.slice(0, nP).map((i) => (
          <group key={VAE[i].beta}>
            <Dot p={[bx(B, VAE[i].kl), by(B, L[i].rec)]} r={0.1} color={C.vio} z={0.12} />
            <Label position={[bx(B, VAE[i].kl) + 0.1, by(B, L[i].rec) + 0.25, 0.2]} size={0.12} color={FNT} anchorX="left">{`β = ${VAE[i].beta}`}</Label>
          </group>
        ))}
      </Axes>
      <StepCard position={CARD} tone="violet" title="the curve" times={[0.6, 2.2, 3.8, 5.2]} rows={[
        'each dot: one β, trained from scratch', <>{'β = 4: KL '}{f2(VAE[3].kl)}{', rebuild '}{f2(L[3].rec)}</>, <>{'β = 0: KL '}{f2(VAE[0].kl)}{', rebuild '}{f2(L[0].rec)}</>, 'β picks the point you want on this curve']} />
    </group>
  );
}
export function BetaMovie() {
  return (
    <Movie<BtK> order={['hand', 'knob', 'trade']} dur={{ hand: 7.4, knob: 7.4, trade: 6.8 }}
      cap={{ hand: '1 · The loss for four values of β', knob: '2 · Four β, four latent maps, four sets of pictures', trade: '3 · The trade-off on one curve' }}
      names={{ hand: '1 by hand', knob: '2 the knob', trade: '3 trade-off' }} render={(k) => <BtScene k={k} />} />
  );
}
