/**
 * Multimodal and generative models, part 1: pixels to tokens, resolution and tiling, the projector, the two training stages.
 * Every scene: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: mmgData.ts, rows: mmgRows.ts.
 */
import { Arr, Cap, COL, Col, Label, Node, R, Seg, Story, useRow, type SceneDef } from './TembKit';
import { ALL, CASES, ENC, GIB, IMG, KV_BYTES, LLM, MIB, N_IMG, PIX_PATCH, PROJ, PROMPT, S1_GB, S1_SHARE, S2_GB, S2_SHARE, SIDE, SIDES, SHARE, TXT, ci, f2, nt, pc } from './mmgData';
import { f1g, f1h, f2g, f2h, f3g, f3h, f4g, f4h } from './mmgRows';

/* ================= 1. pixels to tokens ================= */
function PatchPic() {
  const { on } = useRow(), g = 2.64, x0 = -4.5, y0 = -0.9, c = g / SIDE;
  return (
    <group>
      {on(0) && <R x={x0} y={y0} w={g} h={g} color="#e0f2fe" opacity={0.9} z={0.04} />}
      {on(0) && <Cap x={x0 + g / 2} y={y0 + g + 0.2} size={0.1} color={COL.slate}>{`${IMG} px`}</Cap>}
      {on(2) && Array.from({ length: SIDE + 1 }, (_, i) => (
        <group key={i}>
          <Seg a={[x0 + i * c, y0]} b={[x0 + i * c, y0 + g]} color="#94a3b8" width={0.8} z={0.06} />
          <Seg a={[x0, y0 + i * c]} b={[x0 + g, y0 + i * c]} color="#94a3b8" width={0.8} z={0.06} />
        </group>
      ))}
      {on(1) && <Cap x={x0 + g / 2} y={y0 - 0.18} size={0.1} color={COL.blu}>{`${SIDE} patches across`}</Cap>}
      {on(3) && <R x={x0 + 9 * c} y={y0 + 9 * c} w={c} h={c} color={COL.org} opacity={0.9} z={0.08} />}
      {on(3) && <Cap x={x0 + g + 1.2} y={y0 + g / 2} size={0.1} color={COL.org}>{`one patch: ${PIX_PATCH} numbers`}</Cap>}
      {on(5) && <R x={-4.5} y={-1.55} w={(N_IMG / PROMPT) * 3.3} h={0.26} color={COL.blu} opacity={0.85} z={0.06} />}
      {on(5) && <R x={-4.5 + (N_IMG / PROMPT) * 3.3} y={-1.55} w={(TXT / PROMPT) * 3.3} h={0.26} color={COL.org} opacity={0.9} z={0.06} />}
      {on(5) && <Cap x={-3.5} y={-1.8} size={0.1} color={COL.slate}>{`${N_IMG} image tokens + ${TXT} text tokens`}</Cap>}
      {on(6) && <Cap x={-1.1} y={-1.8} size={0.1} color={COL.blu}>{`${pc(SHARE, 1)} image`}</Cap>}
    </group>
  );
}
function PatchGenPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.0} y={1.7} size={0.11} color={COL.slate}>image tokens at four sizes</Cap>
      {SIDES.map((s, i) => (on(1 + i) ? <Col key={s.px} x={-4.3 + i * 1.0} y0={-1.3} w={0.6} h={(s.n / 2304) * 2.6} color={[COL.slate, COL.blu, COL.teal, COL.org][i]} text={ci(s.n)} name={`${s.px} px`} size={0.11} /> : null))}
      {on(5) && <Cap x={-2.8} y={-1.8} size={0.1} color={COL.red}>twice the side, four times the tokens</Cap>}
    </group>
  );
}
export const patchDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One 336-pixel image cut into patches, step by step', name: '1 patches', title: 'counting image tokens', tone: 'amber', rows: f1h, Pic: PatchPic },
  { k: 'gen', cap: '2 · The general view: tokens against image size', name: '2 sizes', title: 'a square law', tone: 'violet', rows: f1g, Pic: PatchGenPic },
];

