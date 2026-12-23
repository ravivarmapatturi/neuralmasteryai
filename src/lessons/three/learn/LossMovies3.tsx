/**
 * Loss-function story movies, part 3: triplet loss, KL divergence, how the loss changes the fitted model, loss vs metric.
 * Numbers: lossStoryData.ts.
 */
import {
  Axes, C, CX, Curve, DataCard, Dot, Label, R, Seg, Story, bx, by, ease, f2, f3, lerp, seg, sp, useSceneTime, BLANK, type Bx,
} from './LossKit';
import {
  ABOVE_Q, ALL7, EMB, FITS, HOUSES, KLD, KL_NAMES, KP, KQ, LINE, MARG, MARGIN, ODD, OVERCONF, PULL, S_BEST, STEP_EX, TAU, TRIP, TRIP_PATH, klOf, lossOverconf, nl, qMix,
} from './lossStoryData';

const T = (t: number, a: number, b: number) => ease(seg(t, a, b));
type V = [number, number];

/* ================= 10. triplet / contrastive loss ================= */
const EB: Bx = { x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr: [-5.6, 5.6], yr: [-3, 3] };
const EB2: Bx = { x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr: [-2.9, 5.5], yr: [-2.25, 2.25] };
const ep = (v: V): V => [bx(EB, v[0]), by(EB, v[1])];
const ez = (v: V): V => [bx(EB2, v[0]), by(EB2, v[1])];
type TrK = 'one' | 'move' | 'many';
function TripScene({ k }: { k: TrK }) {
  const t = useSceneTime();
  if (k === 'one') {
    const g = T(t, 0.4, 1.4), h = T(t, 2.0, 3.0), { a, p, n } = TRIP;
    return (
      <group>
        <Axes b={EB2} title="three items placed in an embedding space" xt={[-2, 0, 2, 4]} yt={[-2, 0, 2]}>
          <Seg a={ez(a)} b={[lerp(ez(a)[0], ez(p)[0], g), lerp(ez(a)[1], ez(p)[1], g)]} color={C.grn} width={3} z={0.08} />
          <Seg a={ez(a)} b={[lerp(ez(a)[0], ez(n)[0], h), lerp(ez(a)[1], ez(n)[1], h)]} color={C.red} width={3} z={0.08} />
          <Dot p={ez(a)} r={0.1} color={C.ink} z={0.12} /><Dot p={ez(p)} r={0.1} color={C.grn} z={0.12} /><Dot p={ez(n)} r={0.1} color={C.red} z={0.12} />
          <Label position={[ez(a)[0] - 0.18, ez(a)[1] - 0.05, 0.2]} size={0.13} color={C.ink} anchorX="right">anchor</Label>
          <Label position={[ez(p)[0] + 0.1, ez(p)[1] + 0.22, 0.2]} size={0.13} color={C.grn}>positive</Label>
          <Label position={[ez(n)[0] + 0.15, ez(n)[1] - 0.22, 0.2]} size={0.13} color={C.red} anchorX="left">negative</Label>
        </Axes>
        <DataCard position={[CX, 0.5, 0]} tone="rose" title={`triplet loss, margin ${MARGIN}`} rows={[
          'anchor: a photo of a cat', 'positive: another cat', 'negative: a dog',
          g > 0.9 ? <>{'d(a,p) = '}{sp(C.grn, f2(TRIP.dap))}</> : BLANK,
          h > 0.9 ? <>{'d(a,n) = '}{sp(C.red, f2(TRIP.dan))}</> : BLANK,
          h > 0.9 ? <>{'max(0, '}{f2(TRIP.dap)}{' − '}{f2(TRIP.dan)}{' + 1) = '}{sp(C.red, f2(TRIP.loss))}</> : BLANK]} />
      </group>
    );
  }
  if (k === 'move') {
    const n = Math.min(TRIP_PATH.length - 1, Math.floor(ease(seg(t, 0.4, 5.0)) * 80)), s = TRIP_PATH[n];
    const trail = (key: 'a' | 'p' | 'n', c: string) => <Seg a={ez(TRIP_PATH[0][key])} b={ez(s[key])} color={c} width={1.2} dashed z={0.06} />;
    return (
      <group>
        <Axes b={EB2} title="the gradient pulls the positive in and pushes the negative out" xt={[-2, 0, 2, 4]} yt={[-2, 0, 2]}>
          {trail('a', C.ink)}{trail('p', C.grn)}{trail('n', C.red)}
          <Seg a={ez(s.a)} b={ez(s.p)} color={C.grn} width={3} z={0.08} /><Seg a={ez(s.a)} b={ez(s.n)} color={C.red} width={3} z={0.08} />
          <Dot p={ez(s.a)} r={0.1} color={C.ink} z={0.12} /><Dot p={ez(s.p)} r={0.1} color={C.grn} z={0.12} /><Dot p={ez(s.n)} r={0.1} color={C.red} z={0.12} />
        </Axes>
        <DataCard position={[CX, 0.5, 0]} tone="rose" title={`training step ${n}`} rows={[
          <>{'d(a,p) = '}{sp(C.grn, f2(Math.hypot(s.a[0] - s.p[0], s.a[1] - s.p[1])))}</>,
          <>{'d(a,n) = '}{sp(C.red, f2(Math.hypot(s.a[0] - s.n[0], s.a[1] - s.n[1])))}</>,
          <>{'loss    = '}{sp(C.red, f2(s.loss))}</>, s.loss === 0 ? 'zero: no more push needed' : 'positive closer, negative away']} />
      </group>
    );
  }
  const phase = Math.min(3, ease(seg(t, 0.5, 6.5)) * 3), i0 = Math.min(2, Math.floor(phase)), f = ease(phase - i0 > 1 ? 1 : phase - i0);
  const A = EMB.snaps[i0], B = EMB.snaps[i0 + 1], idx = Math.round(phase);
  const cc = [C.org, C.blu, C.vio];
  return (
    <group>
      <Axes b={EB} title="18 items, 3 kinds: triplet loss sorts them into clusters" xt={[-4, -2, 0, 2, 4]} yt={[-2, 0, 2]}>
        {A.map((q, i) => <Dot key={i} p={ep([lerp(q[0], B[i][0], f), lerp(q[1], B[i][1], f)])} r={0.085} color={cc[EMB.cls[i]]} z={0.12} />)}
      </Axes>
      <DataCard position={[CX, 0.5, 0]} tone="rose" title={`after ${EMB.steps[idx]} steps`} rows={[
        <>{'same kind, mean distance  '}{sp(C.grn, f2(EMB.intra[idx]))}</>, <>{'other kind, mean distance '}{sp(C.red, f2(EMB.inter[idx]))}</>,
        <>{'triplet loss '}{sp(C.red, f3(EMB.losses[EMB.steps[idx]]))}</>, 'same kind pulled together,', 'different kinds pushed apart']} />
    </group>
  );
}
export function TripletMovie() {
  return (
    <Story<TrK> order={['one', 'move', 'many']} dur={{ one: 4.8, move: 6.0, many: 7.4 }}
      cap={{ one: '1 · The positive must be closer than the negative', move: '2 · Positive comes in, negative goes out', many: '3 · Thousands of triplets turn a jumble into clusters' }}
      names={{ one: '1 one triplet', move: '2 pull and push', many: '3 many items' }} render={(k) => <TripScene k={k} />} />
  );
}

