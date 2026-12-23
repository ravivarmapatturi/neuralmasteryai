/**
 * Vision architectures, part B: MobileNet, EfficientNet, ViT, ConvNeXt, accuracy-versus-cost chart, choosing, recap.
 * Every movie starts with the arithmetic on ONE example; every number comes from visionArchStoryData.ts.
 */
import { Arrow, Axes, COL, Cap, Cells, Dot, Label, R, Seg, Sym, Win, chCol, gw, sgn, sp, useSceneTime } from './CnnKit';
import { Curve, bx, by, type Bx } from './ProbKit';
import { Mv, Slab, T, card, seq } from './VarchKit';
import {
  BUDGETS, CNX, COMPARE, EFF, EFF_BASE, EFF_PUB, INVRES, LADDER, MODELS, PW, SEP, SEP_LAYER, VIT, VIT_B, effAt, n0, type Model,
} from './visionArchStoryData';
import { DIGIT7, outSize, type Grid } from './cnnStoryData';
import { RGB_HAND } from './cnnStoryData';

const col = (v: number[]): Grid => v.map((x) => [x]);
const r2 = (g: number[][]): Grid => g.map((r) => r.map((v) => Number(v.toFixed(2))));

/* ================= 5. MobileNet ================= */
type MbK = 'hand' | 'layer' | 'v2';
function MbHand() {
  const t = useSceneTime(), cs = 0.24;
  return (
    <group>
      <Label position={[-3.6, 1.72, 0.1]} size={0.12} color="#334155">one position of a 3×3×3 patch</Label>
      {RGB_HAND.patches.map((p, c) => (
        <group key={c}>
          <Cap x={-4.9 + c * 0.95} top={1.35} w={cs * 3} dy={0.15} size={0.11}>{['red', 'green', 'blue'][c]}</Cap>
          <Cells x={-4.9 + c * 0.95} top={1.35} cs={cs} g={p} color={(v) => chCol(c, v)} numSize={0.1} />
        </group>
      ))}
      {t >= 1.2 && <>
        <Cap x={-4.9} top={-0.1} w={1.0} dy={0.25} size={0.11}>per-channel sums</Cap>
        <Cells x={-4.9} top={-0.1} cs={0.34} g={[SEP.parts]} mode="div" m={25} numSize={0.12} />
      </>}
      {t >= 3.4 && <>
        <Sym at={[-3.45, -0.27]}>→</Sym>
        <Cap x={-3.0} top={0.2} w={0.78} dy={0.2} size={0.11}>1×1 weights</Cap>
        <Cells x={-3.0} top={0.2} cs={0.26} g={PW} mode="div" m={1} numSize={0.11} />
      </>}
      {t >= 5.0 && <>
        <Sym at={[-1.85, -0.27]}>→</Sym>
        <Cap x={-1.5} top={0.2} w={0.34} dy={0.2} size={0.11}>4 outputs</Cap>
        <Cells x={-1.5} top={0.2} cs={0.26} g={col(SEP.outs)} mode="div" m={54} numSize={0.11} />
      </>}
      {card('3 channels in, 4 maps out', [
        `depthwise: 3 kernels × 9 = ${SEP.dw} products`, `one sum per channel: [${SEP.parts.map(sgn).join(', ')}]`,
        `out 1 = 1·(${SEP.parts[0]}) + 1·(${SEP.parts[1]}) + 1·(${SEP.parts[2]}) = ${sgn(SEP.outs[0])}`, `pointwise: 4 × 3 = ${SEP.pw} products`,
        <>{'total '}{sp(COL.grn, String(SEP.sepMul))}{` vs standard 4 × 27 = `}{sp(COL.red, String(SEP.stdMul))}</>, `same 4 numbers: [${SEP.outs.map(sgn).join(', ')}]`,
      ], [0.8, 1.6, 3.6, 4.2, 5.6, 6.6], 'green', 0.2)}
    </group>
  );
}
function MbLayer() {
  const t = useSceneTime(), S = SEP_LAYER, sc = 3.0 / S.std;
  const rows = [{ n: 'standard 3×3', v: S.std, c: COL.red }, { n: 'depthwise 3×3', v: S.dw, c: COL.grn }, { n: 'pointwise 1×1', v: S.pw, c: COL.blu }];
  return (
    <group>
      <Label position={[-2.9, 1.65, 0.1]} size={0.13} color="#334155">multiply-adds, 14×14 map, 256 → 256 channels</Label>
      {rows.map((r, i) => {
        const y = 1.0 - i * 0.6, g = T(t, 0.6 + i * 1.0, 1.6 + i * 1.0);
        return (
          <group key={r.n}>
            <Label position={[-4.9, y, 0.1]} size={0.12} color={COL.ink} anchorX="left">{r.n}</Label>
            <R x={-3.2} y={y - 0.2} w={Math.max(0.01, r.v * sc * g)} h={0.4} color={r.c} opacity={0.9} z={0.05} />
            {g > 0.95 && <Label position={[-3.1 + r.v * sc, y, 0.1]} size={0.12} color={COL.ink} anchorX="left">{n0(r.v)}</Label>}
          </group>
        );
      })}
      {card('count them', [
        `standard: 14·14·9·256·256 = ${n0(S.std)}`, `depthwise: 14·14·9·256 = ${n0(S.dw)}`, `pointwise: 14·14·256·256 = ${n0(S.pw)}`,
        <>{'separable total = '}{sp(COL.grn, n0(S.sep))}</>, <>{'ratio '}{sp(COL.red, `${S.ratio.toFixed(1)}× fewer`)}</>, `= 1 ÷ (1/256 + 1/9)`,
      ], [1.0, 2.0, 3.0, 4.0, 4.8, 5.6], 'amber', -0.1)}
    </group>
  );
}
function MbV2() {
  const t = useSceneTime(), s = 0.012, y = 0.5;
  const blocks = [{ w: 24, n: '24', c: '#64748b', l: 'in' }, { w: 144, n: '144', c: '#2563eb', l: 'expand' }, { w: 144, n: '144', c: '#16a34a', l: 'depthwise' }, { w: 24, n: '24', c: '#64748b', l: 'project' }];
  let x = -4.9;
  const xs = blocks.map((b) => { const v = x; x += b.w * s + (b.w > 100 ? 0.55 : 0.55); return v; });
  return (
    <group>
      {blocks.map((b, i) => {
        const on = T(t, 0.5 + i * 0.9, 1.1 + i * 0.9);
        return on > 0 ? (
          <group key={i}>
            <Slab x={xs[i]} y={y - 0.35} w={b.w * s} h={0.7} color={b.c} label={b.n} sub={i === 0 ? 'channels' : undefined} />
            <Label position={[xs[i] + (b.w * s) / 2, y + 0.55, 0.1]} size={0.11} color={COL.ink}>{b.l}</Label>
            {i > 0 && <Arrow a={[xs[i - 1] + blocks[i - 1].w * s + 0.03, y]} b={[xs[i] - 0.03, y]} />}
          </group>
        ) : null;
      })}
      {t >= 4.6 && <>
        <Seg a={[xs[0] + 0.15, y - 0.4]} b={[xs[0] + 0.15, -0.55]} color={COL.vio} width={2.2} />
        <Seg a={[xs[0] + 0.15, -0.55]} b={[xs[3] + 0.15, -0.55]} color={COL.vio} width={2.2} />
        <Seg a={[xs[3] + 0.15, -0.55]} b={[xs[3] + 0.15, y - 0.4]} color={COL.vio} width={2.2} />
        <Label position={[-1.9, -0.75, 0.1]} size={0.12} color={COL.vio}>skip joins the thin ends (MobileNetV2)</Label>
      </>}
      {card('inverted bottleneck, 24 → 144 → 24', [
        `expand 1×1: 24·144 = ${n0(INVRES.pwUp)}`, `depthwise 3×3: 9·144 = ${n0(INVRES.dw)}`, `project 1×1: 144·24 = ${n0(INVRES.pwDown)}`, <>{'block = '}{sp(COL.grn, n0(INVRES.total))}{' weights'}</>,
      ], [1.6, 2.6, 3.6, 4.6], 'teal', -0.7)}
    </group>
  );
}
export function MobileNetMovie() {
  return <Mv<MbK> keys={['hand', 'layer', 'v2']} dur={{ hand: 8, layer: 8, v2: 8 }}
    cap={{ hand: '1 · Filter each channel alone, then mix channels with a 1×1: the same four numbers for fewer products', layer: '2 · On a real layer the saving is about 8.7 times', v2: '3 · MobileNetV2 turns it into a thin–wide–thin block with a skip' }}
    names={{ hand: '1 by hand', layer: '2 a real layer', v2: '3 the block' }} render={(k) => (k === 'hand' ? <MbHand /> : k === 'layer' ? <MbLayer /> : <MbV2 />)} />;
}

