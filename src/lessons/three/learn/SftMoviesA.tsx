/**
 * Supervised fine-tuning story movies, part 1: base against tuned on one prompt, the chat template, averaging the loss, packing and masks.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: sftStoryData.ts.
 */
import {
  S1, S1_MEAN, S1_NLL, S1_OTHER, S1_PROD, S1_RATIO, S1_START, S1_SUM, S2_CONTENT, S2_IDS, S2_N, S2_TOKS, S2_TPL, S2_TURNS, S2_AST, S2_SYS, S2_USR,
  S3, S3_EXMEAN, S3_MA, S3_MB, S3_N, S3_NA, S3_NB, S3_SA, S3_SB, S3_SHARE_B, S3_TOKMEAN, S3_W,
  S4_ALLOWED, S4_BINS, S4_BLK, S4_BLOCKS, S4_CAUSAL, S4_LEAK, S4_LEN, S4_MAX, S4_PAD_BATCH, S4_POS, S4_SLOTS_BATCH, S4_SLOTS_FIXED, S4_SLOTS_PACK, S4_T, S4_TOTAL, S4_WASTE_BATCH, S4_WASTE_FIXED, S4_WASTE_PACK,
  f2, nt, pc,
} from './sftStoryData';
import { Bars, Card, Cell, COL, FILLS, Label, Mv, Node, Note, R, Strip, TINT, Tab, dur, useRow } from './SftKit';

const d = (p: number) => nt(p).replace(/^0\./, '.');
const e6 = (v: number) => (v < 0.001 ? `${f2(v * 1e6, 2)}×10⁻⁶` : f2(v, 3));

