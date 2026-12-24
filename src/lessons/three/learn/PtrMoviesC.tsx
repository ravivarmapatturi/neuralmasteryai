/**
 * LLM pretraining story movies, part 3: the seeded tiny run, loss spikes, checkpoints, the sizing sheet.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: ptrStoryData.ts + ptrRuns.json.
 */
import {
  AT320, B_PER_PARAM, BAD, CFG, CK, CK_BYTES, CK_COST, CK_HAND, CK_OPT, CK_TINY, CK_TRY, CLIP_AT, CLIP_G, CLIP_NORM, CLIP_OUT, COMM_Z3, EXAMPLES_SEEN, MEM7, OPT_B, PPL, R, RECOMPUTE, SPIKE_X, SPK, SPK_NORMAL,
  SPK_PEAK, STEPS_TOTAL, TINY_PARAMS, TOK_PER_STEP, UNIFORM, WILD_MEAN, WILD_WINS, Z_7B, bubble, c, ckOverhead, evalStepBelow, gb, lrAt, nz, pc, sci,
} from './ptrStoryData';
import { Arr, Axes, Bars, Card, Chain, COL, Label, Mv, Note, Poly, R as Rect, Seg, bx, by, dur, tt, useRow, useSceneTime, type Bx } from './PtrKit';

/* ================= 9. the tiny run ================= */
type R9 = 'hand' | 'curve' | 'compare';
const RB: Bx = { x0: -4.6, y0: -1.35, w: 4.4, h: 2.6, xr: [0, CFG.STEPS], yr: [0, 3.5] };
const base = R.base;
const evalXY = (k: string, n = Infinity) => R[k].evalC.slice(0, n).map((v, i) => [i * CFG.EVERY, v] as [number, number]);
function R9Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>{`text from a toy grammar: "${CFG.sample.slice(0, 26)}…"`}</Note>
      <Bars x0={-2.9} top={1.25} gap={0.5} W={2.4} max={UNIFORM} show={(i) => s(i * 2 + 3)} items={[{ label: 'blind guess', v: UNIFORM, color: COL.red, text: nz(UNIFORM, 3) }, { label: 'p = 0.5 on truth', v: Math.log(2), color: COL.amb, text: nz(Math.log(2), 3) }, { label: 'after 600 steps', v: base.final, color: COL.grn, text: nz(base.final, 4) }]} />
      <Card title="what loss means here" rows={[`a ${c(TINY_PARAMS)}-weight model; ${CFG.V} possible next characters`, 'loss = −ln(chance given to the right one)', `a blind guess: 1/${CFG.V} each → ln ${CFG.V} = ${nz(UNIFORM, 3)}`, `perplexity = e^loss = ${CFG.V}: a 1-in-${CFG.V} choice`, 'p = 0.5 on the right one: ln 2 = 0.693', `one step: ${CFG.B} examples, Adam; ${CFG.STEPS} steps`, `${c(EXAMPLES_SEEN)} examples seen, each one once`, `measured before any step: ${nz(base.evalC[0], 4)}`]} />
    </group>
  );
}
function R9Curve() {
  const t = useSceneTime(), s = useRow();
  const n = Math.max(2, Math.floor(tt(t, 0.4, 5.6) * 61) + 1), pts = evalXY('base');
  const ix = [0, 6, 10, 30, 60];
  return (
    <group>
      <Axes b={RB} title="held-out loss while training" xl="step" yl="loss" xt={[0, 60, 200, 400, 600]} yt={[0, 1, 2, 3]} ts={0.1}>
        <Rect x={bx(RB, 0)} y={RB.y0} w={bx(RB, 60) - bx(RB, 0)} h={RB.h} color={COL.blu} opacity={0.1} z={0.01} />
        <Poly b={RB} xy={pts.slice(0, n)} color={COL.org} width={3} />
        <Seg a={[bx(RB, 0), by(RB, UNIFORM)]} b={[bx(RB, CFG.STEPS), by(RB, UNIFORM)]} color={COL.red} width={1} dashed />
      </Axes>
      <Label position={[bx(RB, 400), by(RB, UNIFORM) - 0.14, 0.2]} size={0.1} color={COL.red}>blind guess, 3.258</Label>
      <Card title="held-out loss" tone="amber" rows={ix.map((i) => `step ${i * CFG.EVERY}: ${nz(base.evalC[i], 3)}  (perplexity ${nz(PPL(base.evalC[i]), 2)})`).concat(['the first 60 steps are the warm-up (shaded)', 'fast fall, then a long slow tail', 'held-out text, never trained on'])} />
      {s(8) && <Label position={[bx(RB, 380), by(RB, 1.6), 0.2]} size={0.11} color={COL.slate}>the tail is where cost goes</Label>}
    </group>
  );
}
function R9Compare() {
  const s = useRow();
  const items = [['baseline', 'base', COL.grn], ['no warm-up', 'nowarm', COL.blu], ['10× peak lr', 'hot', COL.org], ['10× peak, no warm', 'hotnowarm', COL.amb], ['constant lr', 'const', COL.vio], ['no clipping', 'noclip', COL.slate]] as const;
  return (
    <group>
      <Note y={1.78}>final held-out loss, 600 steps, one seed each</Note>
      <Bars x0={-3.0} top={1.25} gap={0.4} W={2.2} max={0.3} show={(i) => s(i + 1)} items={items.map(([l, k, col]) => ({ label: l, v: R[k].final, color: col, text: nz(R[k].final, 4) }))} />
      <Card title="what we saw, and did not" tone="rose" rows={[`warm-up ${nz(R.base.final, 4)} vs none ${nz(R.nowarm.final, 4)}: no gap`, `lr 60× too high, 4 seeds: ${nz(WILD_MEAN.warm, 3)} vs ${nz(WILD_MEAN.none, 3)}`, `warm-up won ${WILD_WINS} of 4; one seed went the other way`, `cosine ${nz(R.base.final, 4)}, constant ${nz(R.const.final, 4)}: decay did not win`, 'the run is still improving when lr is cut', `clipping fired ${R.base.clipped} times: removing it changed nothing`, `10× the peak lr ended lowest: ${nz(R.hot.final, 4)}, ${nz(R.hotnowarm.final, 4)}`, '3,066 weights leave little to damage']} />
    </group>
  );
}
export function RunMovie() {
  return <Mv<R9> keys={['hand', 'curve', 'compare']} dur={{ hand: dur(8), curve: dur(8), compare: dur(8) }}
    cap={{ hand: '1 · What a loss number means', curve: '2 · One seeded run, start to finish', compare: '3 · Warm-up, decay and clipping, measured' }} names={{ hand: '1 by hand', curve: '2 the curve', compare: '3 variants' }}
    render={(k) => (k === 'hand' ? <R9Hand /> : k === 'curve' ? <R9Curve /> : <R9Compare />)} />;
}

