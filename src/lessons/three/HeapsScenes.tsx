import { Line, RoundedBox, Text } from '@react-three/drei';
import { useMemo, useState } from 'react';
import Movie3D, { FONT, ease, lerp, seg, useSceneTime } from './Movie3D';
import { ArrowHead, Card, CheckMark, CrossMark, Label, MeterBar, Packet, lerp3, type Vec3 } from './parts';

const DARK_INK = '#0f172a';
const EMPTY_CELL = '#cbd5e1';
const EMPTY_BORDER = '#64748b';

const TREE_POS: Vec3[] = [
  [0, 1.1, 0],
  [-2.1, 0.3, 0],
  [2.1, 0.3, 0],
  [-3.25, -0.48, 0],
  [-0.95, -0.48, 0],
  [0.95, -0.48, 0],
  [3.25, -0.48, 0],
];

const arrX6 = (k: number) => -3.3 + k * 1.32;

function HeapNode({
  position,
  value,
  index,
  color = '#60a5fa',
  border = '#1d4ed8',
  textColor = DARK_INK,
  radius = 0.34,
  glow = 0,
  opacity = 1,
  scale = 1,
}: {
  position: Vec3;
  value: number | string;
  index?: number;
  color?: string;
  border?: string;
  textColor?: string;
  radius?: number;
  glow?: number;
  opacity?: number;
  scale?: number;
}) {
  if (scale <= 0.001 || opacity <= 0.001) return null;
  return (
    <group position={position} scale={scale}>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.02]}>
        <cylinderGeometry args={[radius + 0.05, radius + 0.05, 0.24, 28]} />
        <meshStandardMaterial color={border} transparent opacity={opacity} roughness={0.45} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[radius, radius, 0.3, 28]} />
        <meshStandardMaterial color={color} transparent opacity={opacity} emissive={color} emissiveIntensity={glow} roughness={0.35} />
      </mesh>
      <Text font={FONT} position={[0, 0, 0.17]} fontSize={radius * 0.78} color={textColor} anchorX="center" anchorY="middle" fillOpacity={opacity}>
        {String(value)}
      </Text>
      {index !== undefined && (
        <Label position={[0, -radius - 0.17, 0.15]} size={0.17} color="#334155">
          {`[${index}]`}
        </Label>
      )}
    </group>
  );
}

function HeapArrayCell({
  x,
  y,
  idx,
  value,
  color = '#60a5fa',
  border = '#1d4ed8',
  textColor = DARK_INK,
  w = 1.12,
  h = 0.62,
  opacity = 1,
  glow = 0,
}: {
  x: number;
  y: number;
  idx: number;
  value: number | string;
  color?: string;
  border?: string;
  textColor?: string;
  w?: number;
  h?: number;
  opacity?: number;
  glow?: number;
}) {
  return (
    <group position={[x, y, 0]}>
      <RoundedBox args={[w + 0.06, h + 0.06, 0.28]} radius={0.07} position={[0, 0, -0.02]}>
        <meshStandardMaterial color={border} transparent opacity={opacity} roughness={0.45} />
      </RoundedBox>
      <RoundedBox args={[w, h, 0.34]} radius={0.07}>
        <meshStandardMaterial color={color} transparent opacity={opacity} emissive={color} emissiveIntensity={glow} roughness={0.38} />
      </RoundedBox>
      <Text font={FONT} position={[0, 0, 0.19]} fontSize={0.26} color={textColor} anchorX="center" anchorY="middle" fillOpacity={opacity}>
        {String(value)}
      </Text>
      <Label position={[0, -h / 2 - 0.2, 0.1]} size={0.18} color="#334155">
        {String(idx)}
      </Label>
    </group>
  );
}

/* ---------- 1. Re-sorting every order to find the urgent one ---------- */
const COST_BARS = [
  { label: 'Full sort', ops: 384, height: 2.1, color: '#dc2626' },
  { label: 'Sorted list', ops: 32, height: 1.05, color: '#f59e0b' },
  { label: 'Min-heap', ops: 6, height: 0.45, color: '#16a34a' },
];

function DispatchSortCostScene() {
  const t = useSceneTime();
  const grow = ease(seg(t, 0.4, 3.2));
  const arrive = ease(seg(t, 1.0, 4.4));

  return (
    <group>
      {/* Left panel: comparison bars */}
      <group position={[-2.28, 0, 0]}>
        <RoundedBox args={[4.44, 4.04, 0.08]} radius={0.12} position={[0, 0, -0.22]}><meshStandardMaterial color="#4338ca" /></RoundedBox>
        <RoundedBox args={[4.34, 3.94, 0.1]} radius={0.1} position={[0, 0, -0.15]}><meshStandardMaterial color="#e0e7ff" /></RoundedBox>
      </group>
      <Label position={[-2.28, 1.72, 0.1]} size={0.21} color="#312e81">
        Ops per arrival (n = 64 orders)
      </Label>
      <mesh position={[-2.28, -1.25, 0.05]}>
        <boxGeometry args={[3.8, 0.1, 0.8]} />
        <meshStandardMaterial color="#64748b" />
      </mesh>
      {COST_BARS.map((b, k) => {
        const x = -3.45 + k * 1.18;
        const h = Math.max(0.06, b.height * grow);
        return (
          <group key={b.label} position={[x, -1.2, 0.1]}>
            <mesh position={[0, h / 2, 0]}>
              <boxGeometry args={[0.7, h, 0.6]} />
              <meshStandardMaterial color={b.color} emissive={b.color} emissiveIntensity={k === 2 ? 0.3 : 0.05} />
            </mesh>
            <Label position={[0, -0.34, 0.32]} size={0.18} color={DARK_INK}>{b.label}</Label>
            {grow > 0.45 && (
              <Label position={[0, h + 0.24, 0.25]} size={0.2} color={k === 2 ? '#15803d' : '#1e293b'}>
                {`${b.ops} ops`}
              </Label>
            )}
          </group>
        );
      })}

      {/* Right panel: Dispatch queue needs only the minimum */}
      <group position={[2.28, 0, 0]}>
        <RoundedBox args={[4.44, 4.04, 0.08]} radius={0.12} position={[0, 0, -0.22]}><meshStandardMaterial color="#15803d" /></RoundedBox>
        <RoundedBox args={[4.34, 3.94, 0.1]} radius={0.1} position={[0, 0, -0.15]}><meshStandardMaterial color="#bbf7d0" /></RoundedBox>
      </group>
      <Label position={[2.28, 1.72, 0.1]} size={0.21} color="#14532d">
        Only need smallest SLA on top
      </Label>

      {/* Incoming urgent order */}
      <Card position={[2.28, lerp(1.12, 0.62, arrive), 0.15]} w={2.5} h={0.56} color="#fbbf24" border="#b45309" title="New urgent SLA = 5m" titleSize={0.2} />
      <Line points={[[2.28, 0.3, 0.15], [2.28, -0.15, 0.15]]} color="#15803d" lineWidth={3} />
      <ArrowHead position={[2.28, -0.18, 0.15]} angle={-Math.PI / 2} color="#15803d" scale={0.75} />

      <Card
        position={[2.28, -0.78, 0.1]}
        w={3.7}
        h={0.95}
        color="#22c55e"
        border="#14532d"
        textColor="#ffffff"
        title="heap[0] = 5m (root)"
        sub="6 comparisons · 64x less work than sorting"
        titleSize={0.22}
        subSize={0.18}
      />

      <Label position={[2.28, -1.62, 0.1]} size={0.19} color="#14532d">
        Siblings stay roughly ordered
      </Label>
    </group>
  );
}

