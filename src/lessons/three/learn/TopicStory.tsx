/**
 * Topic modelling as ONE continuous story (topicStoryData.ts), like GmmStory / BayesStory.
 *  0 24 short documents → 1 preprocessing: tokens, stop words out → 2 the document-term count matrix → 3 TF-IDF weights
 *  → 4 LSA: truncated SVD puts documents and words in a 2-D topic space → 5 LDA by Gibbs sampling: random topics, then one
 *  token re-sampled with its counts worked out → 6 sweeps until the likelihood settles → 7 final topics and document mixes.
 * Plus stand-alone movies: NMF parts, the LDA generative story, alpha and beta, choosing K, embedding + clustering.
 */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { nextOnEnd, startFirst } from './HandKit';
import { Label, type Vec3 } from '../parts';
import { at, Bar3, Frame, Pills, type Box } from './ml1Plot';
import {
  ALPHA, ALPHAS, BETA, BETAS, CHANGED, CLUSTER, CLUSTER_MATCH, CLUSTER_SIZE, COL_ORDER, CELLS, COUNTS, CTFIDF_TOP, DETAIL, DOCS, DOC_ORDER, DOC_START,
  FOCUS_DOC, FOCUS_TOK, FOCUS_WORD, GEN_DOCS, IDF, INIT_SIZE, KS, K_RES, LL, LSA_DOC, LSA_VAR2, LSA_ACC, LSA_NEG_DOCS, LSA_WORD, MAX_COUNT, MAX_IDF, MAX_TFIDF, MIXED,
  NMF, NMF_TOP, NSHOW, N_DOC, N_TOK, PERP, PHI_TRUE, RAW_TOK, SIGMA, STABLE, SWEEPS, TCOL, TFIDF, THEMES, THETA, THETA_GAP, TOK_DOC, TOK_MATCH, TOK_TRUE,
  TOPIC_SIZE, TOPIC_TOP, V, VOCAB, Z_INIT, RUN, DOC_MATCH, abOf, kOf, NNZ, STOP_TOK, K_BEST_COH, K_BEST_PERP, K,
} from './topicStoryData';