/* ================= 2. resolution and tiling ================= */
function TilePic() {
  const { on } = useRow(), sc = 2.2 / 2900;
  const row = (y: number, n: number, color: string, label: string) => (
    <group>
      <R x={-4.7} y={y} w={n * sc} h={0.26} color={color} opacity={0.85} z={0.06} />
      <Label position={[-4.7 + n * sc + 0.1, y + 0.13, 0.1]} size={0.1} color={COL.ink} anchorX="left">{label}</Label>
    </group>
  );
  return (
    <group>
      <Cap x={-3.4} y={1.7} size={0.1} color={COL.slate}>prompt tokens</Cap>
      {on(0) && row(1.1, PROMPT, COL.blu, `one view ${ci(PROMPT)}`)}
      {on(1) && row(0.65, CASES[1].n, COL.teal, `one 672 px view ${ci(CASES[1].n)}`)}
      {on(3) && row(0.2, CASES[2].n, COL.org, `5 views ${ci(CASES[2].n)}`)}
      {on(2) && [0, 1, 2, 3].map((k) => <Node key={k} x={-4.35 + (k % 2) * 0.5} y={-0.45 - Math.floor(k / 2) * 0.42} w={0.44} h={0.36} label={`T${k + 1}`} size={0.09} color={COL.org} />)}
      {on(2) && <Node x={-3.2} y={-0.66} w={0.6} h={0.4} label="all" size={0.09} color={COL.slate} />}
      {on(6) && <Cap x={-1.9} y={-0.2} size={0.1} color={COL.slate}>{`cache a token: ${ci(KV_BYTES / 1024)} KiB`}</Cap>}
      {on(7) && <Col x={-3.9} y0={-1.9} w={0.5} h={0.001 + (CASES[0].kv / CASES[2].kv) * 0.9} color={COL.blu} text={`${f2(CASES[0].kv / MIB, 0)} MiB`} name="596" size={0.1} />}
      {on(7) && <Col x={-2.9} y0={-1.9} w={0.5} h={0.9} color={COL.org} text={`${f2(CASES[2].kv / GIB, 2)} GiB`} name="2,900" size={0.1} />}
    </group>
  );
}
function TileGenPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.4} y={1.7} size={0.1} color={COL.slate}>prompt tokens by design</Cap>
      {CASES.map((c, i) => (on(2 + i) ? <Col key={c.name} x={-4.3 + i * 1.15} y0={-1.15} w={0.65} h={(c.n / 2900) * 2.5} color={[COL.blu, COL.teal, COL.org, COL.vio][i]} text={ci(c.n)} name={['336 one', '672 one', '5 tiles', 'merged'][i]} size={0.1} /> : null))}
      {on(6) && <Cap x={-3.0} y={-1.75} size={0.1} color={COL.vio}>merging gives the tiles back at a quarter of the cost</Cap>}
    </group>
  );
}
export const tileDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · A 672-pixel photo: one view, or five tiles', name: '1 tiling', title: 'tokens, pairs and cache', tone: 'amber', rows: f2h, Pic: TilePic },
  { k: 'gen', cap: '2 · The general view: four ways to read a large image', name: '2 four designs', title: 'what each costs', tone: 'violet', rows: f2g, Pic: TileGenPic },
];

/* ================= 3. the projector ================= */
function ProjPic() {
  const { on } = useRow();
  const boxes = [
    { y: 1.35, l: 'patch v', n: '(0.5, −1, 2)', c: COL.blu, i: 0 },
    { y: 0.5, l: 'v × W1', n: '(1.5, −3, −1.5, 2.75)', c: COL.teal, i: 1 },
    { y: -0.35, l: 'keep positive', n: '(1.5, 0, 0, 2.75)', c: COL.amb, i: 2 },
    { y: -1.2, l: 'x W2', n: '(2.875, 1.375, 1.5, 2.75)', c: COL.org, i: 3 },
  ];
  return (
    <group>
      {boxes.map((b, k) => (on(b.i) ? <group key={b.l}>
        <Node x={-3.6} y={b.y} w={1.4} h={0.4} label={b.l} size={0.11} color={b.c} />
        <Label position={[-2.7, b.y, 0.1]} size={0.11} color={COL.ink} anchorX="left">{b.n}</Label>
        {k > 0 && <Arr a={[-3.6, boxes[k - 1].y - 0.22]} b={[-3.6, b.y + 0.22]} color="#94a3b8" />}
      </group> : null))}
      {on(5) && <Cap x={-2.6} y={-1.75} size={0.1} color={COL.slate}>{`real: ${ci(1024)} → ${ci(4096)} → ${ci(4096)}`}</Cap>}
      {on(7) && <Cap x={-2.6} y={-2.0} size={0.1} color={COL.org}>{`${ci(PROJ)} weights`}</Cap>}
    </group>
  );
}
function ProjGenPic() {
  const { on } = useRow();
  return (
    <group>
      {on(0) && <Node x={-4.0} y={0.9} w={1.3} h={0.45} label="576 patches" size={0.095} color={COL.blu} />}
      {on(1) && <Arr a={[-3.3, 0.9]} b={[-2.7, 0.9]} color="#94a3b8" />}
      {on(1) && <Node x={-2.1} y={0.9} w={1.1} h={0.45} label="projector" size={0.095} color={COL.org} />}
      {on(1) && <Arr a={[-1.5, 0.9]} b={[-0.9, 0.9]} color="#94a3b8" />}
      {on(0) && <Node x={-0.3} y={0.9} w={1.1} h={0.45} label="576 tokens" size={0.095} color={COL.teal} />}
      {on(2) && <Cap x={-2.1} y={0.35} size={0.1} color={COL.org}>{`${f2(PROJ / 1e6, 1)} M weights`}</Cap>}
      {on(4) && <Node x={-4.0} y={-0.5} w={1.3} h={0.45} label="576 tokens" size={0.095} color={COL.blu} />}
      {on(4) && <Arr a={[-3.3, -0.5]} b={[-2.7, -0.5]} color="#94a3b8" />}
      {on(4) && <Node x={-2.1} y={-0.5} w={1.1} h={0.45} label="average 4" size={0.095} color={COL.vio} />}
      {on(4) && <Arr a={[-1.5, -0.5]} b={[-0.9, -0.5]} color="#94a3b8" />}
      {on(4) && <Node x={-0.3} y={-0.5} w={1.1} h={0.45} label="144 tokens" size={0.095} color={COL.vio} />}
      {on(6) && <Cap x={-2.3} y={-1.5} size={0.1} color={COL.slate}>language model code unchanged</Cap>}
    </group>
  );
}
export const projDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One patch vector through a two-layer projector', name: '1 one patch', title: 'from patch to word width', tone: 'amber', rows: f3h, Pic: ProjPic },
  { k: 'gen', cap: '2 · The general view: the translator between two models', name: '2 the projector', title: 'a small bridge', tone: 'violet', rows: f3g, Pic: ProjGenPic },
];

