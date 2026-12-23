/**
 * Generative models, part C: reverse diffusion and the noise-prediction loss, the comparison, the recap.
 */
import { Arrow, Axes, Bar, COL, Dot, Label, Mv, R, Seg, Slab, T, bx, by, card, seq, sp, useSceneTime, type Bx } from './GenKit';
import { Poly } from './ProbKit';
import { AR, CMP, DATA, DIFF, GAN, KL_CASES, REV, T as TT, VAE, X1, FLOW, n2, n3, sg2, sg3 } from './gmStoryData';

/* ================= 8. reverse diffusion ================= */
type RK = 'hand' | 'walk' | 'land';
const D = DIFF;
function RevHand() {
  const t = useSceneTime(), b: Bx = { x0: -4.8, y0: -1.2, w: 5.7, h: 1.2, xr: [-3, 3], yr: [0, 1] };
  const mk = (v: number, c: string, name: string, lvl: number, hollow = false) => (
    <group key={name}>
      <Dot p={[bx(b, v), by(b, 0.5)]} r={0.12} color={c} />{hollow && <Dot p={[bx(b, v), by(b, 0.5)]} r={0.06} color="#ffffff" z={0.12} />}
      <Label position={[bx(b, v), by(b, 0.5) + 0.3 + lvl * 0.28, 0.1]} size={0.115} color={c}>{`${name} ${sg2(v)}`}</Label>
    </group>
  );
  return (
    <group>
      <Label position={[-2.2, 1.38, 0.1]} size={0.13} color="#334155">the same number line, one example</Label>
      <Axes b={b} xt={[-2, -1, 0, 1, 2]} yt={[]} grid={false}>
        {mk(D.x0, COL.grn, 'true x0', 0)}
        {t >= 1.2 && mk(D.xt, COL.red, `noisy x_${D.t}`, 1)}
        {t >= 5.0 && mk(D.x0hat, COL.blu, 'guessed x0', 2, true)}
        {t >= 6.6 && mk(D.mean, COL.vio, `one step back, x_${D.t - 1}`, 3, true)}
      </Axes>
      {card('train: predict the noise', [
        `we mixed in ε = ${sg2(D.eps)}`, `the network guesses ε̂ = ${sg2(D.guess)} (made-up)`, <>{`loss = (${sg2(D.eps)} − ${sg2(D.guess)})² = `}{sp(COL.red, n3(D.loss))}</>,
        `undo: x0 ≈ (x_${D.t} − √(1−ᾱ)·ε̂) ÷ √ᾱ`, `= (${sg2(D.xt)} − ${n3(D.sn)}·${sg2(D.guess)}) ÷ ${n3(D.sa)} = ${sg2(D.x0hat)}`, `step back: ${n3(1 / Math.sqrt(D.alpha))}·(x_${D.t} − ${n3(D.beta / D.sn)}·ε̂)`, `= ${sg3(D.mean)}`,
      ], [1.2, 2.0, 2.8, 4.4, 5.0, 6.0, 6.6], 'rose', -1.1)}
    </group>
  );
}
function RevWalk() {
  const t = useSceneTime(), b: Bx = { x0: -4.8, y0: -1.3, w: 5.7, h: 2.6, xr: [0, TT], yr: [-3.5, 3.5] };
  const upto = T(t, 0.4, 7.0) * TT;
  const nx = Math.floor(upto);
  return (
    <group>
      <Axes b={b} title="8 noise draws walked back with the ideal predictor" xl="steps taken →" xt={[0, 2, 4, 6, 8, 10]} yt={[-2, 0, 2]} grid>
        {REV.show.map((p, i) => <Poly key={i} b={b} xy={p.map((v, k) => [k, v] as [number, number]).filter(([k]) => k <= nx)} color={p[p.length - 1] < 0 ? COL.blu : COL.org} width={2} />)}
        {X1.map((x, i) => <Seg key={i} a={[bx(b, TT), by(b, x)]} b={[bx(b, TT) + 0.12, by(b, x)]} color="#0f172a" width={2.4} />)}
      </Axes>
      {card('how the walk is computed', [`x_(t−1) = (x_t − β/√(1−ᾱ)·ε̂) ÷ √α + noise`, `ε̂ = exact best guess for our 12 values`, `(computed from them, not a trained net)`, `start: draws from N(0,1)`, `black ticks: the 12 training values`, `a real network cannot copy them exactly`], seq(1.0, 1.0, 6), 'blue', 0.1)}
    </group>
  );
}
function RevLand() {
  const t = useSceneTime(), bins = Array.from({ length: 12 }, (_, i) => -3 + i * 0.5);
  const hist = (v: number[]) => bins.map((lo) => v.filter((x) => x >= lo && x < lo + 0.5).length);
  const h = hist(REV.many), g = T(t, 0.5, 3.5), sc = 1.7 / Math.max(...h);
  return (
    <group>
      <Label position={[-2.7, 1.38, 0.1]} size={0.13} color="#334155">where 400 walks end (bar = how many)</Label>
      {h.map((c, i) => <R key={i} x={-4.8 + i * 0.5} y={-1.1} w={0.44} h={c * sc * g} color={bins[i] < 0 ? COL.blu : COL.org} opacity={0.9} z={0.05} />)}
      {bins.map((v, i) => (i % 2 === 0 ? <Label key={i} position={[-4.8 + i * 0.5, -1.3, 0.1]} size={0.1} color="#64748b">{String(v)}</Label> : null))}
      {X1.map((x, i) => <Dot key={i} p={[-4.8 + (x + 3) * 1.0 + 0.0, -1.0]} r={0.05} color="#0f172a" />)}
      {card('did it land on the data?', [`within 0.4 of a training value:`, <>{`  after 10 steps: `}{sp(COL.grn, `${(REV.nearTrain * 100).toFixed(0)}%`)}</>, `  pure noise (before): ${(REV.noiseNear * 100).toFixed(0)}%`, `ended on the negative side: ${(REV.negShare * 100).toFixed(0)}%`, `training values on that side: ${(REV.dataNeg * 100).toFixed(0)}%`, `caveat: this predictor knows the 12 values`], seq(3.6, 0.9, 6), 'green', 0.1)}
    </group>
  );
}
export function RevMovie() {
  return <Mv<RK> keys={['hand', 'walk', 'land']} dur={{ hand: 10, walk: 9, land: 10 }}
    cap={{ hand: '1 · Predict the noise: the loss is a squared difference, and a good guess lets you step back toward the data', walk: '2 · Start from noise and repeat the step: eight walks end near the training values', land: '3 · Four hundred walks: nearly all end on the data and split between the two clusters like it' }}
    names={{ hand: '1 the loss', walk: '2 walking back', land: '3 where they land' }} render={(k) => (k === 'hand' ? <RevHand /> : k === 'walk' ? <RevWalk /> : <RevLand />)} />;
}

