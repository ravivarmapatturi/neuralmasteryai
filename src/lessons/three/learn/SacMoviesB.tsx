/**
 * Search-autocomplete story movies, part 2: recency decay, typo tolerance, personalisation, the keystroke latency budget with debouncing and reply order.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: sacStoryData.ts, rows: sacRows.ts.
 */
import {
  BUD, BUD_REAL, D5, D5_CAR, D5_CAT, D5_HALVES, D5_RAW, D5_RUN, D8, DEB, KEYS, KEY_T, P7, P7_LAMBDAS, P7_POOL, REPLY, REPLY_ARR, REPLY_GEN, TY, TY_DP, TY_FUZZY, TY_PREFIXES, blend, f2, f3, nt, pg, pu, K,
} from './sacStoryData';
import { r5g, r5h, r5p, r6g, r6h, r6p, r7g, r7h, r7p, r8b, r8h, r8o } from './sacRows';
import { Bars, COL, Cell, Cols, Label, Mv, R, Strip, Tree, dur, useRow } from './SacKit';
import { Card, Note, Pic } from './BertcFit';

const dd = (v: number) => f3(v).replace(/^0\./, '.');

/* ================= 5. recency and decay ================= */
type B5 = 'decay' | 'flip' | 'half';
function B5Decay() {
  const s = useRow();
  const w = D5.ages.map((a) => 0.5 ** (a / D5.half));
  const ct = D5.cat.map((n, i) => n * w[i]), rt = D5.car.map((n, i) => n * w[i]);
  const sc = ct.reduce((a, b) => a + b, 0), sr = rt.reduce((a, b) => a + b, 0);
  return (
    <Pic>
      <Note y={1.78}>four days of counts, each multiplied by the weight of its age, then added</Note>
      <Cols x={-4.75} top={1.3} labels={['3 days ago', '2 days ago', '1 day ago', 'today', 'sum']} lw={0.95} cw={0.68} ch={0.32} s={s} cols={[
        { head: 'weight', at: 1, cells: [...w.map((v) => ({ t: nt(v), fill: '#f1f5f9' })), { t: '', fill: '#ffffff' }] },
        { head: 'cat', at: 2, cells: [...D5.cat.map((v) => ({ t: String(v), fill: '#dbeafe' })), { t: String(D5_RAW.cat), fill: '#dbeafe', at: 6 }] },
        { head: 'cat × w', at: 3, cells: [...ct.map((v) => ({ t: f2(v), fill: '#bfdbfe' })), { t: f2(sc), fill: '#93c5fd', at: 3 }] },
        { head: 'car', at: 4, cells: [...D5.car.map((v) => ({ t: String(v), fill: '#ffedd5' })), { t: String(D5_RAW.car), fill: '#ffedd5', at: 6 }] },
        { head: 'car × w', at: 5, cells: [...rt.map((v) => ({ t: f2(v), fill: '#fed7aa' })), { t: f2(sr), fill: '#fdba74', at: 5 }] }]} />
      <Card title="decay by hand" tone="amber" rows={r5h} />
    </Pic>
  );
}
function B5Flip() {
  const s = useRow();
  return (
    <Pic>
      <Note y={1.78}>the same two queries ranked by raw counts and by decayed scores</Note>
      <Bars x0={-3.2} top={1.1} gap={0.45} W={1.8} max={50} show={(i) => s(i < 2 ? 0 : 1)} items={[
        { label: 'cat, raw', v: D5_RAW.cat, color: COL.blu, text: String(D5_RAW.cat) }, { label: 'car, raw', v: D5_RAW.car, color: COL.org, text: String(D5_RAW.car) },
        { label: 'cat, decayed', v: D5_CAT, color: COL.blu, text: f2(D5_CAT) }, { label: 'car, decayed', v: D5_CAR, color: COL.org, text: f2(D5_CAR) }]} />
      {s(1) && <Label position={[-4.75, -0.95, 0.1]} size={0.13} color={COL.grn} anchorX="left">car overtakes cat once old counts fade</Label>}
      <Card title="who is first" tone="rose" rows={r5p} />
    </Pic>
  );
}
function B5Half() {
  const s = useRow();
  const cat = D5_RUN(D5.cat), car = D5_RUN(D5.car);
  return (
    <Pic>
      <Note y={1.78}>one running number per query, and the winner for several half-lives</Note>
      <Label position={[-4.75, 1.38, 0.1]} size={0.11} color={COL.blu} anchorX="left">cat</Label>
      <Strip x={-4.2} y={1.38} w={0.7} h={0.28} size={0.1} show={() => s(1)} items={cat.map((v) => ({ t: f2(v), fill: '#dbeafe' }))} />
      <Label position={[-4.75, 1.02, 0.1]} size={0.11} color={COL.org} anchorX="left">car</Label>
      <Strip x={-4.2} y={1.02} w={0.7} h={0.28} size={0.1} show={() => s(2)} items={car.map((v) => ({ t: f2(v), fill: '#ffedd5' }))} />
      <Cols x={-4.75} top={0.5} labels={D5_HALVES.map((q) => (q.h > 1e6 ? 'no decay' : `${q.h} day${q.h > 1 ? 's' : ''}`))} lw={0.95} cw={0.8} ch={0.28} s={s} cols={[
        { head: 'cat', at: 4, cells: D5_HALVES.map((q) => ({ t: f2(q.cat), fill: q.cat > q.car ? '#bbf7d0' : '#f1f5f9' })) },
        { head: 'car', at: 4, cells: D5_HALVES.map((q) => ({ t: f2(q.car), fill: q.car > q.cat ? '#bbf7d0' : '#f1f5f9' })) }]} />
      <Card title="half-life, in general" tone="violet" rows={r5g} />
    </Pic>
  );
}
export function DecayMovie() {
  return <Mv<B5> keys={['decay', 'flip', 'half']} dur={{ decay: dur(7), flip: dur(4), half: dur(7) }}
    cap={{ decay: '1 · Two queries, four days, one half-life', flip: '2 · The order flips', half: '3 · Choosing the half-life' }} names={{ decay: '1 by hand', flip: '2 the flip', half: '3 half-life' }}
    render={(k) => (k === 'decay' ? <B5Decay /> : k === 'flip' ? <B5Flip /> : <B5Half />)} />;
}

