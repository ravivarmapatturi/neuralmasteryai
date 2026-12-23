/**
 * BM25 story movies, part 1: the corpus, why raw TF-IDF falls short, the smoothed IDF, term-frequency saturation and the k1 curves.
 * Every scene order: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: bm25sStoryData.ts.
 */
import { AT, Arr, Axes, Cap, Chips, COL, HBars, Label, Node, Poly, R, Story, Tbl, chipXs, sp, tt, useRow, Col, DCOL, type SceneDef, type Bx } from './Bm25sKit';
import {
  AVG, B, DF, DOCS, ID, IDF_CURVE, IDF_STEP, K1, K1S, LEN, N, NAME, QUERY, SAT, SAT_CURVE, SAT_TABLE, TF, TFIDF, TFIDF_T, f2, f3, idfBm, idfClassic, idfRaw, tfPart,
} from './bm25sStoryData';

const sum = LEN.reduce((a, b) => a + b, 0);

/* ================= 1. the query and the six documents ================= */
const D4 = DOCS[3];
const rowsCount = [
  `query: "${QUERY.join(' ')}"`,
  `d4 has ${LEN[3]} words (count them)`,
  `"solar" appears ${TF[3][0]} time`,
  `"panel" appears ${TF[3][1]} time`,
  `all six lengths: ${LEN.join(', ')}`,
  `total ${sum}, so avgdl = ${sum} / ${N} = ${f2(AVG)}`,
];
function CountPic() {
  const { on } = useRow();
  const lines = [D4.slice(0, 9), D4.slice(9, 17), D4.slice(17)];
  const x0 = -4.9;
  return (
    <group>
      <Label position={[x0, 1.7, 0.1]} size={0.13} color={COL.slate} anchorX="left">d4, the long page, one chip per word</Label>
      {lines.map((ws, li) => (
        <Chips key={li} words={ws} x={x0} y={1.2 - li * 0.5} k={0.075} size={0.105} h={0.3} show={() => on(1)} col={(i) => (ws[i] === 'solar' ? (on(2) ? COL.org : COL.slate) : ws[i] === 'panel' ? (on(3) ? COL.blu : COL.slate) : COL.slate)} />
      ))}
      {on(1) && <Cap y={-0.35} x={-3.0} size={0.13}>{`${LEN[3]} chips = ${LEN[3]} words`}</Cap>}
      {on(4) && DOCS.map((d, i) => <Col key={i} x={-4.4 + i * 0.85} y0={-1.5} w={0.6} h={d.length * 0.03} color={DCOL[i]} name={`${ID[i]} ${d.length}`} />)}
      {on(5) && <R x={-4.9} y={-1.5 + AVG * 0.03} w={5.2} h={0.02} color={COL.red} z={0.2} />}
      {on(5) && <Label position={[0.5, -1.5 + AVG * 0.03, 0.2]} size={0.12} color={COL.red} anchorX="left">{`avgdl ${f2(AVG)}`}</Label>}
    </group>
  );
}
const rowsTable = [
  'one row per document: words, then counts',
  `docs containing "solar": ${DF[0]}, so df = ${DF[0]}`,
  `docs containing "panel": ${DF[1]}, so df = ${DF[1]}`,
  `N = ${N} documents`,
  `d3 says "solar" ${TF[2][0]} times, d4 is ${LEN[3]} words long`,
  'these two are the troublemakers',
];
function TablePic() {
  const { on } = useRow();
  return (
    <group>
      <Tbl x={-4.5} top={1.5} cw={[1.35, 0.8, 0.8, 0.8]} ch={0.36} size={0.13} head={['document', 'words', 'solar', 'panel']} rows={DOCS.map((_d, i) => [`${ID[i]} ${NAME[i]}`, LEN[i], TF[i][0], TF[i][1]])}
        show={(i) => on(0) || i < 0} fill={(i, j) => (j >= 2 && TF[i][j - 2] ? (i === 2 || i === 3 ? '#fed7aa' : '#dbeafe') : '#f8fafc')} />
      {on(1) && <Label position={[-1.0, -0.88, 0.1]} size={0.12} color={COL.org}>{`df(solar) = ${DF[0]}`}</Label>}
      {on(2) && <Label position={[0.0, -0.88, 0.1]} size={0.12} color={COL.blu} anchorX="left">{`df(panel) = ${DF[1]}`}</Label>}
      {on(4) && <Cap y={-1.4} x={-2.1} size={0.12} color={COL.org}>orange rows: d3 and d4</Cap>}
    </group>
  );
}
export const corpusDefs: SceneDef[] = [
  { k: 'count', cap: '1 · Count one document', name: '1 count d4', title: 'one document, by hand', rows: rowsCount, Pic: CountPic },
  { k: 'table', cap: '2 · All six documents', name: '2 the corpus', title: 'six documents', tone: 'teal', rows: rowsTable, Pic: TablePic },
];

