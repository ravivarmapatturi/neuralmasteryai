/**
 * Advanced-architectures story, part 3: a Q-learning update, the clipped policy gradient, group-relative advantages and the
 * contrastive loss behind SimCLR and CLIP. Order in each movie: arithmetic on one example, the picture, the general view.
 * Numbers: advArchStoryData.ts.
 */
import { Axes, CAM, CARD, C, CycleMovie, Grid, HBar, Label, Poly, Seg, StepCard, bx, by, ease, fx, rows, seg, seqCol, sp, useSceneTime, type Bx } from './AdvKit';
import { BATCH_SIM, CHAIN, CON, DQN, GRPO, PPO } from './advArchStoryData';

const T = (t: number, a: number, b: number) => ease(seg(t, a, b));
const ACT = ['left', 'stay', 'right'];

/* ================= 9. Q-learning ================= */
type DqK = 'hand' | 'chain';
function DqnHand() {
  const t = useSceneTime(), d = DQN, done = t > 6.6;
  return (
    <group>
      <Label position={[-3.0, 2.0, 0.1]} size={0.14} color={C.ink}>Q(s, ·): the network's value for each action in state s</Label>
      {d.q.map((v, i) => <HBar key={i} x={-4.0} y={1.45 - i * 0.4} w={3.2} h={0.3} v={i === d.act && done ? d.upd : v} max={4} color={i === d.act ? C.org : '#94a3b8'} label={ACT[i]} text={(i === d.act && done ? d.upd : v).toFixed(2)} />)}
      {t > 1.4 && <Label position={[-3.0, 0.0, 0.1]} size={0.14} color={C.ink}>Q(s′, ·): the values in the state it landed in</Label>}
      {t > 1.4 && d.qn.map((v, i) => <HBar key={i} x={-4.0} y={-0.55 - i * 0.4} w={3.2} h={0.3} v={v} max={4} color={i === d.qn.indexOf(d.best) ? C.grn : '#94a3b8'} label={ACT[i]} text={v.toFixed(2)} />)}
      <StepCard position={[CARD, 0.5, 0]} tone="amber" title="one Q-learning update" times={[0.4, 1.4, 2.8, 4.0, 5.2, 6.6]} rows={rows(
        <>took {sp(C.org, ACT[d.act])}, got reward {d.rew}</>, <>best next value = {sp(C.grn, d.best.toFixed(1))}</>, <>target = {d.rew} + {d.gamma}×{d.best.toFixed(1)} = {sp(C.blu, d.target.toFixed(2))}</>,
        <>error = {d.target.toFixed(2)} − {d.q[d.act].toFixed(2)} = {d.delta.toFixed(2)}</>, <>loss = ½·{d.delta.toFixed(2)}² = {d.loss.toFixed(2)}</>, <>Q ← {d.q[d.act].toFixed(2)} + {d.lr}×{d.delta.toFixed(2)} = {sp(C.org, d.upd.toFixed(2))}</>)} />
    </group>
  );
}
function DqnChain() {
  const t = useSceneTime(), n = CHAIN.snaps.length, k = Math.min(n - 1, Math.floor(Math.max(0, t - 0.4) / 1.5)), v = CHAIN.snaps[k].v;
  return (
    <group>
      <Label position={[-2.6, 2.0, 0.1]} size={0.14} color={C.ink}>{`value of each cell of a corridor after ${CHAIN.snaps[k].ep} practice walks (reward 1 at the right end)`}</Label>
      {Array.from({ length: CHAIN.S - 1 }, (_, s) => (
        <group key={s}>
          <HBar x={-4.0} y={1.45 - s * 0.5} w={3.4} v={v[s]} max={1} color={C.grn} label={`cell ${s + 1}`} text={v[s].toFixed(2)} />
          <Seg a={[-4.0 + CHAIN.best[s] * 3.4, 1.45 - s * 0.5 - 0.05]} b={[-4.0 + CHAIN.best[s] * 3.4, 1.45 - s * 0.5 + 0.31]} color={C.red} width={3} z={0.12} />
        </group>
      ))}
      <Label position={[-2.6, -0.85, 0.1]} size={0.13} color={C.red}>red tick = the true value 0.9 per step from the goal</Label>
      <StepCard position={[CARD, 0.5, 0]} tone="amber" title="values spread backwards" times={[0.6, 2.2, 3.8, 5.4]} rows={rows(
        'the reward is found at the end', 'each update copies a bit of the', 'next cell\'s value, discounted by 0.9', <>after 40 walks: cell 4 = {sp(C.grn, CHAIN.snaps[n - 1].v[3].toFixed(2))}</>)} />
    </group>
  );
}
export function DqnMovie() {
  return (
    <CycleMovie<DqK> keys={['hand', 'chain']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 8.5 : 9.0)}
      name={(k) => (k === 'hand' ? '1 one update by hand' : '2 a corridor, learned')}
      cap={(k) => (k === 'hand' ? '1 · Target = reward + 0.9 × best next value' : '2 · Repeating it spreads value back from the reward')}
      render={(k) => (k === 'hand' ? <DqnHand /> : <DqnChain />)} />
  );
}