/* ================= 1. one prompt, two models ================= */
type A1 = 'first' | 'whole' | 'know';
function A1First() {
  const s = useRow();
  const rows = [...S1.first.map((r) => ({ label: r.tok === '\\n' ? 'newline' : r.tok, b: r.base, t: r.tuned })), { label: 'other', b: S1_OTHER.base, t: S1_OTHER.tuned }];
  return (
    <group>
      <Note y={1.78}>chance of the first token after the prompt (made-up numbers)</Note>
      <Tab x={-4.75} top={1.3} cols={['base', 'tuned']} lw={1.2} cw={1.0} ch={0.4} size={0.115} show={() => s(2)}
        rows={rows.map((r, i) => ({ label: r.label, cells: [{ t: d(r.b), fill: i >= 2 && i <= 3 ? FILLS.amb : FILLS.neu }, { t: d(r.t), fill: i >= 2 && i <= 3 ? FILLS.ok : FILLS.neu }] }))} />
      {s(4) && <Label position={[-4.75, -0.95, 0.1]} size={0.13} color={COL.red} anchorX="left">{`starts an answer (The or Paris): base ${d(S1_START.base)}`}</Label>}
      {s(5) && <Label position={[-4.75, -1.3, 0.1]} size={0.13} color={COL.grn} anchorX="left">{`tuned ${d(S1_START.tuned)}`}</Label>}
      <Card title="one prompt, two models" rows={[`prompt: "${S1.prompt}"`, `base: ${S1.first.map((r) => `${r.tok === '\\n' ? 'newline' : r.tok} ${d(r.base)}`).join(', ')}`, `tuned: ${S1.first.map((r) => `${r.tok === '\\n' ? 'newline' : r.tok} ${d(r.tuned)}`).join(', ')}`, `other tokens: 1 − ${d(1 - S1_OTHER.base)} = ${d(S1_OTHER.base)}, 1 − ${d(1 - S1_OTHER.tuned)} = ${d(S1_OTHER.tuned)}`, `answer starts: base ${d(S1.first[2].base)} + ${d(S1.first[3].base)} = ${d(S1_START.base)}`, `tuned ${d(S1.first[2].tuned)} + ${d(S1.first[3].tuned)} = ${d(S1_START.tuned)}`]} />
    </group>
  );
}
function A1Whole() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>the answer "The capital is Paris." and its stop token, token by token</Note>
      <Tab x={-4.75} top={1.3} cols={['p base', '−ln', 'p tuned', '−ln']} lw={1.2} cw={0.8} ch={0.3} size={0.105} show={(i) => s(i < 3 ? 2 : i < 6 ? 3 : 6)}
        rows={S1.ans.map((a, i) => ({ label: a.trim(), cells: [{ t: d(S1.pBase[i]), fill: FILLS.neu }, { t: f2(S1_NLL.base[i]), fill: i === 5 ? FILLS.bad : FILLS.neu }, { t: d(S1.pTuned[i]), fill: FILLS.neu }, { t: f2(S1_NLL.tuned[i]), fill: FILLS.ok }] }))} />
      {s(4) && <Label position={[-4.75, -0.75, 0.1]} size={0.13} color={COL.red} anchorX="left">{`base: sum ${f2(S1_SUM.base)}, mean ${f2(S1_MEAN.base)} a token`}</Label>}
      {s(5) && <Label position={[-4.75, -1.1, 0.1]} size={0.13} color={COL.grn} anchorX="left">{`tuned: sum ${f2(S1_SUM.tuned)}, mean ${f2(S1_MEAN.tuned)} a token`}</Label>}
      <Card title="how likely is the whole answer?" tone="blue" rows={['6 tokens: The, capital, is, Paris, ., <|end|>', `base chances ${S1.pBase.map(d).join(' ')}`, `−ln of each: ${S1_NLL.base.map((v) => f2(v, 1)).join(' ')}`, `tuned chances ${S1.pTuned.map(d).join(' ')}`, `sums: base ${f2(S1_SUM.base)}, tuned ${f2(S1_SUM.tuned)}`, `chance of all six: base ${e6(S1_PROD.base)}, tuned ${e6(S1_PROD.tuned)}`, `tuned is ${f2(S1_RATIO, 0).replace(/\B(?=(\d{3})+(?!\d))/g, ',')} times as likely`]} />
    </group>
  );
}
function A1Know() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>the knowledge was already there; what changed is when to speak and when to stop</Note>
      <Bars x0={-2.6} top={1.3} gap={0.4} W={2.0} max={1} show={(i) => s([1, 2, 4, 4, 5, 5][i])} items={[
        { label: 'Paris, prefix', v: S1.pPrefix, color: COL.blu, text: d(S1.pPrefix) }, { label: 'Paris, base', v: S1.first[3].base, color: COL.slate, text: d(S1.first[3].base) },
        { label: 'The, tuned', v: S1.first[2].tuned, color: COL.grn, text: d(S1.first[2].tuned) }, { label: 'Paris, tuned', v: S1.first[3].tuned, color: COL.grn, text: d(S1.first[3].tuned) },
        { label: 'stop, base', v: S1.pBase[5], color: COL.red, text: d(S1.pBase[5]) }, { label: 'stop, tuned', v: S1.pTuned[5], color: COL.grn, text: d(S1.pTuned[5]) }]} />
      <Card title="knowledge against behaviour" tone="green" rows={['prefix "The capital of France is" (assumed)', `base gives " Paris" ${d(S1.pPrefix)}: it knows the fact`, `asked as a question, first token Paris: ${d(S1.first[3].base)}`, 'the base model knows facts, not the game of answering', 'SFT moves three kinds of chances: how to start,', `what comes next, and when to stop: ${d(S1.pBase[5])} → ${d(S1.pTuned[5])}`]} />
    </group>
  );
}
export function BaseTunedMovie() {
  return <Mv<A1> keys={['first', 'whole', 'know']} dur={{ first: dur(6), whole: dur(7), know: dur(6) }}
    cap={{ first: '1 · The first token', whole: '2 · The whole answer, token by token', know: '3 · Knowledge against behaviour' }} names={{ first: '1 first token', whole: '2 whole answer', know: '3 what changes' }}
    render={(k) => (k === 'first' ? <A1First /> : k === 'whole' ? <A1Whole /> : <A1Know />)} />;
}