/* ================= 6. EfficientNet ================= */
type EfK = 'hand' | 'knobs' | 'family';
function EfHand() {
  const t = useSceneTime(), e = effAt(1);
  const rows = [{ n: 'depth (layers)', a: 1, b: e.d, c: COL.blu, lab: `×${EFF.a}` }, { n: 'width (channels)', a: 1, b: e.w, c: COL.grn, lab: `×${EFF.b}` }, { n: 'resolution (pixels)', a: 1, b: e.r, c: COL.org, lab: `×${EFF.g}: 224 → ${e.res}` }];
  return (
    <group>
      <Label position={[-3.0, 1.75, 0.1]} size={0.13} color="#334155">one step up the ladder: φ = 1</Label>
      {rows.map((r, i) => {
        const y = 1.0 - i * 0.7, g = T(t, 0.6 + i * 1.2, 1.6 + i * 1.2);
        return (
          <group key={r.n}>
            <Label position={[-4.9, y + 0.05, 0.1]} size={0.12} color={COL.ink} anchorX="left">{r.n}</Label>
            <R x={-3.0} y={y - 0.3} w={2.4} h={0.2} color="#cbd5e1" opacity={0.9} z={0.05} />
            <R x={-3.0} y={y - 0.05} w={2.4 * r.b * g + 2.4 * (1 - g)} h={0.2} color={r.c} opacity={0.9} z={0.05} />
            <Label position={[0.0, y - 0.12, 0.1]} size={0.12} color={r.c} anchorX="left">{r.lab}</Label>
          </group>
        );
      })}
      {card('what one knob step costs', [
        `depth × ${EFF.a}, width × ${EFF.b}, size × ${EFF.g}`, `cost ∝ depth · width² · size²`, `${EFF.a} × ${EFF.b}² × ${EFF.g}² = ${EFF.a} × ${(EFF.b ** 2).toFixed(2)} × ${(EFF.g ** 2).toFixed(4)}`,
        <>{'= '}{sp(COL.red, EFF_BASE.toFixed(3))}{' ≈ 2'}</>, 'so φ steps cost about 2^φ',
      ], [0.8, 1.8, 3.4, 4.8, 5.8], 'amber', 0.0)}
    </group>
  );
}
function EfKnobs() {
  const t = useSceneTime(), b: Bx = { x0: -4.8, y0: -1.3, w: 6.2, h: 2.6, xr: [0, 3], yr: [0, 8.5] };
  const to = T(t, 0.4, 5.5) * 3, pts = [0, 1, 2, 3].map(effAt);
  const f = (k: 'd' | 'w' | 'r' | 'flops') => (x: number) => effAt(x)[k];
  return (
    <group>
      <Axes b={b} title="multiplier on the baseline" xl="φ (compound coefficient)" xt={[0, 1, 2, 3]} yt={[0, 2, 4, 6, 8]} grid>
        <Curve b={b} f={f('d')} to={to} color={COL.blu} />
        <Curve b={b} f={f('w')} to={to} color={COL.grn} />
        <Curve b={b} f={f('r')} to={to} color={COL.org} />
        <Curve b={b} f={f('flops')} to={to} color={COL.red} width={3.2} />
        <Curve b={b} f={(x) => Math.pow(2, x)} to={to} color={COL.slate} width={1.5} />
        <Label position={[bx(b, 2.9), by(b, 0.55), 0.1]} size={0.11} color={COL.blu} anchorX="right">depth, width, size: each grows gently</Label>
        <Label position={[bx(b, 2.2), by(b, 7.5), 0.1]} size={0.11} color={COL.red} anchorX="right">multiply-adds</Label>
        <Label position={[bx(b, 2.2), by(b, 6.0), 0.1]} size={0.11} color={COL.slate} anchorX="right">2^φ</Label>
      </Axes>
      {card('multiply-adds vs 2^φ', pts.map((p) => `φ=${p.phi}: ${p.flops.toFixed(2)}×  (2^φ = ${p.two})  size ${p.res}`), seq(1.2, 1.3, 4), 'rose', 0.2)}
    </group>
  );
}
function EfFamily() {
  const t = useSceneTime(), b: Bx = { x0: -4.7, y0: -1.3, w: 6.6, h: 2.6, xr: [0, 5], yr: [75, 85] };
  return (
    <group>
      <Axes b={b} title="published ImageNet top-1 (%), approximate" yt={[76, 78, 80, 82, 84]} grid>
        {EFF_PUB.map((m, i) => {
          const g = T(t, 0.5 + i * 0.9, 1.3 + i * 0.9), x = bx(b, i + 0.5) - 0.3, h = (by(b, m.top1) - by(b, 75)) * g;
          return (
            <group key={m.n}>
              <R x={x} y={b.y0} w={0.6} h={h} color={COL.org} opacity={0.9} z={0.05} />
              {g > 0.9 && <Label position={[x + 0.3, b.y0 + h + 0.13, 0.1]} size={0.12} color={COL.ink}>{m.top1.toFixed(1)}</Label>}
              <Label position={[x + 0.3, b.y0 - 0.17, 0.1]} size={0.11} color={COL.ink}>{m.n}</Label>
              <Label position={[x + 0.3, b.y0 - 0.34, 0.1]} size={0.1} color={COL.slate}>{`${m.res}px, ${m.p}M`}</Label>
            </group>
          );
        })}
      </Axes>
      {card('B0 → B7 by the same recipe', [`B0: 224 px, 5.3M weights`, `B7: 600 px, 66M weights`, `size 2.7×, weights 12×`, 'accuracy 77.1 → 84.3'], seq(2.5, 1.0, 4), 'amber', 0.2)}
    </group>
  );
}
export function EfficientNetMovie() {
  return <Mv<EfK> keys={['hand', 'knobs', 'family']} dur={{ hand: 8, knobs: 9, family: 8 }}
    cap={{ hand: '1 · Turn all three knobs a little at once: the cost doubles', knobs: '2 · Repeat the step: cost follows 2^φ while depth, width and size each grow gently', family: '3 · The published family B0 to B7 grows this way' }}
    names={{ hand: '1 one step', knobs: '2 more steps', family: '3 B0 to B7' }} render={(k) => (k === 'hand' ? <EfHand /> : k === 'knobs' ? <EfKnobs /> : <EfFamily />)} />;
}

