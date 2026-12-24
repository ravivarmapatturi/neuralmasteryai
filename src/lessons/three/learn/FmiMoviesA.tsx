/**
 * Foundation-model internals story movies, part 1: tokeniser trade-off, embedding table, positions (RoPE, ALiBi), normalisation.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: fmiStoryData.ts.
 */
import {
  ALI, ALI_AFTER, ALI_P0, ALI_P1, ALI_PEN, COS_PAIRS, EMB, EMB_PICK, EMB_TOKS, HEAD_H, HEAD_LOGITS, HEAD_MAX, LN_MEAN, LN_OUT, LN_VAR, NX, POST_R, RMS_OUT, RMS_X, RK, RQ,
  ROPE_BASE, ROPE_BY_DIST, ROPE_DEG, ROPE_HAND, ROPE_SAME, SENT, SPLITS, STREAM_POST, STREAM_PRE, TOK_OPTS, c, directScale, dot, nz, norm, ropeSpeed,
} from './fmiStoryData';
import { Bars, Card, Chain, COL, FILL, Label, Mv, Note, Tab, Vec2, dur, sci, sgn2, useRow, vis } from './FmiKit';

/* ================= 1. tokeniser: sequence length against vocabulary size ================= */
type K1 = 'hand' | 'size' | 'rare';
function K1Hand() {
  const s = useRow();
  const [ch, sw, wd] = TOK_OPTS;
  return (
    <group>
      <Note y={1.78}>{`one sentence, three vocabularies: "${SENT}"`}</Note>
      <Label position={[-4.75, 1.4, 0.1]} size={0.12} color={COL.slate} anchorX="left">characters</Label>
      <Chain y={1.05} items={SPLITS.chars.map(vis)} w={0.21} gap={0.02} x0={-4.7} show={() => s(1)} colors={SPLITS.chars.map(() => COL.slate)} />
      {s(1) && <Label position={[0.0, 1.05, 0.1]} size={0.13} color={COL.slate} anchorX="left">{`${ch.toks}`}</Label>}
      <Label position={[-4.75, 0.5, 0.1]} size={0.12} color={COL.blu} anchorX="left">subwords</Label>
      <Chain y={0.15} items={SPLITS.subword.map(vis)} w={0.68} gap={0.05} x0={-4.7} show={() => s(2)} colors={SPLITS.subword.map(() => COL.blu)} />
      {s(2) && <Label position={[0.0, 0.15, 0.1]} size={0.13} color={COL.blu} anchorX="left">{`${sw.toks}`}</Label>}
      <Label position={[-4.75, -0.4, 0.1]} size={0.12} color={COL.org} anchorX="left">whole words</Label>
      <Chain y={-0.75} items={SPLITS.words} w={1.3} gap={0.08} x0={-4.7} show={() => s(3)} colors={SPLITS.words.map(() => COL.org)} />
      {s(3) && <Label position={[0.0, -0.75, 0.1]} size={0.13} color={COL.org} anchorX="left">{`${wd.toks}`}</Label>}
      {s(6) && <Label position={[-4.75, -1.4, 0.1]} size={0.12} color={COL.red} anchorX="left">shorter sequence, bigger table: you pay on one side or the other</Label>}
      <Card title="count tokens, then price them" rows={[`sentence length: ${SENT.length} characters (spaces count)`, `characters: ${ch.toks} tokens, vocabulary ${ch.V} (assumed)`, `subwords: ${sw.toks} tokens, vocabulary ${c(sw.V)} (assumed)`, `whole words: ${wd.toks} tokens, vocabulary ${c(wd.V)} (assumed)`, `characters per token: ${nz(ch.per, 1)}, ${nz(sw.per, 2)}, ${nz(wd.per, 2)}`, 'table = vocabulary × d numbers, d = 64 (assumed)', `${c(ch.V)}×64 = ${c(ch.embed)}; ${c(sw.V)}×64 = ${c(sw.embed)}`, `${c(wd.V)}×64 = ${c(wd.embed)} numbers for words`]} />
    </group>
  );
}
function K1Size() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>a 1,000-character text, at each sentence's characters-per-token ratio</Note>
      <Bars x0={-2.9} top={1.2} gap={0.42} W={2.2} max={TOK_OPTS[0].n} show={(i) => s(i * 2 + 1)} items={TOK_OPTS.map((o, i) => ({ label: `${o.name}: tokens`, v: o.n, color: [COL.slate, COL.blu, COL.org][i], text: c(o.n) }))} />
      <Bars x0={-2.9} top={-0.3} gap={0.42} W={2.2} max={TOK_OPTS[0].pairs} show={(i) => s(i * 2 + 7)} items={TOK_OPTS.map((o, i) => ({ label: `${o.name}: n²`, v: o.pairs, color: [COL.slate, COL.blu, COL.org][i], text: c(o.pairs) }))} />
      <Card title="what a longer sequence costs" tone="amber" rows={['tokens for 1,000 characters: 1000 / chars per token', `characters: ${c(TOK_OPTS[0].n)}; subwords: ${c(TOK_OPTS[1].n)}; words: ${c(TOK_OPTS[2].n)}`, 'attention scores every pair: n × n', `${c(TOK_OPTS[0].n)}² = ${c(TOK_OPTS[0].pairs)}`, `${c(TOK_OPTS[1].n)}² = ${c(TOK_OPTS[1].pairs)}: ${nz(TOK_OPTS[0].pairs / TOK_OPTS[1].pairs, 1)}× fewer`, `${c(TOK_OPTS[2].n)}² = ${c(TOK_OPTS[2].pairs)}`, 'every layer repeats this, and the KV cache grows with n', 'so a longer sequence is paid for per token, every layer']} />
    </group>
  );
}
function K1Rare() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>why subwords win: nothing is unseen, and the table stays small</Note>
      <Tab x={-4.75} top={1.3} cols={['table', 'seq. n', 'unseen word']} lw={1.1} cw={1.05} ch={0.4} show={(i) => s(i + 1)}
        rows={TOK_OPTS.map((o) => ({ label: o.name, cells: [{ t: c(o.embed), fill: FILL.blu }, { t: c(o.n), fill: FILL.amb }, { t: o.key === 'words' ? 'unknown' : 'spelled out', fill: o.key === 'words' ? FILL.bad : FILL.ok }] }))} />
      {s(5) && <Label position={[-4.75, -0.3, 0.1]} size={0.12} color={COL.slate} anchorX="left">subwords sit in the middle on both costs</Label>}
      {s(6) && <Label position={[-4.75, -0.7, 0.1]} size={0.12} color={COL.red} anchorX="left">same meaning in a language the vocabulary split badly: more tokens, more cost</Label>}
      <Card title="the practical middle" tone="green" rows={['a word list has no entry for a new word', 'characters can spell anything but are long', 'subwords: common words whole, rare ones in pieces', 'the merge list is learned from text (see classical NLP)', 'a split that suits English may shred another language', 'same sentence, twice the tokens = twice the bill', 'count tokens with the real tokenizer, never characters / 4']} />
    </group>
  );
}
export function TokMovie() {
  return <Mv<K1> keys={['hand', 'size', 'rare']} dur={{ hand: dur(8), size: dur(8), rare: dur(7) }}
    cap={{ hand: '1 · One sentence, three ways to cut it', size: '2 · What the length costs', rare: '3 · Why the middle wins' }} names={{ hand: '1 by hand', size: '2 length', rare: '3 trade-off' }}
    render={(k) => (k === 'hand' ? <K1Hand /> : k === 'size' ? <K1Size /> : <K1Rare />)} />;
}