/* ---------- 2. Keep only a partial order: parent before child (INTERACTIVE #1) ---------- */
const BASE_HEAP = [10, 20, 15, 30, 25];

function HeapOrderMathScene({ selIdx }: { selIdx: number }) {
  const t = useSceneTime();
  const pulse = 0.5 + 0.5 * Math.sin(t * 4);
  const parentIdx = selIdx > 0 ? Math.floor((selIdx - 1) / 2) : null;
  const leftIdx = 2 * selIdx + 1 < BASE_HEAP.length ? 2 * selIdx + 1 : null;
  const rightIdx = 2 * selIdx + 2 < BASE_HEAP.length ? 2 * selIdx + 2 : null;

  return (
    <group>
      <Label position={[0, 1.72, 0]} size={0.21} color="#1e3a8a">
        {`Selected idx ${selIdx} (value ${BASE_HEAP[selIdx]}): complete binary tree packed inside an array`}
      </Label>

      {/* Left/Right index-math formula cards beside root */}
      <Card
        position={[-3.15, 1.1, 0]}
        w={2.65}
        h={0.76}
        color={parentIdx !== null ? '#93c5fd' : EMPTY_CELL}
        border={parentIdx !== null ? '#1d4ed8' : EMPTY_BORDER}
        title="parent = (i - 1) // 2"
        sub={parentIdx !== null ? `idx ${parentIdx} -> val ${BASE_HEAP[parentIdx]} <= ${BASE_HEAP[selIdx]}` : 'root has no parent'}
        textColor={DARK_INK}
        titleSize={0.2}
        subSize={0.18}
      />
      <Card
        position={[3.15, 1.1, 0]}
        w={2.65}
        h={0.76}
        color={leftIdx !== null ? '#4ade80' : EMPTY_CELL}
        border={leftIdx !== null ? '#15803d' : EMPTY_BORDER}
        title="children = 2i+1, 2i+2"
        sub={
          leftIdx !== null
            ? `L:${leftIdx}(${BASE_HEAP[leftIdx]})${rightIdx !== null ? `  R:${rightIdx}(${BASE_HEAP[rightIdx]})` : ''}`
            : 'leaf (no children)'
        }
        textColor={DARK_INK}
        titleSize={0.2}
        subSize={0.18}
      />

      {/* Tree edges */}
      {BASE_HEAP.map((_, k) => {
        if (k === 0) return null;
        const p = Math.floor((k - 1) / 2);
        const active = k === selIdx || p === selIdx;
        return (
          <Line
            key={`edge-${k}`}
            points={[TREE_POS[p], TREE_POS[k]]}
            color={active ? '#1d4ed8' : '#64748b'}
            lineWidth={active ? 4 : 2.5}
          />
        );
      })}

      {/* Tree nodes */}
      {BASE_HEAP.map((v, k) => {
        const isSel = k === selIdx;
        const isParent = k === parentIdx;
        const isChild = k === leftIdx || k === rightIdx;
        return (
          <HeapNode
            key={`tn-${k}`}
            position={TREE_POS[k]}
            value={v}
            index={k}
            color={isSel ? '#fbbf24' : isParent ? '#60a5fa' : isChild ? '#22c55e' : '#93c5fd'}
            border={isSel ? '#b45309' : isParent ? '#1d4ed8' : isChild ? '#15803d' : '#475569'}
            textColor={isChild ? '#ffffff' : DARK_INK}
            glow={isSel ? 0.2 + pulse * 0.2 : 0}
          />
        );
      })}

      {/* Backing array */}
      {BASE_HEAP.map((v, k) => {
        const isSel = k === selIdx;
        const isParent = k === parentIdx;
        const isChild = k === leftIdx || k === rightIdx;
        return (
          <HeapArrayCell
            key={`ac-${k}`}
            x={-2.64 + k * 1.32}
            y={-1.48}
            idx={k}
            value={v}
            color={isSel ? '#fbbf24' : isParent ? '#60a5fa' : isChild ? '#22c55e' : '#93c5fd'}
            border={isSel ? '#b45309' : isParent ? '#1d4ed8' : isChild ? '#15803d' : '#475569'}
            textColor={isChild ? '#ffffff' : DARK_INK}
            glow={isSel ? 0.25 : 0}
          />
        );
      })}
    </group>
  );
}

export function HeapOrderMathMovie() {
  const [selIdx, setSelIdx] = useState(1);
  return (
    <Movie3D
      duration={4.5}
      camera={[0, 0.5, 8.3]}
      caption={() => `Index ${selIdx} (${BASE_HEAP[selIdx]}): parent (i-1)//2, children 2i+1 & 2i+2`}
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Select heap index">
            {BASE_HEAP.map((v, idx) => (
              <button key={idx} type="button" aria-pressed={selIdx === idx} onClick={() => setSelIdx(idx)}>
                {`idx ${idx} (${v})`}
              </button>
            ))}
          </div>
          <p className="m3d-controls__note">
            Click any index to highlight its parent and children in both the tree and array simultaneously.
          </p>
        </>
      }
    >
      <HeapOrderMathScene selIdx={selIdx} />
    </Movie3D>
  );
}

