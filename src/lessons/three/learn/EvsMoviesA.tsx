/**
 * LLM evaluation + serving story movies, part 1: probability is not truth, graders, judge bias, how far to trust one score.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: evsStoryData.ts.
 */
import { ACC, ANSWER, ANSWER_P, CI_N, COMPOUND, CORPUS, G, GRADED, JB, JB_ACC, JB_FAIR, JB_HAND, JB_RUN, N_FOR_1PT, N_FOR_3PT, P_CAN, P_SYD, STEP_OK, REF, accCi, accSe, c, nz, pc } from './evsStoryData';
import { Bars, Card, Chain, COL, FILL, Label, Mv, Note, R, Tab, dur, sp, tf, useRow } from './EvsKit';

/* ================= 1. probability is not truth ================= */
type P1 = 'hand' | 'bars' | 'compound';
function P1Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>a counting model: what followed "the capital of australia is"</Note>
      <Chain y={0.9} items={ANSWER.map((a) => a.t)} w={0.72} gap={0.05} show={(i) => s(i < 1 ? 1 : 4)} colors={[COL.org, COL.blu, COL.blu, COL.blu, COL.blu, COL.slate]} />
      {ANSWER.map((a, i) => (i === 0 ? s(1) : s(4)) && <Label key={i} position={[-4.7 + 0.36 + i * 0.77, 0.45, 0.1]} size={0.12} color={COL.slate}>{nz(a.p, 2)}</Label>)}
      {s(5) && <Label position={[-4.75, -0.3, 0.1]} size={0.14} color={COL.red} anchorX="left">{`chance of the whole answer = ${nz(ANSWER_P, 2)}`}</Label>}
      {s(6) && <Label position={[-4.75, -0.85, 0.1]} size={0.12} color={COL.slate} anchorX="left">nothing in this arithmetic looked at an atlas</Label>}
      <Card title="count, then multiply" rows={[`corpus (assumed): ${CORPUS.sydney} lines say sydney, ${CORPUS.canberra} canberra`, `P(sydney) = ${CORPUS.sydney} / ${CORPUS.sydney + CORPUS.canberra} = ${nz(P_SYD, 2)}`, `P(canberra) = ${CORPUS.canberra} / ${CORPUS.sydney + CORPUS.canberra} = ${nz(P_CAN, 2)}`, 'after sydney every line reads alike: 1', 'chance of a path = product of its steps', <>{`${nz(P_SYD, 2)} × 1 × 1 × 1 × 1 × 1 = `}{sp(COL.red, nz(ANSWER_P, 2))}</>, 'greedy picks the likelier city', 'likely and true are different things']} />
    </group>
  );
}
function P1Bars() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>the same eight lines, read as counts and as chances</Note>
      <Bars x0={-2.9} top={1.2} gap={0.45} W={2.2} max={CORPUS.sydney} show={(i) => s(i * 2)} items={[{ label: 'lines: sydney', v: CORPUS.sydney, color: COL.org, text: String(CORPUS.sydney) }, { label: 'lines: canberra', v: CORPUS.canberra, color: COL.grn, text: String(CORPUS.canberra) }]} />
      <Bars x0={-2.9} top={0.0} gap={0.45} W={2.2} max={1} show={(i) => s(4 + i)} items={[{ label: 'P(sydney)', v: P_SYD, color: COL.org, text: nz(P_SYD, 2) }, { label: 'P(canberra)', v: P_CAN, color: COL.grn, text: nz(P_CAN, 2) }]} />
      {s(6) && <Label position={[-4.75, -1.2, 0.1]} size={0.12} color={COL.red} anchorX="left">flip the corpus to 2 and 6 and the pick flips: the data decides</Label>}
      <Card title="what the model learned" tone="amber" rows={['training asks: what text came next?', 'it never asks: was that text right?', `${CORPUS.sydney} of 8 lines said sydney`, `so sydney gets ${pc(P_SYD, 0)}`, 'that is a frequency, not a fact', 'a fact needs evidence from outside:', 'retrieval, a tool, a checker', 'so an eval must look outside the model']} />
    </group>
  );
}
function P1Compound() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>one wrong token stays in the prefix; clean runs get rarer</Note>
      <Bars x0={-2.9} top={1.2} gap={0.5} W={2.2} max={1} show={(i) => s(i * 2 + 1)} items={COMPOUND.map((q, i) => ({ label: `${q.n} tokens`, v: q.p, color: [COL.grn, COL.amb, COL.org, COL.red][i], text: pc(q.p, 1) }))} />
      <Card title="a clean run of n tokens" tone="rose" rows={[`say each token is fine ${pc(STEP_OK, 0)} of the time`, `n = 1: ${nz(STEP_OK, 2)}`, `n = 10: ${nz(STEP_OK, 2)}^10 = ${nz(COMPOUND[1].p, 3)}`, `n = 50: ${nz(STEP_OK, 2)}^50 = ${nz(COMPOUND[2].p, 3)}`, `n = 100: ${nz(STEP_OK, 2)}^100 = ${nz(COMPOUND[3].p, 3)}`, 'long answers need checking as a whole', '(chances here are assumed, the product is exact)']} />
    </group>
  );
}
export function ProbMovie() {
  return <Mv<P1> keys={['hand', 'bars', 'compound']} dur={{ hand: dur(8), bars: dur(8), compound: dur(7) }}
    cap={{ hand: '1 · Count the lines, multiply the steps', bars: '2 · The same counts as bars', compound: '3 · Why a long answer is less likely to be clean' }} names={{ hand: '1 by hand', bars: '2 counts', compound: '3 long answers' }}
    render={(k) => (k === 'hand' ? <P1Hand /> : k === 'bars' ? <P1Bars /> : <P1Compound />)} />;
}