/* ================= 2. why TF-IDF falls short ================= */
const IC = idfClassic(DF[0]), IP = idfClassic(DF[1]);
const rowsFlawHand = [
  'raw TF-IDF: count × ln(N / df)',
  `ln(${N}/${DF[0]}) = ${f3(IC)} for "solar"`,
  `ln(${N}/${DF[1]}) = ${f3(IP)} for "panel"`,
  `d3: 8 × ${f3(IC)} + 0 × ${f3(IP)} = ${f3(TFIDF[2])}`,
  `d1: 1 × ${f3(IC)} + 1 × ${f3(IP)} = ${f3(TFIDF[0])}`,
  <>{'d3 wins by '}{sp(COL.red, `${f2(TFIDF[2] / TFIDF[0])}×`)}{' and has no "panel"'}</>,
];
function FlawHandPic() {
  const { t, on } = useRow();
  const items = [
    { label: 'd3 spam', v: TFIDF[2], text: f3(TFIDF[2]), color: COL.org },
    { label: 'd1 guide', v: TFIDF[0], text: f3(TFIDF[0]), color: COL.blu },
  ];
  return (
    <group>
      <Label position={[-4.9, 1.6, 0.1]} size={0.13} color={COL.slate} anchorX="left">score = sum over query words of count × idf</Label>
      <HBars x={-4.9} top={1.0} w={5.4} max={1.6} bh={0.4} gap={0.3} size={0.14} items={items} show={(i) => (i === 0 ? tt(t, AT(3), AT(3) + 0.8) : tt(t, AT(4), AT(4) + 0.8))} />
      {on(3) && <Chips words={DOCS[2]} x={-4.9} y={-0.5} h={0.26} k={0.07} size={0.1} col={() => COL.org} />}
      {on(4) && <Chips words={DOCS[0]} x={-4.9} y={-1.0} h={0.26} k={0.075} size={0.1} col={() => COL.blu} />}
      {on(5) && <Cap y={-1.6} x={-2.0} size={0.13} color={COL.red}>eight repeats of one word beat two different query words</Cap>}
    </group>
  );
}
const rowsFlawBars = ID.map((id, i) => `${id} ${NAME[i]}: ${f3(TFIDF[i])}`);
function FlawBarsPic() {
  const { t, on } = useRow();
  return (
    <group>
      <HBars x={-4.9} top={1.7} w={5.4} max={1.6} bh={0.3} gap={0.14} size={0.13} labW={1.5}
        items={ID.map((id, i) => ({ label: `${id} ${NAME[i]}`, v: TFIDF[i], text: f3(TFIDF[i]), color: i === 2 ? COL.org : [0, 1, 3].includes(i) ? COL.blu : COL.slate }))}
        show={(i) => tt(t, AT(i), AT(i) + 0.6)} />
      {on(5) && <Cap y={-1.6} x={-2.0} size={0.12} color={COL.blu}>{`d1, d2, d4 tie at ${f3(TFIDF[0])} although they are ${LEN[0]}, ${LEN[1]} and ${LEN[3]} words long`}</Cap>}
    </group>
  );
}
const BX: Bx = { x0: -4.5, y0: -1.2, w: 5.6, h: 2.8, xr: [0, 12], yr: [0, 2.4] };
const rowsFlawCurve = [
  `each extra "solar" adds the same ${f3(IC)}`,
  `tf 1: ${f3(IC)}`,
  `tf 2: ${f3(2 * IC)}`,
  `tf 8: ${f3(8 * IC)}`,
  `tf 12: ${f3(12 * IC)}`,
  'a straight line has no ceiling',
  'and no idea how long the page is',
];
function FlawCurvePic() {
  const { t, on } = useRow();
  const up = [1, 2, 8, 12];
  return (
    <group>
      <Axes b={BX} title="TF-IDF of one word against its count" xl="count of the word in the document" yl="score" xt={[0, 2, 4, 6, 8, 10, 12]} yt={[0, 1, 2]} ts={0.11}>
        <Poly b={BX} xy={[[0, 0], [12, 12 * IC]]} color={COL.org} width={3} />
      </Axes>
      {up.map((x, i) => (on(1 + i) ? <Node key={x} x={BX.x0 + (x / 12) * BX.w} y={BX.y0 + ((x * IC) / 2.4) * BX.h} w={0.16} h={0.16} color={COL.red} fill={COL.red} /> : null))}
      {t > AT(5) && <Label position={[-3.3, 1.0, 0.2]} size={0.14} color={COL.red}>no ceiling</Label>}
    </group>
  );
}
export const flawDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Score two documents by hand', name: '1 spam vs guide', title: 'TF-IDF by hand', tone: 'rose', rows: rowsFlawHand, Pic: FlawHandPic },
  { k: 'bars', cap: '2 · All six scores', name: '2 all six', title: 'raw TF-IDF scores', tone: 'rose', rows: rowsFlawBars, Pic: FlawBarsPic },
  { k: 'line', cap: '3 · The general shape: a straight line', name: '3 no ceiling', title: 'the first flaw', tone: 'amber', rows: rowsFlawCurve, Pic: FlawCurvePic },
];