/* ================= 7. Vision Transformer ================= */
type VtK = 'embed' | 'tokens' | 'attend' | 'real';
function VtEmbed() {
  const t = useSceneTime(), cs = 0.22, h = VIT.hand;
  const rp = VIT.rowPart(0);
  return (
    <group>
      <Cap x={-4.9} top={1.65} w={cs * 8} dy={0.2} size={0.12}>8×8 digit, four 4×4 patches</Cap>
      <Cells x={-4.9} top={1.65} cs={cs} g={DIGIT7} numSize={0.1} />
      {[0, 1, 2, 3].map((p) => <Win key={p} x={-4.9} top={1.65} cs={cs} r={Math.floor(p / 2) * 4} c={(p % 2) * 4} h={4} w={4} color={p === h ? COL.org : '#94a3b8'} width={p === h ? 3 : 1.2} />)}
      {t >= 1.2 && <>
        <Cap x={-4.9} top={-0.55} w={3.2} dy={0.2} size={0.11}>flattened patch 1: 16 numbers</Cap>
        <Cells x={-4.9} top={-0.55} cs={0.2} g={[VIT.flatP[h]]} numSize={0.1} />
      </>}
      {t >= 2.6 && <>
        <Cap x={-4.9} top={-1.15} w={3.2} dy={0.2} size={0.11}>weights of output 1 (16 numbers)</Cap>
        <Cells x={-4.9} top={-1.15} cs={0.2} g={[VIT.W[0]]} mode="div" m={2} numSize={0.1} />
      </>}
      {t >= 5.6 && <>
        <Sym at={[-1.35, 0.25]}>→</Sym>
        <Cap x={-1.0} top={1.2} w={0.34} dy={0.2} size={0.11}>token</Cap>
        <Cells x={-1.0} top={1.2} cs={0.34} g={col(VIT.emb[h])} mode="div" m={20} numSize={0.12} />
      </>}
      {card('one patch becomes 3 numbers', [
        `patch 1 = rows 0–3, columns 4–7`, `pixel × weight, one pixel-row at a time:`, `row 0: ${rp[0]},  row 1: ${rp[1]},  row 2: ${rp[2]},  row 3: ${rp[3]}`,
        <>{`${rp.map(sgn).join(' + ').replace(/\+ −/g, '− ')} = `}{sp(COL.red, sgn(VIT.emb[h][0]))}</>, `two more weight rows: [${VIT.emb[h].map(sgn).join(', ')}]`,
      ], [1.6, 2.8, 3.8, 4.8, 5.8], 'rose', 0.2)}
    </group>
  );
}
function VtTokens() {
  const t = useSceneTime(), cs = 0.34, top = 1.0;
  const tr = (m: number[][]): Grid => m[0].map((_, d) => m.map((tk) => tk[d]));
  const grids = [{ g: tr(VIT.tok0), x: -4.9, cap: 'CLS + 4 patch tokens', at: 0.4 }, { g: tr(VIT.pos), x: -2.65, cap: '+ position vectors', at: 2.4 }, { g: tr(VIT.tok), x: -0.4, cap: '= transformer input', at: 4.6 }];
  return (
    <group>
      {grids.map((q, i) => (t >= q.at ? (
        <group key={i}>
          <Cap x={q.x} top={top} w={gw(q.g, cs)} dy={0.22} size={0.12}>{q.cap}</Cap>
          <Cells x={q.x} top={top} cs={cs} g={q.g} mode="div" m={23} numSize={0.11} />
          {['CLS', 'p1', 'p2', 'p3', 'p4'].map((nm, k) => <Label key={nm} position={[q.x + (k + 0.5) * cs, top - 3 * cs - 0.14, 0.1]} size={0.11} color={COL.slate}>{nm}</Label>)}
        </group>
      ) : null))}
      {t >= 2.2 && <Sym at={[-2.95, top - 0.5]}>+</Sym>}
      {t >= 4.4 && <Sym at={[-0.7, top - 0.5]}>=</Sym>}
      {card('add a class token and positions', [
        `CLS starts as [${VIT.cls.map(sgn).join(', ')}] (learned)`, `patch 1 token: [${VIT.emb[1].map(sgn).join(', ')}]`, `+ its position [${VIT.pos[2].map(sgn).join(', ')}]`,
        <>{'= '}{sp(COL.red, `[${VIT.tok[2].map(sgn).join(', ')}]`)}</>, 'position tells the model where',
      ], [0.6, 1.4, 2.8, 4.8, 5.8], 'amber', -0.55)}
    </group>
  );
}
function VtAttend() {
  const t = useSceneTime(), cs = 0.5, top = 1.25, nm = ['CLS', 'p1', 'p2', 'p3', 'p4'];
  const A = r2(VIT.att);
  return (
    <group>
      <Cap x={-4.0} top={top} w={cs * 5} dy={0.25} size={0.12}>how much each token looks at each token</Cap>
      <Cells x={-4.0} top={top} cs={cs} g={A} mode="div" m={0.6} numSize={0.13} reveal={(i) => t >= 0.6 + i * 0.7} />
      {nm.map((q, k) => (
        <group key={q}>
          <Label position={[-4.12, top - (k + 0.5) * cs, 0.1]} size={0.11} color={COL.slate} anchorX="right">{q}</Label>
          <Label position={[-4.0 + (k + 0.5) * cs, top - 5 * cs - 0.14, 0.1]} size={0.11} color={COL.slate}>{q}</Label>
        </group>
      ))}
      {t >= 4.6 && <Win x={-4.0} top={top} cs={cs} r={0} c={0} h={1} w={5} color={COL.vio} />}
      {card('one self-attention row, CLS', [
        `cosine of CLS with each token:`, `[${VIT.sc[0].map((v) => v.toFixed(2)).join(', ')}]`, `softmax → [${A[0].map((v) => v.toFixed(2)).join(', ')}]`,
        `new CLS = Σ weight × token`, <>{'= '}{sp(COL.red, `[${VIT.clsOut.map((v) => v.toFixed(1)).join(', ')}]`)}</>, 'every patch is in reach at once',
      ], [0.8, 1.4, 2.4, 4.6, 5.4, 6.2], 'violet', 0.0)}
    </group>
  );
}
function VtReal() {
  const t = useSceneTime(), cs = 0.15, x0 = -4.9, top = 1.5;
  return (
    <group>
      <Cap x={x0} top={top} w={cs * 14} dy={0.2} size={0.12}>224×224 image = 14×14 patches of 16×16</Cap>
      {Array.from({ length: 14 }, (_, i) => Array.from({ length: 14 }, (_, j) => (
        <R key={`${i}-${j}`} x={x0 + j * cs + 0.01} y={top - (i + 1) * cs + 0.01} w={cs - 0.02} h={cs - 0.02} color={(i * 14 + j) / 196 < T(t, 0.4, 3.0) ? '#2563eb' : '#e2e8f0'} opacity={0.85} z={0.04} />
      )))}
      <Label position={[x0 + cs * 7, top - 14 * cs - 0.2, 0.1]} size={0.12} color={COL.ink}>{`${VIT_B.patches} patches`}</Label>
      {card('ViT-B/16 in numbers', [
        `14 × 14 = ${VIT_B.patches} patches`, `16·16·3 = ${VIT_B.patchDim} numbers each`, `embed 768 → 768: ${n0(VIT_B.embedParams)} weights`, `+ CLS = ${VIT_B.tokens} tokens`,
        `scores per layer: ${VIT_B.tokens}² = ${n0(VIT_B.pairs)}`, `2× the side: ${n0(VIT_B.pairsDouble)} (16×)`,
      ], [2.0, 3.0, 4.0, 5.0, 6.0, 7.0], 'rose', 0.1)}
    </group>
  );
}
export function VitMovie() {
  return <Mv<VtK> keys={['embed', 'tokens', 'attend', 'real']} dur={{ embed: 9, tokens: 8, attend: 8, real: 9 }}
    cap={{ embed: '1 · Cut the picture into patches, flatten one, and multiply by learned weights: that patch is now a token', tokens: '2 · Put a class token in front and add a position vector to every token', attend: '3 · The transformer lets every token look at every other, from the first layer', real: '4 · The real ViT-B/16: 196 patches, 197 tokens' }}
    names={{ embed: '1 patch to token', tokens: '2 CLS + position', attend: '3 attention', real: '4 real size' }} render={(k) => (k === 'embed' ? <VtEmbed /> : k === 'tokens' ? <VtTokens /> : k === 'attend' ? <VtAttend /> : <VtReal />)} />;
}