const INK = '#0f172a', GREY = '#94a3b8', AMB = '#f59e0b', SLATE = '#64748b', VIO = '#7c3aed';
const TNAME = ['blue', 'orange', 'green'];
const pc = (v: number) => `${Math.round(v * 100)}%`;
const hexRgb = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const rgbHex = (c: number[]) => `#${c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;
const mixHex = (a: string, b: string, u: number) => { const x = hexRgb(a), y = hexRgb(b); return rgbHex(x.map((v, i) => v + (y[i] - v) * u)); };
const mix = (a: Vec3, b: Vec3, u: number): Vec3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3);

const Readout = ({ lines, p = [-4.8, 1.75, 0], size = 0.118 }: { lines: [string, string][]; p?: Vec3; size?: number }) => (
  <group position={p}>{lines.map(([txt, c], i) => <Label key={i} position={[0, -i * 0.28, 0]} size={size} color={c} anchorX="left">{txt}</Label>)}</group>
);
const Dot = ({ p, color, r = 0.07, s = 1 }: { p: Vec3; color: string; r?: number; s?: number }) => (
  <mesh position={p} scale={s}><sphereGeometry args={[r, 12, 10]} /><meshStandardMaterial color={color} /></mesh>
);
const Ring = ({ p, color = INK, r = 0.14 }: { p: Vec3; color?: string; r?: number }) => (
  <mesh position={[p[0], p[1], 0.07]}><torusGeometry args={[r, 0.018, 8, 32]} /><meshBasicMaterial color={color} /></mesh>
);
const Rect = ({ p, w, h, color, z = 0 }: { p: [number, number]; w: number; h: number; color: string; z?: number }) => (
  <mesh position={[p[0] + w / 2, p[1] + h / 2, z]}><planeGeometry args={[w, h]} /><meshBasicMaterial color={color} /></mesh>
);
const Box2 = ({ x, y, w, h, color = INK, width = 1.8 }: { x: number; y: number; w: number; h: number; color?: string; width?: number }) => (
  <Line points={[[x, y, 0.08], [x + w, y, 0.08], [x + w, y + h, 0.08], [x, y + h, 0.08], [x, y, 0.08]]} color={color} lineWidth={width} />
);
const domCol = (d: number) => TCOL[DOCS[d].dom];

/* ---------- document-term grid geometry ---------- */
const GX0 = -0.9, CW = 0.2, RH = 0.125, GTOP = 1.7;
const ROW_S = DOCS.map((d) => DOC_ORDER.indexOf(d.id)), COL_S = VOCAB.map((_, w) => COL_ORDER.indexOf(w));
const NZ: { d: number; w: number }[] = COUNTS.flatMap((r, d) => r.map((c, w) => (c > 0 ? { d, w } : null)).filter((x): x is { d: number; w: number } => x !== null));
const colX = (col: number) => GX0 + (col + 0.5) * CW, rowY = (row: number) => GTOP - (row + 0.5) * RH;
const cellP = (d: number, w: number, u: number, z = 0.02): Vec3 => [colX(lerp(w, COL_S[w], u)), rowY(lerp(d, ROW_S[d], u)), z];
const GROUPS: { name: string; from: number; to: number; color: string }[] = [
  { name: 'cooking', from: 0, to: 0, color: TCOL[0] }, { name: 'cricket', from: 0, to: 0, color: TCOL[1] }, { name: 'weather', from: 0, to: 0, color: TCOL[2] }, { name: 'generic', from: 0, to: 0, color: GREY },
];
{
  const cnt = [VOCAB.filter((w) => ['oven', 'bake', 'flour', 'hot', 'sugar', 'recipe', 'stir', 'butter'].includes(w)).length, VOCAB.filter((w) => ['bat', 'ball', 'wicket', 'over', 'runs', 'bowler', 'innings', 'captain'].includes(w)).length, VOCAB.filter((w) => ['rain', 'cloud', 'storm', 'wind', 'forecast', 'sunny', 'cold'].includes(w)).length];
  let s = 0;
  cnt.forEach((c, i) => { GROUPS[i].from = s; GROUPS[i].to = s + c; s += c; });
  GROUPS[3].from = s; GROUPS[3].to = V;
}
const tokP = (i: number, z = 0.03): Vec3 => { const d = TOK_DOC[i], t = i - DOC_START[d]; return [-4.9 + t * 0.17, GTOP - (d + 0.5) * RH, z]; };
const countRamp = (c: number) => mixHex('#e0e7ff', '#1d4ed8', Math.min(1, 0.25 + 0.75 * (c / MAX_COUNT)));
const tfRamp = (v: number) => mixHex('#ffedd5', '#c2410c', Math.min(1, 0.2 + 0.8 * Math.sqrt(v / MAX_TFIDF)));

const CAPS = [
  `${N_DOC} short documents, no labels`, 'Preprocessing: split into tokens and drop the stop words', 'The document-term matrix: how often each word appears in each document',
  'TF-IDF: a word counts more when it is frequent here and rare elsewhere', 'LSA: a truncated SVD places documents and words in a 2-D topic space',
  'Gibbs sampling: random topics first, then one token is re-sampled from its counts', 'Sweep after sweep the topics settle and the likelihood climbs', 'The result: top words per topic and a topic mix per document',
];
const FD = DOCS[FOCUS_DOC];
const nRaw = FD.raw.length, nKeep = FD.w.length, PER_ROW = 14, T_ROW = 0.68;
const rawSlot = (i: number): Vec3 => [-4.45 + (i % PER_ROW) * T_ROW, 1.85 - Math.floor(i / PER_ROW) * 0.5, 0];
const keptIdx = FD.keep.map((k, i) => (k ? FD.keep.slice(0, i).filter(Boolean).length : -1));
const keptSlot = (j: number): Vec3 => [-4.45 + (j % PER_ROW) * T_ROW, -0.05 - Math.floor(j / PER_ROW) * 0.5, 0];
const T_SWEEP1 = 3.2, T_SW = 1.1, T_FF = 3.2;
const SW_START = 0.8 + T_SWEEP1 + (NSHOW - 1) * T_SW;
const DUR = [4.2, 7.4, 6.4, 11.4, 8.0, 14.0, SW_START + T_FF + 1.4, 4.4];
const LLLO = Math.floor(Math.min(...LL) / 100) * 100, LLHI = Math.ceil(Math.max(...LL) / 100) * 100;
const PLO = Math.floor(Math.min(...PERP)), PHI = Math.ceil(Math.max(...PERP));
const LLB: Box = { x0: 0.4, y0: 0.35, w: 4.4, h: 1.45, xr: [0, SWEEPS], yr: [LLLO, LLHI] };
const PB: Box = { x0: 0.4, y0: -1.75, w: 4.4, h: 1.2, xr: [0, SWEEPS], yr: [PLO, PHI] };
const nChanged = (s: number) => CHANGED[s];

function Story({ phase }: { phase: number }) {
  const t = useSceneTime();

  /* ---- phase 0: cards ---- */
  const cardP = (i: number): Vec3 => [-5.2 + (i % 6) * 2.08, 1.55 - Math.floor(i / 6) * 1.05, 0];
  const cards = phase === 0 && (
    <group>
      {DOCS.map((d, i) => {
        const s = ease(seg(t, 0.2 + i * 0.05, 0.6 + i * 0.05)), w = d.raw;
        const p = cardP(i);
        return (
          <group key={d.id} position={p} scale={[s, s, 1]}>
            <mesh position={[0, 0, -0.02]}><planeGeometry args={[1.96, 0.92]} /><meshStandardMaterial color="#fffdf5" /></mesh>
            <Line points={[[-0.98, -0.46, 0], [0.98, -0.46, 0], [0.98, 0.46, 0], [-0.98, 0.46, 0], [-0.98, -0.46, 0]]} color="#cbd5e1" lineWidth={1.2} />
            <Label position={[-0.9, 0.34, 0.02]} size={0.075} color={SLATE} anchorX="left">{`doc ${d.id + 1}`}</Label>
            <Label position={[0, 0.08, 0.02]} size={0.078} color={INK}>{w.slice(0, 2).join(' ')}</Label>
            <Label position={[0, -0.18, 0.02]} size={0.078} color={INK}>{`${w.slice(2, 4).join(' ')} …`}</Label>
          </group>
        );
      })}
      <Label position={[0, 2.25, 0]} size={0.14} color={INK}>{`${N_DOC} short documents, written by nobody in particular`}</Label>
      {t > 2.4 && <Label position={[0, -2.2, 0]} size={0.13} color={SLATE}>no topics, no labels: only the words in each document</Label>}
    </group>
  );

  /* ---- phase 1: preprocessing one document ---- */
  const prep = phase === 1 && (() => {
    const greyIn = ease(seg(t, 1.8, 2.6)), drop = ease(seg(t, 3.0, 4.2)), packIn = ease(seg(t, 4.2, 5.4));
    return (
      <group>
        <Label position={[0, 2.35, 0]} size={0.13} color={INK}>{`document ${FOCUS_DOC + 1}, lower-cased and split on spaces`}</Label>
        {FD.raw.map((w, i) => {
          const stop = !FD.keep[i], s = ease(seg(t, 0.2 + i * 0.04, 0.6 + i * 0.04));
          const a = rawSlot(i), b: Vec3 = stop ? [a[0], a[1] - 0.9, 0] : keptSlot(keptIdx[i]);
          const p = stop ? mix(a, b, drop) : mix(a, b, packIn);
          const sc = stop ? s * (1 - drop) : s;
          const col = stop ? mixHex('#e0f2fe', '#e2e8f0', greyIn) : '#dbeafe';
          return (
            <group key={i} position={p} scale={[Math.max(0.001, sc), Math.max(0.001, sc), 1]}>
              <mesh position={[0, 0, -0.01]}><planeGeometry args={[0.62, 0.3]} /><meshBasicMaterial color={col} /></mesh>
              <Label position={[0, 0, 0.02]} size={0.1} color={stop && greyIn > 0.5 ? '#94a3b8' : INK}>{w}</Label>
            </group>
          );
        })}
        {t > 1.8 && t < 4.2 && <Label position={[0, 0.8, 0]} size={0.12} color={SLATE}>stop words (the, a, and, of …) carry no topic: remove them</Label>}
        {t > 5.2 && <Label position={[0, -0.9, 0]} size={0.12} color="#15803d">{`${nRaw} tokens → ${nKeep} content tokens`}</Label>}
        <Readout p={[-4.8, -1.35, 0]} lines={[
          [`all ${N_DOC} documents: ${RAW_TOK} tokens, ${STOP_TOK} stop words dropped, ${N_TOK} kept`, INK],
          [`${V} different content words remain: the vocabulary`, '#b45309'],
        ]} />
        {t > 5.8 && DOCS.map((d, i) => <Rect key={d.id} p={[-4.5 + i * 0.37, -2.15]} w={0.3} h={0.16} color={mixHex('#bfdbfe', '#2563eb', d.w.length / 20)} />)}
      </group>
    );
  })();

  /* ---- grid phases 2 and 3, also faded in phase 4 ---- */
  const sortU = phase === 2 ? ease(seg(t, 3.6, 5.4)) : phase >= 3 ? 1 : 0;
  const toTf = phase === 3 ? ease(seg(t, 0.3, 1.6)) : phase > 3 ? 1 : 0;
  const gridScale = phase === 4 ? 1 - ease(seg(t, 0.2, 1.1)) : 1;
  const rowsIn = phase === 2 ? seg(t, 0.3, 3.0) * N_DOC : N_DOC;
  const cix = phase === 3 ? Math.max(0, Math.min(2, Math.floor((t - 2.0) / 3.0))) : 0, cT = t - 2.0 - cix * 3.0;
  const grid = (phase === 2 || phase === 3 || (phase === 4 && gridScale > 0.02)) && (
    <group position={[GX0 + (V * CW) / 2, GTOP - (N_DOC * RH) / 2, 0]} scale={[gridScale, gridScale, 1]}>
      <group position={[-(GX0 + (V * CW) / 2), -(GTOP - (N_DOC * RH) / 2), 0]}>
        <mesh position={[GX0 + (V * CW) / 2, GTOP - (N_DOC * RH) / 2, -0.03]}><planeGeometry args={[V * CW, N_DOC * RH]} /><meshBasicMaterial color="#f8fafc" /></mesh>
        {NZ.map(({ d, w }) => {
          if (d >= rowsIn) return null;
          const c = COUNTS[d][w], col = mixHex(countRamp(c), tfRamp(TFIDF[d][w]), toTf);
          return <mesh key={`${d}_${w}`} position={cellP(d, w, sortU)}><planeGeometry args={[CW * 0.92, RH * 0.9]} /><meshBasicMaterial color={col} /></mesh>;
        })}
        {VOCAB.map((w, i) => <Label key={w} position={[colX(lerp(i, COL_S[i], sortU)), GTOP + 0.16 + (Math.round(lerp(i, COL_S[i], sortU)) % 4) * 0.22, 0]} size={0.075} color={SLATE}>{w}</Label>)}
        {sortU > 0.5 && DOCS.map((d) => <Rect key={d.id} p={[GX0 - 0.12, rowY(ROW_S[d.id]) - RH * 0.45]} w={0.07} h={RH * 0.9} color={domCol(d.id)} />)}
        {sortU > 0.5 && GROUPS.map((g) => (
          <group key={g.name}>
            <Rect p={[GX0 + g.from * CW + 0.02, GTOP - N_DOC * RH - 0.1]} w={(g.to - g.from) * CW - 0.04} h={0.05} color={g.color} />
            <Label position={[GX0 + ((g.from + g.to) / 2) * CW, GTOP - N_DOC * RH - 0.27, 0]} size={0.085} color={SLATE}>{g.name}</Label>
          </group>
        ))}
        {phase === 2 && <Box2 x={GX0} y={rowY(lerp(FOCUS_DOC, ROW_S[FOCUS_DOC], sortU)) - RH / 2} w={V * CW} h={RH} color={AMB} width={2.4} />}
        {phase === 3 && toTf > 0.2 && <>
          {VOCAB.map((_, w) => <Rect key={w} p={[colX(COL_S[w]) - CW * 0.4, -2.33]} w={CW * 0.8} h={Math.max(0.01, (IDF[w] / MAX_IDF) * 0.5 * toTf)} color={mixHex('#fed7aa', '#c2410c', IDF[w] / MAX_IDF)} />)}
          <Label position={[GX0 - 0.15, -2.1, 0]} size={0.1} color="#b45309" anchorX="right">idf of each word</Label>
        </>}
        {phase === 3 && t > 2.0 && (() => { const c = CELLS[cix], p = cellP(c.d, c.w, 1); return <Box2 x={p[0] - CW / 2 - 0.03} y={p[1] - RH / 2 - 0.03} w={CW + 0.06} h={RH + 0.06} color={INK} width={2.8} />; })()}
      </group>
    </group>
  );

  const gridReadout = phase === 2 && (
    <Readout lines={[
      [`rows: ${N_DOC} documents`, INK], [`columns: ${V} words`, INK], [`cell = how many times the word appears`, SLATE],
      [`only ${NNZ} of ${N_DOC * V} cells are not zero`, '#b45309'], [`(${pc(1 - NNZ / (N_DOC * V))} are empty: the matrix is sparse)`, SLATE],
      ...(sortU > 0.3 ? [[`rows and columns now sorted by theme:`, INK], ['blocks appear, and the generic words spread over all', '#15803d']] as [string, string][] : [['the amber row is the document we just cleaned', AMB]] as [string, string][]),
    ]} />
  );
  const tfReadout = phase === 3 && (() => {
    const c = CELLS[cix], on = t > 2.0;
    return (
      <Readout lines={[
        [toTf < 0.5 ? 'raw counts' : 'weights: tf × idf', INK],
        ['tf = count ÷ words in the document', SLATE],
        ['idf = ln(documents ÷ documents with the word)', SLATE],
        ...(on ? [
          [`"${c.word}" in doc ${c.d + 1}: ${c.count} of ${c.len} words`, INK],
          [cT > 0.6 ? `tf = ${c.count}/${c.len} = ${f3(c.tf)}` : '', '#1d4ed8'],
          [cT > 1.2 ? `${c.df} of ${N_DOC} docs have it: idf = ln(${N_DOC}/${c.df}) = ${f3(c.idf)}` : '', '#b45309'],
          [cT > 1.9 ? `tf × idf = ${f3(c.val)}` : '', '#15803d'],
        ] as [string, string][] : []),
      ]} />
    );
  })();

  /* ---- phase 4: LSA ---- */
  const LB: Box = { x0: 0.9, y0: -1.9, w: 3.9, h: 3.9, xr: [-1.1, 1.1], yr: [-1.1, 1.1] };
  const lsa = phase === 4 && (() => {
    const dIn = ease(seg(t, 1.0, 2.0)), wIn = ease(seg(t, 2.4, 3.2)), col = ease(seg(t, 4.6, 5.6));
    return (
      <group>
        <Frame b={LB} title="documents (dots) and words in the topic plane" />
        {[LB.x0 + LB.w / 2].map((x) => <Line key="ax" points={[[x, LB.y0, 0.01], [x, LB.y0 + LB.h, 0.01]]} color="#e2e8f0" lineWidth={1} />)}
        <Line points={[[LB.x0, LB.y0 + LB.h / 2, 0.01], [LB.x0 + LB.w, LB.y0 + LB.h / 2, 0.01]]} color="#e2e8f0" lineWidth={1} />
        {wIn > 0.1 && LSA_WORD.map((p, w) => (Math.hypot(p[0], p[1]) > 0.3 ? <Label key={w} position={at(LB, p[0], p[1], 0.05)} size={0.085} color="#475569">{VOCAB[w]}</Label> : null))}
        {LSA_DOC.map((p, d) => <Dot key={d} p={at(LB, p[0], p[1], 0.08)} color={mixHex(GREY, domCol(d), col)} r={0.075} s={dIn} />)}
        <Label position={[LB.x0 + LB.w / 2, LB.y0 - 0.22, 0]} size={0.1} color={SLATE}>direction 1 (largest)</Label>
        <Label position={[LB.x0 - 0.05, LB.y0 + LB.h + 0.02, 0]} size={0.1} color={SLATE} anchorX="right">dir. 2</Label>
        {SIGMA.map((s, i) => <Bar3 key={i} x={-4.4 + i * 0.5} y0={-1.9} h={(s / SIGMA[0]) * 1.4 * ease(seg(t, 0.4, 1.4))} w={0.34} color={i < 2 ? '#7c3aed' : '#cbd5e1'} top={t > 1.4 ? f2(s) : undefined} bottom={String(i + 1)} />)}
        <Label position={[-3.0, -2.35, 0]} size={0.1} color={SLATE}>singular values: how much each direction holds</Label>
        <Readout lines={[
          [`X ≈ U Σ Vᵗ, keep the 2 biggest of ${V} directions`, INK],
          [`they keep ${pc(LSA_VAR2)} of the matrix's energy`, '#7c3aed'],
          ...(col > 0.5 ? [[`colour = hidden theme (used only to score)`, SLATE], [`nearest-centre accuracy in 2-D: ${pc(LSA_ACC)}`, '#15803d']] as [string, string][] : []),
          ...(wIn > 0.5 ? [[`${LSA_NEG_DOCS} of ${N_DOC} documents sit below zero on direction 2`, '#b45309'], ['words and documents share the same plane', SLATE]] as [string, string][] : []),
        ]} p={[-4.8, 1.85, 0]} />
      </group>
    );
  })();

  /* ---- phases 5-7: tokens with topics ---- */
  const tokPhase = phase === 5 || phase === 6;
  let tokColor = (_: number): string => GREY;
  let tokScale = (_: number) => 1;
  let ringed = -1;
  if (phase === 5) {
    const dIn = ease(seg(t, 0.2, 1.0)), toInit = ease(seg(t, 1.2, 1.9));
    const lastT = 4.0 + 7 * 0.8 + 0.4 + 1.0 + 0.9, fin = ease(seg(t, lastT, lastT + 0.5));
    tokColor = (i) => (i === FOCUS_TOK
      ? (t < 3.7 ? mixHex(GREY, TCOL[Z_INIT[i]], toInit) : mixHex(GREY, TCOL[DETAIL[0].z], fin))
      : mixHex(GREY, TCOL[Z_INIT[i]], toInit));
    tokScale = (i) => dIn * (i === FOCUS_TOK && t > 3.0 ? 1.8 : 1);
    ringed = t > 3.0 ? FOCUS_TOK : -1;
  } else if (phase === 6) {
    const cursor = seg(t, 0.8, 0.8 + T_SWEEP1) * RUN.Z[0].length;
    let s = 0, frac = 0;
    if (t >= 0.8 + T_SWEEP1) {
      const u = t - (0.8 + T_SWEEP1);
      if (u < (NSHOW - 1) * T_SW) { s = 1 + Math.floor(u / T_SW) + 1; frac = ease(seg(u % T_SW, 0.1, 0.8)); s = Math.min(s, NSHOW); } else s = Math.round(lerp(NSHOW, SWEEPS, ease(seg(t, SW_START, SW_START + T_FF))));
    } else s = 0;
    const shown = (() => {
      if (t < 0.8) return { a: 0, b: 0, u: 0 };
      if (t < 0.8 + T_SWEEP1) return { a: 0, b: 1, u: -1 };
      if (t < SW_START) { const k = Math.min(NSHOW - 1, Math.floor((t - 0.8 - T_SWEEP1) / T_SW)); const uu = ease(seg((t - 0.8 - T_SWEEP1) - k * T_SW, 0.1, 0.8)); return { a: k + 1, b: k + 2, u: uu }; }
      return { a: s, b: s, u: 1 };
    })();
    void frac;
    tokColor = (i) => {
      if (shown.u === -1) return TCOL[i < cursor ? RUN.Z[1][i] : RUN.Z[0][i]];
      return mixHex(TCOL[RUN.Z[shown.a][i]], TCOL[RUN.Z[shown.b][i]], shown.u);
    };
    tokScale = (i) => (shown.u === -1 && Math.abs(i - cursor) < 1.2 ? 1.9 : 1);
  }
  const tokens = tokPhase && (
    <group>
      {Z_INIT.map((_, i) => <Dot key={i} p={tokP(i)} color={tokColor(i)} r={0.048} s={tokScale(i)} />)}
      {ringed >= 0 && <><Ring p={tokP(ringed)} color={INK} r={0.11} /><Box2 x={-4.95} y={GTOP - (TOK_DOC[ringed] + 1) * RH} w={3.2} h={RH} color={AMB} width={1.6} /></>}
      <Label position={[-3.3, 1.95, 0]} size={0.1} color={SLATE}>{`one row per document, one dot per token`}</Label>
    </group>
  );

  /* ---- phase 5 right panel: the worked token ---- */
  const dt = DETAIL[0];
  const work = phase === 5 && t > 2.2 && (() => {
    const colsX = [3.0, 4.0, 5.0];
    const rows: { name: string; f: (k: number) => string; color: string }[] = [
      { name: 'tokens of this doc in the topic', f: (k) => String(dt.ndkEx[k]), color: INK },
      { name: 'this word in the topic', f: (k) => String(dt.nkwEx[k]), color: INK },
      { name: 'all tokens in the topic', f: (k) => String(dt.nkEx[k]), color: INK },
      { name: `doc factor: count + ${ALPHA}`, f: (k) => f2(dt.ndkEx[k] + ALPHA), color: '#1d4ed8' },
      { name: `word factor: (count+${BETA}) / (total+${V}×${BETA})`, f: (k) => f3((dt.nkwEx[k] + BETA) / (dt.nkEx[k] + V * BETA)), color: '#b45309' },
      { name: 'product', f: (k) => f3(dt.w[k]), color: VIO },
      { name: 'probability', f: (k) => pc(dt.p[k]), color: '#15803d' },
    ];
    const BX = -1.45, BW = 5.7, bIn = ease(seg(t, 10.0, 10.9)), dice = ease(seg(t, 11.2, 12.0));
    let acc = 0;
    return (
      <group>
        <Label position={[BX, 2.2, 0]} size={0.115} color={INK} anchorX="left">{`token: "${VOCAB[FOCUS_WORD]}" in document ${FOCUS_TOK_DOC_N}`}</Label>
        {t > 3.6 && <Label position={[BX, 1.93, 0]} size={0.1} color={SLATE} anchorX="left">remove it from the counts, then score</Label>}
        {rows.map((r, i) => t > 4.0 + i * 0.8 && (
          <group key={r.name} position={[0, 1.58 - i * 0.3, 0]}>
            <Label position={[BX, 0, 0]} size={0.092} color={SLATE} anchorX="left">{r.name}</Label>
            {colsX.map((x, k) => <Label key={k} position={[x, 0, 0]} size={0.12} color={i === 6 ? TCOL[k] : r.color}>{r.f(k)}</Label>)}
          </group>
        ))}
        {t > 4.0 && colsX.map((x, k) => <Dot key={k} p={[x, 1.88, 0]} color={TCOL[k]} r={0.07} />)}
        {t > 10.0 && (
          <group>
            {dt.p.map((p, k) => { const x0 = BX + acc * BW; acc += p; return <Rect key={k} p={[x0, -1.05]} w={Math.max(0.01, p * BW * bIn)} h={0.3} color={TCOL[k]} />; })}
            {dice > 0 && <>
              <Line points={[[BX + dt.u * BW, -1.22, 0.1], [BX + dt.u * BW, -0.72, 0.1]]} color={INK} lineWidth={3} />
              <Label position={[BX + dt.u * BW, -0.55, 0.1]} size={0.1} color={INK}>{`random draw u = ${f2(dt.u)}`}</Label>
            </>}
            {dice > 0.9 && <Label position={[BX, -1.6, 0]} size={0.115} color={TCOL[dt.z]} anchorX="left">{`lands in the ${TNAME[dt.z]} slice: new topic ${TNAME[dt.z]} (was ${TNAME[dt.old]})`}</Label>}
          </group>
        )}
      </group>
    );
  })();
  const initBars = phase === 5 && t > 2.3 && (
    <group>
      {INIT_SIZE.map((n, k) => <Bar3 key={k} x={-4.2 + k * 0.9} y0={-2.2} h={(n / (N_TOK / 2)) * 0.7 * ease(seg(t, 2.3, 3.0))} w={0.5} color={TCOL[k]} top={t > 3.0 ? String(n) : undefined} bottom={TNAME[k]} />)}
      <Label position={[-2.0, -1.75, 0]} size={0.1} color={SLATE} anchorX="left">tokens per topic after a random start</Label>
    </group>
  );

  /* ---- phase 6 right panel ---- */
  const sweeps = phase === 6 && (() => {
    let s = 0;
    if (t >= 0.8 + T_SWEEP1) { const u = t - (0.8 + T_SWEEP1); s = u < (NSHOW - 1) * T_SW ? 1 + Math.floor(u / T_SW) + (ease(seg(u % T_SW, 0.1, 0.8)) > 0.5 ? 1 : 0) : Math.round(lerp(NSHOW, SWEEPS, ease(seg(t, SW_START, SW_START + T_FF)))); s = Math.min(s, SWEEPS); }
    else if (t >= 0.8) s = seg(t, 0.8, 0.8 + T_SWEEP1) > 0.98 ? 1 : 0;
    const ls = LL.slice(0, s + 1), ps = PERP.slice(0, s + 1);
    const agree = Z_INIT.length ? (RUN.Z[s] as number[]).filter((k, i) => k === TOK_TRUE[i]).length / N_TOK : 0;
    return (
      <group>
        <Frame b={LLB} title="log-likelihood of the whole corpus" xl="sweep">
          {[LLLO, (LLLO + LLHI) / 2, LLHI].map((v) => <Label key={v} position={[LLB.x0 - 0.08, at(LLB, 0, v)[1], 0]} size={0.085} color={SLATE} anchorX="right">{String(Math.round(v))}</Label>)}
        </Frame>
        {ls.length > 1 && <Line points={ls.map((v, i) => at(LLB, i, v, 0.04) as Vec3)} color={VIO} lineWidth={2.4} />}
        <Dot p={at(LLB, s, LL[s], 0.07)} color={AMB} r={0.07} />
        <Frame b={PB} title="perplexity of the training words (lower is better)" xl="sweep">
          {[PLO, PHI].map((v) => <Label key={v} position={[PB.x0 - 0.08, at(PB, 0, v)[1], 0]} size={0.085} color={SLATE} anchorX="right">{String(v)}</Label>)}
        </Frame>
        {ps.length > 1 && <Line points={ps.map((v, i) => at(PB, i, v, 0.04) as Vec3)} color="#0891b2" lineWidth={2.4} />}
        <Dot p={at(PB, s, PERP[s], 0.07)} color={AMB} r={0.07} />
        <Readout p={[-4.8, -1.6, 0]} lines={[
          [t < 0.8 ? 'start: random topics' : t < 0.8 + T_SWEEP1 ? 'sweep 1: every token re-sampled, one at a time' : s >= SWEEPS ? `sweep ${s} of ${SWEEPS}: settled` : `sweep ${s} of ${SWEEPS}`, INK],
          [s > 0 ? `${nChanged(s)} of ${N_TOK} tokens changed topic in this sweep` : '', '#b45309'],
          [s > 0 ? `log-likelihood ${LL[s].toFixed(0)} · perplexity ${PERP[s].toFixed(1)}` : '', VIO],
          [s > 0 ? `${pc(agree)} of tokens sit in their hidden theme's topic` : '', '#15803d'],
        ]} />
        {s >= STABLE && <Label position={[LLB.x0 + LLB.w / 2, LLB.y0 + 0.3, 0.1]} size={0.1} color="#15803d">{`flat from about sweep ${STABLE}`}</Label>}
      </group>
    );
  })();

  /* ---- phase 7: final topics and mixes ---- */
  const final = phase === 7 && (() => {
    const g = ease(seg(t, 0.2, 1.6)), mixG = ease(seg(t, 1.2, 2.6));
    const maxP = Math.max(...TOPIC_TOP.flat().map((x) => x.p));
    return (
      <group>
        {TOPIC_TOP.map((top, k) => (
          <group key={k} position={[0, 2.0 - k * 1.45, 0]}>
            <Label position={[-4.9, 0, 0]} size={0.115} color={TCOL[k]} anchorX="left">{`topic ${TNAME[k]} = ${THEMES[k]} (${TOPIC_SIZE[k]} tokens)`}</Label>
            {top.map((x, r) => (
              <group key={x.w} position={[0, -0.25 - r * 0.21, 0]}>
                <Label position={[-3.1, 0, 0]} size={0.1} color={INK} anchorX="right">{VOCAB[x.w]}</Label>
                <Rect p={[-3.0, -0.07]} w={Math.max(0.01, (x.p / maxP) * 1.9 * g)} h={0.14} color={TCOL[k]} />
                {g > 0.8 && <Label position={[-3.0 + (x.p / maxP) * 1.9 + 0.1, 0, 0]} size={0.09} color={SLATE} anchorX="left">{pc(x.p)}</Label>}
              </group>
            ))}
          </group>
        ))}
        <Label position={[3.0, 2.3, 0]} size={0.11} color={INK}>topic mix of each document</Label>
        {DOC_ORDER.map((d, r) => {
          let acc = 0;
          return (
            <group key={d}>
              <Rect p={[0.55, rowY(r) - 0.05]} w={0.1} h={0.1} color={domCol(d)} />
              {THETA[d].map((p, k) => { const x0 = 0.75 + acc * 3.9 * mixG; acc += p; return <Rect key={k} p={[x0, rowY(r) - 0.055]} w={Math.max(0.005, p * 3.9 * mixG)} h={0.11} color={TCOL[k]} />; })}
            </group>
          );
        })}
        <Label position={[0.6, -1.5, 0]} size={0.085} color={SLATE} anchorX="left">small square: the hidden theme that wrote most of the document</Label>
        <Readout p={[0.6, -1.85, 0]} lines={[
          [`top topic = hidden theme in ${DOC_MATCH} of ${N_DOC} documents`, '#15803d'],
          [`${pc(TOK_MATCH)} of tokens sit in the topic of their hidden theme`, INK],
          [`mixes are off by ${f3(THETA_GAP)} per topic on average`, '#b45309'],
        ]} size={0.105} />
      </group>
    );
  })();

  return (
    <group>
      {cards}
      {prep}
      {grid}
      {gridReadout}
      {tfReadout}
      {lsa}
      {tokens}
      {work}
      {initBars}
      {sweeps}
      {final}
    </group>
  );
}
const FOCUS_TOK_DOC_N = TOK_DOC[FOCUS_TOK] + 1;