/* ================= 11. KL divergence ================= */
type KlK = 'terms' | 'asym' | 'link' | 'close';
const KB: Bx = { x0: -4.9, y0: -1.3, w: 6.0, h: 3.0, xr: [0, 4], yr: [-0.15, 0.6] };
const zeroY = by(KB, 0);
function Bars({ P, Q, grow = 1 }: { P: number[]; Q: number[]; grow?: number }) {
  return (
    <>
      {KL_NAMES.map((n, i) => (
        <group key={n}>
          <R x={bx(KB, i + 0.5) - 0.5} y={zeroY} w={0.3} h={P[i] * (KB.h / 0.75) * grow} color={C.blu} opacity={0.85} z={0.05} />
          <R x={bx(KB, i + 0.5) - 0.18} y={zeroY} w={0.3} h={Q[i] * (KB.h / 0.75) * grow} color={C.org} opacity={0.85} z={0.05} />
          <Label position={[bx(KB, i + 0.5), KB.y0 - 0.15, 0.1]} size={0.12} color={C.ink}>{n}</Label>
        </group>
      ))}
    </>
  );
}
function KlScene({ k }: { k: KlK }) {
  const t = useSceneTime();
  const key = <><Label position={[-1.3, 1.3, 0.1]} size={0.12} color={C.blu} anchorX="left">P: what really happens</Label><Label position={[-1.3, 1.08, 0.1]} size={0.12} color={C.org} anchorX="left">Q: what the model expects</Label>{k !== 'link' && k !== 'close' && <Label position={[-1.3, 0.86, 0.1]} size={0.12} color={C.red} anchorX="left">3rd bar: term (red +, green −)</Label>}</>;
  const sc = KB.h / 0.75;
  if (k === 'terms' || k === 'asym') {
    const rev = k === 'asym';
    const terms = rev ? KLD.rev : KLD.terms, tc = rev ? C.vio : C.red;
    return (
      <group>
        <Axes b={KB} title={rev ? 'swap the roles: a different total' : 'each outcome adds p · ln(p / q)'} yt={[0, 0.2, 0.4, 0.6]}>
          <Bars P={KP} Q={KQ} />
          {terms.map((v, i) => { const g = T(t, 1.0 + i * 0.8, 1.8 + i * 0.8); return <R key={i} x={bx(KB, i + 0.5) + 0.14} y={v >= 0 ? zeroY : zeroY + v * sc * g} w={0.3} h={Math.abs(v) * sc * g} color={v >= 0 ? tc : C.grn} opacity={0.9} z={0.06} />; })}
        </Axes>
        {key}
        <DataCard position={[CX + 0.1, 0.4, 0]} tone="rose" title={rev ? 'KL(Q ‖ P) = Σ q·ln(q/p)' : 'KL(P ‖ Q) = Σ p·ln(p/q)'} rows={[
          ...KL_NAMES.map((n, i) => (t > 1.8 + i * 0.8 ? (rev ? `${n.padEnd(6)} .25·ln(.25/${KP[i].toFixed(2)}) = ${terms[i] >= 0 ? '+' : ''}${terms[i].toFixed(3)}` : `${n.padEnd(6)} ${KP[i].toFixed(2)}·ln(${KP[i].toFixed(2)}/.25) = ${terms[i] >= 0 ? '+' : ''}${terms[i].toFixed(3)}`) : `${n}  ·`)),
          t > 5.2 ? <>{'sum = '}{sp(tc, f3(rev ? KLD.klRev : KLD.kl))}{rev ? ' ≠ 0.244' : ''}</> : BLANK]} />
      </group>
    );
  }
  if (k === 'link') {
    const LB: Bx = { x0: -4.9, y0: -1.3, w: 6.0, h: 3.0, xr: [0, 3], yr: [0, 1.6] };
    const g = T(t, 0.5, 2.0), s = T(t, 2.8, 4.2);
    const h = (v: number) => (v / 1.6) * LB.h;
    return (
      <group>
        <Axes b={LB} title="cross-entropy = entropy of P + the extra KL" yt={[0, 0.4, 0.8, 1.2, 1.6]}>
          <R x={bx(LB, 0.5) - 0.4} y={LB.y0} w={0.8} h={h(KLD.H) * g} color={C.slate} opacity={0.85} z={0.05} />
          <R x={bx(LB, 1.5) - 0.4} y={LB.y0} w={0.8} h={h(KLD.H) * g} color={C.slate} opacity={0.85} z={0.05} />
          <R x={bx(LB, 1.5) - 0.4} y={LB.y0 + h(KLD.H)} w={0.8} h={h(KLD.kl) * s} color={C.red} opacity={0.9} z={0.05} />
          <R x={bx(LB, 2.5) - 0.4} y={LB.y0} w={0.8} h={h(KLD.kl) * g} color={C.red} opacity={0.9} z={0.05} />
          <Label position={[bx(LB, 0.5), LB.y0 - 0.15, 0.1]} size={0.12} color={C.ink}>entropy H(P)</Label>
          <Label position={[bx(LB, 1.5), LB.y0 - 0.15, 0.1]} size={0.12} color={C.ink}>cross-entropy</Label>
          <Label position={[bx(LB, 2.5), LB.y0 - 0.15, 0.1]} size={0.12} color={C.ink}>KL</Label>
        </Axes>
        <DataCard position={[CX, 0.4, 0]} tone="rose" title="the loss you actually train" rows={[
          <>{'H(P) = −Σ p·ln p = '}{sp(C.slate, f3(KLD.H))}</>, <>{'H(P,Q) = −Σ p·ln q = '}{sp(C.ink, f3(KLD.CE))}</>,
          s > 0.5 ? <>{f3(KLD.CE)}{' − '}{f3(KLD.H)}{' = '}{sp(C.red, f3(KLD.kl))}{' = KL'}</> : BLANK, s > 0.5 ? 'H(P) is fixed by the data,' : BLANK, s > 0.5 ? 'so minimising CE minimises KL' : BLANK]} />
      </group>
    );
  }
  const m = ease(seg(t, 0.5, 5.0)), Q = qMix(m), kl = klOf(Q);
  return (
    <group>
      <Axes b={KB} title="move Q toward P and watch KL fall" yt={[0, 0.2, 0.4, 0.6]}><Bars P={KP} Q={Q} /></Axes>
      {key}
      <DataCard position={[CX, 0.4, 0]} tone="rose" title="KL(P ‖ Q) while Q learns" rows={[
        <>{'Q = '}{Q.map((v) => v.toFixed(2)).join(' ')}</>, <>{'P = '}{KP.map((v) => v.toFixed(2)).join(' ')}</>, <>{'KL = '}{sp(C.red, f3(kl))}</>, 'zero only when Q = P']} />
    </group>
  );
}
export function KlMovie() {
  return (
    <Story<KlK> order={['terms', 'asym', 'link', 'close']} dur={{ terms: 6.2, asym: 6.2, link: 6.0, close: 6.0 }}
      cap={{ terms: '1 · KL: add up p·ln(p/q) over the outcomes', asym: '2 · Not symmetric: swap P and Q, new answer', link: '3 · Cross-entropy = entropy + KL', close: '4 · KL is zero exactly when Q matches P' }}
      names={{ terms: '1 terms', asym: '2 not symmetric', link: '3 link to CE', close: '4 closing in' }} render={(k) => <KlScene k={k} />} />
  );
}