/* ================= 3. the BM25 idf ================= */
const S0 = IDF_STEP[0], S1 = IDF_STEP[1];
const rowsIdfHand = [
  'idf = ln(1 + (N − df + 0.5) / (df + 0.5))',
  `"solar": N = ${N}, df = ${S0.df}`,
  `top ${N} − ${S0.df} + 0.5 = ${f2(N - S0.df + 0.5, 1)}; bottom ${S0.df} + 0.5 = ${f2(S0.df + 0.5, 1)}`,
  `ratio ${f2(N - S0.df + 0.5, 1)} / ${f2(S0.df + 0.5, 1)} = ${f3(S0.ratio)}`,
  `add 1 inside: ${f3(S0.plus1)}`,
  <>{`ln ${f3(S0.plus1)} = `}{sp(COL.org, f3(S0.idf))}</>,
  <>{`"panel", df = ${S1.df}: ratio ${f2(S1.ratio)}, +1 = ${f2(S1.plus1)}, ln = `}{sp(COL.blu, f3(S1.idf))}</>,
];
function Chain({ s, x, y, color, from, w }: { s: (typeof IDF_STEP)[number]; x: number; y: number; color: string; from: number; w: string }) {
  const { on } = useRow();
  const bx = [x, x + 1.45, x + 2.9, x + 4.35];
  const lab = [`df = ${s.df}`, `ratio ${f3(s.ratio)}`, `+1 → ${f3(s.plus1)}`, `ln → ${f3(s.idf)}`];
  return (
    <group>
      <Label position={[x - 0.2, y + 0.45, 0.1]} size={0.14} color={color} anchorX="left">{w}</Label>
      {bx.map((b, i) => (on(from + i) ? <Node key={i} x={b + 0.6} y={y} w={1.3} h={0.36} label={lab[i]} color={color} size={0.125} /> : null))}
      {bx.slice(0, 3).map((b, i) => (on(from + i + 1) ? <Arr key={`a${i}`} a={[b + 1.27, y]} b={[b + 1.43, y]} color={color} width={2} /> : null))}
    </group>
  );
}
function IdfHandPic() {
  return (
    <group>
      <Chain s={S0} x={-4.9} y={0.9} color={COL.org} from={1} w="solar (in 5 of 6 documents: common)" />
      <Chain s={S1} x={-4.9} y={-0.4} color={COL.blu} from={6} w="panel (in 3 of 6 documents)" />
    </group>
  );
}
const IB: Bx = { x0: -4.5, y0: -1.3, w: 5.8, h: 2.9, xr: [0.8, 6], yr: [-2.2, 2.2] };
const curve = (f: (x: number) => number): [number, number][] => Array.from({ length: 53 }, (_, i) => { const x = 0.8 + (i * 5.2) / 52; return [x, f(x)] as [number, number]; });
const rowsIdfCurve = [
  `three curves for N = ${N}`,
  `df 1: classic ${f3(IDF_CURVE[0].classic)}, BM25 ${f3(IDF_CURVE[0].bm)}`,
  `df 3: classic ${f3(IDF_CURVE[2].classic)}, BM25 ${f3(IDF_CURVE[2].bm)}`,
  `df 5: classic ${f3(IDF_CURVE[4].classic)}, BM25 ${f3(IDF_CURVE[4].bm)}`,
  `without the +1, df 5 gives ${f3(IDF_CURVE[4].raw)}`,
  `df 6 without +1: ${f3(IDF_CURVE[5].raw)}`,
  'the +1 keeps every weight above zero',
];
function IdfCurvePic() {
  const { t, on } = useRow();
  return (
    <group>
      <Axes b={IB} title="idf against document frequency" xl="df: documents containing the word" xt={[1, 2, 3, 4, 5, 6]} yt={[-1, 0, 1, 2]} ts={0.11}>
        <Poly b={IB} xy={curve((x) => idfClassic(x))} color={COL.slate} width={2.5} />
        <Poly b={IB} xy={curve((x) => idfBm(x))} color={COL.blu} width={3} />
        {on(4) && <Poly b={IB} xy={curve((x) => idfRaw(x)).filter(([x]) => x < 5.6)} color={COL.red} width={2.5} />}
      </Axes>
      <Label position={[-1.3, 1.15, 0.2]} size={0.12} color={COL.blu}>grey ln(N/df), blue BM25 (just above it)</Label>
      {t > AT(4) && <Label position={[-3.3, -0.7, 0.2]} size={0.12} color={COL.red} anchorX="left">red: no +1, negative for common words</Label>}
    </group>
  );
}
export const idfDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · The idf of "solar" and "panel", by hand', name: '1 by hand', title: 'BM25 idf, by hand', rows: rowsIdfHand, Pic: IdfHandPic },
  { k: 'curve', cap: '2 · The general shape against df', name: '2 the curve', title: 'why +0.5 and +1', tone: 'amber', rows: rowsIdfCurve, Pic: IdfCurvePic },
];