export function TopicStoryMovie({ phase }: { phase: number }) {
  return <Movie3D key={phase} duration={DUR[phase]} once camera={[0, 0, 10.6]} caption={() => CAPS[phase]}><Story phase={phase} /></Movie3D>;
}

/* ---------- NMF: non-negative parts ---------- */
function NmfScene({ c }: { c: number }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.2));
  const top = NMF_TOP[c], mxv = top[0].v, maxW = Math.max(...NMF.W.map((r) => r[c]));
  return (
    <group>
      <Label position={[-2.4, 2.15, 0]} size={0.12} color={TCOL[c]}>{`part ${c + 1}: its heaviest words`}</Label>
      {top.map((x, r) => (
        <group key={x.w} position={[0, 1.6 - r * 0.3, 0]}>
          <Label position={[-3.2, 0, 0]} size={0.11} color={INK} anchorX="right">{VOCAB[x.w]}</Label>
          <Rect p={[-3.1, -0.09]} w={Math.max(0.01, (x.v / mxv) * 2.2 * g)} h={0.18} color={TCOL[c]} />
          {g > 0.8 && <Label position={[-3.1 + (x.v / mxv) * 2.2 + 0.1, 0, 0]} size={0.09} color={SLATE} anchorX="left">{f2(x.v)}</Label>}
        </group>
      ))}
      <Label position={[2.5, 2.15, 0]} size={0.12} color={INK}>how much of this part each document uses</Label>
      {DOC_ORDER.map((d, i) => <Rect key={d} p={[0.4 + i * 0.185, -0.4]} w={0.15} h={Math.max(0.01, (NMF.W[d][c] / maxW) * 2.0 * g)} color={domCol(d)} />)}
      <Label position={[2.5, -0.65, 0]} size={0.09} color={SLATE}>documents, grouped by hidden theme (colour)</Label>
      <Readout p={[-4.8, -1.0, 0]} lines={[
        ['every number is zero or more: parts only add', INK],
        [`error of the 3-part rebuild: ${pc(NMF.err)}`, '#b45309'],
        [`the heaviest part of a document is its theme for ${pc(NMF.match)} of documents`, '#15803d'],
      ]} size={0.11} />
    </group>
  );
}
export function NmfMovie() {
  const [c, setC] = useState(0);
  return (
    <Movie3D key={c} duration={1.8} once onEnd={nextOnEnd(c, startFirst<typeof c>([0, 1, 2], 0), setC)} camera={[0, 0, 10.6]} caption={() => `Part ${c + 1}: ${THEMES[c]} words and the documents that use them`}
      controls={<Pills label="Part" opts={[0, 1, 2] as number[]} value={c} set={setC} name={(v) => `part ${v + 1}`} />}>
      <NmfScene c={c} />
    </Movie3D>
  );
}

