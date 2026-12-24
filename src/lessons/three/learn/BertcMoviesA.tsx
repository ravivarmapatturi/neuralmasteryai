/**
 * BERT-classifier story movies, part 1: encoder against decoder, word pieces and the mask, the [CLS] vector and its head, what gets updated.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: bertcStoryData.ts.
 */
import {
  GB, S1_DEC, S1_ENC, S1_EXTRA, S1_GOOD, S1_N, S1_NOT, S1_PAIRS, S1_TOK, S2_BATCH, S2_IDS, S2_MASK, S2_MASKED, S2_N, S2_NOMASK, S2_PAD, S2_REAL, S2_SC, S2_SCPAD, S2_SEQ, S2_SLOTS, S2_TRIES, S2_TRIES2, S2_TRIES3, S2_WASTE,
  S3, S3_BN, S3_DH, S3_DZ, S3_E, S3_GW, S3_HEAD, S3_LOSS, S3_LOSSN, S3_P, S3_PN, S3_SUM, S3_WN, S3_Z, S4_ATT, S4_BODY, S4_EMB, S4_FFN, S4_HEAD, S4_LAYER, S4_LN, S4_POOL, S4_SCOPES, S4_TOTAL, S4_TOY,
  ci, f2, f3, nt, pc,
} from './bertcStoryData';
import { Bars, Card, COL, FILLS, Label, Mv, Note, R, Strip, Tab, dur, tf, useRow } from './SftKit';

const d = (p: number) => nt(p).replace(/^0\./, '.');
const v4 = (a: number[]) => `(${a.map((q) => nt(q)).join(', ')})`;
const sgn = (v: number) => (v < 0 ? '−' : '') + f2(Math.abs(v), 3).replace(/^0/, '');