/* ---------- 3. Step 1: push 5 into the first free slot ---------- */
function PushAppendScene() {
  const t = useSceneTime();
  const arrive = ease(seg(t, 0.4, 2.2));
  const check = ease(seg(t, 2.4, 4.6));
  const newNodePos = lerp3([-3.6, 1.3, 0.3], TREE_POS[5], arrive);
  const newArrPos: Vec3 = [lerp(4.2, arrX6(5), arrive), lerp(0.5, -1.48, arrive), 0.2];

  return (
    <group>
      <Label position={[0, 1.72, 0]} size={0.21} color={check > 0.4 ? '#b91c1c' : '#1e3a8a'}>
        {check > 0.4
          ? '5 < 15 violates min-heap order (parent <= child) -> start sift-up!'
          : 'Append urgent SLA 5 into next complete-tree slot (index 5)'}
      </Label>

      <Card
        position={[-3.15, 1.1, 0]}
        w={2.65}
        h={0.76}
        color="#60a5fa"
        border="#1d4ed8"
        title="1. Append at tail"
        sub="index 5 = 5 (O(1) slot)"
        textColor={DARK_INK}
        titleSize={0.21}
        subSize={0.18}
      />
      <Card
        position={[3.15, 1.1, 0]}
        w={2.65}
        h={0.76}
        color={check > 0.4 ? '#fca5a5' : '#fde68a'}
        border={check > 0.4 ? '#dc2626' : '#b45309'}
        title="2. Check parent"
        sub="(5-1)//2 = idx 2 (15)"
        textColor={DARK_INK}
        titleSize={0.21}
        subSize={0.18}
      />

      {/* Base edges */}
      {[1, 2, 3, 4].map((k) => (
        <Line key={`e-${k}`} points={[TREE_POS[Math.floor((k - 1) / 2)], TREE_POS[k]]} color="#475569" lineWidth={2.5} />
      ))}
      {arrive > 0.5 && (
        <Line points={[TREE_POS[2], TREE_POS[5]]} color={check > 0.4 ? '#dc2626' : '#d97706'} lineWidth={4} />
      )}

      {BASE_HEAP.map((v, k) => (
        <HeapNode
          key={`n-${k}`}
          position={TREE_POS[k]}
          value={v}
          index={k}
          color={k === 2 && check > 0.4 ? '#f87171' : '#60a5fa'}
          border={k === 2 && check > 0.4 ? '#dc2626' : '#1d4ed8'}
        />
      ))}
      <HeapNode position={newNodePos} value={5} index={5} color="#fbbf24" border="#b45309" glow={check * 0.35} />

      {BASE_HEAP.map((v, k) => (
        <HeapArrayCell
          key={`a-${k}`}
          x={arrX6(k)}
          y={-1.48}
          idx={k}
          value={v}
          color={k === 2 && check > 0.4 ? '#f87171' : '#60a5fa'}
          border={k === 2 && check > 0.4 ? '#dc2626' : '#1d4ed8'}
        />
      ))}
      <HeapArrayCell x={newArrPos[0]} y={newArrPos[1]} idx={5} value={5} color="#fbbf24" border="#b45309" opacity={arrive} />
    </group>
  );
}

/* ---------- 4. Step 2: swap 5 with its parent 15 ---------- */
function SiftUpStep1Scene() {
  const t = useSceneTime();
  const sw = ease(seg(t, 1.0, 3.4));
  const checkTop = ease(seg(t, 3.6, 5.0));

  const pos5 = lerp3(TREE_POS[5], TREE_POS[2], sw);
  const pos15 = lerp3(TREE_POS[2], TREE_POS[5], sw);
  const arr5X = lerp(arrX6(5), arrX6(2), sw);
  const arr15X = lerp(arrX6(2), arrX6(5), sw);

  return (
    <group>
      <Label position={[0, 1.72, 0]} size={0.21} color={checkTop > 0.4 ? '#b45309' : '#15803d'}>
        {checkTop > 0.4
          ? '5 climbed to idx 2! Next parent is idx 0 (10): 5 < 10 -> one more swap!'
          : '5 < 15: swap index 5 and index 2 in both the tree and array'}
      </Label>

      <Card
        position={[-3.15, 1.1, 0]}
        w={2.65}
        h={0.76}
        color="#4ade80"
        border="#15803d"
        title="Swap 5 <-> 15"
        sub="indices 5 <-> 2"
        textColor={DARK_INK}
        titleSize={0.21}
        subSize={0.18}
      />
      <Card
        position={[3.15, 1.1, 0]}
        w={2.65}
        h={0.76}
        color={checkTop > 0.4 ? '#fbbf24' : '#cbd5e1'}
        border={checkTop > 0.4 ? '#b45309' : EMPTY_BORDER}
        title="New parent"
        sub="(2-1)//2 = idx 0 (10)"
        textColor={DARK_INK}
        titleSize={0.21}
        subSize={0.18}
      />

      {[1, 2, 3, 4, 5].map((k) => {
        const hi = (k === 2 && checkTop > 0.4) || (k === 5 && sw > 0.1 && sw < 0.95);
        return <Line key={`e-${k}`} points={[TREE_POS[Math.floor((k - 1) / 2)], TREE_POS[k]]} color={hi ? '#d97706' : '#475569'} lineWidth={hi ? 4 : 2.5} />;
      })}

      {[0, 1, 3, 4].map((k) => (
        <HeapNode
          key={`sn-${k}`}
          position={TREE_POS[k]}
          value={[10, 20, 15, 30, 25][k]}
          index={k}
          color={k === 0 && checkTop > 0.4 ? '#f87171' : '#60a5fa'}
          border={k === 0 && checkTop > 0.4 ? '#dc2626' : '#1d4ed8'}
        />
      ))}
      <HeapNode position={[pos5[0], pos5[1] + Math.sin(sw * Math.PI) * 0.35, 0.2]} value={5} index={sw > 0.5 ? 2 : 5} color="#22c55e" border="#15803d" textColor="#ffffff" glow={0.25} />
      <HeapNode position={[pos15[0], pos15[1] - Math.sin(sw * Math.PI) * 0.25, 0]} value={15} index={sw > 0.5 ? 5 : 2} color="#60a5fa" border="#1d4ed8" />

      {[0, 1, 3, 4].map((k) => (
        <HeapArrayCell
          key={`sa-${k}`}
          x={arrX6(k)}
          y={-1.48}
          idx={k}
          value={[10, 20, 15, 30, 25][k]}
          color={k === 0 && checkTop > 0.4 ? '#f87171' : '#60a5fa'}
          border={k === 0 && checkTop > 0.4 ? '#dc2626' : '#1d4ed8'}
        />
      ))}
      <HeapArrayCell x={arr5X} y={-1.48 + Math.sin(sw * Math.PI) * 0.38} idx={sw > 0.5 ? 2 : 5} value={5} color="#22c55e" border="#15803d" textColor="#ffffff" />
      <HeapArrayCell x={arr15X} y={-1.48 - Math.sin(sw * Math.PI) * 0.22} idx={sw > 0.5 ? 5 : 2} value={15} color="#60a5fa" border="#1d4ed8" />
    </group>
  );
}