/* ================= 12. how the loss changes the fitted model ================= */
const RB: Bx = { x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr: [0, 8], yr: [0, 7.5] };
const rpx = (x: number) => bx(RB, x), rpy = (y: number) => by(RB, y);
type ChK = 'pull' | 'fit' | 'quantile';
function Dots7({ glow }: { glow?: string }) {
  return <>{ALL7.map((h) => (<group key={h.id}><Dot p={[rpx(h.x), rpy(h.y)]} r={0.08} color={h.id === glow ? C.red : C.blu} z={0.12} /><Label position={[rpx(h.x) - 0.17, rpy(h.y), 0.1]} size={0.12} color={h.id === glow ? C.red : C.blu}>{h.id}</Label></group>))}</>;
}
function ChScene({ k }: { k: ChK }) {
  const t = useSceneTime();
  if (k === 'pull') {
    const PBx: Bx = { x0: -4.9, y0: -1.3, w: 6.0, h: 3.0, xr: [0, 7], yr: [-2, 12] }, g = T(t, 0.5, 2.0), z = by(PBx, 0), sc = PBx.h / 14;
    const G = PULL[6];
    return (
      <group>
        <Axes b={PBx} title="how hard each house pulls the line (its gradient)" yt={[0, 4, 8, 12]}>
          {PULL.map((q, i) => {
            const x = bx(PBx, i + 0.5);
            return (
              <group key={q.id}>
                <R x={x - 0.27} y={q.mse >= 0 ? z : z + q.mse * sc * g} w={0.16} h={Math.abs(q.mse) * sc * g} color={C.red} opacity={0.85} z={0.05} />
                <R x={x - 0.09} y={q.mae >= 0 ? z : z + q.mae * sc * g} w={0.16} h={Math.abs(q.mae) * sc * g} color={C.blu} opacity={0.85} z={0.05} />
                <R x={x + 0.09} y={q.hub >= 0 ? z : z + q.hub * sc * g} w={0.16} h={Math.abs(q.hub) * sc * g} color={C.grn} opacity={0.85} z={0.05} />
                <Label position={[x, PBx.y0 - 0.15, 0.1]} size={0.12} color={q.id === 'G' ? C.red : C.ink}>{q.id}</Label>
              </group>
            );
          })}
        </Axes>
        <Label position={[-3.9, 1.35, 0.1]} size={0.12} color={C.red} anchorX="left">squared error</Label>
        <Label position={[-3.9, 1.13, 0.1]} size={0.12} color={C.blu} anchorX="left">absolute error</Label>
        <Label position={[-3.9, 0.91, 0.1]} size={0.12} color={C.grn} anchorX="left">Huber</Label>
        <DataCard position={[CX, 0.5, 0]} tone="rose" title="odd house G (price 1.2)" rows={[
          <>{'model says '}{ODD.pred.toFixed(1)}{', e = '}{sp(C.red, '+' + ODD.e.toFixed(1))}</>,
          g > 0.5 ? <>{'squared: 2·e = '}{sp(C.red, G.mse.toFixed(1))}</> : BLANK,
          g > 0.5 ? <>{'absolute: sign(e) = '}{sp(C.blu, '+1')}</> : BLANK,
          g > 0.5 ? <>{'Huber: clip(e, ±1) = '}{sp(C.grn, '+1')}</> : BLANK,
          g > 0.5 ? 'under MSE one house shouts' : BLANK]} />
      </group>
    );
  }
  const fl = (a: number, b: number, c: string, w = 3) => <Seg a={[rpx(0), rpy(b)]} b={[rpx(7.6), rpy(b + a * 7.6)]} color={c} width={w} z={0.09} />;
  if (k === 'fit') {
    const m = T(t, 0.6, 3.6), mix = (f: { a: number; b: number }) => ({ a: lerp(LINE.a, f.a, m), b: lerp(LINE.b, f.b, m) });
    const fm = mix(FITS.mse), fa = mix(FITS.mae), fh = mix(FITS.hub);
    return (
      <group>
        <Axes b={RB} title="same seven houses, three losses, three lines" xl="size (50 m² units)" yl="price (100k)" xt={[0, 1, 2, 3, 4, 5, 6, 7]} yt={[0, 2, 4, 6]}>
          {fl(fm.a, fm.b, C.red)}{fl(fa.a, fa.b, C.blu)}{fl(fh.a, fh.b, C.grn)}<Dots7 glow="G" />
        </Axes>
        <DataCard position={[CX, 0.5, 0]} tone="rose" title="fitted line, price = a·size + b" rows={[
          <>{'squared  a = '}{sp(C.red, f2(FITS.mse.a))}{'  b = '}{f2(FITS.mse.b)}</>,
          <>{'absolute a = '}{sp(C.blu, f2(FITS.mae.a))}{'  b = '}{f2(FITS.mae.b)}</>,
          <>{'Huber    a = '}{sp(C.grn, f2(FITS.hub.a))}{'  b = '}{f2(FITS.hub.b)}</>,
          m > 0.9 ? 'MSE tilts toward G;' : BLANK, m > 0.9 ? 'MAE and Huber stay with the six' : BLANK]} />
      </group>
    );
  }
  const q = T(t, 0.6, 3.0), fq = { a: lerp(FITS.mae.a, FITS.q.a, q), b: lerp(FITS.mae.b, FITS.q.b, q) };
  const gG = FITS.q.b + FITS.q.a * ODD.x - ODD.y;
  const above = HOUSES.concat([ODD]).filter((h) => h.y > FITS.q.b + FITS.q.a * h.x + 1e-9)[0];
  return (
    <group>
      <Axes b={RB} title={`pinball loss: under ${TAU}, over ${(1 - TAU).toFixed(1)}`} xl="size (50 m² units)" yl="price (100k)" xt={[0, 1, 2, 3, 4, 5, 6, 7]} yt={[0, 2, 4, 6]}>
        {fl(FITS.mae.a, FITS.mae.b, C.blu, 1.6)}{fl(fq.a, fq.b, C.vio, 3.4)}<Dots7 />
      </Axes>
      <DataCard position={[CX, 0.5, 0]} tone="rose" title="90% quantile line" rows={[
        ...(above ? [<>{'house '}{above.id}{' above: y−ŷ = '}{(above.y - (FITS.q.b + FITS.q.a * above.x)).toFixed(2)}</>, <>{'  cost 0.9 × gap = '}{sp(C.vio, (TAU * (above.y - (FITS.q.b + FITS.q.a * above.x))).toFixed(2))}</>] : [<>{'house G below: ŷ−y = '}{gG.toFixed(2)}</>, <>{'  cost 0.1 × '}{gG.toFixed(2)}{' = '}{sp(C.vio, (0.1 * gG).toFixed(2))}</>]),
        `${ABOVE_Q} of 7 houses above the line`, 'a house below costs only 0.1×', 'so the line rides near the top']} />
    </group>
  );
}
export function LossChoiceMovie() {
  return (
    <Story<ChK> order={['pull', 'fit', 'quantile']} dur={{ pull: 5.0, fit: 5.6, quantile: 5.0 }}
      cap={{ pull: '1 · One odd house: how hard does each loss let it pull?', fit: '2 · So the three losses fit three different lines', quantile: '3 · Charge under-prediction more and the line rides high' }}
      names={{ pull: '1 who pulls', fit: '2 three lines', quantile: '3 the 90% line' }} render={(k) => <ChScene k={k} />} />
  );
}