/* ================= 1. encoder against decoder ================= */
type A1 = 'pairs' | 'mask' | 'when';
function A1Pairs() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>how many tokens each position may read, in the 7-token sentence</Note>
      <Tab x={-4.75} top={1.4} cols={['encoder', 'decoder']} lw={1.1} cw={1.0} ch={0.3} size={0.105} show={(i) => s(i < 3 ? 1 : i < 5 ? 2 : 3)}
        rows={S1_TOK.map((t, i) => ({ label: t, cells: [{ t: String(S1_ENC[i]), fill: FILLS.blu }, { t: String(S1_DEC[i]), fill: i === 0 ? FILLS.bad : FILLS.amb }] }))} />
      {s(2) && <Label position={[-4.75, -0.9, 0.1]} size={0.13} color={COL.blu} anchorX="left">{`encoder: ${S1_ENC.join(' + ')} = ${S1_PAIRS.enc}`}</Label>}
      {s(2) && <Label position={[-4.75, -1.25, 0.1]} size={0.13} color={COL.org} anchorX="left">{`decoder: ${S1_DEC.join(' + ')} = ${S1_PAIRS.dec}`}</Label>}
      <Card title="who can read whom" tone="blue" rows={[`${S1_TOK.join(' ')} = ${S1_N} tokens`, `encoder: every token reads all ${S1_N}: ${S1_N} × ${S1_N} = ${S1_PAIRS.enc} pairs`, `decoder: token i reads i tokens: 1 + 2 + … + ${S1_N} = ${S1_PAIRS.dec} pairs`, `${S1_PAIRS.enc} − ${S1_PAIRS.dec} = ${S1_EXTRA} pairs look ahead: only the encoder has them`, `"not" (${S1_NOT + 1}) reads "good" (${S1_GOOD + 1}) in the encoder, never in a decoder`, '[CLS] in a decoder reads only itself, so it cannot summarise']} />
    </group>
  );
}
function A1Mask() {
  const s = useRow();
  const c = 0.27, g = (x0: number, dec: boolean) => Array.from({ length: S1_N }, (_, i) => Array.from({ length: S1_N }, (_, j) => {
    const on = !dec || j <= i, key = i === S1_NOT && j === S1_GOOD;
    return <R key={`${i}-${j}`} x={x0 + j * c + 0.01} y={1.2 - (i + 1) * c + 0.01} w={c - 0.02} h={c - 0.02} color={key ? (on ? '#86efac' : '#fecaca') : on ? (dec ? '#fde68a' : '#93c5fd') : '#f1f5f9'} z={0.05} />;
  }));
  return (
    <group>
      <Note y={1.78}>row = the token reading, column = the token it may read</Note>
      {s(1) && <Label position={[-4.75 + (S1_N * c) / 2, 1.38, 0.1]} size={0.12} color={COL.blu}>encoder</Label>}
      {s(1) && g(-4.75, false)}
      {s(2) && <Label position={[-2.4 + (S1_N * c) / 2, 1.38, 0.1]} size={0.12} color={COL.org}>decoder</Label>}
      {s(2) && g(-2.4, true)}
      {s(3) && <Label position={[-4.75, -0.95, 0.1]} size={0.12} color={COL.red} anchorX="left">{`red: the cell ("not" reads "good") a decoder lacks`}</Label>}
      <Card title="the mask, drawn" tone="amber" rows={['grid row = reader, column = token read', `encoder: all ${S1_N} × ${S1_N} = ${S1_PAIRS.enc} cells filled`, `decoder: on and under the diagonal, ${S1_PAIRS.dec} cells`, `above the diagonal: ${S1_EXTRA} cells, the future a decoder may not read`, 'a decoder sees the whole sentence only at its last token', 'an encoder sees it all at [CLS]: one pass, one vector']} />
    </group>
  );
}
function A1When() {
  const s = useRow();
  const e = (n: number) => n * n, dd = (n: number) => (n * (n + 1)) / 2;
  return (
    <group>
      <Note y={1.78}>pairs of tokens to compute in one layer (per head) as the text grows</Note>
      <Bars x0={-2.9} top={1.3} gap={0.4} W={1.5} max={e(512)} show={(i) => s([1, 1, 3, 3][i])} items={[
        { label: '128 encoder', v: e(128), color: COL.blu, text: ci(e(128)) }, { label: '128 decoder', v: dd(128), color: COL.org, text: ci(dd(128)) },
        { label: '512 encoder', v: e(512), color: COL.blu, text: ci(e(512)) }, { label: '512 decoder', v: dd(512), color: COL.org, text: ci(dd(512)) }]} />
      <Card title="the general rule" tone="green" rows={['n tokens: encoder n², decoder n (n + 1) / 2', `n = 128: ${ci(e(128))} against ${ci(dd(128))}, ${f2(e(128) / dd(128), 2)} times`, `n = 512: ${ci(e(512))} against ${ci(dd(512))}, ${f2(e(512) / dd(512), 2)} times`, 'long texts: the ratio tends to 2, the encoder reads twice the pairs', 'but a label needs one pass and one vector: nothing is generated', 'so a small encoder is the cheap tool for a fixed set of labels']} />
    </group>
  );
}
export function EncDecMovie() {
  return <Mv<A1> keys={['pairs', 'mask', 'when']} dur={{ pairs: dur(6), mask: dur(6), when: dur(6) }}
    cap={{ pairs: '1 · Who may read whom', mask: '2 · The two masks', when: '3 · The cost of looking both ways' }} names={{ pairs: '1 by hand', mask: '2 masks', when: '3 cost' }}
    render={(k) => (k === 'pairs' ? <A1Pairs /> : k === 'mask' ? <A1Mask /> : <A1When />)} />;
}