/* ================= 10. loss spikes ================= */
type S10 = 'clip' | 'spike' | 'guards';
function S10Clip() {
  const s = useRow();
  const O: [number, number] = [-3.6, -0.7], u = 0.5;
  const circ = Array.from({ length: 49 }, (_, i) => [O[0] + u * Math.cos((i / 48) * Math.PI * 2), O[1] + u * Math.sin((i / 48) * Math.PI * 2)] as [number, number]);
  return (
    <group>
      <Note y={1.78}>cap the length of the gradient at 1</Note>
      {circ.slice(1).map((p, i) => <Seg key={i} a={circ[i]} b={p} color="#cbd5e1" width={1.2} />)}
      <Seg a={[O[0] - 0.7, O[1]]} b={[O[0] + 2.2, O[1]]} color="#e2e8f0" width={1} />
      <Seg a={[O[0], O[1] - 0.6]} b={[O[0], O[1] + 2.0]} color="#e2e8f0" width={1} />
      {s(1) && <Arr a={O} b={[O[0] + u * CLIP_G[0], O[1] + u * CLIP_G[1]]} color={COL.red} width={3} />}
      {s(1) && <Label position={[O[0] + u * CLIP_G[0] + 0.45, O[1] + u * CLIP_G[1], 0.1]} size={0.12} color={COL.red}>g = (3, 4)</Label>}
      {s(4) && <Arr a={O} b={[O[0] + u * CLIP_OUT[0], O[1] + u * CLIP_OUT[1]]} color={COL.grn} width={3} z={0.12} />}
      {s(4) && <Label position={[O[0] + 0.62, O[1] + 0.05, 0.1]} size={0.12} color={COL.grn} anchorX="left">clipped (0.6, 0.8)</Label>}
      <Label position={[O[0] - 0.05, O[1] - 0.6, 0.1]} size={0.1} color={COL.slate}>circle: length 1</Label>
      <Card title="clip the gradient norm" tone="green" rows={[`g = (${CLIP_G.join(', ')}); length √(${CLIP_G.map((v) => v * v).join(' + ')}) = ${CLIP_NORM}`, `limit ${CLIP_AT}: scale = ${CLIP_AT} / ${CLIP_NORM} = ${nz(CLIP_AT / CLIP_NORM, 1)}`, `g × ${nz(CLIP_AT / CLIP_NORM, 1)} = (${CLIP_OUT.map((v) => nz(v, 1)).join(', ')}), length 1`, 'same direction, a shorter step', 'a gradient already under 1 is left alone', `normal run: clipped ${R.base.clipped} of ${CFG.STEPS} steps`, 'it caps the size of one bad update']} />
    </group>
  );
}
const SB: Bx = { x0: -4.6, y0: -1.35, w: 4.4, h: 2.6, xr: [290, 330], yr: [0, 9] };
function S10Spike() {
  const t = useSceneTime(), s = useRow();
  const n = Math.max(2, Math.floor(tt(t, 0.4, 5.6) * 40) + 1);
  const xy = (k: string) => SPK[k].batchL.map((v, i) => [291 + i, v] as [number, number]).slice(0, n);
  return (
    <group>
      <Axes b={SB} title="loss of each training batch" xl="step" yl="loss" xt={[290, 300, 310, 320, 330]} yt={[0, 3, 6, 9]} ts={0.1}>
        <Rect x={bx(SB, BAD.from)} y={SB.y0} w={bx(SB, BAD.to + 1) - bx(SB, BAD.from)} h={SB.h} color={COL.red} opacity={0.08} z={0.01} />
        <Poly b={SB} xy={xy('base')} color={COL.grn} width={2.5} />
        <Poly b={SB} xy={xy('badNone')} color={COL.red} width={2.5} />
        <Seg a={[bx(SB, 290), by(SB, UNIFORM)]} b={[bx(SB, 330), by(SB, UNIFORM)]} color={COL.slate} width={1} dashed />
        <Seg a={[bx(SB, 290), by(SB, SPK_NORMAL * SPIKE_X)]} b={[bx(SB, 330), by(SB, SPK_NORMAL * SPIKE_X)]} color={COL.amb} width={1.2} dashed />
      </Axes>
      <Label position={[bx(SB, 322), by(SB, UNIFORM) + 0.12, 0.2]} size={0.1} color={COL.slate}>blind guess 3.26</Label>
      <Label position={[bx(SB, 322), by(SB, SPK_NORMAL * SPIKE_X) + 0.12, 0.2]} size={0.1} color={COL.amb}>alarm ≈ 1.0</Label>
      {s(8) && <Label position={[bx(SB, 310), by(SB, 8.6), 0.2]} size={0.11} color={COL.red}>bad shard</Label>}
      <Card title="a spike, measured" tone="rose" rows={[`normal batch loss: about ${nz(SPK_NORMAL, 2)}`, `steps ${BAD.from}–${BAD.to}: targets swapped for random`, `batch loss jumps to ${nz(SPK_PEAK, 1)}, over the blind-guess 3.26`, 'the model is confidently wrong, worse than random', `alarm: loss over ${SPIKE_X} × the running average`, `held-out loss at 320: ${nz(R.base.evalC[32], 2)} clean, ${nz(AT320('badNone'), 2)} hit`, `under 0.35 again: step ${evalStepBelow('badNone', 0.35)} against ${evalStepBelow('base', 0.35)}`]} />
    </group>
  );
}
function S10Guards() {
  const s = useRow();
  const items = [['clean run', R.base.final, COL.grn], ['no guard', R.badNoClip.final, COL.red], ['clip at 1', R.badNone.final, COL.amb], ['skip bad batch', R.badSkip.final, COL.blu], ['roll back', R.badRollback.final, COL.vio]] as const;
  return (
    <group>
      <Note y={1.78}>final held-out loss after the bad shard, one seed</Note>
      <Bars x0={-3.0} top={1.25} gap={0.42} W={2.2} max={0.35} show={(i) => s(i + 1)} items={items.map(([l, v, col]) => ({ label: l, v, color: col, text: nz(v, 4) }))} />
      <Card title="four ways to meet the shard" tone="blue" rows={[`no guard: ${nz(R.badNoClip.final, 4)}`, `clip at 1: ${nz(R.badNone.final, 4)} (${R.badNone.clipped} updates clipped)`, `skip batches over the alarm: ${nz(R.badSkip.final, 4)}`, `  ${R.badSkip.skipped} skipped before they touched the weights`, `roll back to step 251: ${nz(R.badRollback.final, 4)}`, `  ${R.badRollback.lostSteps} steps redone, no damage left to undo`, `clean run: ${nz(R.base.final, 4)}; none got back to it`, 'rollback matters when the damage lands first']} />
    </group>
  );
}
export function SpikeMovie() {
  return <Mv<S10> keys={['clip', 'spike', 'guards']} dur={{ clip: dur(7), spike: dur(7), guards: dur(8) }}
    cap={{ clip: '1 · Clipping one gradient by hand', spike: '2 · A bad shard in the seeded run', guards: '3 · Clip, skip or roll back' }} names={{ clip: '1 clipping', spike: '2 the spike', guards: '3 the guards' }}
    render={(k) => (k === 'clip' ? <S10Clip /> : k === 'spike' ? <S10Spike /> : <S10Guards />)} />;
}