/* ================= 4. saturation by hand ================= */
const rowsSatHand = [
  'tf part = tf (k1 + 1) / (tf + K)',
  `K = k1 (1 − b + b · dl / avgdl), k1 = ${K1}, b = ${B}`,
  `d3, "solar": tf = ${SAT.tf}, dl = ${SAT.dl}, avgdl = ${f2(AVG)}`,
  `1 − ${B} + ${B} × ${f3(SAT.dl / AVG)} = ${f3(SAT.nm)}`,
  `K = ${K1} × ${f3(SAT.nm)} = ${f3(SAT.K)}`,
  `top: ${SAT.tf} × ${f2(K1 + 1)} = ${f2(SAT.num, 1)}`,
  `bottom: ${SAT.tf} + ${f3(SAT.K)} = ${f3(SAT.den)}`,
  <>{`tf part = ${f2(SAT.num, 1)} / ${f3(SAT.den)} = `}{sp(COL.org, f3(SAT.part))}</>,
  `term = ${f3(SAT.idf)} × ${f3(SAT.part)} = ${f3(SAT.term)}`,
];
function SatHandPic() {
  const { t, on } = useRow();
  return (
    <group>
      <Label position={[-4.9, 1.65, 0.1]} size={0.13} color={COL.slate} anchorX="left">eight repeats, but the factor stops near 2</Label>
      <HBars x={-4.9} top={1.2} w={5.4} max={8.6} bh={0.4} gap={0.28} size={0.13} labW={1.6}
        items={[
          { label: 'raw count', v: 8, text: '8', color: COL.slate },
          { label: 'BM25 tf part', v: SAT.part, text: f3(SAT.part), color: COL.org },
          { label: 'ceiling k1 + 1', v: K1 + 1, text: f2(K1 + 1), color: COL.red },
        ]}
        show={(i) => (i === 0 ? tt(t, 0.4, 1.0) : i === 1 ? tt(t, AT(7), AT(7) + 0.8) : tt(t, AT(5), AT(5) + 0.6))} />
      {on(8) && <Cap y={-0.9} x={-2.0} size={0.13} color={COL.org}>{`d3 adds only ${f3(SAT.term)} to its score, not 8 × idf`}</Cap>}
    </group>
  );
}
const TFS = [1, 2, 4, 8, 12];
const rowsSatBars = [
  'a document of average length: K = k1 = 1.2',
  ...TFS.map((tf) => `tf ${tf}: ${tf} × 2.2 / (${tf} + 1.2) = ${f3(tfPart(tf, AVG))}`),
  `ceiling k1 + 1 = ${f2(K1 + 1)}`,
];
const SB: Bx = { x0: -4.5, y0: -1.2, w: 5.6, h: 2.8, xr: [0, 5], yr: [0, 2.6] };
function SatBarsPic() {
  const { t, on } = useRow();
  return (
    <group>
      <Axes b={SB} title="tf part at five counts" xl="count of the word" yt={[0, 1, 2]} ts={0.1} />
      {TFS.map((tf, i) => (on(1 + i) ? <Col key={tf} x={SB.x0 + ((i + 0.6) / 5) * SB.w} y0={SB.y0} w={0.55} h={(tfPart(tf, AVG) / 2.6) * SB.h} color="#93c5fd" text={f3(tfPart(tf, AVG))} name={`tf ${tf}`} />
        : null))}
      {on(6) && <R x={SB.x0} y={SB.y0 + ((K1 + 1) / 2.6) * SB.h - 0.01} w={SB.w} h={0.025} color={COL.red} z={0.2} />}
      {on(6) && <Label position={[SB.x0 + SB.w - 0.1, SB.y0 + ((K1 + 1) / 2.6) * SB.h + 0.14, 0.2]} size={0.12} color={COL.red} anchorX="right">ceiling 2.2</Label>}
      {t > 0 && null}
    </group>
  );
}
export const satDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · The tf part of "solar" in d3, by hand', name: '1 by hand', title: 'saturation, by hand', tone: 'rose', rows: rowsSatHand, Pic: SatHandPic },
  { k: 'bars', cap: '2 · Five counts, one ceiling', name: '2 five counts', title: 'climbing to the ceiling', tone: 'amber', rows: rowsSatBars, Pic: SatBarsPic },
];