/* ================= 4. two training stages ================= */
function StagePic() {
  const { on } = useRow(), W = 3.6, we = (ENC / ALL) * W, wl = (LLM / ALL) * W;
  const bar = (y: number, hi: 'p' | 'pl') => (
    <group>
      <R x={-4.7} y={y} w={we} h={0.28} color="#cbd5e1" z={0.06} />
      <R x={-4.7 + we} y={y} w={0.03} h={0.28} color={COL.red} z={0.08} />
      <R x={-4.7 + we + 0.03} y={y} w={wl} h={0.28} color={hi === 'pl' ? COL.org : '#cbd5e1'} opacity={0.85} z={0.06} />
    </group>
  );
  return (
    <group>
      <Cap x={-2.9} y={1.65} size={0.1} color={COL.slate}>grey frozen · red projector · orange language model</Cap>
      {on(1) && <Cap x={-2.9} y={1.35} size={0.1} color={COL.slate}>{`${ci(ALL / 1e6)} M weights in all`}</Cap>}
      {on(2) && bar(0.85, 'p')}
      {on(2) && <Label position={[-4.7, 0.65, 0.1]} size={0.09} color={COL.red} anchorX="left">stage 1</Label>}
      {on(3) && <Cap x={-3.4} y={0.65} size={0.1} color={COL.red}>{`${pc(S1_SHARE, 2)} of the weights move`}</Cap>}
      {on(4) && bar(0.2, 'pl')}
      {on(4) && <Label position={[-4.7, 0.0, 0.1]} size={0.09} color={COL.org} anchorX="left">stage 2</Label>}
      {on(5) && <Cap x={-3.4} y={0.0} size={0.1} color={COL.org}>{`${pc(S2_SHARE, 1)} of the weights move`}</Cap>}
      {on(7) && <Col x={-3.9} y0={-1.95} w={0.55} h={0.012 + (S1_GB / S2_GB) * 1.5} color={COL.red} text={`${f2(S1_GB, 2)} GB`} name="stage 1" size={0.1} />}
      {on(7) && <Col x={-2.8} y0={-1.95} w={0.55} h={1.5} color={COL.org} text={`${f2(S2_GB, 1)} GB`} name="stage 2" size={0.1} />}
    </group>
  );
}
function StageGenPic() {
  const { on } = useRow();
  return (
    <group>
      {on(0) && <Node x={-4.0} y={1.2} w={1.3} h={0.42} label="encoder" size={0.1} color={COL.slate} />}
      {on(0) && <Node x={-4.0} y={0.4} w={1.3} h={0.42} label="language model" size={0.1} color={COL.slate} />}
      {on(1) && <Node x={-2.1} y={1.2} w={1.9} h={0.42} label="stage 1: captions" size={0.1} color={COL.red} />}
      {on(2) && <Cap x={-2.1} y={0.8} size={0.095} color={COL.slate}>both models frozen</Cap>}
      {on(3) && <Node x={-2.1} y={0.0} w={1.9} h={0.42} label="stage 2: instructions" size={0.1} color={COL.org} />}
      {on(3) && <Cap x={-2.1} y={-0.4} size={0.095} color={COL.org}>projector + language model move</Cap>}
      {on(4) && <Cap x={-2.7} y={-1.1} size={0.095} color={COL.blu}>the encoder stays frozen in both</Cap>}
      {on(5) && <Seg a={[-4.9, -1.5]} b={[-0.7, -1.5]} color="#cbd5e1" width={1} z={0.05} />}
      {on(6) && <Cap x={-2.7} y={-1.75} size={0.095} color={COL.slate}>{`encoder ${f2(ENC / 1e6, 0)} M, LLM ${nt(LLM / 1e9, 1)} B (assumed)`}</Cap>}
    </group>
  );
}
export const stageDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · What moves in each training stage, in weights and bytes', name: '1 what moves', title: 'trainable weights', tone: 'amber', rows: f4h, Pic: StagePic },
  { k: 'gen', cap: '2 · The general view: translate first, then teach', name: '2 two stages', title: 'freeze, then unfreeze', tone: 'violet', rows: f4g, Pic: StageGenPic },
];

export const PatchMovie = () => <Story defs={patchDefs} />;
export const TileMovie = () => <Story defs={tileDefs} />;
export const ProjMovie = () => <Story defs={projDefs} />;
export const StageMovie = () => <Story defs={stageDefs} />;