/* ================= 2. graders ================= */
type G2 = 'hand' | 'judge' | 'compare';
const humanCell = (g: (typeof GRADED)[number]) => tf(g.human);
function G2Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>{`question: "when is the meeting?"  reference answer: ${REF}`}</Note>
      <Tab x={-4.75} top={1.35} cols={['people', 'exact', 'contains']} lw={2.1} cw={0.8} ch={0.34} show={(i) => s(i + 1)}
        rows={GRADED.map((g, i) => ({ label: `${i + 1} ${g.a}`, cells: [humanCell(g), tf(g.exact), { ...tf(g.contains), fill: g.contains === g.human ? FILL.ok : FILL.bad }] }))} />
      {s(7) && <Label position={[-4.75, -1.0, 0.1]} size={0.12} color={COL.red} anchorX="left">green = the check calls it right; red = the check is wrong about it</Label>}
      <Card title="two cheap checks" rows={['people say answers 1-4 are right', `exact match passes only #1: ${G.exact} of ${G.n}`, `it rejects ${G.exactFalseNeg} right answers (rephrased)`, `agrees with people on ${G.exactAgree} of ${G.n}`, `"contains Tuesday" passes ${G.contains} of ${G.n}`, `it also passes #6, "Not Tuesday"`, `agrees with people on ${G.containsAgree} of ${G.n}`, 'cheap, repeatable, each with a blind spot']} />
    </group>
  );
}
function G2Judge() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>add a model judge with a rubric (its verdicts here are assumed)</Note>
      <Tab x={-4.75} top={1.35} cols={['people', 'judge', 'agree']} lw={2.1} cw={0.8} ch={0.34} show={(i) => s(i + 1)}
        rows={GRADED.map((g, i) => ({ label: `${i + 1} ${g.a}`, cells: [tf(g.human), tf(g.judge), { t: g.judge === g.human ? 'yes' : 'no', fill: g.judge === g.human ? FILL.ok : FILL.bad }] }))} />
      <Card title="judge against people" tone="violet" rows={['rubric: right day, no invented facts', 'judge passes #1-3, fails #5 and #6', 'it fails #4 for the unsupported "3pm"', 'people were happier with #4', `agrees on ${G.judgeAgree} of ${G.n} = ${pc(G.judgeAgree / G.n, 1)}`, 'it handled the two cases code missed', 'its own errors need checking too', 'people stay the reference']} />
    </group>
  );
}
function G2Compare() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>agreement with people on these six answers</Note>
      <Bars x0={-2.9} top={1.2} gap={0.5} W={2.2} max={1} show={(i) => s(i * 2 + 1)} items={[
        { label: 'exact match', v: G.exactAgree / G.n, color: COL.slate, text: pc(G.exactAgree / G.n, 0) }, { label: 'contains', v: G.containsAgree / G.n, color: COL.blu, text: pc(G.containsAgree / G.n, 0) }, { label: 'model judge', v: G.judgeAgree / G.n, color: COL.vio, text: pc(G.judgeAgree / G.n, 0) },
      ]} />
      <Card title="use all three" tone="blue" rows={['code first: free and exact where it fits', 'unit tests, JSON schema, citations real', 'judge for meaning: faithful? polite?', 'people to check the judge, a sample', `${G.n} answers is a demo: too few to rank graders`, 'cheapest grader that is right enough']} />
    </group>
  );
}
export function GradeMovie() {
  return <Mv<G2> keys={['hand', 'judge', 'compare']} dur={{ hand: dur(8), judge: dur(8), compare: dur(6) }}
    cap={{ hand: '1 · Six answers, graded by two cheap checks', judge: '2 · The same six with a model judge', compare: '3 · Who agrees with people' }} names={{ hand: '1 by hand', judge: '2 the judge', compare: '3 compare' }}
    render={(k) => (k === 'hand' ? <G2Hand /> : k === 'judge' ? <G2Judge /> : <G2Compare />)} />;
}