/* ================= 8. ConvNeXt ================= */
type CxK = 'hand' | 'ladder' | 'stem';
function CxHand() {
  const t = useSceneTime(), s = 0.0042, y = 0.9;
  const bl = [{ w: 96, n: '96', l: 'dw 7×7', c: COL.grn }, { w: 96, n: '96', l: 'LayerNorm', c: COL.slate }, { w: 384, n: '384', l: '1×1 up ×4', c: COL.blu }, { w: 384, n: '384', l: 'GELU', c: COL.vio }, { w: 96, n: '96', l: '1×1 down', c: COL.blu }];
  let x = -4.9;
  const xs = bl.map((b) => { const v = x; x += b.w * s + 0.28; return v; });
  return (
    <group>
      {bl.map((b, i) => (T(t, 0.4 + i * 0.7, 0.9 + i * 0.7) > 0 ? (
        <group key={i}>
          <Slab x={xs[i]} y={y - 0.3} w={b.w * s} h={0.6} color={b.c} label={b.n} size={0.11} />
          <Label position={[xs[i] + (b.w * s) / 2, y + 0.5 + (i % 2) * 0.2, 0.1]} size={0.1} color={COL.ink}>{b.l}</Label>
          {i > 0 && <Arrow a={[xs[i - 1] + bl[i - 1].w * s + 0.02, y]} b={[xs[i] - 0.02, y]} />}
        </group>
      ) : null))}
      {t >= 4.4 && <>
        <Seg a={[xs[0] + 0.1, y - 0.35]} b={[xs[0] + 0.1, 0.2]} color={COL.vio} width={2} />
        <Seg a={[xs[0] + 0.1, 0.2]} b={[xs[4] + 0.2, 0.2]} color={COL.vio} width={2} />
        <Seg a={[xs[4] + 0.2, 0.2]} b={[xs[4] + 0.2, y - 0.35]} color={COL.vio} width={2} />
        <Label position={[-2.4, 0.0, 0.1]} size={0.11} color={COL.vio}>skip, as in ResNet</Label>
      </>}
      {card('one block, 96 channels', [
        `7×7 depthwise: 49·96 = ${n0(CNX.dw)}`, `7×7 full conv would be 49·96·96 = ${n0(CNX.full7)}`, <>{'that is '}{sp(COL.red, `${CNX.ratio7}× more`)}</>,
        `1×1 up: 96·384 = ${n0(CNX.up)}`, `1×1 down: 384·96 = ${n0(CNX.down)}`, <>{'block = '}{sp(COL.grn, n0(CNX.block))}{' weights'}</>,
      ], [1.0, 2.0, 2.9, 3.6, 4.4, 5.4], 'teal', -0.55)}
    </group>
  );
}
function CxLadder() {
  const t = useSceneTime(), sc = 0.65, x0 = -1.6;
  return (
    <group>
      <Label position={[-1.4, 1.78, 0.1]} size={0.13} color="#334155">ImageNet top-1 (%), approximate, after each change</Label>
      {LADDER.map((s, i) => {
        const y = 1.45 - i * 0.36, g = T(t, 0.4 + i * 0.7, 1.0 + i * 0.7);
        return (
          <group key={s.n}>
            <Label position={[x0 - 0.1, y, 0.1]} size={0.11} color={COL.ink} anchorX="right">{s.n}</Label>
            <R x={x0} y={y - 0.12} w={(s.top1 - 75) * sc * g} h={0.24} color={i === 0 ? COL.slate : i === LADDER.length - 1 ? COL.red : COL.blu} opacity={0.9} z={0.05} />
            {g > 0.95 && <Label position={[x0 + (s.top1 - 75) * sc + 0.1, y, 0.1]} size={0.12} color={COL.ink} anchorX="left">{s.top1.toFixed(1)}</Label>}
          </group>
        );
      })}
    </group>
  );
}
function CxStem() {
  const t = useSceneTime(), y1 = 0.8, y2 = -0.7;
  const a = outSize(224, 7, 3, 2), b = outSize(a, 3, 1, 2), c = outSize(224, 4, 0, 4);
  return (
    <group>
      <Label position={[-4.9, y1 + 0.75, 0.1]} size={0.12} color={COL.slate} anchorX="left">ResNet stem</Label>
      <Slab x={-4.9} y={y1 - 0.5} w={1.0} h={1.0} color="#64748b" label="224²×3" />
      <Arrow a={[-3.85, y1]} b={[-3.35, y1]} /><Label position={[-3.6, y1 + 0.2, 0.1]} size={0.1} color={COL.org}>7×7 s2</Label>
      <Slab x={-3.3} y={y1 - 0.35} w={0.7} h={0.7} color="#2563eb" label={`${a}²×64`} />
      <Arrow a={[-2.55, y1]} b={[-2.1, y1]} /><Label position={[-2.3, y1 + 0.2, 0.1]} size={0.1} color={COL.org}>pool s2</Label>
      <Slab x={-2.05} y={y1 - 0.25} w={0.7} h={0.5} color="#0d9488" label={`${b}²×64`} />
      <Label position={[-4.9, y2 + 0.75, 0.1]} size={0.12} color={COL.slate} anchorX="left">ConvNeXt stem</Label>
      <Slab x={-4.9} y={y2 - 0.5} w={1.0} h={1.0} color="#64748b" label="224²×3" />
      <Arrow a={[-3.85, y2]} b={[-2.1, y2]} /><Label position={[-3.0, y2 + 0.2, 0.1]} size={0.1} color={COL.org}>4×4, stride 4</Label>
      <Slab x={-2.05} y={y2 - 0.25} w={0.7} h={0.5} color="#0d9488" label={`${c}²×96`} />
      {t > 5 && <Label position={[-0.4, 0.05, 0.1]} size={0.12} color={COL.ink}>both reach 56 × 56</Label>}
      {card('count the stem', [
        `ResNet: (224 + 6 − 7) ÷ 2 + 1 = ${a}`, `then (${a} + 2 − 3) ÷ 2 + 1 = ${b}`, `7·7·3·64 + 64 = ${n0(7 * 7 * 3 * 64 + 64)}`,
        `ConvNeXt: (224 − 4) ÷ 4 + 1 = ${c}`, `4·4·3·96 + 96 = ${n0(CNX.stemParams)}`, 'patches that do not overlap, as in ViT',
      ], seq(0.8, 0.9, 6), 'amber', 0.0)}
    </group>
  );
}
export function ConvNeXtMovie() {
  return <Mv<CxK> keys={['hand', 'ladder', 'stem']} dur={{ hand: 8, ladder: 8, stem: 8 }}
    cap={{ hand: '1 · The ConvNeXt block: a ViT-style layout built from convolutions, with a cheap 7×7 depthwise filter', ladder: '2 · Start from ResNet-50 and borrow one idea at a time; accuracy climbs from 76 to 82', stem: '3 · One borrowed idea in detail: cut the image into patches, like ViT' }}
    names={{ hand: '1 the block', ladder: '2 the ladder', stem: '3 patchify stem' }} render={(k) => (k === 'hand' ? <CxHand /> : k === 'ladder' ? <CxLadder /> : <CxStem />)} />;
}