/* ================= 13. loss is not the metric ================= */
type MeK = 'step' | 'scale';
function MeScene({ k }: { k: MeK }) {
  const t = useSceneTime();
  if (k === 'step') {
    const SB: Bx = { x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr: [0.3, 0.7], yr: [0, 1.4] };
    const p = lerp(0.32, 0.68, ease(seg(t, 0.4, 5.0))), acc = p > 0.5 ? 1 : 0;
    return (
      <group>
        <Axes b={SB} title="a spam email: the model's probability of spam moves up" xl="p(spam)" yt={[0, 0.5, 1]} xt={[0.3, 0.4, 0.5, 0.6, 0.7]}>
          <Curve b={SB} f={(x) => nl(x)} color={C.red} width={3} />
          <Seg a={[bx(SB, 0.3), by(SB, 0)]} b={[bx(SB, 0.5), by(SB, 0)]} color={C.org} width={4} z={0.08} />
          <Seg a={[bx(SB, 0.5), by(SB, 1)]} b={[bx(SB, 0.7), by(SB, 1)]} color={C.org} width={4} z={0.08} />
          <Seg a={[bx(SB, 0.5), by(SB, 0)]} b={[bx(SB, 0.5), by(SB, 1)]} color={C.org} width={1.5} dashed z={0.08} />
          <Dot p={[bx(SB, p), by(SB, nl(p))]} r={0.08} color={C.red} z={0.12} /><Dot p={[bx(SB, p), by(SB, acc)]} r={0.08} color={C.org} z={0.12} />
        </Axes>
        <Label position={[-1.2, -0.95, 0.1]} size={0.12} color={C.red}>loss −ln p</Label>
        <Label position={[-4.0, -1.1, 0.1]} size={0.12} color={C.org}>accuracy: right or wrong</Label>
        <DataCard position={[CX, 0.5, 0]} tone="rose" title={`p(spam) = ${p.toFixed(2)}`} rows={[
          <>{'prediction: '}{p > 0.5 ? 'spam (right)' : 'not spam (wrong)'}</>, <>{'accuracy '}{sp(C.org, String(acc))}{'   loss '}{sp(C.red, nl(p).toFixed(2))}</>,
          <>{`0.45 → acc 0, loss ${f2(STEP_EX.lLo)}`}</>, <>{`0.55 → acc 1, loss ${f2(STEP_EX.lHi)}`}</>, 'accuracy jumps, loss glides']} />
      </group>
    );
  }
  const LB: Bx = { x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr: [0, 4], yr: [0, 2] };
  const s = lerp(0.1, 4, ease(seg(t, 0.4, 5.4))), l = lossOverconf(s), acc = OVERCONF[0].acc;
  return (
    <group>
      <Axes b={LB} title="eight test examples: multiply every score by s (more confident)" xl="confidence scale s" yt={[0, 0.5, 1, 1.5, 2]} xt={[0, 1, 2, 3, 4]}>
        <Curve b={LB} f={lossOverconf} from={0.1} color={C.red} width={3} />
        <Seg a={[bx(LB, 0.1), by(LB, acc)]} b={[bx(LB, 4), by(LB, acc)]} color={C.org} width={3} z={0.08} />
        <Seg a={[bx(LB, S_BEST), LB.y0]} b={[bx(LB, S_BEST), LB.y0 + LB.h]} color={C.grn} width={1.2} dashed z={0.06} />
        <Dot p={[bx(LB, s), by(LB, l)]} r={0.09} color={C.red} z={0.12} />
      </Axes>
      <Label position={[-3.3, 0.9, 0.1]} size={0.12} color={C.red}>loss</Label>
      <Label position={[-3.4, -0.85, 0.1]} size={0.12} color={C.org} anchorX="left">{`accuracy ${MARG.filter((m) => m > 0).length}/8 = 0.625`}</Label>
      <DataCard position={[CX, 0.5, 0]} tone="rose" title={`scale s = ${s.toFixed(1)}`} rows={[
        <>{'loss '}{sp(C.red, f2(l))}{'   accuracy '}{sp(C.org, '0.625')}</>, `lowest loss at s = ${S_BEST.toFixed(1)}`, s > S_BEST + 0.3 ? 'past it: same answers, more' : BLANK, s > S_BEST + 0.3 ? 'confident, so wrong ones cost more' : BLANK]} />
    </group>
  );
}
export function MetricMovie() {
  return (
    <Story<MeK> order={['step', 'scale']} dur={{ step: 5.8, scale: 6.2 }}
      cap={{ step: '1 · Accuracy jumps; the loss glides', scale: '2 · Loss can rise while accuracy stays put' }}
      names={{ step: '1 step vs smooth', scale: '2 overconfidence' }} render={(k) => <MeScene k={k} />} />
  );
}
void KLD; void f3; void HOUSES;
