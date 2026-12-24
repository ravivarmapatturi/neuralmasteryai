/**
 * BERT-classifier story movies, part 3: precision, recall and F1 (macro against micro), calibration, length and truncation, the cheat sheet.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: bertcStoryData.ts.
 */
import {
  S1_EXTRA, S2_SLOTS, S2_WASTE, CAL, SIZES, SEEDS, S4_TOTAL, S5_STEPS, S5_WARM, S7_N, S7_W, S9_CM, S9_FP_ALL, S9_MACRO, S9_MACRO_MAJ, S9_MACRO_P, S9_MACRO_R, S9_MICRO, S9_MICRO_MAJ, S9_NAMES, S9_PRF, S9_PRF_MAJ, S9_TOT, S9_WEIGHTED,
  S10, S10_ACC, S10_BEST, S10_CONF, S10_GAP, S10_MEAN, S10_NLL, S10_OK, S10_PRED, S10_T, S11_EX, S11_FIXED, S11_KEEP, S11_KEPT, S11_LEN, S11_LENS, S11_LOST, S11_LOSTSHARE, S11_MAX, S11_PAIRS, S11_PAIRS_AT, S11_REAL, S11_TOTAL128, S11_TOTAL512, S11_CUT,
  ci, f2, f3, nt, pc, sig, sum, S3_HEAD,
} from './bertcStoryData';
import { Bars, Card, COL, FILLS, Label, Mv, Note, R, Tab, dur, useRow } from './SftKit';

const d = (p: number) => nt(p).replace(/^0\./, '.');