/* ---------- 5. Step 3: 5 reaches the root and stops (INTERACTIVE #2) ---------- */
const PUSH_CHOICES = [5, 12, 22, 2] as const;

interface SwapStep {
  arr: number[];
  a: number;
  b: number;
  done?: boolean;
}

function buildSiftUpTrace(val: number): { frames: SwapStep[]; finalArr: number[]; swaps: number } {
  // For val = 5, start from [10, 20, 5, 30, 25, 15] so it continues directly from Step 4!
  const start = val === 5 ? [10, 20, 5, 30, 25, 15] : [10, 20, 15, 30, 25, val];
  const a = [...start];
  let idx = val === 5 ? 2 : 5;
  const frames: SwapStep[] = [];
  while (idx > 0) {
    const p = Math.floor((idx - 1) / 2);
    if (a[idx] < a[p]) {
      frames.push({ arr: [...a], a: idx, b: p });
      [a[idx], a[p]] = [a[p], a[idx]];
      idx = p;
    } else {
      break;
    }
  }
  frames.push({ arr: [...a], a: idx, b: idx, done: true });
  return { frames, finalArr: a, swaps: frames.length - 1 };
}

function SiftUpRootScene({ pushVal }: { pushVal: number }) {
  const t = useSceneTime();
  const { frames, finalArr, swaps } = useMemo(() => buildSiftUpTrace(pushVal), [pushVal]);
  const n = frames.length;
  const raw = seg(t, 0.4, 5.0) * n;
  const stepIdx = Math.min(n - 1, Math.floor(raw));
  const local = raw - stepIdx;
  const frame = frames[stepIdx];
  const sw = frame.done ? 1 : ease(seg(local, 0.25, 0.85));
  const finished = t >= 5.0 || frame.done;

  return (
    <group>
      <Label position={[0, 1.72, 0]} size={0.21} color={finished ? '#15803d' : '#1e3a8a'}>
        {finished
          ? `Pushed ${pushVal}: restored min-heap in ${swaps} swap${swaps === 1 ? '' : 's'} (O(log n))`
          : `Comparing idx ${frame.a} (${frame.arr[frame.a]}) < parent idx ${frame.b} (${frame.arr[frame.b]}) -> swap!`}
      </Label>

      <Card
        position={[-3.15, 1.1, 0]}
        w={2.65}
        h={0.76}
        color="#fbbf24"
        border="#b45309"
        title={`Push SLA = ${pushVal}`}
        sub={`swaps taken: ${swaps}`}
        textColor={DARK_INK}
        titleSize={0.21}
        subSize={0.18}
      />
      <Card
        position={[3.15, 1.1, 0]}
        w={2.65}
        h={0.76}
        color={finished ? '#4ade80' : '#93c5fd'}
        border={finished ? '#15803d' : '#1d4ed8'}
        title={finished ? 'Heap invariant valid' : 'Sifting upward'}
        sub={`root = ${finalArr[0]}`}
        textColor={DARK_INK}
        titleSize={0.21}
        subSize={0.18}
      />

      {[1, 2, 3, 4, 5].map((k) => (
        <Line key={`e-${k}`} points={[TREE_POS[Math.floor((k - 1) / 2)], TREE_POS[k]]} color="#475569" lineWidth={2.5} />
      ))}

      {frame.arr.map((v, k) => {
        const isA = !frame.done && k === frame.a;
        const isB = !frame.done && k === frame.b;
        const pos = isA ? lerp3(TREE_POS[frame.a], TREE_POS[frame.b], sw) : isB ? lerp3(TREE_POS[frame.b], TREE_POS[frame.a], sw) : TREE_POS[k];
        const ax = isA ? lerp(arrX6(frame.a), arrX6(frame.b), sw) : isB ? lerp(arrX6(frame.b), arrX6(frame.a), sw) : arrX6(k);
        const isPushed = v === pushVal;
        return (
          <group key={`${k}-${v}`}>
            <HeapNode
              position={[pos[0], pos[1] + (isA ? Math.sin(sw * Math.PI) * 0.3 : 0), isA ? 0.2 : 0]}
              value={v}
              index={k}
              color={isPushed ? '#22c55e' : '#60a5fa'}
              border={isPushed ? '#15803d' : '#1d4ed8'}
              textColor={isPushed ? '#ffffff' : DARK_INK}
              glow={isPushed && finished ? 0.35 : 0}
            />
            <HeapArrayCell
              x={ax}
              y={-1.48 + (isA ? Math.sin(sw * Math.PI) * 0.3 : 0)}
              idx={k}
              value={v}
              color={isPushed ? '#22c55e' : '#60a5fa'}
              border={isPushed ? '#15803d' : '#1d4ed8'}
              textColor={isPushed ? '#ffffff' : DARK_INK}
            />
          </group>
        );
      })}
    </group>
  );
}

export function SiftUpRootMovie() {
  const [pushVal, setPushVal] = useState<number>(5);
  return (
    <Movie3D
      duration={5.6}
      camera={[0, 0.5, 8.3]}
      caption={() =>
        pushVal === 5
          ? '5 swaps with root 10 and stops at index 0: [5, 20, 10, 30, 25, 15]'
          : `Pushing ${pushVal}: sift-up climbs until parent <= ${pushVal} or root`
      }
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Pick value to push">
            {PUSH_CHOICES.map((v) => (
              <button key={v} type="button" aria-pressed={pushVal === v} onClick={() => setPushVal(v)}>
                {v === 5 ? 'Push 5 (narration)' : `Push ${v}`}
              </button>
            ))}
          </div>
          <p className="m3d-controls__note">
            Compare pushing 5 (reaches root), 12 (stops at level 1), 22 (stops immediately), or 2.
          </p>
        </>
      }
    >
      <SiftUpRootScene pushVal={pushVal} />
    </Movie3D>
  );
}