/* ================= 2. the embedding table ================= */
type K2 = 'hand' | 'cos' | 'head';
function K2Hand() {
  const s = useRow();
  const row = EMB[EMB_PICK];
  return (
    <group>
      <Note y={1.78}>a 6-word table with 4 numbers per word (assumed); look up "cat"</Note>
      <Tab x={-4.75} top={1.3} cols={['d1', 'd2', 'd3', 'd4']} lw={1.3} cw={0.7} ch={0.32} show={() => s(0)}
        rows={EMB.map((r, i) => ({ label: `${i} ${EMB_TOKS[i]}`, cells: r.map((v) => ({ t: sgn2(v, 1), fill: i === EMB_PICK && s(2) ? FILL.amb : FILL.neu })) }))} />
      {s(1) && <Label position={[-4.75, -0.8, 0.1]} size={0.13} color={COL.org} anchorX="left">{'one-hot for cat = (0, 1, 0, 0, 0, 0)'}</Label>}
      {s(3) && <Label position={[-4.75, -1.2, 0.1]} size={0.13} color={COL.red} anchorX="left">{`result = row 1 = (${row.map((v) => sgn2(v, 1)).join(', ')})`}</Label>}
      <Card title="a lookup is a multiplication" rows={['id of "cat" is 1 (the vocabulary decides)', 'one-hot vector: a 1 at place 1, zeros elsewhere', 'times the table: 0×row0 + 1×row1 + 0×row2 ...', 'every other row is multiplied by 0 and drops out', `the answer is row 1: (${row.map((v) => sgn2(v, 1)).join(', ')})`, 'in code it is an array index: no arithmetic at all', `the table has ${EMB.length} × 4 = ${EMB.length * 4} learned numbers`]} />
    </group>
  );
}
function K2Cos() {
  const s = useRow();
  const [a, b] = [EMB[1], EMB[2]];
  return (
    <group>
      <Note y={1.78}>cosine similarity = dot product / (length × length)</Note>
      <Bars x0={-2.9} top={1.1} gap={0.45} W={2.2} max={1} show={(i) => s(i + 3)} items={COS_PAIRS.map((p) => ({ label: `${p.a} · ${p.b}`, v: Math.abs(p.v), color: p.v >= 0 ? COL.grn : COL.red, text: sgn2(p.v, 3) }))} />
      {s(6) && <Label position={[-4.75, -0.5, 0.1]} size={0.12} color={COL.slate} anchorX="left">after training, words used alike end up pointing alike</Label>}
      <Card title="cat against dog, by hand" tone="blue" rows={[`cat = (${a.join(', ')}), dog = (${b.join(', ')})`, `dot = ${a.map((v, i) => `${sgn2(v, 1)}×${sgn2(b[i], 1)}`).join(' + ')} = ${nz(dot(a, b), 2)}`, `|cat| = sqrt(${nz(dot(a, a), 2)}) = ${nz(norm(a), 3)}`, `|dog| = sqrt(${nz(dot(b, b), 2)}) = ${nz(norm(b), 3)}`, `cosine = ${nz(dot(a, b), 2)} / (${nz(norm(a), 3)} × ${nz(norm(b), 3)}) = ${nz(COS_PAIRS[0].v, 3)}`, `cat · sat gives ${nz(COS_PAIRS[1].v, 3)}: pointing apart`, `cat · the gives ${nz(COS_PAIRS[2].v, 3)}`]} />
    </group>
  );
}
function K2Head() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>the same table read backwards: hidden state · each row = one score</Note>
      <Bars x0={-2.9} top={1.2} gap={0.38} W={2.2} max={1} show={(i) => s(i + 2)} items={EMB_TOKS.map((t, i) => ({ label: t, v: Math.abs(HEAD_LOGITS[i]), color: HEAD_LOGITS[i] < 0 ? COL.red : i === HEAD_MAX ? COL.grn : COL.blu, text: sgn2(HEAD_LOGITS[i], 2) }))} />
      <Card title="the output layer can reuse the table" tone="violet" rows={[`final hidden state h = (${HEAD_H.map((v) => sgn2(v, 1)).join(', ')}) (assumed)`, `score for cat = h · row1 = ${nz(HEAD_LOGITS[1], 2)}`, `score for dog = h · row2 = ${nz(HEAD_LOGITS[2], 2)}`, `highest score: ${EMB_TOKS[HEAD_MAX]} (${nz(HEAD_LOGITS[HEAD_MAX], 2)})`, 'these scores are the logits that softmax turns into chances', `tied: reuse the table, saves 4000 × 64 = ${c(4000 * 64)} weights`, 'untied: a second table of the same size, learned alone']} />
    </group>
  );
}
export function EmbTableMovie() {
  return <Mv<K2> keys={['hand', 'cos', 'head']} dur={{ hand: dur(7), cos: dur(7), head: dur(7) }}
    cap={{ hand: '1 · A lookup is one-hot times the table', cos: '2 · Similar words, similar rows', head: '3 · The same table read out as scores' }} names={{ hand: '1 by hand', cos: '2 similarity', head: '3 read-out' }}
    render={(k) => (k === 'hand' ? <K2Hand /> : k === 'cos' ? <K2Cos /> : <K2Head />)} />;
}