/* ================= 2. word pieces, special tokens, padding, mask ================= */
type A2 = 'split' | 'seq' | 'batch';
function A2Split() {
  const s = useRow();
  const rows: [string, boolean][] = [['unbelievable', false], ['unbelievabl', false], ['… 7 shorter', false], ['un', true], ['##believable', false], ['##believabl', false], ['… 2 shorter', false], ['##believ', true], ['##able', true]];
  return (
    <group>
      <Note y={1.78}>longest match first: try the whole rest of the word, shorten until it is in the vocabulary</Note>
      <Tab x={-4.75} top={1.4} cols={['in vocab']} lw={1.5} cw={0.9} ch={0.28} size={0.105} show={(i) => s(i < 4 ? 1 : i < 8 ? 2 : 3)}
        rows={rows.map(([t, ok]) => ({ label: t, cells: [tf(ok)] }))} />
      {s(4) && <Label position={[-4.75, -1.3, 0.1]} size={0.13} color={COL.grn} anchorX="left">un + ##believ + ##able</Label>}
      <Card title="word pieces by hand" tone="amber" rows={['"unbelievable" is not in the vocabulary (assumed)', `try the whole word, then shorter starts: "un" matches after ${S2_TRIES.length} tries`, `rest "##believable": "##believ" matches after ${S2_TRIES2.length} tries (## = continues)`, `rest "##able": matches at once, ${S2_TRIES3.length} try`, 'unbelievable → un + ##believ + ##able: 3 pieces', `my refund never arrived , unbelievable: 6 words → ${S2_N - 2} pieces`]} />
    </group>
  );
}
function A2Seq() {
  const s = useRow();
  const col = (t: string, i: number) => (i >= S2_N ? '#e2e8f0' : t === '[CLS]' || t === '[SEP]' ? '#fde68a' : t.startsWith('##') ? '#ede9fe' : '#dbeafe');
  const toks = [...S2_SEQ, ...Array.from({ length: S2_PAD }, () => '[PAD]')];
  const sh = (t: string) => (t === '[CLS]' ? 'CLS' : t === '[SEP]' ? 'SEP' : t === '[PAD]' ? 'PAD' : t);
  const blocks = [0, 6];
  return (
    <group>
      <Note y={1.78}>one sentence as the encoder receives it: tokens, ids (assumed, except 101, 102, 0), mask</Note>
      {blocks.map((b0, bi) => {
        const y0 = 1.4 - bi * 1.1;
        return (
          <group key={b0}>
            <Strip x={-4.75} y={y0} w={0.66} h={0.3} size={0.1} show={() => s(1)} items={toks.slice(b0, b0 + 6).map((t, i) => ({ t: sh(t), fill: col(t, b0 + i) }))} />
            <Strip x={-4.75} y={y0 - 0.33} w={0.66} h={0.26} size={0.09} show={() => s(2)} items={S2_IDS.slice(b0, b0 + 6).map((q) => ({ t: String(q), fill: '#ffffff', color: COL.slate }))} />
            <Strip x={-4.75} y={y0 - 0.64} w={0.66} h={0.26} size={0.11} show={() => s(3)} items={S2_MASK.slice(b0, b0 + 6).map((q) => ({ t: String(q), fill: q ? FILLS.ok : FILLS.bad }))} />
          </group>
        );
      })}
      {s(4) && <Label position={[-4.75, -1.15, 0.1]} size={0.13} color={COL.org} anchorX="left">{`${S2_N} of ${S2_N + S2_PAD} slots real: ${pc(S2_N / (S2_N + S2_PAD), 1)}`}</Label>}
      <Card title="the full input" rows={[`[CLS] + ${S2_N - 2} pieces + [SEP] = ${S2_N} tokens`, `maximum length ${S2_N + S2_PAD} (assumed): ${S2_N + S2_PAD} − ${S2_N} = ${S2_PAD} slots of [PAD], id 0`, `ids: 101 (CLS) … 102 (SEP), then ${S2_PAD} zeros`, `attention mask: ${S2_N} ones, ${S2_PAD} zeros`, '[CLS] is always first: its last-layer vector is the sentence vector', '[SEP] ends the text (it also separates two texts)']} />
    </group>
  );
}
function A2Batch() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>four tickets in one batch (lengths in tokens), padded to the longest</Note>
      {S2_BATCH.map((l, i) => (
        <group key={i}>
          <Label position={[-4.75, 1.4 - i * 0.28, 0.1]} size={0.1} color={COL.slate} anchorX="left">{`#${i + 1}`}</Label>
          {s(1) && <R x={-4.4} y={1.3 - i * 0.28} w={l * 0.2} h={0.18} color="#93c5fd" z={0.05} />}
          {s(1) && <R x={-4.4 + l * 0.2} y={1.3 - i * 0.28} w={(Math.max(...S2_BATCH) - l) * 0.2} h={0.18} color="#cbd5e1" z={0.05} />}
        </group>
      ))}
      <Bars x0={-3.2} top={-0.1} gap={0.3} W={1.7} max={0.7} h={0.18} show={(i) => s(i < 4 ? 4 : 5)} items={[
        ...S2_NOMASK.map((q, i) => ({ label: i < 3 ? `no mask, real ${i + 1}` : 'no mask, PAD', v: q, color: i < 3 ? COL.blu : COL.red, text: d(q) })),
        ...S2_MASKED.map((q, i) => ({ label: `mask, real ${i + 1}`, v: q, color: COL.grn, text: d(q) }))]} />
      <Card title="padding, and why the mask matters" tone="rose" rows={[`lengths ${S2_BATCH.join(', ')}; pad to ${Math.max(...S2_BATCH)}: ${S2_BATCH.length} × ${Math.max(...S2_BATCH)} = ${S2_SLOTS} slots`, `real ${S2_REAL}, padding ${S2_SLOTS} − ${S2_REAL} = ${S2_WASTE} (${pc(S2_WASTE / S2_SLOTS, 1)})`, `one word scores ${S2_SC.join(', ')} on real tokens, ${S2_SCPAD} on a PAD (assumed)`, `no mask: PAD gets e^${S2_SCPAD} / ${f2(Math.exp(2) + Math.exp(1) + Math.exp(0.5) + Math.exp(1.5), 2)} = ${d(S2_NOMASK[3])} of the attention`, `mask: PAD score → −∞, weights ${S2_MASKED.map(d).join(' ')} sum to 1`, 'mask 0 = "do not look here": padding must never change the answer']} />
    </group>
  );
}
export function TokenizeMovie() {
  return <Mv<A2> keys={['split', 'seq', 'batch']} dur={{ split: dur(6), seq: dur(6), batch: dur(6) }}
    cap={{ split: '1 · Splitting a word into pieces', seq: '2 · The input: [CLS], pieces, [SEP], padding, mask', batch: '3 · Padding in a batch' }} names={{ split: '1 word pieces', seq: '2 input', batch: '3 padding' }}
    render={(k) => (k === 'split' ? <A2Split /> : k === 'seq' ? <A2Seq /> : <A2Batch />)} />;
}