/* ================= 3. judge position bias ================= */
type J3 = 'hand' | 'rate' | 'fix';
function J3Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>each pair is judged twice: X shown first, then Y shown first</Note>
      <Tab x={-4.75} top={1.35} cols={['better', 'X first', 'Y first', 'agree']} lw={0.9} cw={0.9} ch={0.34} show={(i) => s(i + 1)}
        rows={JB_HAND.map((p, i) => ({ label: `pair ${i + 1}`, cells: [{ t: p.gap > 0 ? 'X' : 'Y' }, { t: p.first ? 'X' : 'Y', fill: FILL.blu }, { t: p.swapped ? 'Y' : 'X', fill: FILL.amb }, tf(p.consistent)] }))} />
      {s(7) && <Label position={[-4.75, -1.0, 0.1]} size={0.12} color={COL.red} anchorX="left">a fair judge names the same winner in both orders</Label>}
      <Card title="swap the order" tone="violet" rows={['judge adds +0.5 to whoever is first (assumed)', `pair 1: Y better, both orders say Y`, 'pair 3: Y better, but the first one wins', 'pair 5: X better, but the first one wins', `agree on ${JB_HAND.filter((p) => p.consistent).length} of ${JB_HAND.length} pairs`, 'a disagreement means: no verdict', 'the order, not the answer, decided it', 'swapping exposes the bias']} />
    </group>
  );
}
function J3Rate() {
  const s = useRow();
  const n = JB.n;
  return (
    <group>
      <Note y={1.78}>{`${n} seeded pairs, each judged in both orders`}</Note>
      <Bars x0={-2.9} top={1.2} gap={0.5} W={2.2} max={1} show={(i) => s(i * 2 + 1)} items={[
        { label: 'first wins, biased', v: JB_RUN.firstRate, color: COL.org, text: pc(JB_RUN.firstRate, 1) }, { label: 'first wins, fair', v: JB_FAIR.firstRate, color: COL.grn, text: pc(JB_FAIR.firstRate, 1) },
        { label: 'agree, biased', v: JB_RUN.consistent / n, color: COL.org, text: pc(JB_RUN.consistent / n, 1) }, { label: 'agree, fair', v: JB_FAIR.consistent / n, color: COL.grn, text: pc(JB_FAIR.consistent / n, 1) },
      ]} />
      <Card title="how much it matters" tone="amber" rows={[`first position wins ${pc(JB_RUN.firstRate, 1)} of verdicts`, `without the bonus: ${pc(JB_FAIR.firstRate, 1)}`, `agreement: ${JB_RUN.consistent} of ${n} pairs`, `fair judge: ${JB_FAIR.consistent} of ${n} (noise alone)`, `${JB_FAIR.consistent - JB_RUN.consistent} more pairs lost to the bias`, 'a judge can be fluent and still tilted', 'length and self-preference work alike']} />
    </group>
  );
}
function J3Fix() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>keep only the pairs where both orders agree</Note>
      <Bars x0={-2.9} top={1.2} gap={0.5} W={2.2} max={JB.n} show={(i) => s(i * 2 + 1)} items={[
        { label: 'all pairs', v: JB.n, color: COL.slate, text: String(JB.n) }, { label: 'usable', v: JB_RUN.consistent, color: COL.vio, text: String(JB_RUN.consistent) }, { label: 'usable and right', v: Math.round(JB_ACC * JB_RUN.consistent), color: COL.grn, text: String(Math.round(JB_ACC * JB_RUN.consistent)) },
      ]} />
      <Card title="the swap rule" tone="green" rows={['judge both orders for every pair', 'count a win only if both agree', `${JB_RUN.consistent} of ${JB.n} pairs have a winner`, `the winner is the better answer ${pc(JB_ACC, 1)} of the time`, 'report the disagreement share too', 'also randomise order, hide the author', 'check a sample against people']} />
    </group>
  );
}
export function BiasMovie() {
  return <Mv<J3> keys={['hand', 'rate', 'fix']} dur={{ hand: dur(8), rate: dur(7), fix: dur(7) }}
    cap={{ hand: '1 · Six pairs, judged in both orders', rate: '2 · How often the first slot wins', fix: '3 · Keep only verdicts that survive a swap' }} names={{ hand: '1 by hand', rate: '2 first wins', fix: '3 the swap rule' }}
    render={(k) => (k === 'hand' ? <J3Hand /> : k === 'rate' ? <J3Rate /> : <J3Fix />)} />;
}