/* ---------- the LDA generative story ---------- */
const GEN_N = 14;
function GenScene({ di }: { di: number }) {
  const t = useSceneTime(), d = DOCS[GEN_DOCS[di]], g = ease(seg(t, 0.2, 1.1));
  let acc = 0;
  const shownN = Math.max(0, Math.min(GEN_N, Math.floor((t - 1.5) / 0.5) + 1));
  const active = shownN > 0 ? d.z[shownN - 1] : -1;
  return (
    <group>
      <Label position={[-4.8, 2.3, 0]} size={0.115} color={INK} anchorX="left">{`1. document ${GEN_DOCS[di] + 1} draws its topic mix from a Dirichlet`}</Label>
      {d.theta.map((p, k) => { const x0 = -4.8 + acc * 5.2; acc += p; return (
        <group key={k}>
          <Rect p={[x0, 1.7]} w={Math.max(0.01, p * 5.2 * g)} h={0.38} color={TCOL[k]} />
          {g > 0.9 && p > 0.1 && <Label position={[x0 + (p * 5.2) / 2, 1.89, 0.05]} size={0.1} color="#ffffff">{`${THEMES[k]} ${pc(p)}`}</Label>}
        </group>
      ); })}
      <Label position={[-4.8, 1.35, 0]} size={0.115} color={INK} anchorX="left">2. for every word position: pick a topic from the mix, then a word from that topic</Label>
      {d.w.slice(0, GEN_N).map((w, i) => {
        const on = i < shownN, p: Vec3 = [-4.3 + (i % 7) * 1.35, 0.7 - Math.floor(i / 7) * 0.85, 0];
        return on ? (
          <group key={i} position={p}>
            <Dot p={[0, 0.25, 0]} color={TCOL[d.z[i]]} r={0.12} />
            <Mesh2 color={mixHex('#ffffff', TCOL[d.z[i]], 0.18)} />
            <Label position={[0, -0.02, 0.02]} size={0.11} color={INK}>{VOCAB[w]}</Label>
          </group>
        ) : null;
      })}
      <Label position={[-4.8, -1.1, 0]} size={0.1} color={SLATE} anchorX="left">each topic is a distribution over words (the hidden truth behind these documents):</Label>
      {[0, 1, 2].map((k) => {
        const top = PHI_TRUE[k].map((p, w) => ({ p, w })).sort((a, b) => b.p - a.p).slice(0, 4);
        return (
          <group key={k} position={[-4.8 + k * 3.3, -1.4, 0]}>
            <Label position={[0, 0, 0]} size={0.105} color={TCOL[k]} anchorX="left">{`${THEMES[k]}${active === k ? '  (just used)' : ''}`}</Label>
            {top.map((x, r) => <Label key={x.w} position={[0, -0.26 - r * 0.22, 0]} size={0.092} color={active === k ? INK : SLATE} anchorX="left">{`${VOCAB[x.w]} ${pc(x.p)}`}</Label>)}
          </group>
        );
      })}
    </group>
  );
}
const Mesh2 = ({ color }: { color: string }) => <mesh position={[0, -0.02, -0.01]}><planeGeometry args={[1.1, 0.26]} /><meshBasicMaterial color={color} /></mesh>;
export function GenMovie() {
  const [di, setDi] = useState(0);
  return (
    <Movie3D key={di} duration={1.5 + GEN_N * 0.5 + 1} once onEnd={nextOnEnd(di, startFirst<typeof di>([0, 1, 2], 0), setDi)} camera={[0, 0, 10.6]} caption={() => 'LDA writes a document: a mix, then a topic and a word for every position'}
      controls={<Pills label="Document" opts={[0, 1, 2] as number[]} value={di} set={setDi} name={(v) => `document ${GEN_DOCS[v] + 1}`} />}>
      <GenScene di={di} />
    </Movie3D>
  );
}