/* ================= 9. accuracy vs cost ================= */
type ChK = 'hand' | 'params' | 'flops';
function ChHand() {
  const t = useSceneTime(), { a, b } = COMPARE;
  return (
    <group>
      {[a, b].map((m, i) => (
        <Slab key={m.n} x={-4.8 + i * 3.0} y={-0.2} w={2.6} h={1.5} color={m.color} label={m.n} size={0.15} op={0.18} above />
      ))}
      {[a, b].map((m, i) => <Label key={m.n} position={[-3.5 + i * 3.0, 0.7, 0.1]} size={0.12} color={COL.ink}>{`${m.top1}% top-1`}</Label>)}
      {[a, b].map((m, i) => <Label key={m.n + 'p'} position={[-3.5 + i * 3.0, 0.45, 0.1]} size={0.12} color={COL.ink}>{`${m.p}M weights`}</Label>)}
      {[a, b].map((m, i) => <Label key={m.n + 'g'} position={[-3.5 + i * 3.0, 0.2, 0.1]} size={0.12} color={COL.ink}>{`${m.g} G mult-adds`}</Label>)}
      {t > 5 && <Label position={[-2.0, -0.6, 0.1]} size={0.13} color={COL.red}>the older, bigger model is worse on both axes</Label>}
      {card('accuracy per cost', [
        `${a.n}: ${a.top1} ÷ ${a.g} = ${COMPARE.perA.toFixed(0)} points per G`, `${b.n}: ${b.top1} ÷ ${b.g} = ${COMPARE.perB.toFixed(1)} points per G`, `${b.n} needs ${COMPARE.fewerG.toFixed(0)}× the multiply-adds`,
        `and ${COMPARE.fewerP.toFixed(0)}× the weights`, `for ${(a.top1 - b.top1).toFixed(1)} points less accuracy`,
      ], [1.0, 2.0, 3.2, 4.0, 4.8], 'amber', 0.1)}
    </group>
  );
}
type Off = Record<string, [number, number]>;
const OFF_P: Off = {
  AlexNet: [-0.1, 0.17], 'VGG-16': [0, -0.2], GoogLeNet: [0.1, -0.15], 'ResNet-18': [0.1, 0.17], 'ResNet-50': [-0.1, 0.16], 'ResNet-152': [0.1, -0.15],
  MobileNetV1: [0.1, -0.4], MobileNetV2: [0.1, 0.17], 'EfficientNet-B0': [0.1, 0.1], 'ViT-B/16': [0, 0.2], 'ConvNeXt-T': [0, 0.2],
};
const OFF_F: Off = {
  AlexNet: [0.1, -0.15], 'VGG-16': [0, -0.2], GoogLeNet: [-0.1, -0.28], 'ResNet-18': [0.1, -0.17], 'ResNet-50': [-0.1, 0.16], 'ResNet-152': [-0.1, -0.17],
  MobileNetV1: [0.1, -0.17], MobileNetV2: [0.1, 0.2], 'EfficientNet-B0': [0.1, 0.12], 'ViT-B/16': [0, 0.2], 'ConvNeXt-T': [0, 0.2],
};
function ChScatter({ x }: { x: 'params' | 'flops' }) {
  const t = useSceneTime();
  const lg = (m: Model) => Math.log10(x === 'params' ? m.p : m.g);
  const b: Bx = x === 'params'
    ? { x0: -4.7, y0: -1.3, w: 9.3, h: 2.8, xr: [0.4, 2.3], yr: [55, 85] }
    : { x0: -4.7, y0: -1.3, w: 9.3, h: 2.8, xr: [-0.6, 1.4], yr: [55, 85] };
  const xt: [number, string][] = x === 'params' ? [[0.48, '3M'], [1, '10M'], [1.7, '50M'], [2, '100M']] : [[-0.52, '0.3'], [0, '1'], [0.7, '5'], [1, '10']];
  const order = [...MODELS].sort((a, c) => a.year - c.year);
  return (
    <Axes b={b} title="ImageNet top-1 (%), approximate published numbers" xl={x === 'params' ? 'parameters (log scale)' : 'billions of multiply-adds per image (log scale)'} xt={xt} yt={[60, 65, 70, 75, 80]} grid>
      {order.map((m, i) => {
        const on = T(t, 0.4 + i * 0.55, 0.8 + i * 0.55);
        if (on <= 0) return null;
        const p: [number, number] = [bx(b, lg(m)), by(b, m.top1)], [dx, dy] = (x === 'params' ? OFF_P : OFF_F)[m.n];
        return (
          <group key={m.n}>
            <Dot p={p} r={0.07 + 0.05 * on} color={m.color} />
            <Label position={[p[0] + dx, p[1] + dy, 0.1]} size={0.11} color={m.color} anchorX={dx > 0 ? 'left' : dx < 0 ? 'right' : 'center'}>{`${m.n} ${m.top1}`}</Label>
          </group>
        );
      })}
    </Axes>
  );
}
export function ChartMovie() {
  return <Mv<ChK> keys={['hand', 'params', 'flops']} dur={{ hand: 7, params: 9, flops: 9 }}
    cap={{ hand: '1 · Compare two models on one line of arithmetic: accuracy per billion multiply-adds', params: '2 · Accuracy against weights: the best models are up and to the left', flops: '3 · Accuracy against compute: the same story, and the efficient designs stand out' }}
    names={{ hand: '1 two models', params: '2 vs weights', flops: '3 vs compute' }} render={(k) => (k === 'hand' ? <ChHand /> : <ChScatter x={k} />)} />;
}