/* ================= 2. chat template ================= */
type A2 = 'tokens' | 'count' | 'turns';
const SHORT: Record<string, string> = { '<|bos|>': '<bos>', '<|end|>': '<end>', '<|system|>': '<sys>', '<|user|>': '<user>', '<|assistant|>': '<asst>' };
const ROLE_FILL = { tpl: FILLS.amb, sys: FILLS.blu, usr: FILLS.vio, ast: FILLS.ok };
function A2Tokens() {
  const s = useRow();
  const idx = (r: number[]) => r;
  const row = (ids: number[], y: number, upto: (i: number) => boolean) => (
    <group>
      <Strip x={-4.75} y={y} w={0.6} h={0.3} size={0.078} show={(i) => upto(ids[i])} items={ids.map((i) => ({ t: SHORT[S2_TOKS[i].t] ?? S2_TOKS[i].t.trim(), fill: ROLE_FILL[S2_TOKS[i].role] }))} />
      <Strip x={-4.75} y={y - 0.3} w={0.6} h={0.28} size={0.085} show={(i) => upto(ids[i])} items={ids.map((i) => ({ t: String(S2_IDS[i]), fill: '#ffffff', color: COL.slate }))} />
    </group>
  );
  const when = (i: number) => (i < 6 ? s(2) : i < 12 ? s(3) : s(4));
  return (
    <group>
      <Note y={1.78}>one conversation turned into one flat list of token ids (vocabulary ids assumed)</Note>
      {row(idx([0, 1, 2, 3, 4, 5, 6, 7]), 1.25, when)}
      {row(idx([8, 9, 10, 11, 12, 13, 14, 15]), 0.4, when)}
      {s(5) && <Label position={[-4.75, -0.5, 0.1]} size={0.13} color={COL.red} anchorX="left">{`${S2_N} tokens for 9 words`}</Label>}
      <Card title="tokenise by hand" tone="amber" rows={['system "Be brief." and user "Capital of France?"', 'assistant "Paris."; each turn gets role markers', `system: marker + ${S2_SYS} words + end = ${S2_SYS + 2} tokens`, `user: marker + ${S2_USR} words + end = ${S2_USR + 2} tokens`, `assistant: marker + ${S2_AST} words + end = ${S2_AST + 2}; one <bos>`, `1 + ${S2_SYS + 2} + ${S2_USR + 2} + ${S2_AST + 2} = ${S2_N} tokens`]} />
    </group>
  );
}
function A2Count() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>what the 16 tokens are made of, and which positions are trained</Note>
      <Bars x0={-2.9} top={1.3} gap={0.42} W={2.2} max={S2_N} show={(i) => s([1, 2, 2, 3][i])} items={[
        { label: 'system words', v: S2_SYS, color: COL.blu, text: String(S2_SYS) }, { label: 'user words', v: S2_USR, color: COL.vio, text: String(S2_USR) },
        { label: 'assistant words', v: S2_AST, color: COL.grn, text: String(S2_AST) }, { label: 'template tokens', v: S2_TPL, color: COL.org, text: String(S2_TPL) }]} />
      {s(4) && <Label position={[-4.75, -0.7, 0.1]} size={0.13} color={COL.grn} anchorX="left">{`trained: Paris, ., <end> = ${S2_AST + 1} of ${S2_N - 1} predictions`}</Label>}
      <Card title="words, markers and trained positions" tone="blue" rows={[`words: ${S2_SYS} + ${S2_USR} + ${S2_AST} = ${S2_CONTENT}`, `markers: <bos> + 3 role marks + 3 <end> = ${S2_TPL}`, `${S2_N} tokens, ${S2_TPL} template: ${S2_TPL}/${S2_N} = ${pc(S2_TPL / S2_N, 1)}`, `${S2_N} tokens give ${S2_N - 1} next-token predictions`, `trained: Paris, ., <end> = ${S2_AST + 1} (the <asst> mark is read only)`, `drop the final <end> and only ${S2_AST} teach anything: no stop`]} />
    </group>
  );
}
function A2Turns() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>the template tax grows with every turn</Note>
      <Tab x={-4.75} top={1.3} cols={['tokens', 'words', 'template', 'share']} lw={1.2} cw={0.85} ch={0.4} size={0.115} show={(i) => s(i + 2)}
        rows={S2_TURNS.map((t) => ({ label: `${t.k} pair${t.k > 1 ? 's' : ''}`, cells: [{ t: String(t.tokens) }, { t: String(t.content) }, { t: String(t.over), fill: FILLS.amb }, { t: pc(t.over / t.tokens, 1), fill: FILLS.amb }] }))} />
      <Card title="more turns, same overhead per turn" tone="amber" rows={['each user + assistant pair adds 6 + 4 = 10 tokens', 'of which 6 words and 4 markers', ...S2_TURNS.map((t) => `${t.k} pair${t.k > 1 ? 's' : ''}: 1 + 5 + ${10 * t.k} = ${t.tokens}, ${t.over} template`), 'per pair: 4/10 = 40%; the same markers train and serve']} />
    </group>
  );
}
export function TemplateMovie() {
  return <Mv<A2> keys={['tokens', 'count', 'turns']} dur={{ tokens: dur(6), count: dur(6), turns: dur(8) }}
    cap={{ tokens: '1 · One conversation, tokenised', count: '2 · Words, markers, trained positions', turns: '3 · Many turns' }} names={{ tokens: '1 tokenise', count: '2 count', turns: '3 many turns' }}
    render={(k) => (k === 'tokens' ? <A2Tokens /> : k === 'count' ? <A2Count /> : <A2Turns />)} />;
}