/* ---------- 6. Step 4: pop the minimum, then sift down ---------- */
function PopSiftDownScene() {
  const t = useSceneTime();
  const popOut = ease(seg(t, 0.3, 1.4));
  const moveLast = ease(seg(t, 1.4, 2.8));
  const pickChild = ease(seg(t, 2.8, 3.8));
  const siftSwap = ease(seg(t, 3.8, 5.2));

  const arrX5 = (k: number) => -2.64 + k * 1.32;
  const pos15 = siftSwap > 0 ? lerp3(TREE_POS[0], TREE_POS[2], siftSwap) : lerp3(TREE_POS[5], TREE_POS[0], moveLast);
  const pos10 = lerp3(TREE_POS[2], TREE_POS[0], siftSwap);
  const arr15X = siftSwap > 0 ? lerp(arrX5(0), arrX5(2), siftSwap) : lerp(arrX6(5), arrX5(0), moveLast);
  const arr15Y = siftSwap > 0 ? -1.48 : lerp(-1.48, -1.48, moveLast);
  const arr10X = lerp(arrX5(2), arrX5(0), siftSwap);

  return (
    <group>
      <Label position={[0, 1.72, 0]} size={0.21} color="#15803d">
        {siftSwap > 0.6
          ? 'Swap 15 with smaller child 10 -> min-heap [10, 20, 15, 30, 25] restored!'
          : pickChild > 0.3
            ? 'Compare children 20 (idx 1) vs 10 (idx 2): pick smaller child 10'
            : moveLast > 0.3
              ? 'Move last leaf 15 into root slot 0 (zero array shifts!)'
              : 'Pop root 5 (urgent SLA shipped)'}
      </Label>

      {/* Shipped root 5 */}
      {popOut < 0.95 && (
        <HeapNode
          position={[0, lerp(1.1, 1.65, popOut), 0.25]}
          value={5}
          color="#22c55e"
          border="#15803d"
          textColor="#ffffff"
          opacity={1 - popOut}
        />
      )}

      {/* Side status cards */}
      <Card
        position={[-3.15, 1.1, 0]}
        w={2.65}
        h={0.76}
        color="#4ade80"
        border="#15803d"
        title="Shipped: 5"
        sub="fill root with last (15)"
        textColor={DARK_INK}
        titleSize={0.21}
        subSize={0.18}
      />
      <Card
        position={[3.15, 1.1, 0]}
        w={2.65}
        h={0.76}
        color={pickChild > 0.3 ? '#fbbf24' : '#cbd5e1'}
        border={pickChild > 0.3 ? '#b45309' : EMPTY_BORDER}
        title="Pick smaller child"
        sub="min(20, 10) = 10 (idx 2)"
        textColor={DARK_INK}
        titleSize={0.21}
        subSize={0.18}
      />

      {[1, 2, 3, 4].map((k) => (
        <Line key={`pe-${k}`} points={[TREE_POS[Math.floor((k - 1) / 2)], TREE_POS[k]]} color={k === 2 && pickChild > 0.3 ? '#15803d' : '#475569'} lineWidth={k === 2 && pickChild > 0.3 ? 4 : 2.5} />
      ))}

      {[1, 3, 4].map((k) => (
        <HeapNode
          key={`pn-${k}`}
          position={TREE_POS[k]}
          value={[5, 20, 10, 30, 25][k]}
          index={k}
          color={k === 1 && pickChild > 0.3 && siftSwap < 0.5 ? '#fca5a5' : '#60a5fa'}
          border={k === 1 && pickChild > 0.3 && siftSwap < 0.5 ? '#dc2626' : '#1d4ed8'}
        />
      ))}

      <HeapNode
        position={pos10}
        value={10}
        index={siftSwap > 0.5 ? 0 : 2}
        color="#22c55e"
        border="#15803d"
        textColor="#ffffff"
        glow={pickChild > 0.3 ? 0.25 : 0}
      />
      {moveLast > 0.05 && (
        <HeapNode position={pos15} value={15} index={siftSwap > 0.5 ? 2 : 0} color="#fbbf24" border="#b45309" />
      )}

      {[1, 3, 4].map((k) => (
        <HeapArrayCell key={`pa-${k}`} x={arrX5(k)} y={-1.48} idx={k} value={[5, 20, 10, 30, 25][k]} color="#60a5fa" border="#1d4ed8" />
      ))}
      <HeapArrayCell x={arr10X} y={-1.48 + Math.sin(siftSwap * Math.PI) * 0.25} idx={siftSwap > 0.5 ? 0 : 2} value={10} color="#22c55e" border="#15803d" textColor="#ffffff" />
      {moveLast > 0.05 && (
        <HeapArrayCell x={arr15X} y={arr15Y + Math.sin(moveLast * Math.PI) * 0.28} idx={siftSwap > 0.5 ? 2 : 0} value={15} color="#fbbf24" border="#b45309" />
      )}
    </group>
  );
}

/* ---------- 7. Dispatch by heapq and a top-10 sellers board (INTERACTIVE #4) ---------- */
const SALES_STREAM = [42, 88, 19, 95, 31, 99, 12];