/* ================= 9. precision, recall, F1 ================= */
type C9 = 'class' | 'table' | 'avg';
function C9Class() {
  const s = useRow();
  const c = 0.5, x0 = -4.2, top = 1.1, q = S9_PRF[3];
  return (
    <group>
      <Note y={1.78}>1,000 tickets: row = true class, column = predicted class (counts from the page)</Note>
      {S9_NAMES.map((n, j) => <Label key={n} position={[x0 + (j + 0.5) * c, top + 0.17, 0.1]} size={0.085} color={COL.slate}>{n.slice(0, 4)}</Label>)}
      {S9_CM.map((row, i) => (
        <group key={i}>
          <Label position={[x0 - 0.12, top - (i + 0.5) * c, 0.1]} size={0.09} color={COL.slate} anchorX="right">{S9_NAMES[i].slice(0, 4)}</Label>
          {row.map((v, j) => s(1) && (
            <group key={j}>
              <R x={x0 + j * c + 0.015} y={top - (i + 1) * c + 0.015} w={c - 0.03} h={c - 0.03} color={i === 3 && j === 3 ? '#86efac' : j === 3 ? '#fecaca' : i === 3 ? '#fde68a' : '#f1f5f9'} z={0.05} />
              <Label position={[x0 + (j + 0.5) * c, top - (i + 0.5) * c, 0.12]} size={0.11} color={COL.ink}>{String(v)}</Label>
            </group>
          ))}
        </group>
      ))}
      {s(2) && <Label position={[-4.75, -1.25, 0.1]} size={0.12} color={COL.red} anchorX="left">red: column = predicted Security, not truly (FP)</Label>}
      {s(3) && <Label position={[-4.75, -1.55, 0.1]} size={0.12} color={COL.org} anchorX="left">amber: row = truly Security, missed (FN)</Label>}
      <Card title="Security, by hand" tone="rose" rows={[`TP = ${q.tp} (row ${S9_NAMES[3]}, column ${S9_NAMES[3]})`, `FP = column sum − TP = ${S9_CM.map((r) => r[3]).join(' + ')} − ${q.tp} = ${q.fp}`, `FN = row sum − TP = ${S9_CM[3].join(' + ')} − ${q.tp} = ${q.fn}`, `precision = ${q.tp} / (${q.tp} + ${q.fp}) = ${f3(q.p)}; recall = ${q.tp} / (${q.tp} + ${q.fn}) = ${f3(q.r)}`, `F1 = 2 × ${q.tp} / (2 × ${q.tp} + ${q.fp} + ${q.fn}) = ${f3(q.f1)}`, 'F1 is the harmonic mean of precision and recall']} />
    </group>
  );
}
function C9Table() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>every class the same way, then the unweighted mean of the four F1 values</Note>
      <Tab x={-4.75} top={1.3} cols={['tickets', 'prec', 'recall', 'F1']} lw={1.0} cw={0.85} ch={0.4} size={0.105} show={(i) => s(i + 1)}
        rows={[...S9_PRF.map((q, c) => ({ label: S9_NAMES[c], cells: [{ t: ci(q.n) }, { t: f3(q.p) }, { t: f3(q.r) }, { t: f3(q.f1), fill: FILLS.blu }] })), { label: 'macro mean', cells: [{ t: '' }, { t: f3(S9_MACRO_P) }, { t: f3(S9_MACRO_R) }, { t: f3(S9_MACRO), fill: FILLS.ok }] }]} />
      <Card title="four classes, one macro number" tone="blue" rows={S9_PRF.map((q, c) => `${S9_NAMES[c]}: TP ${q.tp}, FP ${q.fp}, FN ${q.fn} → F1 ${f3(q.f1)}`).concat([`macro-F1 = (${S9_PRF.map((q) => f3(q.f1)).join(' + ')}) / 4 = ${f3(S9_MACRO)}`, 'each class counts the same, however few tickets it has'])} />
    </group>
  );
}
function C9Avg() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>three ways to average, for the tuned model and for "always General"</Note>
      <Tab x={-4.75} top={1.3} cols={['tuned', 'always General']} lw={1.75} cw={1.15} ch={0.4} size={0.105} show={(i) => s(i + 1)}
        rows={[{ label: 'macro-F1', cells: [{ t: f3(S9_MACRO), fill: FILLS.ok }, { t: f3(S9_MACRO_MAJ), fill: FILLS.bad }] }, { label: 'micro-F1 = accuracy', cells: [{ t: f3(S9_MICRO) }, { t: f3(S9_MICRO_MAJ), fill: FILLS.amb }] }, { label: 'weighted-F1', cells: [{ t: f3(S9_WEIGHTED) }, { t: f3(sum(S9_PRF_MAJ.map((q) => q.f1 * q.n)) / S9_TOT) }] }]} />
      <Card title="which average hides what" tone="amber" rows={[`micro: pool counts; TP ${sum(S9_PRF.map((q) => q.tp))}, FP = FN = ${S9_FP_ALL}, F1 = ${sum(S9_PRF.map((q) => q.tp))} / ${S9_TOT} = ${f3(S9_MICRO)}`, 'with one label per ticket, micro-F1 is simply accuracy', `macro: mean of 4 F1 values = ${f3(S9_MACRO)}; weighted: by size = ${f3(S9_WEIGHTED)}`, `"always General": accuracy ${f3(S9_MICRO_MAJ)}, macro ${f3(S9_MACRO_MAJ)}`, `the page quotes ${f3(S9_MACRO_MAJ)} and ${f3(S9_MACRO)} for these two matrices`, 'report macro (and the per-class table) when a rare class matters']} />
    </group>
  );
}
export function F1Movie() {
  return <Mv<C9> keys={['class', 'table', 'avg']} dur={{ class: dur(6), table: dur(6), avg: dur(6) }}
    cap={{ class: '1 · Precision, recall and F1 of one class', table: '2 · All four classes and the macro mean', avg: '3 · Macro against micro' }} names={{ class: '1 one class', table: '2 four classes', avg: '3 averages' }}
    render={(k) => (k === 'class' ? <C9Class /> : k === 'table' ? <C9Table /> : <C9Avg />)} />;
}