/* ================= 3. the [CLS] vector, the head, one step ================= */
type A3 = 'forward' | 'backward' | 'size';
const rowStr = (a: number[]) => `(${a.map((q) => nt(q)).join(', ')})`;
function A3Forward() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>3 classes, a 4-number sentence vector (assumed; the real one has 768), true class Outage</Note>
      <Tab x={-4.75} top={1.3} cols={['z', 'e^z', 'p']} lw={0.9} cw={0.9} ch={0.4} size={0.1} show={(i) => s([2, 3, 3][i])}
        rows={S3.names.map((n, a) => ({ label: n, cells: [{ t: nt(S3_Z[a]) }, { t: f3(S3_E[a]) }, { t: s(4) ? d(S3_P[a]) : '', fill: a === S3.y ? FILLS.bad : FILLS.neu }] }))} />
      {S3.names.map((n, a) => s(2) && <Label key={n} position={[-4.75, 0.0 - a * 0.28, 0.1]} size={0.1} color={COL.slate} anchorX="left">{`W ${n}: ${rowStr(S3.W[a])}`}</Label>)}
      {s(5) && <Label position={[-4.75, -0.95, 0.1]} size={0.14} color={COL.red} anchorX="left">{`loss = −ln ${d(S3_P[S3.y])} = ${f3(S3_LOSS)}`}</Label>}
      <Card title="[CLS] vector → head → softmax → loss" rows={[`h = ${v4(S3.h)}; biases ${v4(S3.b)} (assumed)`, `z = W h + b: ${S3.names.map((n, a) => `${n} ${nt(S3_Z[a])}`).join(', ')}`, `e^z = ${S3_E.map(f3).join(', ')}; sum ${f3(S3_SUM)}`, `p = e^z / sum = ${S3_P.map(d).join(', ')}`, `true class ${S3.names[S3.y]}: loss −ln p = ${f3(S3_LOSS)}`, `a blind guess would cost ln 3 = ${f3(Math.log(3))}`]} />
    </group>
  );
}
function A3Backward() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>{`chance of each class before (grey) and after (green) one step of size ${S3.lr}`}</Note>
      <Bars x0={-2.9} top={1.25} gap={0.38} W={2.0} max={1} show={(i) => s(i % 2 === 0 ? 1 : 4)} items={S3.names.flatMap((n, a) => [{ label: `${n} before`, v: S3_P[a], color: COL.slate, text: d(S3_P[a]) }, { label: `${n} after`, v: S3_PN[a], color: COL.grn, text: d(S3_PN[a]) }])} />
      <Card title="one gradient step on the head" tone="green" rows={[`gradient on logits = p − target: ${S3_DZ.map(sgn).join(', ')}`, `${S3.names[S3.y]} row: (p − 1) × h = ${S3_GW[S3.y].map(sgn).join(', ')}`, `new ${S3.names[S3.y]} row ${rowStr(S3_WN[S3.y].map((q) => Math.round(q * 1000) / 1000))}, bias ${nt(S3_BN[S3.y])}`, `${S3.names[S3.y]} chance ${d(S3_P[S3.y])} → ${d(S3_PN[S3.y])}, loss ${f3(S3_LOSS)} → ${f3(S3_LOSSN)}`, `sent to the encoder: Wᵀ (p − target) = ${S3_DH.map(sgn).join(', ')}`, 'that vector is what trains the layers below, if they are unfrozen']} />
    </group>
  );
}
function A3Size() {
  const s = useRow();
  const Cs = [2, 3, 4, 100];
  return (
    <group>
      <Note y={1.78}>trainable numbers in the head (hidden size 768) as the number of classes grows</Note>
      <Bars x0={-2.9} top={1.3} gap={0.42} W={2.2} max={S3_HEAD(100)} show={(i) => s(i + 1)} items={Cs.map((c) => ({ label: `${c} classes`, v: S3_HEAD(c), color: COL.org, text: ci(S3_HEAD(c)) }))} />
      <Card title="the head is tiny, and it starts random" tone="blue" rows={['head = 768 × C weights + C biases', `C = 2: ${ci(S3_HEAD(2))}; C = 3: ${ci(S3_HEAD(3))}; C = 4: ${ci(S3_HEAD(4))}`, `C = 100: ${ci(S3_HEAD(100))}, still ${pc(S3_HEAD(100) / (S4_BODY + S3_HEAD(100)), 2)} of the model`, `with C = 4 the head is ${pc(S3_HEAD(4) / (S4_BODY + S3_HEAD(4)), 4)} of ${ci(S4_BODY + S3_HEAD(4))} numbers`, 'the body was pretrained; only the head starts from random noise', 'that mismatch is why the learning rate needs care (step 5)']} />
    </group>
  );
}
export function HeadMovie() {
  return <Mv<A3> keys={['forward', 'backward', 'size']} dur={{ forward: dur(6), backward: dur(6), size: dur(6) }}
    cap={{ forward: '1 · Forward on one sentence', backward: '2 · One gradient step', size: '3 · How small the head is' }} names={{ forward: '1 forward', backward: '2 backward', size: '3 head size' }}
    render={(k) => (k === 'forward' ? <A3Forward /> : k === 'backward' ? <A3Backward /> : <A3Size />)} />;
}