/* ================= 6. typo tolerance ================= */
type B6 = 'dp' | 'near' | 'walk';
function B6Dp() {
  const s = useRow();
  const a = ' ' + TY.typed, b = ' ' + TY.want, x0 = -3.9, cw = 0.6, top = 1.1, ch = 0.42;
  return (
    <Pic>
      <Note y={1.78}>edit distance table: rows are the typed letters, columns are the letters of the word</Note>
      {s(2) && [...b].map((c, j) => <Label key={`c${j}`} position={[x0 + (j + 0.5) * cw, top + 0.28, 0.1]} size={0.14} color={COL.slate}>{c === ' ' ? '' : c}</Label>)}
      {s(2) && [...a].map((c, i) => <Label key={`r${i}`} position={[x0 - 0.35, top - (i + 0.5) * ch, 0.1]} size={0.14} color={COL.slate}>{c === ' ' ? '' : c}</Label>)}
      {TY_DP.map((row, i) => row.map((v, j) => {
        const edge = i === 0 || j === 0, diag = i === j && i > 0, last = i === 3 && j === 3;
        const when = edge ? 2 : diag ? 3 : 4;
        return s(when) && <Cell key={`${i}-${j}`} x={x0 + (j + 0.5) * cw} y={top - (i + 0.5) * ch} w={cw} h={ch} fill={last ? '#86efac' : diag ? '#fde68a' : edge ? '#f1f5f9' : '#ffffff'} text={String(v)} size={0.14} />;
      }))}
      {s(4) && <Label position={[x0 + 1.4, top - 4 * ch - 0.2, 0.1]} size={0.12} color={COL.grn}>{`distance ${TY_DP[3][3]}`}</Label>}
      <Card title="one typo by hand" tone="rose" rows={r6h} />
    </Pic>
  );
}
function B6Near() {
  const s = useRow();
  return (
    <Pic>
      <Note y={1.78}>edit distance from the typed letters to each 3-letter node</Note>
      <Bars x0={-3.4} top={1.3} gap={0.4} W={1.2} max={3} show={(i) => s(i === 0 ? 1 : i < 4 ? 2 : 3)} items={TY_PREFIXES.map((q) => ({ label: q.p, v: q.d, color: q.d <= TY.max ? COL.grn : COL.slate, text: String(q.d) }))} />
      {s(1) && <R x={-3.4 + 1.2 / 3 * TY.max} y={-0.9} w={0.02} h={2.5} color={COL.red} z={0.08} />}
      {s(1) && <Label position={[-3.4 + 1.2 / 3 * TY.max, -1.1, 0.1]} size={0.11} color={COL.red}>limit 1</Label>}
      <Card title="distance to each node" tone="teal" rows={r6p} />
    </Pic>
  );
}
function B6Walk() {
  const s = useRow();
  const seen = new Set(TY_FUZZY.seen), hit = new Set(TY_FUZZY.hit);
  return (
    <Pic w={4.2}>
      <Note y={1.78}>fuzzy walk of the trie: blue nodes were visited, green is the match, grey was never touched</Note>
      <Tree counts={false} look={(n) => (hit.has(n.path) ? { fill: '#86efac', edge: COL.grn } : seen.has(n.path) ? { fill: '#dbeafe', edge: COL.blu } : { fill: '#f1f5f9', edge: '#cbd5e1', text: '#94a3b8' })} show={() => s(2)} />
      <Card title="searching with a budget" tone="blue" rows={r6g} />
    </Pic>
  );
}
export function TypoMovie() {
  return <Mv<B6> keys={['dp', 'near', 'walk']} dur={{ dp: dur(7), near: dur(4), walk: dur(6) }}
    cap={{ dp: '1 · One typo, one table', near: '2 · Who is within one edit', walk: '3 · Walking the trie with an edit budget' }} names={{ dp: '1 by hand', near: '2 distances', walk: '3 the walk' }}
    render={(k) => (k === 'dp' ? <B6Dp /> : k === 'near' ? <B6Near /> : <B6Walk />)} />;
}