/* ================= 10. calibration ================= */
type C10 = 'one' | 'four' | 'run';
function C10One() {
  const s = useRow();
  const i = 2, z = S10.z[i], T = [1, 2, 3];
  return (
    <group>
      <Note y={1.78}>{`one wrong ticket: margin z = ${z} for class 1, but the truth is class 0`}</Note>
      <Bars x0={-2.9} top={1.3} gap={0.42} W={2.2} max={1} show={(k) => s(k + 1)} items={T.map((t) => ({ label: `T = ${t}: sure of 1`, v: sig(z / t), color: COL.red, text: d(sig(z / t)) }))} />
      {s(4) && <Label position={[-4.75, -0.3, 0.1]} size={0.13} color={COL.org} anchorX="left">{`loss on this ticket: ${T.map((t) => f3(-Math.log(1 - sig(z / t)))).join(' → ')}`}</Label>}
      <Card title="temperature on one example" tone="rose" rows={[`z = ${z}; T = 1: σ(${z}) = ${d(sig(z))}, sure of class 1`, `T = 2: σ(${z} / 2) = σ(${z / 2}) = ${d(sig(z / 2))}`, `T = 3: σ(${f2(z / 3, 2)}) = ${d(sig(z / 3))}`, `truth is class 0: loss −ln(1 − p) = ${T.map((t) => f3(-Math.log(1 - sig(z / t)))).join(', ')}`, 'T > 1 divides every logit down: softer, same predicted class', 'so accuracy stays; only the confidence moves']} />
    </group>
  );
}
function C10Four() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>{`four validation tickets (margins and truths assumed): ${S10.z.join(', ')} and ${S10.y.join(', ')}`}</Note>
      <Tab x={-4.75} top={1.3} cols={['NLL', 'mean conf', 'conf − acc']} lw={0.8} cw={0.95} ch={0.36} size={0.105} show={(i) => s(Math.min(i + 1, 4))}
        rows={S10_T.map((T, i) => ({ label: `T = ${T}`, cells: [{ t: f3(S10_NLL[i]), fill: i === S10_BEST ? FILLS.ok : FILLS.neu }, { t: f3(S10_MEAN(T)) }, { t: (S10_GAP(T) < 0 ? '−' : '+') + f3(Math.abs(S10_GAP(T))), fill: Math.abs(S10_GAP(T)) < 0.05 ? FILLS.ok : FILLS.amb }] }))} />
      <Card title="fit T on held-out data" tone="green" rows={[`predicted ${S10_PRED.join(', ')}, truth ${S10.y.join(', ')}: ${sum(S10_OK)} of 4 right, accuracy ${f2(S10_ACC, 2)}`, `T = 1 confidences ${S10_CONF(1).map(d).join(', ')}: mean ${d(S10_MEAN(1))}`, `mean confidence − accuracy = ${d(S10_MEAN(1))} − ${f2(S10_ACC, 2)} = +${d(S10_GAP(1))}: overconfident`, `NLL by T: ${S10_T.map((T, i) => `${T}: ${f2(S10_NLL[i], 2)}`).join('; ')}`, `lowest at T = ${S10_T[S10_BEST]}, where the gap is +${d(S10_GAP(S10_T[S10_BEST]))}`, 'four tickets are only to show the arithmetic; real fits use hundreds']} />
    </group>
  );
}
function C10Run() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>{`toy, 64 rows fully fine-tuned (overfitted case), temperature fitted on 200, tested on 400, ${SEEDS} worlds pooled`}</Note>
      <Tab x={-4.75} top={1.3} cols={['tickets', 'conf', 'acc', 'conf (T)', 'acc (T)']} lw={0.55} cw={0.82} ch={0.38} size={0.1} show={(i) => s(Math.min(i + 1, 4))}
        rows={CAL.b1.map((b, i) => ({ label: `bin ${i + 1}`, cells: [{ t: ci(b.n) }, { t: d(b.conf) }, { t: d(b.acc), fill: b.conf - b.acc > 0.05 ? FILLS.bad : FILLS.neu }, { t: d(CAL.bT[i].conf) }, { t: d(CAL.bT[i].acc), fill: Math.abs(CAL.bT[i].conf - CAL.bT[i].acc) < 0.03 ? FILLS.ok : FILLS.neu }] }))} />
      <Card title="before and after temperature scaling" tone="violet" rows={[`bins of confidence .5-.6, .6-.7, … .9-1.0 (5 equal bins)`, `top bin before: says ${d(CAL.b1[4].conf)}, right ${d(CAL.b1[4].acc)} of the time`, `fitted T = ${f2(CAL.T, 2)} (spread ${f2(CAL.TSd, 2)} over worlds)`, `ECE (gap, weighted by bin size): ${f3(CAL.ece1)} → ${f3(CAL.eceT)}`, `test log-loss: ${f3(CAL.nll1)} → ${f3(CAL.nllT)}`, 'accuracy is untouched; one number repairs the confidence']} />
    </group>
  );
}
export function CalibrationMovie() {
  return <Mv<C10> keys={['one', 'four', 'run']} dur={{ one: dur(6), four: dur(6), run: dur(6) }}
    cap={{ one: '1 · Temperature on one ticket', four: '2 · Choosing T on four tickets', run: '3 · The seeded run: before and after' }} names={{ one: '1 one ticket', four: '2 choose T', run: '3 the run' }}
    render={(k) => (k === 'one' ? <C10One /> : k === 'four' ? <C10Four /> : <C10Run />)} />;
}