/* ---------- alpha and beta ---------- */
function AbScene({ a, b }: { a: number; b: number }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.4)), r = abOf(a, b);
  const top = r.phi[0].map((p, w) => ({ p, w })).sort((x, y) => y.p - x.p).slice(0, 8), mxv = top[0].p;
  return (
    <group>
      <Label position={[-3.1, 2.15, 0]} size={0.12} color={INK}>{`topic mix of each document, α = ${a}`}</Label>
      {DOC_ORDER.map((d, i) => {
        let acc = 0;
        return <group key={d}>{r.theta[d].map((p, k) => { const x0 = -4.7 + acc * 3.2 * g; acc += p; return <Rect key={k} p={[x0, 1.85 - i * 0.13]} w={Math.max(0.005, p * 3.2 * g)} h={0.11} color={TCOL[k]} />; })}</group>;
      })}
      <Label position={[1.2, 2.15, 0]} size={0.12} color={INK} anchorX="left">{`the cooking topic's words, β = ${b}`}</Label>
      {top.map((x, i) => (
        <group key={x.w} position={[0, 1.7 - i * 0.28, 0]}>
          <Label position={[1.9, 0, 0]} size={0.1} color={INK} anchorX="right">{VOCAB[x.w]}</Label>
          <Rect p={[2.0, -0.08]} w={Math.max(0.01, (x.p / mxv) * 2.4 * g)} h={0.16} color={TCOL[0]} />
        </group>
      ))}
      <Readout p={[-4.8, -1.55, 0]} lines={[
        [`the biggest topic takes ${pc(r.maxTheta)} of a document on average`, '#1d4ed8'],
        [`a topic spreads its weight over about ${r.effWords.toFixed(0)} of the ${V} words`, '#b45309'],
        [`top topic right for ${r.docMatch} of ${N_DOC} documents; ${pc(r.tokMatch)} of tokens`, '#15803d'],
      ]} size={0.115} />
    </group>
  );
}
export function AlphaBetaMovie() {
  const [a, setA] = useState<number>(ALPHAS[1]), [b, setB] = useState<number>(BETAS[1]);
  return (
    <Movie3D key={`${a}_${b}`} duration={1.8} once camera={[0, 0, 10.6]} caption={() => 'Small α: few topics per document · small β: few words per topic'}
      controls={<><Pills label="Alpha" opts={ALPHAS} value={a} set={setA} name={(v) => `α = ${v}`} /><Pills label="Beta" opts={BETAS} value={b} set={setB} name={(v) => `β = ${v}`} /></>}>
      <AbScene a={a} b={b} />
    </Movie3D>
  );
}