/* ================= 7. personalisation ================= */
type B7 = 'blend' | 'bars' | 'weight';
function B7Blend() {
  const s = useRow();
  return (
    <Pic>
      <Note y={1.78}>shares of the candidates for "ca", the user's own history, and the blend</Note>
      <Cols x={-4.75} top={1.3} labels={P7_POOL} lw={0.8} cw={0.8} ch={0.3} s={s} cols={[
        { head: 'global', at: 1, cells: P7_POOL.map((t) => ({ t: dd(pg(t)), fill: '#dbeafe' })) },
        { head: 'personal', at: 2, cells: P7_POOL.map((t) => ({ t: dd(pu(t)), fill: '#ffedd5' })) },
        { head: 'blend', at: 4, cells: P7_POOL.map((t) => ({ t: dd(blend(t)), fill: '#fef3c7' })) },
        { head: 'new rank', at: 6, cells: P7_POOL.map((t) => { const r = [...P7_POOL].sort((x, y) => blend(y) - blend(x)).indexOf(t) + 1; return { t: String(r), fill: r <= K ? '#bbf7d0' : '#f1f5f9' }; }) }]} />
      <Card title="blending by hand" tone="violet" rows={r7h} />
    </Pic>
  );
}
function B7Bars() {
  const s = useRow();
  const S = 4.2, mx = Math.max(...P7_POOL.map((t) => blend(t)));
  return (
    <Pic>
      <Note y={1.78}>blue: 0.7 × global share. orange: 0.3 × personal share. the bar is the blend</Note>
      {P7_POOL.map((t, i) => s(i) && (
        <group key={t}>
          <Label position={[-4.75, 1.3 - i * 0.4, 0.1]} size={0.115} color={COL.ink} anchorX="left">{t}</Label>
          <R x={-3.7} y={1.3 - i * 0.4 - 0.1} w={((1 - P7.lambda) * pg(t) / mx) * S * 0.45} h={0.2} color={COL.blu} z={0.05} />
          <R x={-3.7 + ((1 - P7.lambda) * pg(t) / mx) * S * 0.45} y={1.3 - i * 0.4 - 0.1} w={(P7.lambda * pu(t) / mx) * S * 0.45} h={0.2} color={COL.org} z={0.05} />
          <Label position={[-3.7 + (blend(t) / mx) * S * 0.45 + 0.1, 1.3 - i * 0.4, 0.1]} size={0.11} color={COL.ink} anchorX="left">{dd(blend(t))}</Label>
        </group>
      ))}
      <Card title="candidate by candidate" tone="amber" rows={r7p} />
    </Pic>
  );
}
function B7Weight() {
  const s = useRow();
  return (
    <Pic>
      <Note y={1.78}>the top three for "ca" as the weight on the user's history grows</Note>
      <Cols x={-4.75} top={1.3} labels={P7_LAMBDAS.map((q) => `weight ${nt(q.l)}`)} lw={1.0} cw={0.8} ch={0.3} s={s} cols={[0, 1, 2].map((j) => ({ head: `no. ${j + 1}`, at: 0, cells: P7_LAMBDAS.map((q, i) => ({ t: q.order[j], fill: ['#bbf7d0', '#dbeafe', '#fef3c7'][j], at: i })) }))} />
      <Card title="how much to personalise" tone="green" rows={r7g} />
    </Pic>
  );
}
export function PersonalMovie() {
  return <Mv<B7> keys={['blend', 'bars', 'weight']} dur={{ blend: dur(7), bars: dur(6), weight: dur(7) }}
    cap={{ blend: '1 · One user, one prefix, by hand', bars: '2 · What each part adds', weight: '3 · Turning the weight up' }} names={{ blend: '1 by hand', bars: '2 the bars', weight: '3 the weight' }}
    render={(k) => (k === 'blend' ? <B7Blend /> : k === 'bars' ? <B7Bars /> : <B7Weight />)} />;
}