/* ================= 4. what gets updated ================= */
type A4 = 'layer' | 'scopes' | 'memory';
function A4Layer() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>exact bert-base-uncased counts (hidden size 768, 12 layers)</Note>
      <Bars x0={-2.9} top={1.3} gap={0.4} W={1.5} max={S4_EMB} show={(i) => s([1, 2, 3, 4, 5, 5][i])} items={[
        { label: 'attention', v: S4_ATT, color: COL.blu, text: ci(S4_ATT) }, { label: 'feed-forward', v: S4_FFN, color: COL.org, text: ci(S4_FFN) }, { label: 'layer norms', v: S4_LN, color: COL.slate, text: ci(S4_LN) },
        { label: 'one layer', v: S4_LAYER, color: COL.vio, text: ci(S4_LAYER) }, { label: 'embeddings', v: S4_EMB, color: COL.grn, text: ci(S4_EMB) }, { label: 'pooler', v: S4_POOL, color: COL.amb, text: ci(S4_POOL) }]} />
      <Card title="counting one layer" tone="violet" rows={[`attention: 4 × (768 × 768 + 768) = ${ci(S4_ATT)}`, `feed-forward: (768 × 3072 + 3072) + (3072 × 768 + 768) = ${ci(S4_FFN)}`, `two layer norms: 2 × 2 × 768 = ${ci(S4_LN)}`, `one layer = ${ci(S4_ATT)} + ${ci(S4_FFN)} + ${ci(S4_LN)} = ${ci(S4_LAYER)}`, `embeddings ${ci(S4_EMB)}; pooler ${ci(S4_POOL)}; head ${ci(S4_HEAD)}`, `total = ${ci(S4_EMB)} + 12 × ${ci(S4_LAYER)} + ${ci(S4_POOL)} + ${ci(S4_HEAD)} = ${ci(S4_TOTAL)}`]} />
    </group>
  );
}
function A4Scopes() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>five choices of what to train (layers include the pooler and head; the rest stays as pretrained)</Note>
      <Tab x={-4.75} top={1.3} cols={['trained', 'share']} lw={1.35} cw={1.0} ch={0.4} size={0.1} show={(i) => s(i + 1)}
        rows={S4_SCOPES.map((q) => ({ label: q.name, cells: [{ t: ci(q.train), fill: FILLS.blu }, { t: pc(q.share, q.share < 0.001 ? 4 : 1), fill: FILLS.amb }] }))} />
      <Card title="freeze scopes" tone="amber" rows={S4_SCOPES.map((q) => `${q.name}: ${ci(q.train)} = ${pc(q.share, q.share < 0.001 ? 4 : 1)}`).concat(['head only = a fixed feature extractor plus a small classifier', 'the more layers you open, the more the data must pin down'])} />
    </group>
  );
}
function A4Memory() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>memory for weights, gradients and Adam's two running averages (assumed 32-bit numbers)</Note>
      <Bars x0={-2.9} top={1.3} gap={0.42} W={1.5} max={GB(S4_SCOPES[4].bytes)} show={(i) => s(i + 1)} items={S4_SCOPES.map((q) => ({ label: q.name, v: GB(q.bytes), color: q.name === 'everything' ? COL.red : COL.blu, text: `${f2(GB(q.bytes), 2)} GB` }))} />
      <Card title="memory is cheaper when most is frozen" tone="rose" rows={['trained number: 4 weight + 4 gradient + 8 Adam = 16 bytes', 'frozen number: 4 bytes, nothing else', `everything: ${ci(S4_TOTAL)} × 16 = ${f2(GB(S4_SCOPES[4].bytes), 2)} GB`, `head only: ${ci(S4_BODY)} × 4 = ${f2(GB(S4_SCOPES[0].bytes), 2)} GB (nothing to store but the head)`, `top 2: ${ci(S4_SCOPES[1].train)} × 16 + ${ci(S4_SCOPES[1].frozen)} × 4 = ${f2(GB(S4_SCOPES[1].bytes), 2)} GB`, `the toy of step 6: ${S4_TOY.frozen}, ${S4_TOY.top} or ${S4_TOY.full} trained numbers`]} />
    </group>
  );
}
export function ScopeMovie() {
  return <Mv<A4> keys={['layer', 'scopes', 'memory']} dur={{ layer: dur(6), scopes: dur(6), memory: dur(6) }}
    cap={{ layer: '1 · Counting the parameters of BERT-base', scopes: '2 · Which numbers to train', memory: '3 · What training them costs' }} names={{ layer: '1 count', scopes: '2 scopes', memory: '3 memory' }}
    render={(k) => (k === 'layer' ? <A4Layer /> : k === 'scopes' ? <A4Scopes /> : <A4Memory />)} />;
}
