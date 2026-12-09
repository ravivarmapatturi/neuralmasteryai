/** Search-autocomplete companion: a real top-k trie with serve-time suppression, and out-of-order replies. */
import { useMemo, useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { Sd2Dot, Sd2Pills, Sd2Tile, Sd2Wire } from './Sd2Kit';
import { buildTrie, LAT, replies, suggest, TERMS, type TrieNode, TYPED } from './Sd2AutoModel';

/* ---------- 1. trie ---------- */
interface Placed { n: TrieNode; p: Vec3; parent: Vec3 | null }
function layout(root: TrieNode): Placed[] {
  const out: Placed[] = []; let leaf = 0;
  const walk = (n: TrieNode, depth: number, parent: Vec3 | null): number => {
    let x: number;
    if (!n.children.length) x = leaf++;
    else { const xs: number[] = []; const me: Placed = { n, p: [0, 0, 0], parent }; out.push(me); n.children.forEach((c) => xs.push(walk(c, depth + 1, null))); x = (xs[0] + xs[xs.length - 1]) / 2; me.p = [x, depth, 0]; return x; }
    out.push({ n, p: [x, depth, 0], parent });
    return x;
  };
  walk(root, 0, null);
  // convert to scene coordinates and fill parent positions
  const pos = new Map<string, Vec3>();
  out.forEach((o) => { o.p = [-4.2 + o.p[0] * 0.85, 1.9 - o.p[1] * 0.58, 0]; pos.set(o.n.prefix, o.p); });
  out.forEach((o) => { o.parent = o.n.prefix ? pos.get(o.n.prefix.slice(0, -1)) ?? null : null; });
  return out;
}
const ROOT = buildTrie();
const PLACED = layout(ROOT);
function TrieScene({ prefix, blockCar }: { prefix: string; blockCar: boolean }) {
  const t = useSceneTime();
  const walk = seg(t, 0.2, 2.2) * prefix.length;
  const sugg = useMemo(() => suggest(ROOT, prefix, new Set(blockCar ? ['car'] : [])), [prefix, blockCar]);
  return (
    <group>
      {PLACED.map((o) => {
        const onPath = o.n.prefix.length > 0 && prefix.startsWith(o.n.prefix) && o.n.prefix.length <= walk + 0.01;
        const isTerm = o.n.prefix in TERMS;
        return (
          <group key={`n${o.n.prefix || 'root'}`}>
            {o.parent && <Sd2Wire a={o.parent} b={o.p} color={onPath ? '#2563eb' : '#cbd5e1'} width={onPath ? 3 : 1.5} />}
            <Sd2Dot p={o.p} r={onPath ? 0.16 : 0.12} color={blockCar && o.n.prefix === 'car' ? '#ef4444' : onPath ? '#2563eb' : isTerm ? '#34d399' : '#e2e8f0'} />
            <Label position={[o.p[0] + 0.2, o.p[1] + 0.05, 0.1]} size={0.12} color="#334155" anchorX="left">{o.n.prefix ? o.n.prefix.slice(-1) : 'root'}</Label>
          </group>
        );
      })}
      <group position={[2.9, 1.2, 0]}>
        <Label position={[0, 0.6, 0]} size={0.15} color="#0f172a">{`prefix “${prefix}”`}</Label>
        {walk >= prefix.length - 0.01 && sugg.map((s, i) => <Sd2Tile key={`s${s}`} p={[0, 0.05 - i * 0.55, 0]} w={2.0} h={0.45} color="#dbeafe" text={`${s}  (${TERMS[s]})`} size={0.13} />)}
        {blockCar && <Label position={[0, -1.7, 0]} size={0.12} color="#b91c1c">“car” blocked at serve time</Label>}
      </group>
      <Label position={[0, -2.25, 0]} size={0.12} color="#475569">green = complete term; each node stores its best completions</Label>
    </group>
  );
}
export function Sd2TrieMovie() {
  const [p, setP] = useState('ca');
  const [b, setB] = useState(false);
  return (
    <Movie3D key={`${p}-${b}`} duration={2.6} camera={[0, 0.2, 9.6]} caption={() => 'A trie with top-3 completions stored at each prefix: one lookup per keystroke'}
      controls={<>
        <Sd2Pills label="Prefix" options={['c', 'ca', 'car', 'do']} value={p} onChange={setP} />
        <Sd2Pills label="Denylist" options={['off', 'on']} value={b ? 'on' : 'off'} onChange={(o) => setB(o === 'on')} names={(o) => (o === 'off' ? 'no denylist' : 'block “car”')} />
      </>}>
      <TrieScene prefix={p} blockCar={b} />
    </Movie3D>
  );
}

/* ---------- 2. out-of-order replies ---------- */
const RX = (ms: number) => -3.6 + (ms / 460) * 7.6;
function ReplyScene({ check }: { check: boolean }) {
  const t = useSceneTime();
  const now = seg(t, 0.2, 5.0) * 460;
  const res = useMemo(() => replies(check), [check]);
  const typed = TYPED.filter((_, g) => g * 100 <= now).at(-1) ?? '';
  const shown = res.log.filter((l) => l.at <= now && l.action === 'show').at(-1)?.prefix ?? null;
  return (
    <group>
      <Label position={[-4.4, 1.5, 0]} size={0.14} color="#1d4ed8" anchorX="left">browser</Label>
      <Label position={[-4.4, -0.3, 0]} size={0.14} color="#7c3aed" anchorX="left">server</Label>
      <Sd2Wire a={[RX(0), 1.2, 0]} b={[RX(460), 1.2, 0]} />
      <Sd2Wire a={[RX(0), -0.6, 0]} b={[RX(460), -0.6, 0]} />
      {TYPED.map((p, g) => {
        const sent = g * 100, back = sent + LAT[g];
        const mid = sent + LAT[g] / 2;
        const action = res.log.find((l) => l.prefix === p)!.action;
        return (
          <group key={`q${p}`}>
            {now >= sent && <Sd2Wire a={[RX(sent), 1.2, 0]} b={[RX(Math.min(now, mid)), 1.2 - (1.8 * (Math.min(now, mid) - sent)) / (mid - sent), 0]} color="#93c5fd" width={2.5} />}
            {now >= mid && <Sd2Wire a={[RX(mid), -0.6, 0]} b={[RX(Math.min(now, back)), -0.6 + (1.8 * (Math.min(now, back) - mid)) / (back - mid), 0]} color={action === 'show' ? '#22c55e' : '#f87171'} width={2.5} />}
            {now >= sent && <Label position={[RX(sent), 1.5, 0]} size={0.12} color="#334155">{`“${p}” #${g + 1}`}</Label>}
            {now >= back && <Label position={[RX(back), 0.85, 0]} size={0.11} color={action === 'show' ? '#15803d' : '#b91c1c'}>{action === 'show' ? 'shown' : 'discarded'}</Label>}
          </group>
        );
      })}
      <Sd2Tile p={[-1.6, -1.6, 0]} w={2.4} h={0.5} color="#f1f5f9" text={`input box: “${typed}”`} size={0.13} />
      <Sd2Tile p={[1.6, -1.6, 0]} w={2.8} h={0.5} color={shown && shown !== typed && now > 300 ? '#fecaca' : '#dcfce7'} text={`suggestions for: ${shown ? `“${shown}”` : '—'}`} size={0.13} />
      {now >= 459 && <Label position={[0, -2.25, 0]} size={0.14} color={res.finalShown === 'cat' ? '#15803d' : '#b91c1c'}>{res.finalShown === 'cat' ? 'only the newest generation is displayed' : 'the slow “ca” reply arrived last and overwrote the results for “cat”'}</Label>}
    </group>
  );
}
export function Sd2ReplyMovie() {
  const [c, setC] = useState(false);
  return (
    <Movie3D key={String(c)} duration={5.4} camera={[0, 0.2, 9.6]} caption={() => 'Typing “cat” sends three requests; replies come back in a different order'}
      controls={<Sd2Pills label="Client rule" options={['last', 'gen']} value={c ? 'gen' : 'last'} onChange={(o) => setC(o === 'gen')} names={(o) => (o === 'last' ? 'show last reply' : 'check generation')} />}>
      <ReplyScene check={c} />
    </Movie3D>
  );
}