/* ================= 3. averaging the loss ================= */
type A3 = 'hand' | 'weights' | 'micro';
function A3Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>per-token losses (−ln p, made up) of two answers: A has 3 tokens, B has 8</Note>
      {s(0) && <Label position={[-4.75, 1.3, 0.1]} size={0.13} color={COL.blu} anchorX="left">A</Label>}
      {S3.A.map((v, i) => s(0) && <Cell key={i} x={-4.2 + i * 0.55} y={1.3} w={0.55} h={0.34} fill={FILLS.blu} text={nt(v)} size={0.12} />)}
      {s(1) && <Label position={[-4.75, 0.6, 0.1]} size={0.13} color={COL.org} anchorX="left">B</Label>}
      {S3.B.map((v, i) => s(1) && <Cell key={i} x={-4.2 + i * 0.55} y={0.6} w={0.55} h={0.34} fill={FILLS.amb} text={nt(v)} size={0.12} />)}
      {s(3) && <Label position={[-4.75, -0.2, 0.1]} size={0.14} color={COL.red} anchorX="left">{`per token: ${f2(S3_TOKMEAN, 3)}`}</Label>}
      {s(4) && <Label position={[-4.75, -0.6, 0.1]} size={0.14} color={COL.grn} anchorX="left">{`per example: ${f2(S3_EXMEAN, 3)}`}</Label>}
      <Card title="two ways to average" rows={[`A: ${S3.A.map(nt).join(' + ')} = ${nt(S3_SA)}, mean ${f2(S3_MA, 3)}`, `B: ${S3.B.map(nt).join(' ')}`, `B sum ${nt(S3_SB)}, mean ${f2(S3_MB, 3)}`, `per token: (${nt(S3_SA)} + ${nt(S3_SB)}) / ${S3_N} = ${f2(S3_TOKMEAN, 3)}`, `per example: (${f2(S3_MA, 3)} + ${f2(S3_MB, 3)}) / 2 = ${f2(S3_EXMEAN, 3)}`, 'same losses, two numbers: pick the rule on purpose']} />
    </group>
  );
}
function A3Weights() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>how much one token counts in the loss, under each rule</Note>
      <Bars x0={-2.6} top={1.3} gap={0.42} W={2.0} max={S3_W.exA} show={(i) => s([1, 1, 2, 3][i])} items={[
        { label: 'token mean, A', v: S3_W.tokA, color: COL.blu, text: f2(S3_W.tokA, 3) }, { label: 'token mean, B', v: S3_W.tokB, color: COL.org, text: f2(S3_W.tokB, 3) },
        { label: 'example mean, A', v: S3_W.exA, color: COL.blu, text: f2(S3_W.exA, 3) }, { label: 'example mean, B', v: S3_W.exB, color: COL.org, text: f2(S3_W.exB, 3) }]} />
      {s(4) && <Label position={[-4.75, -0.75, 0.1]} size={0.13} color={COL.red} anchorX="left">{`token mean: B holds ${S3_NB}/${S3_N} = ${pc(S3_SHARE_B, 1)} of the weight`}</Label>}
      <Card title="the weight of one token" tone="blue" rows={[`token mean: each token 1/${S3_N} = ${f2(S3_W.tokA, 3)}`, `example mean: an A token 1/(2 × ${S3_NA}) = ${f2(S3_W.exA, 3)}`, `a B token 1/(2 × ${S3_NB}) = ${f2(S3_W.exB, 3)}`, `an A token counts ${f2(S3_W.exA / S3_W.exB, 2)} times a B token`, `token mean: B has ${S3_NB}/${S3_N} = ${pc(S3_SHARE_B, 1)} of the weight`, 'example mean: A and B, 50% each']} />
    </group>
  );
}
function A3Micro() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>the same trap as in gradient accumulation: unequal micro-batches</Note>
      {s(0) && <Node x={-4.0} y={0.9} w={1.9} h={0.5} label={`A: sum ${nt(S3_SA)}, n ${S3_NA}`} color={COL.blu} size={0.115} />}
      {s(0) && <Node x={-4.0} y={0.1} w={1.9} h={0.5} label={`B: sum ${nt(S3_SB)}, n ${S3_NB}`} color={COL.org} size={0.115} />}
      {s(1) && <Node x={-1.6} y={0.9} w={2.1} h={0.5} label={`(${d(S3_MA)} + 1.0) / 2 = ${d(S3_EXMEAN)}`} color={COL.red} size={0.11} />}
      {s(4) && <Node x={-1.6} y={0.1} w={2.1} h={0.5} label={`${nt(S3_SA + S3_SB)} / ${S3_N} = ${f2(S3_TOKMEAN, 3)}`} color={COL.grn} size={0.12} />}
      <Card title="sums and counts, divide once" tone="green" rows={[`micro-batch 1 is A (${S3_NA} tokens), micro-batch 2 is B (${S3_NB})`, `mean of the two means: ${f2(S3_EXMEAN, 3)}`, 'that is the per-example rule, by accident', `per token: add the sums, ${nt(S3_SA)} + ${nt(S3_SB)} = ${nt(S3_SA + S3_SB)}`, `add the counts, ${S3_NA} + ${S3_NB} = ${S3_N}; divide once: ${f2(S3_TOKMEAN, 3)}`, 'check which rule your trainer uses before comparing runs']} />
    </group>
  );
}
export function AverageMovie() {
  return <Mv<A3> keys={['hand', 'weights', 'micro']} dur={{ hand: dur(6), weights: dur(6), micro: dur(6) }}
    cap={{ hand: '1 · Two averages of the same losses', weights: '2 · What one token weighs', micro: '3 · Micro-batches' }} names={{ hand: '1 by hand', weights: '2 weights', micro: '3 micro-batches' }}
    render={(k) => (k === 'hand' ? <A3Hand /> : k === 'weights' ? <A3Weights /> : <A3Micro />)} />;
}