/* ================= 3. positions: rotating a pair, and a distance penalty ================= */
type K3 = 'hand' | 'rel' | 'alibi';
function K3Hand() {
  const s = useRow();
  const H = ROPE_HAND;
  const o: [number, number] = [-2.6, -0.3];
  return (
    <group>
      <Note y={1.78}>{`one pair of numbers in a query and a key, rotated ${ROPE_DEG}° per position`}</Note>
      <Vec2 o={o} v={RQ} color={COL.blu} label="q" />
      {s(2) && <Vec2 o={o} v={H.q} color={COL.red} label={`q at ${H.qm}`} />}
      <Vec2 o={o} v={RK} color={COL.grn} label="k" />
      {s(4) && <Vec2 o={o} v={H.k} color={COL.org} label={`k at ${H.km}`} />}
      {s(6) && <Label position={[-4.75, -1.5, 0.1]} size={0.13} color={COL.red} anchorX="left">{`score: ${nz(H.plain, 2)} before rotating, ${nz(H.s, 4)} after`}</Label>}
      <Card title="rotate, then take the dot product" rows={[`q = (${RQ.join(', ')}), query at position ${H.qm}`, `angle = ${H.qm} × ${ROPE_DEG}° = ${H.qm * ROPE_DEG}°: cos 0, sin 1`, `q' = (${RQ[0]}·0 − ${RQ[1]}·1, ${RQ[0]}·1 + ${RQ[1]}·0) = (${sgn2(H.q[0], 1)}, ${sgn2(H.q[1], 1)})`, `k = (${RK.join(', ')}), key at position ${H.km}: ${ROPE_DEG}°`, `k' = (${RK[0]}·0.866 − ${RK[1]}·0.5, ${RK[0]}·0.5 + ${RK[1]}·0.866) = (${nz(H.k[0], 4)}, ${nz(H.k[1], 4)})`, `q'·k' = ${nz(H.q[0], 1)}×${nz(H.k[0], 4)} + ${nz(H.q[1], 1)}×${nz(H.k[1], 4)} = ${nz(H.s, 4)}`, 'nothing was added to the vectors: they were turned']} />
    </group>
  );
}
function K3Rel() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>same content, key at position 6, query at 6 + distance</Note>
      <Bars x0={-2.9} top={1.25} gap={0.34} W={2.2} max={1} show={(i) => s(i + 1)} items={ROPE_BY_DIST.map((r) => ({ label: `distance ${r.d}`, v: Math.abs(r.s), color: r.s >= 0 ? COL.blu : COL.red, text: sgn2(r.s, 3) }))} />
      <Card title="only the distance matters" tone="green" rows={['distance 2 at positions 3 and 1:', `${ROPE_SAME.map((r) => `${r.qm} and ${r.km}: ${nz(r.s, 4)}`).join('; ')}`, 'q turns by m×30°, k by n×30°: the gap is (m−n)×30°', 'the dot product depends on the gap, not on m or n', 'one pair turns at one speed; a head has 32 pairs', `speed of pair i: ${ROPE_BASE.toLocaleString('en-US')}^(−2i/64) radians (common choice)`, `pair 0: ${nz(ropeSpeed(0), 3)} rad, pair 31: ${sci(ropeSpeed(31), 2)} rad per position`, 'fast pairs see near, slow pairs see far']} />
    </group>
  );
}
function K3Alibi() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>{`the other idea: no rotation, subtract ${ALI.slope} × distance from each score (query at position ${ALI.qpos})`}</Note>
      <Tab x={-4.75} top={1.3} cols={['score', 'penalty', 'after', 'p before', 'p after']} lw={0.8} cw={0.72} ch={0.34} size={0.105} show={(i) => s(i + 1)}
        rows={ALI.scores.map((v, k) => ({ label: `key ${k}`, cells: [{ t: sgn2(v, 1) }, { t: sgn2(ALI_PEN[k], 1), fill: FILL.bad }, { t: sgn2(ALI_AFTER[k], 1), fill: FILL.amb }, { t: nz(ALI_P0[k], 3) }, { t: nz(ALI_P1[k], 3), fill: FILL.ok }] }))} />
      {s(7) && <Label position={[-4.75, -0.8, 0.1]} size={0.12} color={COL.red} anchorX="left">far keys lose weight before the softmax; the newest key gains</Label>}
      <Card title="a fixed distance penalty" tone="violet" rows={['key k is 4 − k places behind the query', 'penalty = 0.5 × distance: 2.0, 1.5, 1.0, 0.5, 0', `scores 1.0, 0.8, 0.9, 1.1, 1.0 become ${ALI_AFTER.map((v) => sgn2(v, 1)).join(', ')}`, `softmax: key 0 falls ${nz(ALI_P0[0], 3)} → ${nz(ALI_P1[0], 3)}`, `key 4 rises ${nz(ALI_P0[4], 3)} → ${nz(ALI_P1[4], 3)}`, 'nothing learned, nothing rotated: only a bias', 'built to cope with texts longer than training', 'slope 0.5 is assumed; real models set one per head']} />
    </group>
  );
}
export function PosMovie() {
  return <Mv<K3> keys={['hand', 'rel', 'alibi']} dur={{ hand: dur(7), rel: dur(8), alibi: dur(8) }}
    cap={{ hand: '1 · Turn a pair by its position', rel: '2 · The score sees only the gap', alibi: '3 · The other way: a distance penalty' }} names={{ hand: '1 by hand', rel: '2 relative', alibi: '3 distance penalty' }}
    render={(k) => (k === 'hand' ? <K3Hand /> : k === 'rel' ? <K3Rel /> : <K3Alibi />)} />;
}