function TopKStreamScene({ mode }: { mode: 'heap' | 'sort' }) {
  const t = useSceneTime();
  const idx = Math.min(SALES_STREAM.length - 1, Math.floor(seg(t, 0.3, 5.4) * SALES_STREAM.length));
  const cur = SALES_STREAM[idx];

  const top3 = useMemo(() => {
    const h: number[] = [];
    for (let i = 0; i <= idx; i++) {
      const v = SALES_STREAM[i];
      if (h.length < 3) {
        h.push(v);
        h.sort((a, b) => a - b);
      } else if (v > h[0]) {
        h[0] = v;
        h.sort((a, b) => a - b);
      }
    }
    return h;
  }, [idx]);

  const accepted = idx < 3 || cur >= top3[0];
  const fly = (seg(t, 0.3, 5.4) * SALES_STREAM.length) % 1;

  return (
    <group>
      <Label position={[0, 1.72, 0]} size={0.21} color={mode === 'heap' ? '#15803d' : '#b91c1c'}>
        {mode === 'heap'
          ? 'Size-k min-heap keeps Top-K in O(n log k) time & O(k) RAM'
          : 'Sorting all 1,000,000 scores wastes O(n log n) time & O(n) RAM'}
      </Label>

      {/* Left: stream source */}
      <Card
        position={[-3.35, 0.38, 0]}
        w={2.2}
        h={1.2}
        color="#60a5fa"
        border="#1d4ed8"
        title="1M Sales Stream"
        sub={`Incoming: ${cur}`}
        textColor={DARK_INK}
        titleSize={0.21}
        subSize={0.2}
      />

      {fly < 0.9 && (
        <Packet position={[lerp(-2.2, -0.3, fly), accepted ? 0.38 : lerp(0.38, -0.8, fly), 0.35]} color={accepted ? '#16a34a' : '#dc2626'} radius={0.18} glow={0.6} />
      )}

      {/* Center gate */}
      {mode === 'heap' ? (
        <group position={[0, 0.38, 0]}>
          <Card
            position={[0, 0, 0]}
            w={2.45}
            h={1.4}
            color={accepted ? '#4ade80' : '#fca5a5'}
            border={accepted ? '#15803d' : '#dc2626'}
            title={`Min-Heap (k=3)`}
            sub={`root = ${top3[0] ?? '—'} (threshold)`}
            textColor={DARK_INK}
            titleSize={0.21}
            subSize={0.19}
          />
          {!accepted && <CrossMark position={[0, -0.96, 0.25]} scale={0.65} />}
          {accepted && <CheckMark position={[0, -0.96, 0.25]} scale={0.65} />}
        </group>
      ) : (
        <Card
          position={[0, 0.38, 0]}
          w={2.45}
          h={1.4}
          color="#f87171"
          border="#b91c1c"
          title="Store All 1M"
          sub="sort() every item!"
          textColor="#450a0a"
          titleSize={0.22}
          subSize={0.19}
        />
      )}

      {/* Right: Top 3 Winners */}
      <Label position={[3.35, 1.28, 0]} size={0.21} color="#15803d">
        Top-K Kept in Heap
      </Label>
      {top3.map((v, k) => (
        <Card
          key={k}
          position={[3.35, 0.78 - k * 0.6, 0]}
          w={2.15}
          h={0.5}
          color={k === 0 ? '#fbbf24' : '#22c55e'}
          border={k === 0 ? '#b45309' : '#15803d'}
          textColor={k === 0 ? DARK_INK : '#ffffff'}
          title={k === 0 ? `#${3 - k}: ${v} (heap[0])` : `#${3 - k}: ${v}`}
          titleSize={0.2}
        />
      ))}

      <MeterBar
        position={[0, -1.55, 0]}
        w={8.2}
        h={0.3}
        fill={mode === 'heap' ? 0.08 : 1.0}
        color={mode === 'heap' ? '#16a34a' : '#dc2626'}
        trackColor="#94a3b8"
        label={mode === 'heap' ? 'RAM: O(k) = 10 items · Time: O(n log 10)' : 'RAM: O(n) = 1,000,000 items · Time: O(n log n)'}
        labelColor={mode === 'heap' ? '#15803d' : '#991b1b'}
        labelSize={0.21}
      />
    </group>
  );
}

export function TopKStreamMovie() {
  const [mode, setMode] = useState<'heap' | 'sort'>('heap');
  return (
    <Movie3D
      duration={5.8}
      camera={[0, 0.5, 8.3]}
      caption={() =>
        mode === 'heap'
          ? 'Keep a size-k min-heap: items <= root drop in O(1), winners replace root'
          : 'Sorting the full 1M stream keeps every element in RAM'
      }
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Top-K strategy">
            <button type="button" aria-pressed={mode === 'heap'} onClick={() => setMode('heap')}>
              Min-heap (size k)
            </button>
            <button type="button" aria-pressed={mode === 'sort'} onClick={() => setMode('sort')}>
              Sort all n items
            </button>
          </div>
          <p className="m3d-controls__note">
            Compare streaming Top-K with a fixed-size min-heap vs buffering and sorting the entire stream.
          </p>
        </>
      }
    >
      <TopKStreamScene mode={mode} />
    </Movie3D>
  );
}