/* ================= 10. choosing ================= */
type CzK = 'phone' | 'laptop' | 'server';
function CzScene({ k }: { k: CzK }) {
  const t = useSceneTime(), B = BUDGETS.find((q) => q.id === k)!;
  const rows = [...MODELS].sort((a, c) => a.g - c.g), sc = 0.15, x0 = -3.3, g = T(t, 0.4, 2.8);
  return (
    <group>
      <Label position={[-1.6, 1.8, 0.1]} size={0.12} color="#334155">multiply-adds per image (G); line = the budget</Label>
      {rows.map((m, i) => {
        const y = 1.45 - i * 0.29, fit = m.g <= B.g, best = m.n === B.best.n;
        return (
          <group key={m.n}>
            <Label position={[x0 - 0.1, y, 0.1]} size={0.11} color={best ? COL.red : COL.ink} anchorX="right">{m.n}</Label>
            <R x={x0} y={y - 0.1} w={Math.max(0.03, m.g * sc * g)} h={0.2} color={fit ? (best ? COL.red : COL.grn) : '#cbd5e1'} opacity={0.95} z={0.05} />
            {g > 0.95 && <Label position={[0.15, y, 0.1]} size={0.1} color={COL.slate} anchorX="left">{`${m.g} · ${m.top1}%`}</Label>}
          </group>
        );
      })}
      <Seg a={[x0 + B.g * sc, 1.65]} b={[x0 + B.g * sc, -1.75]} color={COL.red} width={2.4} dashed />
      {card(`budget: ${B.name}`, [
        `${B.rate} G/s ÷ ${B.fps} frames/s`, <>{'= '}{sp(COL.red, `${B.g.toFixed(2)} G per image`)}</>, `${B.fits.length} of ${MODELS.length} models fit`,
        <>{'best that fits: '}{sp(COL.red, B.best.n)}</>, `${B.best.top1}% top-1`,
      ], [0.8, 1.6, 2.6, 3.6, 4.2], 'rose', 0.3)}
    </group>
  );
}
export function ChooseMovie() {
  return <Mv<CzK> keys={['phone', 'laptop', 'server']} dur={{ phone: 7, laptop: 7, server: 7 }}
    cap={{ phone: '1 · A phone that can do 15 billion multiply-adds a second, at 30 frames a second', laptop: '2 · A laptop CPU: ten times the budget', server: '3 · A server GPU: the budget stops being the limit' }}
    names={{ phone: '1 phone', laptop: '2 laptop', server: '3 server' }} render={(k) => <CzScene k={k} />} />;
}