/* ================= 10. clipped policy gradient ================= */
type PpK = 'hand' | 'clip' | 'steps';
function PpoHand() {
  const t = useSceneTime(), p = PPO, done = t > 4.6;
  return (
    <group>
      <Label position={[-3.0, 2.0, 0.1]} size={0.14} color={C.ink}>probability of each action: before and after one update</Label>
      {p.pi.map((v, i) => (
        <group key={i}>
          <HBar x={-4.0} y={1.5 - i * 0.8} w={3.2} h={0.26} v={v} max={0.7} color="#94a3b8" label={`a${i + 1} before`} text={v.toFixed(2)} />
          {done && <HBar x={-4.0} y={1.5 - i * 0.8 - 0.3} w={3.2} h={0.26} v={p.pi1[i]} max={0.7} color={i === p.a ? C.org : C.blu} label="after" text={p.pi1[i].toFixed(3)} />}
        </group>
      ))}
      <StepCard position={[CARD, 0.5, 0]} tone="rose" title="a clipped policy update" times={[0.4, 1.6, 3.0, 4.6, 5.8, 7.0]} rows={rows(
        <>sampled a{p.a + 1} (p {p.pi[p.a]}), advantage A = +{p.adv}</>, <>logit change: {p.eta}·A·(1[k=a] − π_k)</>, <>new probs ({p.pi1.map((x) => x.toFixed(3)).join(', ')})</>,
        <>ratio r = {p.pi1[p.a].toFixed(3)} / {p.pi[p.a].toFixed(2)} = {sp(C.org, p.ratio.toFixed(2))}</>, <>r·A = {p.unclipped.toFixed(2)}</>, <>clip(r, 0.8, 1.2)·A = {p.clipped.toFixed(2)}; min = {sp(C.grn, Math.min(p.unclipped, p.clipped).toFixed(2))}</>)} />
    </group>
  );
}
function PpoClip() {
  const t = useSceneTime(), b: Bx = { x0: -5.4, y0: -1.7, w: 6.6, h: 3.4, xr: [0, 2], yr: [-4.2, 4.2] }, p = PPO, g = 2 * T(t, 0.4, 3.6);
  const curve = (A: number) => Array.from({ length: 81 }, (_, i) => i / 40).filter((r) => r <= g).map((r) => [r, p.obj(r, A)] as [number, number]);
  return (
    <group>
      <Axes b={b} title="objective vs ratio r = new / old" xl="ratio r" xt={[0, 0.5, 0.8, 1, 1.2, 1.5, 2]} yt={[-4, -2, 0, 2, 4]} ts={0.11}>
        <Poly b={b} xy={curve(p.adv)} color={C.grn} width={3} />
        <Poly b={b} xy={curve(-p.adv)} color={C.red} width={3} />
      </Axes>
      {t > 4.0 && <Label position={[bx(b, 1.6), by(b, 2.55), 0.1]} size={0.13} color={C.grn}>A = +2: flat above 1.2</Label>}
      {t > 4.0 && <Label position={[bx(b, 0.45), by(b, -2.7), 0.1]} size={0.13} color={C.red}>A = −2: flat below 0.8</Label>}
      <StepCard position={[CARD, 0.5, 0]} tone="rose" title="where the gradient stops" times={[0.6, 2.4, 4.0, 5.4]} rows={rows(
        'objective = min(r·A, clip(r)·A)', <>good action (A &gt; 0): stop at r = {1 + p.eps}</>, <>bad action (A &lt; 0): stop at r = {1 - p.eps}</>, 'so one batch cannot move the policy far')} />
    </group>
  );
}
function PpoSteps() {
  const t = useSceneTime(), p = PPO, x0 = -4.0, w = 3.2, m = 1.6;
  return (
    <group>
      <Label position={[-2.4, 2.0, 0.1]} size={0.14} color={C.ink}>the same sample, updated again and again (A = +2)</Label>
      {p.hist.map((h, i) => (t > 0.5 + i * 1.0 ? <HBar key={i} x={x0} y={1.45 - i * 0.45} w={w} h={0.3} v={h.ratio} max={m} color={h.flows ? C.grn : C.red} label={`update ${i}`} text={`${h.ratio.toFixed(2)}  ${h.flows ? 'gradient on' : 'clipped'}`} /> : null))}
      <Seg a={[x0 + ((1 + p.eps) / m) * w, 1.8]} b={[x0 + ((1 + p.eps) / m) * w, -1.2]} color={C.slate} width={2.5} z={0.12} dashed />
      <Label position={[x0 + ((1 + p.eps) / m) * w, -1.45, 0.1]} size={0.13} color={C.slate}>1.2</Label>
      <StepCard position={[CARD, 0.5, 0]} tone="rose" title="the clip as a brake" times={[0.6, 2.6, 4.6]} rows={rows('ratio climbs with every update', <>past {1 + p.eps}: gradient {sp(C.red, '0')}</>, 'the policy stops drifting away')} />
    </group>
  );
}
export function PpoMovie() {
  return (
    <CycleMovie<PpK> keys={['hand', 'clip', 'steps']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 9.0 : k === 'clip' ? 7.5 : 8.0)}
      name={(k) => (k === 'hand' ? '1 one update by hand' : k === 'clip' ? '2 the clipped objective' : '3 repeated updates')}
      cap={(k) => (k === 'hand' ? '1 · Probability ratio times advantage, with a clip' : k === 'clip' ? '2 · The objective goes flat outside 0.8 to 1.2' : '3 · Once the ratio passes 1.2 the gradient is zero')}
      render={(k) => (k === 'hand' ? <PpoHand /> : k === 'clip' ? <PpoClip /> : <PpoSteps />)} />
  );
}