/* ================= 11. checkpoints ================= */
type K11 = 'hand' | 'young' | 'contents';
function K11Hand() {
  const s = useRow();
  const X0 = -4.5, u = 0.068, Y = 0.5;
  const px = (m: number) => X0 + m * u;
  return (
    <group>
      <Note y={1.78}>minutes: a save every 10, a failure at minute 37</Note>
      <Rect x={X0} y={Y - 0.01} w={60 * u} h={0.02} color="#94a3b8" z={0.04} />
      {[0, 10, 20, 30, 40, 50, 60].map((m) => <Label key={m} position={[px(m), Y - 0.25, 0.1]} size={0.1} color={COL.slate}>{String(m)}</Label>)}
      {[0, 10, 20, 30].map((m) => s(1) && <Rect key={m} x={px(m) - 0.04} y={Y - 0.12} w={0.08} h={0.24} color={COL.grn} z={0.1} />)}
      {s(2) && <Label position={[px(30), Y + 0.35, 0.1]} size={0.11} color={COL.grn}>last checkpoint</Label>}
      {s(2) && <Rect x={px(CK_HAND.fail) - 0.05} y={Y - 0.18} w={0.1} h={0.36} color={COL.red} z={0.12} />}
      {s(2) && <Label position={[px(CK_HAND.fail) + 0.1, Y + 0.62, 0.1]} size={0.11} color={COL.red} anchorX="left">failure</Label>}
      {s(3) && <Rect x={px(CK_HAND.last)} y={Y - 0.55} w={(CK_HAND.fail - CK_HAND.last) * u} h={0.1} color={COL.red} opacity={0.5} z={0.1} />}
      {s(3) && <Label position={[px(33.5), Y - 0.8, 0.1]} size={0.12} color={COL.red}>{`${CK_HAND.lost} min redone`}</Label>}
      <Card title="what a failure costs" rows={[`checkpoint every ${CK_HAND.every} minutes`, `failure at minute ${CK_HAND.fail}`, `restart from minute ${CK_HAND.last}`, `lost: ${CK_HAND.fail} − ${CK_HAND.last} = ${CK_HAND.lost} minutes`, `on average a failure falls mid-interval: ${CK_HAND.every / 2} min`, 'but saving also takes time', 'too often: all saving; too rarely: all redoing']} />
    </group>
  );
}
function K11Young() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>time lost to saving plus redoing, three intervals</Note>
      <Bars x0={-3.4} top={1.2} gap={0.5} W={2.4} max={0.4} show={(i) => s(i * 2 + 4)} items={CK_TRY.map((T, i) => ({ label: `every ${c(T)} s`, v: ckOverhead(T), color: [COL.red, COL.grn, COL.amb][i], text: pc(ckOverhead(T), 1) }))} />
      <Card title="pick the interval" tone="green" rows={[`state: ${OPT_B} B × 7e9 = ${gb(CK_BYTES, 0)} GB (master, m, v)`, `written at ${CK.write / 1e9} GB/s: C = ${nz(CK_COST, 0)} s`, `a failure every ${c(CK.mtbf)} s (6 h)`, `lost share: C/T + T / (2 × ${c(CK.mtbf)})`, `T = 60: ${nz(CK_COST, 0)}/60 + 60/${c(2 * CK.mtbf)} = ${pc(ckOverhead(60), 1)}`, `best T = √(2 × ${nz(CK_COST, 0)} × ${c(CK.mtbf)}) = ${c(CK_OPT)} s: ${pc(ckOverhead(CK_OPT), 1)}`, `at ${CK.step} s a step: every ${c(CK_OPT / CK.step)} steps`]} />
    </group>
  );
}
function K11Contents() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>what to save to resume the run exactly</Note>
      <Chain y={1.2} x0={-4.7} w={0.78} gap={0.03} items={['master', 'Adam m', 'Adam v', 'step no.', 'data pos.', 'seeds']} show={(i) => s(i)} colors={[COL.grn, COL.vio, COL.org, COL.blu, COL.amb, COL.slate]} />
      {s(6) && <Label position={[-4.75, 0.5, 0.12]} size={0.13} color={COL.ink} anchorX="left">{`the tiny run: ${c(TINY_PARAMS)} × ${OPT_B} = ${c(CK_TINY)} bytes of state`}</Label>}
      <Card title="a checkpoint" tone="blue" rows={['master weights: the 16-bit copy is rebuilt', 'Adam m and v: without them the first steps jolt', 'step number: the lr schedule reads it', 'data position: do not repeat or skip text', 'random seeds: dropout and shuffles repeat', `12 B a weight, not ${B_PER_PARAM}`, `other use of the word: recompute activations`, `  +${pc(RECOMPUTE, 0)} compute for less memory, not for failures`]} />
    </group>
  );
}
export function CkptMovie() {
  return <Mv<K11> keys={['hand', 'young', 'contents']} dur={{ hand: dur(7), young: dur(7), contents: dur(8) }}
    cap={{ hand: '1 · One failure, by hand', young: '2 · How often to save', contents: '3 · What goes in a checkpoint' }} names={{ hand: '1 by hand', young: '2 the interval', contents: '3 contents' }}
    render={(k) => (k === 'hand' ? <K11Hand /> : k === 'young' ? <K11Young /> : <K11Contents />)} />;
}