/* ================= 9. comparison ================= */
type CK = 'hand' | 'chart' | 'table';
function CmpHand() {
  const t = useSceneTime();
  return (
    <group>
      <Label position={[-3.0, 1.38, 0.1]} size={0.13} color="#334155">network passes to make one toy point (each square = one pass)</Label>
      {CMP.evals.map((e, i) => {
        const y = 0.85 - i * 0.55, on = t >= 0.6 + i * 0.9;
        return on ? (
          <group key={e.id}>
            <Label position={[-4.9, y, 0.1]} size={0.12} color={COL.ink} anchorX="left">{e.n}</Label>
            {Array.from({ length: e.toy }, (_, k) => <R key={k} x={-3.3 + k * 0.3} y={y - 0.11} w={0.22} h={0.22} color="#7c3aed" opacity={0.9} z={0.05} />)}
            <Label position={[-3.3 + e.toy * 0.3 + 0.1, y, 0.1]} size={0.11} color="#475569" anchorX="left">{`${e.toy}  ${e.why}`}</Label>
          </group>
        ) : null;
      })}
      {card('what each sample costs', [`autoregressive: 2 coordinates → 2`, `VAE, GAN, flow: 1 pass each`, `diffusion: T = ${TT} steps → ${TT}`, `a 28×28 image: ${CMP.pixels28} passes (autoregressive)`, `DDPM paper used T = ${CMP.ddpmSteps} steps`, `fast samplers cut that to tens`], seq(1.0, 0.9, 6), 'amber', 0.1)}
    </group>
  );
}
function CmpChart() {
  const t = useSceneTime(), b: Bx = { x0: -4.8, y0: -1.3, w: 5.7, h: 2.5, xr: [0, 5], yr: [0, 3.2] };
  const vals = [{ n: 'autoreg.', v: CMP.pixels28, c: '#2563eb' }, { n: 'VAE', v: 1, c: '#16a34a' }, { n: 'GAN', v: 1, c: '#dc2626' }, { n: 'flow', v: 1, c: '#d97706' }, { n: 'diffusion', v: CMP.ddpmSteps, c: '#7c3aed' }];
  return (
    <group>
      <Axes b={b} title="passes per 28×28 image (log scale; diffusion as in DDPM)" yt={[[0, '1'], [1, '10'], [2, '100'], [3, '1000']]} grid>
        {vals.map((x, i) => {
          const g = T(t, 0.5 + i * 0.8, 1.2 + i * 0.8), h = Math.max(0.03, (by(b, Math.log10(x.v)) - by(b, 0))) * g;
          return <group key={x.n}><R x={bx(b, i + 0.2)} y={b.y0} w={0.62} h={h} color={x.c} opacity={0.9} z={0.05} />{g > 0.9 && <Label position={[bx(b, i + 0.5), b.y0 + h + 0.13, 0.1]} size={0.12} color={COL.ink}>{String(x.v)}</Label>}<Label position={[bx(b, i + 0.5), b.y0 - 0.17, 0.1]} size={0.11} color={x.c}>{x.n}</Label></group>;
        })}
      </Axes>
      {card('speed and exact likelihood', [`likelihood on our 12 points:`, `autoregressive: ${n2(AR.bits)} bits/point, exact`, `flow: exact density (area ${n3(FLOW.area)})`, `VAE, diffusion: a bound (the loss)`, `GAN: no likelihood at all`], seq(4.4, 0.8, 5), 'teal', 0.1)}
    </group>
  );
}
const TAB = [
  { n: 'autoregressive', c: '#2563eb', cells: ['exact', 'high quality', 'slow: one pass per piece'] },
  { n: 'VAE', c: '#16a34a', cells: ['a bound', 'often blurry', 'fast: one pass'] },
  { n: 'GAN', c: '#dc2626', cells: ['none', 'sharp, can drop modes', 'fast: one pass'] },
  { n: 'flow', c: '#d97706', cells: ['exact', 'good, rigid layers', 'fast: one pass'] },
  { n: 'diffusion', c: '#7c3aed', cells: ['a bound', 'very high quality', 'slow: many steps'] },
];
function CmpTable() {
  const t = useSceneTime(), heads = ['likelihood', 'sample quality', 'speed'];
  return (
    <group>
      <Label position={[-2.6, 1.38, 0.1]} size={0.12} color={COL.red}>rough general ratings, not measured here</Label>
      {heads.map((h, j) => <Label key={h} position={[-3.2 + j * 1.3, 1.0, 0.1]} size={0.12} color="#334155" anchorX="left">{h}</Label>)}
      {TAB.map((r, i) => (t >= 0.6 + i * 0.9 ? (
        <group key={r.n}>
          <Slab x={-4.95} y={0.55 - i * 0.55 - 0.2} w={1.35} h={0.4} color={r.c} label={r.n} size={0.1} />
          {r.cells.map((c, j) => <Label key={j} position={[-3.2 + j * 1.3, 0.55 - i * 0.55, 0.1]} size={0.1} color={COL.ink} anchorX="left" maxWidth={1.25}>{c}</Label>)}
        </group>
      ) : null))}
      {card('choosing', ['need a probability: autoregressive', 'or flow', 'need speed and sharp: GAN', 'need quality and stability: diffusion', 'need a small code: VAE'], seq(1.5, 0.9, 5), 'violet', 0.1)}
    </group>
  );
}
export function CmpMovie() {
  return <Mv<CK> keys={['hand', 'chart', 'table']} dur={{ hand: 8, chart: 9, table: 9 }}
    cap={{ hand: '1 · Count the passes needed to draw one toy point with each family', chart: '2 · At a real image size the gap is a factor of a thousand, and only some methods give a likelihood', table: '3 · The whole trade-off in one table (rough ratings)' }}
    names={{ hand: '1 passes per sample', chart: '2 at image size', table: '3 the table' }} render={(k) => (k === 'hand' ? <CmpHand /> : k === 'chart' ? <CmpChart /> : <CmpTable />)} />;
}