/* ---------- choosing K ---------- */
const PLO2 = Math.floor(Math.min(...K_RES.map((x) => Math.min(...x.perpAll))) * 10) / 10, PHI2 = Math.ceil(Math.max(...K_RES.map((x) => Math.max(...x.perpAll))) * 10) / 10;
const CLO = Math.floor(Math.min(...K_RES.map((x) => x.coh)) * 20) / 20 - 0.02, CHI = Math.ceil(Math.max(...K_RES.map((x) => x.coh)) * 20) / 20 + 0.02;
const PBX: Box = { x0: 0.3, y0: 0.35, w: 4.4, h: 1.5, xr: [1.5, 6.5], yr: [PLO2, PHI2] };
const CBX: Box = { x0: 0.3, y0: -1.8, w: 4.4, h: 1.5, xr: [1.5, 6.5], yr: [CLO, CHI] };
function KScene({ k }: { k: number }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.1)), cur = kOf(k);
  return (
    <group>
      <Label position={[-4.8, 2.15, 0]} size={0.115} color={INK} anchorX="left">{`${k} topics: the top words of each`}</Label>
      {cur.top.map((ws, i) => <Label key={i} position={[-4.8, 1.75 - i * 0.32, 0]} size={0.11} color={TCOL[i]} anchorX="left">{`topic ${i + 1}: ${ws.join(' ')}`}</Label>)}
      <Frame b={PBX} title="held-out perplexity (lower is better)" xl="K">
        {KS.map((v) => <Label key={v} position={[at(PBX, v, PLO2)[0], PBX.y0 - 0.1, 0]} size={0.085} color={SLATE}>{String(v)}</Label>)}
      </Frame>
      {K_RES.flatMap((x) => x.perpAll.map((v, i) => <Dot key={`${x.k}_${i}`} p={at(PBX, x.k, v, 0.04)} color="#cbd5e1" r={0.035} />))}
      <Line points={K_RES.map((x) => at(PBX, x.k, x.perp, 0.05) as Vec3)} color="#0891b2" lineWidth={2.2 * g + 0.01} />
      {K_RES.map((x) => <Dot key={x.k} p={at(PBX, x.k, x.perp, 0.07)} color={x.k === k ? AMB : '#0891b2'} r={x.k === k ? 0.1 : 0.06} />)}
      <Frame b={CBX} title="topic coherence (higher is better)" xl="K">
        {KS.map((v) => <Label key={v} position={[at(CBX, v, CLO)[0], CBX.y0 - 0.1, 0]} size={0.085} color={SLATE}>{String(v)}</Label>)}
      </Frame>
      <Line points={K_RES.map((x) => at(CBX, x.k, x.coh, 0.05) as Vec3)} color={VIO} lineWidth={2.2 * g + 0.01} />
      {K_RES.map((x) => <Dot key={x.k} p={at(CBX, x.k, x.coh, 0.07)} color={x.k === k ? AMB : VIO} r={x.k === k ? 0.1 : 0.06} />)}
      <Readout p={[-4.8, -0.55, 0]} lines={[
        [`K = ${k}: perplexity ${cur.perp.toFixed(2)} · coherence ${f3(cur.coh)}`, INK],
        [`best perplexity at K = ${K_BEST_PERP}, best coherence at K = ${K_BEST_COH}`, '#b45309'],
        [`mean of 5 seeds; grey dots are the single runs`, SLATE],
      ]} size={0.105} />
    </group>
  );
}
export function ChooseKMovie() {
  const [k, setK] = useState<number>(K);
  return (
    <Movie3D key={k} duration={1.6} once onEnd={nextOnEnd(k, startFirst<typeof k>(KS, K), setK)} camera={[0, 0, 10.6]} caption={() => `K = ${k}`}
      controls={<Pills label="Topics" opts={KS as readonly number[]} value={k} set={setK} name={(v) => `K = ${v}`} />}>
      <KScene k={k} />
    </Movie3D>
  );
}