/* ================= 11. group-relative advantages ================= */
type GrK = 'hand' | 'signal';
function GrpoHand() {
  const t = useSceneTime(), g = GRPO;
  return (
    <group>
      <Label position={[-3.0, 2.0, 0.1]} size={0.14} color={C.ink}>four answers sampled for the same question, scored 0 to 1</Label>
      {g.rw.map((v, i) => (
        <group key={i}>
          <HBar x={-4.0} y={1.45 - i * 0.7} w={3.0} h={0.26} v={v} max={1} color="#94a3b8" label={`answer ${i + 1}`} text={v.toFixed(1)} />
          {t > 4.6 && <HBar x={-4.0} y={1.45 - i * 0.7 - 0.3} w={3.0} h={0.26} v={Math.abs(g.adv[i])} max={2} color={g.adv[i] >= 0 ? C.grn : C.red} label="advantage" text={`${g.adv[i] >= 0 ? '+' : '−'}${Math.abs(g.adv[i]).toFixed(2)}`} />}
        </group>
      ))}
      <StepCard position={[CARD, 0.5, 0]} tone="rose" title="advantage from the group" times={[0.4, 1.6, 2.8, 4.0, 5.2, 6.4]} rows={rows(
        <>mean = {g.rw.join(' + ')} / 4 = {sp(C.blu, g.mean.toFixed(2))}</>, <>deviations: {g.dev.map(fx).join(', ')}</>, <>squares: {g.sq.map((x) => x.toFixed(2)).join(', ')}</>,
        <>variance = {g.vr.toFixed(2)}, std = {g.sd.toFixed(2)}</>, <>A = dev / std = ({g.adv.map(fx).join(', ')})</>, 'no value network needed')} />
    </group>
  );
}
function GrpoSignal() {
  const t = useSceneTime(), g = T(t, 0.3, 2.2);
  return (
    <group>
      <Label position={[-2.4, 2.0, 0.1]} size={0.14} color={C.ink}>{`share of groups where every answer scores the same (pass rate ${GRPO.p})`}</Label>
      {GRPO.none.map((r, i) => <HBar key={i} x={-4.0} y={1.45 - i * 0.5} w={3.2} v={r.v * g} max={1} color={C.vio} label={`G = ${r.G}`} text={r.v.toFixed(3)} />)}
      <StepCard position={[CARD, 0.5, 0]} tone="rose" title="why the group needs size" times={[0.6, 2.4, 4.0]} rows={rows('same scores: all advantages 0', 'no signal, the group is wasted', <>exact: p<sup>G</sup> + (1−p)<sup>G</sup></>)} />
    </group>
  );
}
export function GrpoMovie() {
  return (
    <CycleMovie<GrK> keys={['hand', 'signal']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 8.5 : 7.0)}
      name={(k) => (k === 'hand' ? '1 four answers by hand' : '2 group size')}
      cap={(k) => (k === 'hand' ? '1 · Each answer is judged against its own group' : '2 · Small groups often carry no signal')}
      render={(k) => (k === 'hand' ? <GrpoHand /> : <GrpoSignal />)} />
  );
}