/* ================= 12. the sizing sheet ================= */
type Z12 = 'sheet' | 'chain';
function Z12Sheet() {
  const s = useRow();
  const rows: [string, string][] = [['tokens per step', c(TOK_PER_STEP)], ['steps for 100e9 tokens', c(STEPS_TOTAL)], ['learning rate, step 325', sci(lrAt(325), 3)], ['state bytes per weight', String(B_PER_PARAM)], ['7B model state', `${gb(MEM7, 0)} GB`], ['7B, ZeRO-3 on 8 GPUs', `${gb(Z_7B[3].bytes, 0)} GB each`], ['ZeRO-3 traffic per GPU', `${gb(COMM_Z3, 2)} GB`], ['pipeline idle, 4 × 8', pc(bubble(4, 8), 1)], ['save every', `${c(CK_OPT)} s`]];
  return (
    <group>
      <Note y={1.78}>numbers from this lesson (setup assumed)</Note>
      {rows.map(([k, v], i) => s(i) && (
        <group key={k}>
          <Label position={[-4.75, 1.3 - i * 0.34, 0.1]} size={0.13} color={COL.ink} anchorX="left">{k}</Label>
          <Label position={[-1.8, 1.3 - i * 0.34, 0.1]} size={0.13} color={COL.blu} anchorX="left">{v}</Label>
        </group>
      ))}
      <Card title="one training run" tone="blue" rows={['tokens a step fixes the number of steps', 'bytes a weight fix the number of GPUs', 'a schedule says how big each step is', 'guards decide if a bad batch hurts', 'checkpoints decide what a failure costs', 'every number above is arithmetic you can redo']} />
    </group>
  );
}
function Z12Chain() {
  const s = useRow();
  const lines = ['clean: drop copies and junk', 'pack rows, shift targets by one', 'tokens a step, then accumulate', 'warm up, then decay the rate', '16-bit maths, fp32 master copy', 'count 16 bytes a weight, then shard', 'watch the loss; skip or clip a spike', 'save on the Young interval'];
  return (
    <group>
      <Note y={1.78}>the order of questions when sizing a pretraining run</Note>
      <Chain y={1.2} x0={-4.7} w={0.62} gap={0.04} items={['data', 'pack', 'batch', 'rate', 'bits', 'bytes', 'watch', 'save']} show={(i) => s(i)} colors={[COL.slate, COL.blu, COL.org, COL.amb, COL.grn, COL.vio, COL.red, COL.teal]} />
      {lines.map((t, i) => s(i) && <Label key={t} position={[-4.75, 0.65 - i * 0.28, 0.1]} size={0.12} color={COL.slate} anchorX="left">{`${i + 1}  ${t}`}</Label>)}
      <Card title="before you launch" tone="green" rows={['1 copies and junk removed?', '2 rows packed, targets shifted?', '3 tokens a step and step count known?', '4 warm-up and decay set?', '5 master weights in fp32?', '6 state fits after sharding?', '7 a spike guard in place?', '8 resume tested from a checkpoint?']} />
    </group>
  );
}
export function SheetMovie() {
  return <Mv<Z12> keys={['sheet', 'chain']} dur={{ sheet: dur(9), chain: dur(8) }}
    cap={{ sheet: '1 · The numbers of one run', chain: '2 · The order of questions' }} names={{ sheet: '1 the numbers', chain: '2 the checklist' }}
    render={(k) => (k === 'sheet' ? <Z12Sheet /> : <Z12Chain />)} />;
}