/* ---------- embedding + clustering ---------- */
const MB: Box = { x0: -4.7, y0: -1.7, w: 3.8, h: 3.8, xr: [-1.1, 1.1], yr: [-1.1, 1.1] };
function ModernScene({ m }: { m: 'cluster' | 'lda' }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.1));
  const mixedIds = new Set(MIXED.map((d) => d.id));
  return (
    <group>
      <Frame b={MB} title="documents as vectors (LSA stands in for an embedding)" />
      {LSA_DOC.map((p, d) => <Dot key={d} p={at(MB, p[0], p[1], 0.08)} color={m === 'cluster' ? TCOL[CLUSTER[d]] : TCOL[THETA[d].indexOf(Math.max(...THETA[d]))]} r={0.085} s={g} />)}
      {LSA_DOC.map((p, d) => (mixedIds.has(d) ? <Ring key={d} p={at(MB, p[0], p[1], 0.08)} color={INK} r={0.15} /> : null))}
      {m === 'cluster' && CTFIDF_TOP.map((ws, k) => <Label key={k} position={[1.0, 1.9 - k * 0.5, 0]} size={0.11} color={TCOL[k]} anchorX="left">{`cluster ${k + 1} (${CLUSTER_SIZE[k]} docs): ${ws.join(' ')}`}</Label>)}
      {m === 'lda' && MIXED.slice(0, 6).map((d, i) => {
        let acc = 0;
        return (
          <group key={d.id}>
            <Label position={[1.0, 1.95 - i * 0.3, 0]} size={0.09} color={SLATE} anchorX="left">{`doc ${d.id + 1}`}</Label>
            {THETA[d.id].map((p, k) => { const x0 = 1.75 + acc * 2.9; acc += p; return <Rect key={k} p={[x0, 1.87 - i * 0.3]} w={p * 2.9} h={0.17} color={TCOL[k]} />; })}
          </group>
        );
      })}
      <Readout p={[1.0, -0.2, 0]} lines={m === 'cluster' ? [
        [`k-means on the vectors: ${CLUSTER_MATCH} of ${N_DOC} documents in their theme's cluster`, '#15803d'],
        ['each cluster is described by its class-based TF-IDF words', INK],
        [`ringed: ${MIXED.length} documents that mix themes, each forced into one cluster`, '#b45309'],
      ] : [
        ['LDA keeps the mix: ringed documents share topics', '#15803d'],
        ['one bar per mixed document', INK],
        [`dot colour = its biggest topic`, SLATE],
      ]} size={0.105} />
    </group>
  );
}
export function ModernMovie() {
  const [m, setM] = useState<'cluster' | 'lda'>('cluster');
  return (
    <Movie3D key={m} duration={1.6} once onEnd={nextOnEnd(m, startFirst<typeof m>(['cluster', 'lda'], 'cluster'), setM)} camera={[0, 0, 10.6]} caption={() => (m === 'cluster' ? 'Embed, cluster, then name each cluster by its distinctive words' : 'LDA gives a mix of topics where clustering gives one label')}
      controls={<Pills label="View" opts={['cluster', 'lda'] as const} value={m} set={setM} name={(v) => (v === 'cluster' ? 'embed + cluster' : 'LDA mixes')} />}>
      <ModernScene m={m} />
    </Movie3D>
  );
}