/* ================= 10. recap ================= */
type QK = 'numbers' | 'map';
function RecapNumbers() {
  const t = useSceneTime();
  const rows = [
    { n: 'count', v: `p(LL) = ${n3(AR.joint[0])}`, c: '#2563eb' }, { n: 'VAE', v: `z = ${sg3(VAE.z)}, loss ${n3(VAE.loss)}`, c: '#16a34a' }, { n: 'GAN', v: `loss_D ${n3(GAN.first.lossD)}, loss_G ${n3(GAN.first.lossG)}`, c: '#dc2626' },
    { n: 'flow', v: `p_X(2) = ${n3(FLOW.px)}`, c: '#d97706' }, { n: 'diffusion', v: `x_4 = ${sg3(DIFF.xt)}, loss ${n3(DIFF.loss)}`, c: '#7c3aed' },
  ];
  return (
    <group>
      <Label position={[-3.0, 1.38, 0.1]} size={0.13} color="#334155">the one number each recipe produced for our example</Label>
      {rows.map((r, i) => (t >= 0.5 + i * 0.8 ? <group key={r.n}><Slab x={-4.9} y={0.85 - i * 0.62 - 0.22} w={1.3} h={0.44} color={r.c} label={r.n} size={0.12} /><Label position={[-3.4, 0.85 - i * 0.62, 0.1]} size={0.13} color={COL.ink} anchorX="left">{r.v}</Label></group> : null))}
      {card('what to remember', ['generate = learn p(x), then draw', 'chain rule: p(x) from conditionals', 'z = mean + σ·ε, loss = recon + KL', 'game, change of variables, denoising'], seq(1.0, 0.9, 4), 'amber', 0.1)}
    </group>
  );
}
function RecapMap() {
  const t = useSceneTime();
  return (
    <group>
      <Label position={[-3.0, 1.38, 0.1]} size={0.13} color="#334155">the kind of arithmetic each recipe needs</Label>
      {[['autoregressive', 'divide counts, multiply', '#2563eb'], ['VAE', 'add, KL on two numbers', '#16a34a'], ['GAN', 'sigmoid and logs, two losses', '#dc2626'], ['flow', 'divide by the stretch', '#d97706'], ['diffusion', 'mix with noise, square the error', '#7c3aed']].map(([n, d, c], i) => (t >= 0.5 + i * 0.8 ? <group key={n}><Slab x={-4.9} y={0.85 - i * 0.62 - 0.22} w={1.4} h={0.44} color={c} label={n} size={0.12} /><Arrow a={[-3.45, 0.85 - i * 0.62]} b={[-3.15, 0.85 - i * 0.62]} /><Label position={[-3.1, 0.85 - i * 0.62, 0.1]} size={0.125} color={COL.ink} anchorX="left">{d}</Label></group> : null))}
      {card('check yourself below', ['six questions, answers under each', `KL on our four cases: ${KL_CASES.map((c) => n2(c.kl)).join(', ')}`], [1.0, 2.0], 'teal', 0.1)}
    </group>
  );
}
export function RecapMovie() {
  return <Mv<QK> keys={['numbers', 'map']} dur={{ numbers: 8, map: 8 }}
    cap={{ numbers: '1 · One example, five recipes, five numbers: the whole lesson as results', map: '2 · And the kind of arithmetic each one asks for' }}
    names={{ numbers: '1 the numbers', map: '2 the arithmetic' }} render={(k) => (k === 'numbers' ? <RecapNumbers /> : <RecapMap />)} />;
}
void Bar; void DATA; void Slab;