/* ---------- 8. Heapify, heap sort and the two-heap median ---------- */
function HeapTechniquesScene() {
  const t = useSceneTime();
  const heapifyStep = ease(seg(t, 0.4, 3.6));
  const medPulse = 0.5 + 0.5 * Math.sin(t * 3.5);
  const sortPhase = Math.min(3, Math.floor(seg(t, 0.6, 4.8) * 4));

  return (
    <group>
      {/* Left: Bottom-up Heapify O(n) */}
      <group position={[-3.05, 0, 0]}>
        <RoundedBox args={[2.86, 3.92, 0.08]} radius={0.12} position={[0, 0, -0.22]}><meshStandardMaterial color="#15803d" /></RoundedBox>
        <RoundedBox args={[2.76, 3.82, 0.1]} radius={0.1} position={[0, 0, -0.15]}><meshStandardMaterial color="#bbf7d0" /></RoundedBox>
        <Label position={[0, 1.58, 0.1]} size={0.2} color="#14532d">1. Heapify O(n)</Label>
        <HeapNode position={[0, 0.85, 0]} radius={0.26} value={5} color="#fbbf24" border="#b45309" />
        <HeapNode position={[-0.7, 0.15, 0]} radius={0.24} value={10} color="#60a5fa" border="#1d4ed8" />
        <HeapNode position={[0.7, 0.15, 0]} radius={0.24} value={15} color="#60a5fa" border="#1d4ed8" />
        {[-1.02, -0.35, 0.35, 1.02].map((lx, k) => (
          <HeapNode key={k} position={[lx, -0.55, 0]} radius={0.22} value={[30, 20, 25, 40][k]} color="#22c55e" border="#15803d" textColor="#ffffff" />
        ))}
        <Label position={[0, -1.12, 0.1]} size={0.18} color="#14532d">Half are leaves (0 swaps)</Label>
        <Label position={[0, -1.48, 0.1]} size={0.18} color={DARK_INK}>
          {heapifyStep > 0.6 ? 'Sift n//2-1 -> 0 runs O(n)' : 'Bottom-up sift down'}
        </Label>
      </group>

      {/* Center: Two-heap median */}
      <group position={[0, 0, 0]}>
        <RoundedBox args={[2.86, 3.92, 0.08]} radius={0.12} position={[0, 0, -0.22]}><meshStandardMaterial color="#1d4ed8" /></RoundedBox>
        <RoundedBox args={[2.76, 3.82, 0.1]} radius={0.1} position={[0, 0, -0.15]}><meshStandardMaterial color="#bfdbfe" /></RoundedBox>
        <Label position={[0, 1.58, 0.1]} size={0.2} color="#1e3a8a">2. Two-Heap Median</Label>
        <Card position={[-0.7, 0.55, 0]} w={1.18} h={1.05} color="#60a5fa" border="#1d4ed8" title="Max" sub="3, 5, [8]" titleSize={0.2} subSize={0.18} />
        <Card position={[0.7, 0.55, 0]} w={1.18} h={1.05} color="#4ade80" border="#15803d" title="Min" sub="[10], 14, 19" titleSize={0.2} subSize={0.18} />
        <Card
          position={[0, -0.45, 0.1]}
          w={2.25}
          h={0.56}
          color="#fbbf24"
          border="#b45309"
          title="Median = (8+10)/2 = 9"
          titleSize={0.19}
          glow={medPulse * 0.25}
        />
        <Label position={[0, -1.18, 0.1]} size={0.18} color="#1e3a8a">Insert: O(log n)</Label>
        <Label position={[0, -1.5, 0.1]} size={0.18} color={DARK_INK}>Median peek: O(1)</Label>
      </group>

      {/* Right: Heap sort */}
      <group position={[3.05, 0, 0]}>
        <RoundedBox args={[2.86, 3.92, 0.08]} radius={0.12} position={[0, 0, -0.22]}><meshStandardMaterial color="#5b21b6" /></RoundedBox>
        <RoundedBox args={[2.76, 3.82, 0.1]} radius={0.1} position={[0, 0, -0.15]}><meshStandardMaterial color="#ddd6fe" /></RoundedBox>
        <Label position={[0, 1.58, 0.1]} size={0.2} color="#4c1d95">3. Heap Sort</Label>
        {[5, 10, 20, 30].map((v, k) => {
          const sorted = 3 - k < sortPhase;
          return (
            <Card
              key={v}
              position={[-0.96 + k * 0.64, 0.45, 0]}
              w={0.56}
              h={0.62}
              color={sorted ? '#22c55e' : '#a78bfa'}
              border={sorted ? '#15803d' : '#5b21b6'}
              textColor={sorted ? '#ffffff' : DARK_INK}
              title={String(v)}
              titleSize={0.2}
            />
          );
        })}
        <Label position={[0, -0.35, 0.1]} size={0.18} color="#4c1d95">Pop max into sorted tail</Label>
        <Label position={[0, -1.12, 0.1]} size={0.18} color={DARK_INK}>O(n log n) in-place</Label>
        <Label position={[0, -1.48, 0.1]} size={0.18} color="#4c1d95">O(1) extra RAM</Label>
      </group>
    </group>
  );
}

/* ---------- 9. A heap is not sorted and cannot search ---------- */
function HeapLimitsScene() {
  const t = useSceneTime();
  const scanPos = (t * 1.1) % 6;
  const peekGlow = 0.5 + 0.5 * Math.sin(t * 5);

  return (
    <group>
      {/* Left: What a heap excels at */}
      <group position={[-2.31, 0, 0]}>
        <RoundedBox args={[4.44, 4.02, 0.08]} radius={0.12} position={[0, 0, -0.22]}><meshStandardMaterial color="#15803d" /></RoundedBox>
        <RoundedBox args={[4.34, 3.92, 0.1]} radius={0.1} position={[0, 0, -0.15]}><meshStandardMaterial color="#bbf7d0" /></RoundedBox>
        <Label position={[0, 1.66, 0.1]} size={0.22} color="#14532d">What a Heap excels at</Label>

        <HeapNode position={[0, 0.85, 0]} radius={0.32} value={5} color="#22c55e" border="#14532d" textColor="#ffffff" glow={0.25 + peekGlow * 0.25} />
        <HeapNode position={[-1.05, 0.05, 0]} radius={0.28} value={20} color="#60a5fa" border="#1d4ed8" />
        <HeapNode position={[1.05, 0.05, 0]} radius={0.28} value={10} color="#60a5fa" border="#1d4ed8" />
        <Line points={[[0, 0.55, 0], [-1.05, 0.35, 0]]} color="#15803d" lineWidth={2.5} />
        <Line points={[[0, 0.55, 0], [1.05, 0.35, 0]]} color="#15803d" lineWidth={3.5} />

        <Card position={[0, -0.76, 0]} w={3.6} h={0.54} color="#4ade80" border="#15803d" title="O(1) peek min  ·  O(log n) push/pop" titleSize={0.19} />
        <Card position={[0, -1.42, 0]} w={3.6} h={0.5} color="#86efac" border="#15803d" title="O(n) heapify  ·  Top-k / Dijkstra" titleSize={0.19} />
      </group>

      {/* Right: What a heap cannot do */}
      <group position={[2.31, 0, 0]}>
        <RoundedBox args={[4.44, 4.02, 0.08]} radius={0.12} position={[0, 0, -0.22]}><meshStandardMaterial color="#dc2626" /></RoundedBox>
        <RoundedBox args={[4.34, 3.92, 0.1]} radius={0.1} position={[0, 0, -0.15]}><meshStandardMaterial color="#fecaca" /></RoundedBox>
        <Label position={[0, 1.66, 0.1]} size={0.22} color="#7f1d1d">What a Heap cannot do</Label>

        <Label position={[0, 1.16, 0.1]} size={0.19} color="#991b1b">Find 25? Siblings unordered -&gt; scan O(n)</Label>
        {[5, 20, 10, 30, 25, 15].map((v, k) => {
          const hit = Math.floor(scanPos) === k;
          return (
            <HeapArrayCell
              key={k}
              x={-1.6 + k * 0.64}
              y={0.48}
              idx={k}
              w={0.56}
              h={0.54}
              value={v}
              color={v === 25 && hit ? '#fbbf24' : hit ? '#ef4444' : '#cbd5e1'}
              border={hit ? '#991b1b' : EMPTY_BORDER}
              textColor={hit && v !== 25 ? '#ffffff' : DARK_INK}
            />
          );
        })}

        <Card position={[0, -0.76, 0]} w={3.7} h={0.54} color="#fca5a5" border="#dc2626" title="Array is NOT sorted · No O(log n) search" titleSize={0.19} />
        <Card position={[0, -1.42, 0]} w={3.7} h={0.5} color="#fde68a" border="#b45309" title="Cancel inside? Use lazy-deletion set" titleSize={0.19} />
      </group>
    </group>
  );
}