/* ================= 11. length, truncation, cost ================= */
type C11 = 'cut' | 'cost' | 'total';
function C11Cut() {
  const s = useRow();
  const e = S11_EX;
  return (
    <group>
      <Note y={1.78}>{`eight tickets (token counts assumed), a maximum length of ${S11_MAX} including [CLS] and [SEP]`}</Note>
      <Tab x={-4.75} top={1.4} cols={['tokens', 'kept', 'lost']} lw={0.9} cw={0.9} ch={0.3} size={0.105} show={(i) => s(i < 3 ? 2 : i < 6 ? 3 : 4)}
        rows={S11_LEN.map((l, i) => ({ label: `ticket ${i + 1}`, cells: [{ t: String(l) }, { t: String(S11_KEPT[i]), fill: FILLS.ok }, { t: String(S11_LOST[i]), fill: S11_LOST[i] ? FILLS.bad : FILLS.neu }] }))} />
      <Card title="truncation by hand" tone="rose" rows={[`room for text: ${S11_MAX} − 2 special tokens = ${S11_KEEP}`, `ticket 6 has ${e.len} tokens: keep ${S11_KEEP}, lose ${e.len} − ${S11_KEEP} = ${e.len - S11_KEEP} (${pc((e.len - S11_KEEP) / e.len, 1)})`, `head + tail: first ${e.head} and last ${e.tail} = ${e.head + e.tail} kept; the middle goes`, `${S11_CUT} of 8 tickets are cut; ${ci(sum(S11_LOST))} of ${ci(sum(S11_LEN))} tokens lost = ${pc(S11_LOSTSHARE, 1)}`, 'cut at the end loses a closing complaint; at the start loses the topic', 'check what your longest, most important tickets say first']} />
    </group>
  );
}
function C11Cost() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>attention pairs in one layer (per head) for one text of n tokens</Note>
      <Tab x={-4.75} top={1.3} cols={['n × n', 'times n = 128']} lw={0.9} cw={1.2} ch={0.4} size={0.11} show={(i) => s(i + 1)}
        rows={S11_LENS.map((n, i) => ({ label: `n = ${ci(n)}`, cells: [{ t: ci(S11_PAIRS[i]), fill: FILLS.blu }, { t: `${S11_PAIRS[i] / S11_PAIRS[1] < 100 ? f2(S11_PAIRS[i] / S11_PAIRS[1], 2) : ci(S11_PAIRS[i] / S11_PAIRS[1])}×`, fill: n > 128 ? FILLS.amb : FILLS.neu }] }))} />
      <Card title="doubling the length quadruples attention" tone="amber" rows={['one text of n tokens: n × n pairs in each head of each layer', `64 → 128 → 256 → 512: ${S11_PAIRS.slice(0, 4).map(ci).join(' → ')}`, `512 against 128: ${ci(S11_PAIRS[3])} / ${ci(S11_PAIRS[1])} = ${f2(S11_PAIRS[3] / S11_PAIRS[1], 0)} times the attention work`, `8,192 (the page's long-context encoder): ${f2(S11_PAIRS[4] / S11_PAIRS[3], 0)} times 512`, 'other layers cost n, so the whole model grows between n and n²', 'so the maximum length is a cost setting, not just a safety limit']} />
    </group>
  );
}
function C11Total() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>the eight tickets, attention pairs (per head, per layer) at two maximum lengths</Note>
      <Bars x0={-2.9} top={1.3} gap={0.45} W={1.3} max={S11_TOTAL512} show={(i) => s([1, 2][i])} items={[{ label: 'cut at 128', v: S11_TOTAL128, color: COL.blu, text: ci(S11_TOTAL128) }, { label: 'cut at 512', v: S11_TOTAL512, color: COL.org, text: ci(S11_TOTAL512) }]} />
      <Card title="what the cut buys and what it costs" tone="green" rows={[`at 128: ${ci(S11_PAIRS_AT(128)[0])} + ${ci(S11_PAIRS_AT(128)[1])} + 6 × ${ci(S11_PAIRS_AT(128)[2])} = ${ci(S11_TOTAL128)}`, `at 512: ${ci(S11_TOTAL512)}; ratio ${f2(S11_TOTAL512 / S11_TOTAL128, 1)}`, `real tokens at 128: ${ci(S11_REAL)} of ${ci(S11_FIXED)} slots when all are padded`, `padding ${ci(S11_FIXED - S11_REAL)} slots = ${pc((S11_FIXED - S11_REAL) / S11_FIXED, 1)}; sorting by length can trim it`, `${pc(S11_LOSTSHARE, 0)} of the text is gone at 128: test it against 256 and 512`, 'choose the shortest length where the F1 stops improving']} />
    </group>
  );
}
export function LengthMovie() {
  return <Mv<C11> keys={['cut', 'cost', 'total']} dur={{ cut: dur(6), cost: dur(6), total: dur(6) }}
    cap={{ cut: '1 · Cutting a long ticket', cost: '2 · What length costs', total: '3 · Eight tickets, two lengths' }} names={{ cut: '1 truncate', cost: '2 n squared', total: '3 total' }}
    render={(k) => (k === 'cut' ? <C11Cut /> : k === 'cost' ? <C11Cost /> : <C11Total />)} />;
}