/* ================= 12. contrastive learning ================= */
type CoK = 'hand' | 'matrix' | 'batch';
const names = (p: string) => [1, 2, 3].map((i) => `${p} ${i}`);
function ConHand() {
  const c = CON, b: Bx = { x0: -4.9, y0: -1.7, w: 3.4, h: 3.4, xr: [-1.2, 1.2], yr: [-1.2, 1.2] }, d = (v: number) => (v * Math.PI) / 180;
  const U = (deg: number, r = 1): [number, number] => [bx(b, r * Math.cos(d(deg))), by(b, r * Math.sin(d(deg)))], O: [number, number] = [bx(b, 0), by(b, 0)];
  const r0 = c.rows[0];
  return (
    <group>
      <Axes b={b} title="image (solid) and text (dashed) directions" grid={false} ts={0.1}>
        <Poly b={b} xy={Array.from({ length: 73 }, (_, i) => [Math.cos((i / 72) * 2 * Math.PI), Math.sin((i / 72) * 2 * Math.PI)] as [number, number])} color="#94a3b8" width={1.5} />
        {c.img.map((a, k) => <group key={k}><Seg a={O} b={U(a)} color={[C.blu, C.grn, C.vio][k]} width={3} z={0.1} /><Label position={[U(a, 1.14)[0], U(a, 1.14)[1], 0.1]} size={0.12} color={[C.blu, C.grn, C.vio][k]}>{`img ${k + 1}`}</Label></group>)}
        {c.txt.map((a, k) => <Seg key={k} a={O} b={U(a, 0.85)} color={[C.blu, C.grn, C.vio][k]} width={2} z={0.1} dashed />)}
      </Axes>
      <StepCard position={[CARD - 0.3, 0.5, 0]} tone="teal" title="image 1 against 3 captions" times={[0.4, 1.6, 3.0, 4.4, 5.6, 6.8]} rows={rows(
        <>cosine with text 1..3: ({c.cos[0].map(fx).join(', ')})</>, <>÷ temperature {c.tau}: ({c.lg[0].map(fx).join(', ')})</>, <>exp: ({r0.e.map((x) => x.toFixed(2)).join(', ')}), sum {r0.t.toFixed(2)}</>,
        <>softmax: ({r0.p.map((x) => x.toFixed(2)).join(', ')})</>, <>right caption is text 1: p = {sp(C.grn, r0.p[0].toFixed(2))}</>, <>loss = −ln {r0.p[0].toFixed(2)} = {sp(C.org, c.rl[0].toFixed(2))}</>)} />
    </group>
  );
}
function ConMatrix() {
  const t = useSceneTime(), c = CON, cw = 0.62, ch = 0.4, show = (a: number) => (i: number, j: number) => t > a + (i * 3 + j) * 0.15;
  const probs = c.rows.map((r) => r.p);
  return (
    <group>
      <Grid x={-5.2} y={1.2} m={c.cos} cw={cw} ch={ch} rows={names('img')} cols={names('txt')} show={show(0.3)} title="cosine similarity" color={(v) => seqCol(Math.max(0, v), '#2563eb')} size={0.12} />
      <Grid x={-2.5} y={1.2} m={probs} cw={cw} ch={ch} cols={names('txt')} show={show(2.4)} title="softmax of each row" color={(v) => seqCol(v, '#16a34a')} size={0.12} />
      {t > 4.6 && <Label position={[-3.2, -0.4, 0.1]} size={0.14} color={C.ink}>{`row losses: ${c.rl.map((x) => x.toFixed(2)).join(', ')}`}</Label>}
      {t > 5.4 && <Label position={[-3.2, -0.8, 0.1]} size={0.14} color={C.ink}>{`column losses: ${c.cl.map((x) => x.toFixed(2)).join(', ')}`}</Label>}
      <StepCard position={[CARD, 0.4, 0]} tone="teal" title="the whole batch" times={[0.6, 2.4, 4.6, 5.4, 6.4]} rows={rows(
        'the diagonal = true pairs', 'every other cell = a negative', <>image→text mean {c.rowLoss.toFixed(2)}</>, <>text→image mean {c.colLoss.toFixed(2)}</>, <>symmetric loss {sp(C.org, c.total.toFixed(2))}</>)} />
    </group>
  );
}
function ConBatch() {
  const t = useSceneTime(), g = T(t, 0.3, 2.2);
  return (
    <group>
      <Label position={[-2.6, 2.0, 0.1]} size={0.14} color={C.ink}>loss of a fixed good pair as the batch grows (seeded simulation, not a trained model)</Label>
      {BATCH_SIM.map((r, i) => <HBar key={i} x={-4.0} y={1.45 - i * 0.5} w={3.2} v={r.loss * g} max={5} color={C.vio} label={`batch ${r.B}`} text={r.loss.toFixed(2)} />)}
      <StepCard position={[CARD, 0.5, 0]} tone="teal" title="more negatives, harder test" times={[0.6, 2.4, 4.0, 5.4]} rows={rows('same positive pair every time', 'each extra item adds a competitor', 'so big batches give a sharper signal', 'SimCLR: two views of one image are the pair')} />
    </group>
  );
}
export function ContrastMovie() {
  return (
    <CycleMovie<CoK> keys={['hand', 'matrix', 'batch']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 9.0 : k === 'matrix' ? 8.0 : 7.0)}
      name={(k) => (k === 'hand' ? '1 one image by hand' : k === 'matrix' ? '2 the whole batch' : '3 batch size')}
      cap={(k) => (k === 'hand' ? '1 · Similarities, softmax over captions, −ln p' : k === 'matrix' ? '2 · Rows and columns: both directions of the same grid' : '3 · Bigger batches mean more negatives')}
      render={(k) => (k === 'hand' ? <ConHand /> : k === 'matrix' ? <ConMatrix /> : <ConBatch />)} />
  );
}