/* ---------- 10. Smallest on top, everything else roughly ---------- */
function HeapRecapScene() {
  const t = useSceneTime();
  const pathGlow = (t * 0.9) % 1;
  const activeStep = Math.floor(pathGlow * 3); // 0 -> 2 -> 5
  const finalHeap = [5, 20, 10, 30, 25, 15];

  const leftTreePos: Vec3[] = [
    [-2.0, 1.12, 0],
    [-3.25, 0.34, 0],
    [-0.75, 0.34, 0],
    [-3.95, -0.44, 0],
    [-2.55, -0.44, 0],
    [-0.05, -0.44, 0],
  ];

  return (
    <group>
      <Label position={[-2.0, 1.74, 0]} size={0.21} color="#15803d">
        Root 5 stays smallest; path touches O(log n)
      </Label>

      {[1, 2, 3, 4, 5].map((k) => {
        const p = Math.floor((k - 1) / 2);
        const onPath = k === 2 || k === 5;
        return (
          <Line key={`re-${k}`} points={[leftTreePos[p], leftTreePos[k]]} color={onPath ? '#15803d' : '#475569'} lineWidth={onPath ? 4 : 2.5} />
        );
      })}

      {finalHeap.map((v, k) => {
        const pathHi = (k === 0 && activeStep === 0) || (k === 2 && activeStep === 1) || (k === 5 && activeStep === 2);
        return (
          <HeapNode
            key={`rn-${k}`}
            position={leftTreePos[k]}
            radius={0.3}
            value={v}
            index={k}
            color={k === 0 ? '#22c55e' : pathHi ? '#fbbf24' : '#60a5fa'}
            border={k === 0 ? '#14532d' : pathHi ? '#b45309' : '#1d4ed8'}
            textColor={k === 0 ? '#ffffff' : DARK_INK}
            glow={pathHi ? 0.3 : 0}
          />
        );
      })}

      {/* Backing array below */}
      {finalHeap.map((v, k) => (
        <HeapArrayCell
          key={`ra-${k}`}
          x={-4.0 + k * 0.8}
          y={-1.45}
          idx={k}
          w={0.72}
          h={0.54}
          value={v}
          color={k === 0 ? '#22c55e' : '#60a5fa'}
          border={k === 0 ? '#15803d' : '#1d4ed8'}
          textColor={k === 0 ? '#ffffff' : DARK_INK}
        />
      ))}

      {/* Right summary column */}
      <Card position={[2.65, 1.28, 0]} w={3.4} h={0.88} color="#4ade80" border="#15803d" title="O(1) Peek Extreme" sub="heap[0] is always min (or max)" titleSize={0.21} subSize={0.18} />
      <Card position={[2.65, 0.16, 0]} w={3.4} h={0.88} color="#60a5fa" border="#1d4ed8" title="O(log n) Push & Pop" sub="sift up on push · sift down on pop" titleSize={0.21} subSize={0.18} />
      <Card position={[2.65, -0.96, 0]} w={3.4} h={0.88} color="#fbbf24" border="#b45309" title="O(n) Bottom-up Heapify" sub="pair with Top-K or lazy deletion" titleSize={0.21} subSize={0.18} />
    </group>
  );
}

/* ---------- exported movies ---------- */
export const DispatchSortCostMovie = () => (
  <Movie3D
    duration={5.2}
    camera={[0, 0.5, 8.3]}
    caption={() => 'Re-sorting 64 orders burns 384 ops; a min-heap inserts in just 6 comparisons'}
  >
    <DispatchSortCostScene />
  </Movie3D>
);

export const PushAppendMovie = () => (
  <Movie3D
    duration={5.4}
    camera={[0, 0.5, 8.3]}
    caption={(t) =>
      t < 2.2
        ? 'Append urgent order 5 at index 5 (tail of array)'
        : 'Parent index (5 - 1) // 2 holds 15; 5 < 15 starts sift-up'
    }
  >
    <PushAppendScene />
  </Movie3D>
);

export const SiftUpStep1Movie = () => (
  <Movie3D
    duration={5.6}
    camera={[0, 0.5, 8.3]}
    caption={(t) =>
      t < 3.4
        ? 'Swap index 5 (5) and index 2 (15) in tree and array'
        : '5 climbs to index 2; next parent is root 10 at index 0'
    }
  >
    <SiftUpStep1Scene />
  </Movie3D>
);

export const PopSiftDownMovie = () => (
  <Movie3D
    duration={5.8}
    camera={[0, 0.5, 8.3]}
    caption={(t) =>
      t < 2.8
        ? 'Pop root 5 and promote last item 15 to index 0'
        : 'Compare children 20 and 10, pick smaller child 10, and swap'
    }
  >
    <PopSiftDownScene />
  </Movie3D>
);

export const HeapTechniquesMovie = () => (
  <Movie3D
    duration={5.4}
    camera={[0, 0.5, 8.3]}
    caption={() => 'O(n) bottom-up heapify, two-heap streaming median, and O(n log n) in-place heap sort'}
  >
    <HeapTechniquesScene />
  </Movie3D>
);

export const HeapLimitsMovie = () => (
  <Movie3D
    duration={5.2}
    camera={[0, 0.5, 8.3]}
    caption={() => 'O(1) peek and O(log n) updates, but siblings stay unordered so arbitrary search takes O(n)'}
  >
    <HeapLimitsScene />
  </Movie3D>
);

export const HeapRecapMovie = () => (
  <Movie3D
    duration={5.2}
    camera={[0, 0.5, 8.3]}
    caption={() => 'Parent <= child keeps root minimal while array index math avoids pointers'}
  >
    <HeapRecapScene />
  </Movie3D>
);