/* ================= 4. normalisation and where it sits ================= */
type K4 = 'hand' | 'place' | 'grad';
function K4Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>{`normalise x = (${NX.join(', ')}) two ways`}</Note>
      <Tab x={-4.75} top={1.3} cols={['x', 'x²', 'RMS out', 'x − mean', 'LN out']} lw={0.5} cw={0.78} ch={0.34} size={0.105} show={(i) => s(i + 1)}
        rows={NX.map((v, i) => ({ label: `x${i + 1}`, cells: [{ t: `${v}` }, { t: `${v * v}` }, { t: sgn2(RMS_OUT[i], 3), fill: FILL.blu }, { t: `${v - LN_MEAN}` }, { t: sgn2(LN_OUT[i], 3), fill: FILL.vio }] }))} />
      {s(6) && <Label position={[-4.75, -0.7, 0.1]} size={0.12} color={COL.slate} anchorX="left">RMS norm keeps the average level; layer norm moves it to 0 first</Label>}
      <Card title="RMS norm, then layer norm" rows={[`squares: ${NX.map((v) => v * v).join(' + ')} = ${NX.reduce((a, v) => a + v * v, 0)}`, `mean square = ${NX.reduce((a, v) => a + v * v, 0)} / 4 = ${nz(RMS_X ** 2, 2)}`, `rms = sqrt(${nz(RMS_X ** 2, 2)}) = ${nz(RMS_X, 4)}`, `3 / ${nz(RMS_X, 4)} = ${nz(RMS_OUT[0], 3)}; −1 gives ${nz(RMS_OUT[1], 3)}; 2 gives ${nz(RMS_OUT[2], 3)}`, `layer norm: mean ${LN_MEAN}, variance ${LN_VAR}, std ${nz(Math.sqrt(LN_VAR), 3)}`, `3 → (3−1) / ${nz(Math.sqrt(LN_VAR), 3)} = ${nz(LN_OUT[0], 3)}`, 'each is then times a learned gain (here 1)', `RMS norm: 64 gains; layer norm: 64 gains + 64 shifts`]} />
    </group>
  );
}
function K4Place() {
  const s = useRow();
  const lab = ['start', '+ attn', '+ mlp', '+ attn', '+ mlp'];
  return (
    <group>
      <Note y={1.78}>rms of the residual stream after each sub-layer (four outputs, assumed)</Note>
      <Label position={[-4.75, 1.5, 0.1]} size={0.12} color={COL.org} anchorX="left">norm first, inside the branch: the stream is untouched</Label>
      <Bars x0={-2.9} top={1.2} gap={0.27} W={1.8} h={0.18} max={4} show={(i) => s(i + 1)} items={STREAM_PRE.map((v, i) => ({ label: lab[i], v, color: COL.org, text: nz(v, 3) }))} />
      <Label position={[-4.75, -0.35, 0.1]} size={0.12} color={COL.blu} anchorX="left">norm after the add: the stream is reset each time</Label>
      <Bars x0={-2.9} top={-0.65} gap={0.27} W={1.8} h={0.18} max={4} show={(i) => s(i + 4)} items={STREAM_POST.map((v, i) => ({ label: lab[i], v, color: COL.blu, text: nz(v, 3) }))} />
      <Card title="pre-norm against post-norm" tone="amber" rows={['pre: h = h + F(norm(h)); post: h = norm(h + F(h))', `start: rms of x is ${nz(STREAM_PRE[0], 3)}`, 'pre-norm: each output is added to the stream', `after four: ${nz(STREAM_PRE[0], 3)} → ${nz(STREAM_PRE[4], 3)}, still growing`, 'post-norm: divide after every add, rms 1 each time', 'pre-norm keeps a clean add-only path for the signal', 'a final norm before the output layer then tames the size']} />
    </group>
  );
}
function K4Grad() {
  const s = useRow();
  const ns = [1, 4, 12, 24];
  return (
    <group>
      <Note y={1.78}>a rough picture: scale on the direct path from layer n back to the input</Note>
      <Bars x0={-2.9} top={1.2} gap={0.45} W={2.2} max={1} show={(i) => s(i + 2)} items={[{ label: 'pre-norm, any n', v: 1, color: COL.org, text: '1' }].concat(ns.slice(0, 3).map((n, i) => ({ label: `post-norm, n = ${n}`, v: Math.max(directScale(n), 0.01), color: [COL.amb, COL.red, COL.red][i], text: sci(directScale(n), 2) })))} />
      <Card title="why the placement matters" tone="rose" rows={[`post-norm divides by rms each layer, here ${nz(POST_R, 3)}`, `1 / ${nz(POST_R, 3)} = ${nz(1 / POST_R, 3)} per layer on the direct path`, `after 4 layers: ${sci(directScale(4), 2)}`, `after 12: ${sci(directScale(12), 2)}; after 24: ${sci(directScale(24), 2)}`, 'pre-norm: the add path is a plain 1 in every layer', 'simplified: only the divide factor, not the full Jacobian', 'deep post-norm stacks usually need a warm-up, pre-norm less']} />
    </group>
  );
}
export function NormMovie() {
  return <Mv<K4> keys={['hand', 'place', 'grad']} dur={{ hand: dur(8), place: dur(7), grad: dur(7) }}
    cap={{ hand: '1 · Normalise four numbers', place: '2 · Before the branch or after the add', grad: '3 · What it does to the signal path' }} names={{ hand: '1 by hand', place: '2 placement', grad: '3 signal path' }}
    render={(k) => (k === 'hand' ? <K4Hand /> : k === 'place' ? <K4Place /> : <K4Grad />)} />;
}