/* ================= 8. latency, debounce, order ================= */
type B8 = 'gaps' | 'budget' | 'order';
function B8Gaps() {
  const s = useRow();
  const X = -4.3, S = 0.0046, fires = new Set(DEB(D8.wait).map((q) => q.i));
  return (
    <Pic>
      <Note y={1.78}>after each key: wait 150 ms. green: nobody typed, so send. grey: a new key came first</Note>
      {KEYS.map((c, i) => {
        const t0 = KEY_T[i], end = fires.has(i) ? t0 + D8.wait : KEY_T[i + 1];
        const y = 1.3 - i * 0.38;
        return (
          <group key={i}>
            {s(1) && <Label position={[X - 0.3, y, 0.1]} size={0.13} color={COL.ink}>{c}</Label>}
            {s(1) && <R x={X + t0 * S - 0.02} y={y - 0.1} w={0.04} h={0.2} color={COL.ink} z={0.06} />}
            {s(2) && <R x={X + t0 * S} y={y - 0.07} w={(end - t0) * S} h={0.14} color={fires.has(i) ? COL.grn : '#cbd5e1'} z={0.05} />}
            {s(i === 2 ? 3 : 4) && fires.has(i) && <Label position={[X + (t0 + D8.wait) * S + 0.1, y, 0.1]} size={0.11} color={COL.grn} anchorX="left">{`send "${KEYS.slice(0, i + 1).join('')}" at ${t0 + D8.wait}`}</Label>}
          </group>
        );
      })}
      {s(5) && <Label position={[-4.75, -1.1, 0.1]} size={0.12} color={COL.org} anchorX="left">{`${D8.req.length} sends instead of ${KEYS.length}`}</Label>}
      <Card title="debounce by hand" tone="green" rows={r8h} />
    </Pic>
  );
}
function B8Budget() {
  const s = useRow();
  const S = 0.019, X = -4.6, y = 0.7;
  const seg = [['wait', BUD.debounce, COL.slate], ['network', BUD.net, COL.blu], ['server', BUD.server, COL.org], ['paint', BUD.render, COL.vio]] as const;
  let x = X;
  return (
    <Pic>
      <Note y={1.78}>from the last key to the paint, in milliseconds (assumed budget 200)</Note>
      {seg.map(([k, v, col], i) => { const x0 = x; x += v * S; return s(i + 1) && (
        <group key={k}>
          <R x={x0} y={y - 0.2} w={v * S - 0.02} h={0.4} color={col} z={0.05} />
          <Label position={[x0 + (v * S) / 2, y + (i % 2 ? 0.45 : -0.45), 0.1]} size={0.11} color={col}>{`${k} ${v}`}</Label>
        </group>
      ); })}
      {s(5) && <Label position={[X + 100 * S, y + 0.9, 0.1]} size={0.13} color={COL.ink}>{`${BUD.ui} ms`}</Label>}
      {s(6) && <R x={X + (BUD.debounce + BUD.net) * S} y={y - 0.08} w={BUD_REAL * S} h={0.16} color="#7c2d12" z={0.1} />}
      {s(6) && <Label position={[X + (BUD.debounce + BUD.net) * S, y - 0.95, 0.1]} size={0.11} color="#7c2d12" anchorX="left">{`real work ${BUD_REAL} ms (dark)`}</Label>}
      <Card title="the budget by hand" tone="blue" rows={r8b} />
    </Pic>
  );
}
function B8Order() {
  const s = useRow();
  const S = 0.0105, X = -4.3;
  const rows = REPLY.prefix.map((p, i) => ({ p, a: REPLY.send[i], b: REPLY.send[i] + REPLY.delay[i], i }));
  return (
    <Pic>
      <Note y={1.78}>each bar runs from send to arrival; the numbers are the request numbers</Note>
      {rows.map((r) => (
        <group key={r.p}>
          <Label position={[-4.75, 1.2 - r.i * 0.5, 0.1]} size={0.12} color={COL.ink} anchorX="left">{`${r.i + 1} ${r.p}`}</Label>
          {s(2) && <R x={X + r.a * S + 0.4} y={1.2 - r.i * 0.5 - 0.09} w={(r.b - r.a) * S} h={0.18} color={COL.blu} z={0.05} />}
          {s(2) && <Label position={[X + r.b * S + 0.5, 1.2 - r.i * 0.5, 0.1]} size={0.11} color={COL.ink} anchorX="left">{`${r.b}`}</Label>}
        </group>
      ))}
      {s(3) && <Label position={[-4.75, -0.4, 0.1]} size={0.12} color={COL.slate} anchorX="left">{`arrival order: ${REPLY_ARR.map((q) => q.p).join(', ')}`}</Label>}
      {s(4) && <Label position={[-4.75, -0.8, 0.1]} size={0.12} color={COL.red} anchorX="left">{`show the last arrival: "${REPLY_ARR[2].p}" results under "cat"`}</Label>}
      {s(6) && REPLY_GEN.log.map((l, i) => <Label key={l.p} position={[-4.75 + i * 1.5, -1.25, 0.1]} size={0.12} color={l.ok ? COL.grn : COL.red} anchorX="left">{`${l.p} ${l.ok ? 'show' : 'drop'}`}</Label>)}
      <Card title="out of order, by hand" tone="rose" rows={r8o} />
    </Pic>
  );
}
export function LatencyMovie() {
  return <Mv<B8> keys={['gaps', 'budget', 'order']} dur={{ gaps: dur(7), budget: dur(7), order: dur(7) }}
    cap={{ gaps: '1 · Debouncing "camera" by hand', budget: '2 · Where the 200 ms go', order: '3 · Replies that arrive out of order' }} names={{ gaps: '1 debounce', budget: '2 the budget', order: '3 the order' }}
    render={(k) => (k === 'gaps' ? <B8Gaps /> : k === 'budget' ? <B8Budget /> : <B8Order />)} />;
}