/* ================= 4. how far to trust one number ================= */
type C4 = 'hand' | 'width' | 'need';
const px = (p: number) => -4.5 + ((p - 0.4) / 0.6) * 4.3;
function C4Hand() {
  const s = useRow();
  const p1 = ACC.v1 / ACC.n, p2 = ACC.v2 / ACC.n, h1 = accCi(p1, ACC.n), h2 = accCi(p2, ACC.n);
  return (
    <group>
      <Note y={1.78}>accuracy on 50 questions with its 95% interval (0.40 to 1.00)</Note>
      <R x={px(0.4)} y={0.2} w={px(1) - px(0.4)} h={0.02} color={COL.grid} z={0.04} />
      {s(5) && <R x={px(p2 - h2)} y={0.7} w={px(p2 + h2) - px(p2 - h2)} h={0.25} color={COL.blu} opacity={0.4} z={0.05} />}
      {s(5) && <Label position={[px(p2), 1.12, 0.1]} size={0.12} color={COL.blu}>v2 0.70</Label>}
      {s(7) && <R x={px(p1 - h1)} y={0.3} w={px(p1 + h1) - px(p1 - h1)} h={0.25} color={COL.org} opacity={0.4} z={0.05} />}
      {s(7) && <Label position={[px(p1), 0.0, 0.1]} size={0.12} color={COL.org}>v1 0.68</Label>}
      {s(7) && <Label position={[-4.75, -0.9, 0.1]} size={0.13} color={COL.red} anchorX="left">the two bars cover almost the same range</Label>}
      <Card title="one accuracy, by hand" tone="blue" rows={[`v1: ${ACC.v1} of ${ACC.n} right = ${nz(p1, 2)}`, `v2: ${ACC.v2} of ${ACC.n} right = ${nz(p2, 2)}`, 'gap: 0.02, two points', `SE = sqrt(0.7 × 0.3 / ${ACC.n}) = ${nz(accSe(0.7, ACC.n), 4)}`, `half-width = 1.96 × ${nz(accSe(0.7, ACC.n), 4)} = ${nz(h2, 3)}`, `v2 is 0.70 ± ${nz(h2, 3)}`, 'v1 spans nearly the same range', 'a 2-point gap here means nothing']} />
    </group>
  );
}
function C4Width() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>95% half-width in points, at p = 0.70</Note>
      <Bars x0={-2.9} top={1.2} gap={0.5} W={2.2} max={CI_N[0].hw} show={(i) => s(i * 2 + 1)} items={CI_N.map((q, i) => ({ label: `n = ${q.n}`, v: q.hw, color: [COL.red, COL.org, COL.amb, COL.grn][i], text: `±${nz(q.hw * 100, 1)}` }))} />
      <Card title="width falls as 1 / sqrt(n)" tone="amber" rows={CI_N.map((q) => `n = ${q.n}: 1.96 × ${nz(q.se, 4)} = ${nz(q.hw, 3)}`).concat(['4× the questions: half the width', '9× the questions: a third', 'the first questions help most'])} />
    </group>
  );
}
function C4Need() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>questions needed so that the half-width is a target</Note>
      <Bars x0={-2.9} top={1.1} gap={0.5} W={2.2} max={N_FOR_1PT} show={(i) => s(i * 2 + 1)} items={[{ label: '±12.7 points', v: 50, color: COL.red, text: '50' }, { label: '±3 points', v: N_FOR_3PT, color: COL.org, text: c(N_FOR_3PT) }, { label: '±1 point', v: N_FOR_1PT, color: COL.grn, text: c(N_FOR_1PT) }]} />
      <Card title="size the test set" tone="green" rows={['n = 1.96² × p(1−p) / half-width²', `±3: 3.84 × 0.21 / 0.0009 = ${c(N_FOR_3PT)}`, `±1: 3.84 × 0.21 / 0.0001 = ${c(N_FOR_1PT)}`, '50 questions catch collapses, not 2 points', 'for small gains, compare in pairs next']} />
    </group>
  );
}
export function CiMovie() {
  return <Mv<C4> keys={['hand', 'width', 'need']} dur={{ hand: dur(8), width: dur(8), need: dur(6) }}
    cap={{ hand: '1 · One accuracy and its interval, by hand', width: '2 · The interval shrinks as questions grow', need: '3 · How many questions for a target width' }} names={{ hand: '1 by hand', width: '2 width', need: '3 how many' }}
    render={(k) => (k === 'hand' ? <C4Hand /> : k === 'width' ? <C4Width /> : <C4Need />)} />;
}