/* ================= 12. cheat sheet ================= */
type Q12 = 'input' | 'train' | 'judge';
const sheet = (cols: [string, string], rows: [string, string, string][], title: string, note: string, how: string[]) => {
  return function Sheet() {
    const s = useRow();
    return (
      <group>
        <Note y={1.78}>{`${note}`}</Note>
        <Tab x={-4.75} top={1.3} cols={cols} lw={1.7} cw={1.3} ch={0.4} size={0.105} show={(i) => s(i + 1)} rows={rows.map(([l, a, b]) => ({ label: l, cells: [{ t: a, fill: FILLS.blu }, { t: b, fill: FILLS.amb }] }))} />
        <Card title={title} tone="green" rows={how} />
      </group>
    );
  };
};
const g = (n: number) => SIZES.find((q) => q.n === n)!;
const InSheet = sheet(['value', 'rule'], [
  ['tokens, one ticket', '10 of 12', 'CLS … SEP'], ['batch padding', pc(S2_WASTE / S2_SLOTS, 1), '1 − real/slots'], ['head, 3 classes', ci(S3_HEAD(3)), '768 C + C'],
  ['look-ahead pairs, 7 tokens', String(S1_EXTRA), 'n² − n(n+1)/2'], ['attention, 512 vs 128', `${f2(S11_PAIRS[3] / S11_PAIRS[1], 0)}×`, '(n₂/n₁)²'],
], 'build the input', 'what goes in, and how small the head is', ['[CLS] first, [SEP] last, pad to a length, mask the padding', 'the head reads only the [CLS] vector', 'an encoder reads both ways; a decoder only the past', 'length is paid for quadratically in attention']);
const TrSheet = sheet(['value', 'rule'], [
  ['BERT-base, all numbers', ci(S4_TOTAL), 'sum of parts'], ['steps, 8,000 rows', ci(S5_STEPS), 'rows / 32 × 3'], ['warm-up', `${S5_WARM} steps`, '10%'],
  ['toy gain at 256 rows', f3(g(256).full.te - g(256).frozen.te), 'everything − head'], ['toy gain at 8 rows', f3(g(8).full.te - g(8).frozen.te), 'no gain'],
], 'set up the training', 'sizes from the page; toy values baked from seeded runs', ['freeze most when rows are few, open more as rows grow', 'small body rate, larger head rate, warm up first', 'a tent: up for 10% of the steps, down to zero', 'check train against test accuracy: the gap says memorising']);
const JdSheet = sheet(['value', 'rule'], [
  ['macro / micro F1', `${f3(S9_MACRO)} / ${f3(S9_MICRO)}`, 'macro / micro'], ['"always General"', `${f3(S9_MACRO_MAJ)} / ${f3(S9_MICRO_MAJ)}`, 'acc vs macro'],
  ['Security F1', f3(S9_PRF[3].f1), 'F1 formula'], ['weight, Security', f3(S7_W[3]), `${ci(S7_N)}/(4×30)`], ['ECE, before / after', `${f3(CAL.ece1)} / ${f3(CAL.eceT)}`, 'conf − acc'],
], 'judge the classifier', 'by-hand numbers and seeded runs; weights did not win in the toy', ['macro-F1 and a per-class table, not accuracy alone', 'weights trade precision for recall; the threshold is a second dial', 'multi-label: sigmoid per label, a bar per label', 'fit one temperature on held-out data, leave accuracy alone']);
export function SheetMovie() {
  return <Mv<Q12> keys={['input', 'train', 'judge']} dur={{ input: dur(5), train: dur(5), judge: dur(5) }}
    cap={{ input: '1 · Build the input', train: '2 · Set up the training', judge: '3 · Judge the result' }} names={{ input: '1 input', train: '2 training', judge: '3 judging' }}
    render={(k) => (k === 'input' ? <InSheet /> : k === 'train' ? <TrSheet /> : <JdSheet />)} />;
}