/* ================= 11. recap ================= */
type RcK = 'ideas' | 'quiz';
function RcIdeas() {
  const t = useSceneTime();
  const rows: [string, string, string][] = [
    ['LeNet', `${n0(156)} weights in layer 1`, '#64748b'], ['AlexNet', `${n0(34944)} weights in layer 1`, '#ea580c'], ['VGG', 'two 3×3 = 73,728 vs one 5×5 = 102,400', '#2563eb'],
    ['Inception', '153,600 → 15,872 weights', '#0d9488'], ['ResNet', 'y = F(x) + x = [6, 0, 3]', '#7c3aed'], ['MobileNet', `${SEP_LAYER.ratio.toFixed(1)}× fewer multiply-adds`, '#16a34a'],
    ['EfficientNet', `1.2 × 1.1² × 1.15² = ${EFF_BASE.toFixed(2)}`, '#d97706'], ['ViT', `${VIT_B.patches} patches + CLS = ${VIT_B.tokens} tokens`, '#dc2626'], ['ConvNeXt', '76.1 → 82.0 by borrowing ideas', '#0891b2'],
  ];
  return (
    <group>
      {rows.map(([a, b, c], i) => (T(t, 0.4 + i * 0.7, 0.9 + i * 0.7) > 0 ? (
        <group key={a}>
          <Dot p={[-4.8, 1.7 - i * 0.4]} r={0.08} color={c} />
          <Label position={[-4.6, 1.7 - i * 0.4, 0.1]} size={0.14} color={c} anchorX="left">{a}</Label>
          <Label position={[-3.0, 1.7 - i * 0.4, 0.1]} size={0.13} color={COL.ink} anchorX="left">{b}</Label>
        </group>
      ) : null))}
    </group>
  );
}
function RcQuiz() {
  const t = useSceneTime(), tok = (384 / 16) ** 2, sep = 1 / 64 + 1 / 9, cs = 0.075;
  const bars = [{ n: 'standard 3×3', v: 1, c: COL.red, y: 0.55 }, { n: 'separable', v: sep, c: COL.grn, y: 0.2 }, { n: 'one 5×5', v: 1, c: COL.slate, y: -0.5 }, { n: 'two 3×3', v: 2 * 9 / 25, c: COL.blu, y: -0.85 }];
  return (
    <group>
      <Cap x={-4.9} top={1.3} w={cs * 24} dy={0.2} size={0.12}>384×384 image, 24×24 patches</Cap>
      {Array.from({ length: 24 }, (_, i) => Array.from({ length: 24 }, (_, j) => (
        <R key={`${i}-${j}`} x={-4.9 + j * cs + 0.006} y={1.3 - (i + 1) * cs + 0.006} w={cs - 0.012} h={cs - 0.012} color={(i * 24 + j) / 576 < T(t, 0.3, 2.5) ? COL.blu : '#e2e8f0'} opacity={0.85} z={0.04} />
      )))}
      <Label position={[-4.9 + cs * 12, 1.3 - 24 * cs - 0.18, 0.1]} size={0.11} color={COL.ink}>{`${tok} patches + CLS`}</Label>
      <Label position={[-2.7, 0.95, 0.1]} size={0.11} color={COL.slate} anchorX="left">cost relative to standard, 64 → 64</Label>
      {bars.map((b, i) => (
        <group key={b.n}>
          <Label position={[-2.7, b.y + 0.02, 0.1]} size={0.11} color={COL.ink} anchorX="left">{b.n}</Label>
          <R x={-1.3} y={b.y - 0.1} w={1.5 * b.v * T(t, 2.6 + i * 0.5, 3.4 + i * 0.5)} h={0.2} color={b.c} opacity={0.9} z={0.05} />
        </group>
      ))}
      <Label position={[-2.7, -0.18, 0.1]} size={0.11} color={COL.slate} anchorX="left">weights, 5×5 view</Label>
      {card('three quick checks', [
        `(384 ÷ 16)² = ${tok}, plus CLS = ${tok + 1} tokens`, `1/64 + 1/9 = ${sep.toFixed(4)}: ${(1 / sep).toFixed(1)}× fewer`,
        `5×5: ${n0(25 * 64 * 64)} vs two 3×3: ${n0(2 * 9 * 64 * 64)}`, `phone budget 0.5 G → EfficientNet-B0`,
      ], seq(0.6, 1.2, 4), 'teal', 0.1)}
    </group>
  );
}
export function RecapMovie() {
  return <Mv<RcK> keys={['ideas', 'quiz']} dur={{ ideas: 8, quiz: 8 }}
    cap={{ ideas: '1 · Nine ideas, each with the one number that proves it', quiz: '2 · Three questions answered with the same arithmetic' }}
    names={{ ideas: '1 the nine ideas', quiz: '2 quick checks' }} render={(k) => (k === 'ideas' ? <RcIdeas /> : <RcQuiz />)} />;
}