/* ================= 5. the k1 curves ================= */
const half = (k1: number) => k1; // tf = K gives half the ceiling at average length
const rowsK1Hand = [
  'tf = 4, average-length document, so K = k1',
  `k1 = 0.5: 4 × 1.5 / (4 + 0.5) = ${f3(tfPart(4, AVG, 0.5))}`,
  `k1 = 2: 4 × 3 / (4 + 2) = ${f3(tfPart(4, AVG, 2))}`,
  `ceilings: ${f2(1.5, 1)} and ${f2(3, 1)}, so k1 + 1`,
  `k1 = 0.5 reached ${f2((tfPart(4, AVG, 0.5) / 1.5) * 100, 0)}% of its ceiling`,
  `k1 = 2 reached ${f2((tfPart(4, AVG, 2) / 3) * 100, 0)}% of its ceiling`,
];
function K1HandPic() {
  const { t } = useRow();
  const it = [
    { label: 'k1 = 0.5 part', v: tfPart(4, AVG, 0.5), text: f3(tfPart(4, AVG, 0.5)), color: DCOL[0] },
    { label: 'k1 = 0.5 ceiling', v: 1.5, text: '1.5', color: '#bfdbfe' },
    { label: 'k1 = 2 part', v: tfPart(4, AVG, 2), text: f3(tfPart(4, AVG, 2)), color: DCOL[3] },
    { label: 'k1 = 2 ceiling', v: 3, text: '3', color: '#ddd6fe' },
  ];
  return (
    <group>
      <Label position={[-4.9, 1.65, 0.1]} size={0.13} color={COL.slate} anchorX="left">same word count, two settings</Label>
      <HBars x={-4.9} top={1.25} w={5.4} max={3.2} bh={0.34} gap={0.2} size={0.13} labW={1.7} items={it} show={(i) => tt(t, AT(i === 0 ? 1 : i === 1 ? 3 : i === 2 ? 2 : 3), AT(i === 0 ? 1 : i === 1 ? 3 : i === 2 ? 2 : 3) + 0.7)} />
    </group>
  );
}
const KB: Bx = { x0: -4.6, y0: -1.3, w: 5.8, h: 2.9, xr: [0, 12], yr: [0, 3.4] };
const rowsK1Curves = [
  'four curves, average-length document',
  ...SAT_TABLE.map((r) => `k1 ${r.k1}: ceiling ${f2(r.limit, 1)}, tf 4 gives ${f3(tfPart(4, AVG, r.k1))}`),
  'small k1: saturates fast, like "present or not"',
  'large k1: close to raw counts for longer',
];
function K1CurvesPic() {
  const { on } = useRow();
  return (
    <group>
      <Axes b={KB} title="tf part against count, four values of k1" xl="count of the word" xt={[0, 2, 4, 6, 8, 10, 12]} yt={[0, 1, 2, 3]} ts={0.11}>
        {K1S.map((k1, i) => (on(1 + i) ? <Poly key={k1} b={KB} xy={SAT_CURVE(k1)} color={DCOL[[0, 1, 2, 3][i]]} width={2.8} /> : null))}
      </Axes>
      {K1S.map((k1, i) => (on(1 + i) ? <Label key={k1} position={[KB.x0 + KB.w - 0.1, KB.y0 + (tfPart(12, AVG, k1) / 3.4) * KB.h + 0.13, 0.2]} size={0.12} color={DCOL[i]} anchorX="right">{`k1 ${k1}`}</Label> : null))}
      {half(0) > 1 && null}
    </group>
  );
}
export const k1Defs: SceneDef[] = [
  { k: 'hand', cap: '1 · k1 = 0.5 against k1 = 2, one count', name: '1 by hand', title: 'two k1, by hand', tone: 'rose', rows: rowsK1Hand, Pic: K1HandPic },
  { k: 'curves', cap: '2 · The curves for four k1', name: '2 curves', title: 'the k1 family', tone: 'amber', rows: rowsK1Curves, Pic: K1CurvesPic },
];

export const CorpusMovie = () => <Story defs={corpusDefs} />;
export const FlawMovie = () => <Story defs={flawDefs} />;
export const IdfMovie = () => <Story defs={idfDefs} />;
export const SatMovie = () => <Story defs={satDefs} />;
export const K1Movie = () => <Story defs={k1Defs} />;
void [TFIDF_T, R, chipXs];