/* ================= 4. padding, packing, masks ================= */
type A4 = 'pad' | 'pack' | 'mask';
const U = 0.27;
function A4Pad() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>8 examples (length in tokens), padded so they can share one tensor</Note>
      {S4_LEN.map((l, i) => {
        const y = 1.4 - i * 0.3;
        return (
          <group key={i}>
            <Label position={[-4.75, y, 0.1]} size={0.11} color={COL.slate} anchorX="left">{`#${i + 1}`}</Label>
            {s(0) && <R x={-4.4} y={y - 0.1} w={l * U} h={0.2} color={TINT[i % 6]} z={0.05} />}
            {s(0) && <Label position={[-4.4 + l * U / 2, y, 0.1]} size={0.1} color={COL.ink}>{String(l)}</Label>}
            {s(1) && <R x={-4.4 + l * U} y={y - 0.1} w={(S4_PAD_BATCH - l) * U} h={0.2} color="#cbd5e1" z={0.05} />}
            {s(3) && S4_MAX > S4_PAD_BATCH && <R x={-4.4 + Math.max(l, S4_PAD_BATCH) * U} y={y - 0.1} w={(S4_MAX - Math.max(l, S4_PAD_BATCH)) * U} h={0.2} color="#fecaca" z={0.05} />}
          </group>
        );
      })}
      {s(2) && <Label position={[-4.75, -1.15, 0.1]} size={0.12} color={COL.slate} anchorX="left">{`grey = padding to ${S4_PAD_BATCH}: ${S4_WASTE_BATCH} of ${S4_SLOTS_BATCH}`}</Label>}
      {s(3) && <Label position={[-4.75, -1.5, 0.1]} size={0.12} color={COL.red} anchorX="left">{`red = padding to ${S4_MAX}: ${S4_WASTE_FIXED} of ${S4_SLOTS_FIXED}`}</Label>}
      <Card title="padding by hand" tone="rose" rows={[`lengths ${S4_LEN.join(' ')} = ${S4_TOTAL} tokens`, `pad to the longest, ${S4_PAD_BATCH}: 8 × ${S4_PAD_BATCH} = ${S4_SLOTS_BATCH} slots`, `padding ${S4_SLOTS_BATCH} − ${S4_TOTAL} = ${S4_WASTE_BATCH}, ${pc(S4_WASTE_BATCH / S4_SLOTS_BATCH, 1)}`, `pad to a fixed ${S4_MAX}: 8 × ${S4_MAX} = ${S4_SLOTS_FIXED} slots`, `padding ${S4_WASTE_FIXED}, ${pc(S4_WASTE_FIXED / S4_SLOTS_FIXED, 1)} of the work`, 'a padded slot still runs through every layer']} />
    </group>
  );
}
function A4Pack() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>packing: fill rows of 16 with whole examples, longest first</Note>
      {S4_BINS.map((b, k) => {
        const y = 1.2 - k * 0.55;
        let x = -4.2;
        return (
          <group key={k}>
            <Label position={[-4.75, y, 0.1]} size={0.11} color={COL.slate} anchorX="left">{`row ${k + 1}`}</Label>
            {s(k + 1) && <R x={-4.2} y={y - 0.15} w={S4_MAX * 0.3} h={0.3} color="#e2e8f0" z={0.04} />}
            {s(k + 1) && b.items.map((it, j) => { const x0 = x; x += it.l * 0.3; return (
              <group key={j}>
                <R x={x0} y={y - 0.15} w={it.l * 0.3 - 0.02} h={0.3} color={TINT[(it.i) % 6]} z={0.06} />
                <Label position={[x0 + (it.l * 0.3) / 2, y, 0.12]} size={0.1} color={COL.ink}>{`#${it.i + 1} · ${it.l}`}</Label>
              </group>); })}
          </group>
        );
      })}
      {s(5) && <Label position={[-4.75, -1.1, 0.1]} size={0.13} color={COL.grn} anchorX="left">{`${S4_BINS.length} rows instead of 8; ${S4_WASTE_PACK} slots empty`}</Label>}
      <Card title="first-fit, longest first" tone="green" rows={[`sort: ${[...S4_LEN].sort((a, b) => b - a).join(' ')}`, ...S4_BINS.map((b, k) => `row ${k + 1}: ${b.items.map((q) => q.l).join(' + ')} = ${b.used} (${b.items.map((q) => `#${q.i + 1}`).join(', ')})`), `${S4_BINS.length} × ${S4_MAX} = ${S4_SLOTS_PACK}, used ${S4_TOTAL}, waste ${S4_WASTE_PACK} = ${pc(S4_WASTE_PACK / S4_SLOTS_PACK, 1)}`]} />
    </group>
  );
}
function A4Mask() {
  const s = useRow();
  const c = 0.2, x0 = -4.5, top = 1.15;
  return (
    <group>
      <Note y={1.78}>one packed row of 3 examples (lengths 4, 3, 5): who may look at whom</Note>
      {S4_POS.map((p, j) => s(4) && <Label key={j} position={[x0 + (j + 0.5) * c, top + 0.14, 0.1]} size={0.09} color={COL.slate}>{String(p)}</Label>)}
      {Array.from({ length: S4_T }, (_, i) => Array.from({ length: S4_T }, (_, j) => {
        const causal = j <= i, same = S4_BLK[i] === S4_BLK[j];
        const fill = causal && same ? (s(2) ? '#93c5fd' : '#bfdbfe') : causal && !same ? (s(3) ? '#f87171' : s(1) ? '#fde68a' : '#f1f5f9') : '#f1f5f9';
        return s(1) ? <R key={`${i}-${j}`} x={x0 + j * c + 0.01} y={top - (i + 1) * c + 0.01} w={c - 0.02} h={c - 0.02} color={fill} z={0.05} /> : null;
      }))}
      {s(5) && S4_BLOCKS.slice(0, -1).map((_, b) => <Label key={b} position={[-1.8, top - ((S4_BLOCKS.slice(0, b + 1).reduce((a, q) => a + q, 0) - 0.5) * c), 0.1]} size={0.1} color={COL.red} anchorX="left">{`label −100 here`}</Label>)}
      <Card title="a block mask for a packed row" tone="blue" rows={[`${S4_BLOCKS.join(' + ')} = ${S4_T} positions in one row`, `plain causal: ${S4_T} × ${S4_T + 1} / 2 = ${S4_CAUSAL} pairs`, `block mask: ${S4_BLOCKS.map((l) => (l * (l + 1)) / 2).join(' + ')} = ${S4_ALLOWED} pairs`, `${S4_CAUSAL} − ${S4_ALLOWED} = ${S4_LEAK} pairs would leak across examples (red)`, 'positions restart at 0 inside each example', 'last token of an example: label −100, so it never predicts the next start']} />
    </group>
  );
}
export function PackMovie() {
  return <Mv<A4> keys={['pad', 'pack', 'mask']} dur={{ pad: dur(6), pack: dur(6), mask: dur(6) }}
    cap={{ pad: '1 · What padding wastes', pack: '2 · Packing examples into rows', mask: '3 · The block mask' }} names={{ pad: '1 padding', pack: '2 packing', mask: '3 block mask' }}
    render={(k) => (k === 'pad' ? <A4Pad /> : k === 'pack' ? <A4Pack /> : <A4Mask />)} />;
}
