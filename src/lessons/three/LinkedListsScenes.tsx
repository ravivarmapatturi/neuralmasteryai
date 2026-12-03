import { Line, QuadraticBezierLine, RoundedBox, Text } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { FONT, ease, lerp, seg, useSceneTime } from './Movie3D';
import { ArrowHead, Card, CheckMark, CrossMark, Label, MeterBar, Packet, type Vec3 } from './parts';

const DARK_INK = '#0f172a';

/** 3D linked-list node: [ payload | next pointer slot ] with crisp border. */
function ListNode3D({
  position,
  value,
  sub,
  color = '#60a5fa',
  border = '#1d4ed8',
  ptrColor = '#1e293b',
  textColor = DARK_INK,
  w = 1.52,
  h = 0.84,
  d = 0.36,
  opacity = 1,
  scale = 1,
  glow = 0,
  doubly = false,
}: {
  position: Vec3;
  value: string;
  sub?: string;
  color?: string;
  border?: string;
  ptrColor?: string;
  textColor?: string;
  w?: number;
  h?: number;
  d?: number;
  opacity?: number;
  scale?: number;
  glow?: number;
  doubly?: boolean;
}) {
  if (scale <= 0.001 || opacity <= 0.001) return null;
  const ptrW = doubly ? w * 0.18 : w * 0.24;
  const bodyCenterX = doubly ? 0 : -ptrW * 0.45;
  const bodyW = doubly ? w - ptrW * 2 - 0.08 : w - ptrW - 0.06;

  return (
    <group position={position} scale={scale}>
      <RoundedBox args={[w + 0.07, h + 0.07, d * 0.84]} radius={0.08} position={[0, 0, -0.02]}>
        <meshStandardMaterial color={border} transparent opacity={opacity} roughness={0.45} />
      </RoundedBox>
      <RoundedBox args={[w, h, d]} radius={0.08}>
        <meshStandardMaterial color={color} transparent opacity={opacity} emissive={color} emissiveIntensity={glow} roughness={0.38} />
      </RoundedBox>
      {/* Right next-pointer socket */}
      <RoundedBox args={[ptrW, h * 0.78, d + 0.02]} radius={0.05} position={[w / 2 - ptrW / 2 - 0.05, 0, 0.01]}>
        <meshStandardMaterial color={ptrColor} transparent opacity={opacity} roughness={0.4} />
      </RoundedBox>
      {/* Optional left prev-pointer socket */}
      {doubly && (
        <RoundedBox args={[ptrW, h * 0.78, d + 0.02]} radius={0.05} position={[-w / 2 + ptrW / 2 + 0.05, 0, 0.01]}>
          <meshStandardMaterial color={ptrColor} transparent opacity={opacity} roughness={0.4} />
        </RoundedBox>
      )}
      <Text
        font={FONT}
        position={[bodyCenterX, 0, d / 2 + 0.02]}
        fontSize={Math.min(0.26, bodyW * 0.34)}
        color={textColor}
        anchorX="center"
        anchorY="middle"
        maxWidth={bodyW * 0.94}
        fillOpacity={opacity}
      >
        {value}
      </Text>
      {sub && (
        <Label position={[0, -h / 2 - 0.24, 0.1]} size={0.18} color="#334155">
          {sub}
        </Label>
      )}
    </group>
  );
}

/** 3D horizontal/angled arrow from `from` to `to`. */
function LinkArrow({
  from,
  to,
  color = '#1d4ed8',
  opacity = 1,
  scale = 1,
}: {
  from: Vec3;
  to: Vec3;
  color?: string;
  opacity?: number;
  scale?: number;
}) {
  if (opacity <= 0.02 || scale <= 0.01) return null;
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const angle = Math.atan2(dy, dx);
  const tip: Vec3 = [lerp(from[0], to[0], scale), lerp(from[1], to[1], scale), lerp(from[2], to[2], scale)];
  return (
    <group>
      <Line points={[from, tip]} color={color} lineWidth={3} transparent opacity={opacity} />
      <ArrowHead position={tip} angle={angle} color={color} scale={0.72 * opacity} />
    </group>
  );
}

/* ---------- 1. A recently viewed list that shifts on every click ---------- */
const INIT_ITEMS = ['Mug', 'Lamp', 'Rug', 'Pot'];

function ArrayVsLinkedScene() {
  const t = useSceneTime();
  const shiftPhase = ease(seg(t, 0.6, 3.6));
  const dropVase = ease(seg(t, 3.5, 4.7));
  const linkArrow = ease(seg(t, 1.4, 2.8));
  const headMove = ease(seg(t, 2.9, 4.4));
  const slotX = (k: number) => -3.9 + k * 0.8;

  return (
    <group>
      {/* Left panel: Array O(n) shift */}
      <group position={[-2.31, 0, 0]}>
        <RoundedBox args={[4.44, 4.02, 0.08]} radius={0.12} position={[0, 0, -0.22]}>
          <meshStandardMaterial color="#dc2626" />
        </RoundedBox>
        <RoundedBox args={[4.34, 3.92, 0.1]} radius={0.1} position={[0, 0, -0.15]}>
          <meshStandardMaterial color="#fecaca" />
        </RoundedBox>
      </group>
      <Label position={[-2.31, 1.72, 0.1]} size={0.22} color="#7f1d1d">
        Array move-to-front: O(n) shift
      </Label>

      {/* 5 contiguous array slots */}
      {[0, 1, 2, 3, 4].map((k) => (
        <group key={`slot-${k}`} position={[slotX(k), 0.45, -0.05]}>
          <RoundedBox args={[0.74, 0.72, 0.18]} radius={0.06}>
            <meshStandardMaterial color="#e2e8f0" />
          </RoundedBox>
          <Label position={[0, -0.52, 0.1]} size={0.18} color="#7f1d1d">
            {String(k)}
          </Label>
        </group>
      ))}
      {INIT_ITEMS.map((item, k) => {
        const myShift = ease(seg(shiftPhase, (3 - k) * 0.18, (3 - k) * 0.18 + 0.4));
        const x = lerp(slotX(k), slotX(k + 1), myShift);
        return (
          <Card
            key={`arr-${item}`}
            position={[x, 0.45, 0.1]}
            w={0.68}
            h={0.64}
            d={0.2}
            color="#f87171"
            border="#b91c1c"
            textColor="#450a0a"
            title={item}
            titleSize={0.18}
          />
        );
      })}
      {dropVase > 0.05 && (
        <Card
          position={[slotX(0), lerp(1.22, 0.45, dropVase), 0.15]}
          w={0.68}
          h={0.64}
          d={0.2}
          color="#fbbf24"
          border="#b45309"
          textColor={DARK_INK}
          title="Vase"
          titleSize={0.18}
          opacity={dropVase}
        />
      )}
      <MeterBar
        position={[-2.31, -0.96, 0.1]}
        w={3.7}
        h={0.28}
        fill={Math.max(0.05, shiftPhase)}
        color="#dc2626"
        trackColor="#94a3b8"
        label={`${Math.round(shiftPhase * 4)} array shifts (costs O(n))`}
        labelColor="#7f1d1d"
        labelSize={0.2}
      />

      {/* Right panel: Linked List O(1) */}
      <group position={[2.31, 0, 0]}>
        <RoundedBox args={[4.44, 4.02, 0.08]} radius={0.12} position={[0, 0, -0.22]}>
          <meshStandardMaterial color="#15803d" />
        </RoundedBox>
        <RoundedBox args={[4.34, 3.92, 0.1]} radius={0.1} position={[0, 0, -0.15]}>
          <meshStandardMaterial color="#bbf7d0" />
        </RoundedBox>
      </group>
      <Label position={[2.31, 1.72, 0.1]} size={0.22} color="#14532d">
        Linked list rewire: O(1)
      </Label>

      {/* Stationary RAM nodes */}
      <ListNode3D position={[3.35, 0.9, 0.1]} w={1.36} h={0.56} value="Mug" color="#60a5fa" border="#1d4ed8" />
      <ListNode3D position={[1.35, 0.0, 0.1]} w={1.36} h={0.56} value="Lamp" color="#60a5fa" border="#1d4ed8" />
      <ListNode3D position={[3.45, 0.0, 0.1]} w={1.36} h={0.56} value="Rug" color="#60a5fa" border="#1d4ed8" />

      {/* Existing stationary links */}
      <LinkArrow from={[3.35, 0.62, 0.15]} to={[1.4, 0.3, 0.15]} color="#1d4ed8" />
      <LinkArrow from={[2.06, 0.0, 0.15]} to={[2.74, 0.0, 0.15]} color="#1d4ed8" />

      {/* New Vase spawns stationary and links straight to Mug */}
      <ListNode3D
        position={[1.25, 0.9, 0.1]}
        w={1.36}
        h={0.56}
        value="Vase"
        color="#22c55e"
        border="#15803d"
        textColor="#ffffff"
        scale={ease(seg(t, 0.4, 1.3))}
      />
      <LinkArrow from={[1.96, 0.9, 0.15]} to={[2.62, 0.9, 0.15]} color="#15803d" scale={linkArrow} opacity={linkArrow} />

      <Card
        position={[lerp(3.35, 1.25, headMove), 1.36, 0.2]}
        w={0.95}
        h={0.34}
        color="#fbbf24"
        border="#b45309"
        title="head"
        titleSize={0.18}
      />

      <MeterBar
        position={[2.31, -0.96, 0.1]}
        w={3.7}
        h={0.28}
        fill={0.16}
        color="#16a34a"
        trackColor="#94a3b8"
        label="2 pointer writes · 0 RAM moves (O(1))"
        labelColor="#14532d"
        labelSize={0.2}
      />
    </group>
  );
}

/* ---------- 2. Nodes that point to the next node (INTERACTIVE #1) ---------- */
const CHAIN_ITEMS = [
  { val: 'Mug', sub: 'head' },
  { val: 'Lamp', sub: 'node 1' },
  { val: 'Rug', sub: 'node 2' },
  { val: 'Pot', sub: 'tail' },
];

function NodeChainScene({ targetIdx }: { targetIdx: number }) {
  const t = useSceneTime();
  const xAt = (k: number) => -3.55 + k * 2.1;
  const walkP = seg(t, 0.6, 4.6) * Math.max(0.01, targetIdx);
  const curIdx = targetIdx === 0 ? 0 : Math.min(targetIdx, Math.floor(walkP));
  const frac = targetIdx === 0 ? 0 : walkP - Math.floor(walkP);
  const probeX = targetIdx === 0 ? xAt(0) : walkP >= targetIdx ? xAt(targetIdx) : lerp(xAt(curIdx), xAt(curIdx + 1), ease(frac));
  const arrived = targetIdx === 0 ? t >= 0.8 : walkP >= targetIdx - 0.02;

  return (
    <group>
      <Label position={[0, 1.74, 0]} size={0.22} color="#1e3a8a">
        {`Each node stores [ value | next ] · walking to index ${targetIdx} (${CHAIN_ITEMS[targetIdx].val})`}
      </Label>

      {/* head badge */}
      <Card position={[-3.55, 1.28, 0.1]} w={1.15} h={0.44} color="#fbbf24" border="#b45309" title="head" titleSize={0.2} />
      <LinkArrow from={[-3.55, 1.04, 0.1]} to={[-3.55, 0.72, 0.1]} color="#b45309" />

      {CHAIN_ITEMS.map((it, k) => {
        const isHit = arrived && k === targetIdx;
        const isVisited = k <= curIdx || arrived && k <= targetIdx;
        return (
          <group key={it.val}>
            <ListNode3D
              position={[xAt(k), 0.15, 0]}
              w={1.54}
              h={0.9}
              value={it.val}
              sub={it.sub}
              color={isHit ? '#22c55e' : isVisited ? '#60a5fa' : '#93c5fd'}
              border={isHit ? '#15803d' : '#1d4ed8'}
              ptrColor={k === 3 ? '#dc2626' : '#1e293b'}
              textColor={isHit ? '#ffffff' : DARK_INK}
              glow={isHit ? 0.32 : 0}
            />
            {k < 3 && <LinkArrow from={[xAt(k) + 0.78, 0.15, 0.1]} to={[xAt(k + 1) - 0.8, 0.15, 0.1]} color="#1d4ed8" />}
          </group>
        );
      })}

      {/* Pot.next -> None */}
      <LinkArrow from={[xAt(3) + 0.78, 0.15, 0.1]} to={[3.72, 0.15, 0.1]} color="#dc2626" />
      <Card position={[4.15, 0.15, 0]} w={0.76} h={0.56} color="#94a3b8" border="#475569" textColor={DARK_INK} title="None" titleSize={0.19} />

      {/* Traversal probe */}
      <Packet position={[probeX, 0.85, 0.35]} color={arrived ? '#16a34a' : '#d97706'} radius={0.16} glow={0.65} />

      <Card
        position={[0, -1.55, 0]}
        w={8.4}
        h={0.64}
        color={arrived ? '#4ade80' : '#93c5fd'}
        border={arrived ? '#15803d' : '#1d4ed8'}
        title={
          arrived
            ? `Reached index ${targetIdx} (${CHAIN_ITEMS[targetIdx].val}) after ${targetIdx + 1} pointer hop(s) -> O(n) indexing`
            : `Following .next pointer: hop ${curIdx + 1} of ${targetIdx + 1}...`
        }
        textColor={DARK_INK}
        titleSize={0.2}
      />
    </group>
  );
}

export function NodeChainMovie() {
  const [targetIdx, setTargetIdx] = useState(3);
  return (
    <Movie3D
      duration={5.4}
      camera={[0, 0.5, 8.3]}
      caption={() => `Traversing head -> next pointers to index ${targetIdx} (${CHAIN_ITEMS[targetIdx].val})`}
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Target node index to reach">
            {CHAIN_ITEMS.map((it, idx) => (
              <button key={it.val} type="button" aria-pressed={targetIdx === idx} onClick={() => setTargetIdx(idx)}>
                {`[${idx}] ${it.val}`}
              </button>
            ))}
          </div>
          <p className="m3d-controls__note">
            Pick an index to watch sequential pointer hopping from head — no random O(1) indexing!
          </p>
        </>
      }
    >
      <NodeChainScene targetIdx={targetIdx} />
    </Movie3D>
  );
}

/* ---------- 3. Step 1: insert at the head in O(1) ---------- */
function PrependHeadScene() {
  const t = useSceneTime();
  const spawnVase = ease(seg(t, 0.3, 1.4));
  const linkVase = ease(seg(t, 1.6, 3.0));
  const moveHead = ease(seg(t, 3.2, 4.6));
  const settleY = ease(seg(t, 4.0, 5.2));

  const xs = [-1.6, 0.25, 2.1, 3.95];
  const vasePos: Vec3 = [-3.65, lerp(1.15, 0.1, settleY), 0];

  return (
    <group>
      <Label position={[0, 1.74, 0]} size={0.22} color="#15803d">
        {moveHead > 0.6
          ? '2. head = vase -> Vase is the new head! Zero existing nodes moved'
          : linkVase > 0.3
            ? '1. vase.next = head (links straight to Mug)'
            : 'Allocate Vase in RAM; Mug -> Lamp -> Rug -> Pot stay untouched'}
      </Label>

      {/* Moving head pointer */}
      <Card
        position={[lerp(xs[0], -3.65, moveHead), 1.38, 0.15]}
        w={1.2}
        h={0.44}
        color="#fbbf24"
        border="#b45309"
        title="head"
        titleSize={0.21}
      />

      {/* Existing 4 nodes stay rock-solid stationary */}
      {['Mug', 'Lamp', 'Rug', 'Pot'].map((val, k) => (
        <group key={val}>
          <ListNode3D
            position={[xs[k], 0.1, 0]}
            w={1.32}
            h={0.82}
            value={val}
            sub={k === 0 ? (moveHead > 0.6 ? 'old head' : 'head') : k === 3 ? 'tail -> None' : 'unchanged'}
            color="#60a5fa"
            border="#1d4ed8"
          />
          {k < 3 && <LinkArrow from={[xs[k] + 0.67, 0.1, 0.1]} to={[xs[k + 1] - 0.68, 0.1, 0.1]} color="#1d4ed8" />}
        </group>
      ))}

      {/* New Vase node */}
      <ListNode3D
        position={vasePos}
        w={1.38}
        h={0.82}
        value="Vase"
        sub={moveHead > 0.6 ? 'new head!' : 'new node'}
        color="#22c55e"
        border="#15803d"
        textColor="#ffffff"
        scale={spawnVase}
        glow={moveHead > 0.6 ? 0.32 : 0}
      />

      {linkVase > 0.05 && (
        <LinkArrow
          from={[vasePos[0] + 0.7, vasePos[1], 0.15]}
          to={[xs[0] - 0.7, 0.1, 0.15]}
          color="#15803d"
          scale={linkVase}
          opacity={linkVase}
        />
      )}

      <Card
        position={[0, -1.68, 0]}
        w={8.4}
        h={0.58}
        color={moveHead > 0.6 ? '#4ade80' : '#fde68a'}
        border={moveHead > 0.6 ? '#15803d' : '#d97706'}
        title="2 pointer assignments · 0 nodes shifted in RAM -> strict O(1)"
        textColor={DARK_INK}
        titleSize={0.21}
      />
    </group>
  );
}

/* ---------- 4. Step 2: unlink a node and move it to front (INTERACTIVE #2 + extra) ---------- */
function DoublyUnlinkScene({ pick }: { pick: 'Lamp' | 'Mug' }) {
  const t = useSceneTime();
  const bypass = ease(seg(t, 1.0, 2.5));
  const lift = ease(seg(t, 2.6, 4.4));
  const attach = ease(seg(t, 4.0, 5.4));

  const xs = [-3.45, -1.15, 1.15, 3.45];
  const baseNames = ['Vase', 'Mug', 'Lamp', 'Rug'];
  const pickIdx = pick === 'Lamp' ? 2 : 1;

  const pickedX = lerp(xs[pickIdx], -3.45, ease(seg(lift, 0.35, 1.0)));
  const pickedY = lerp(-0.32, 0.96, ease(seg(lift, 0, 0.45)));

  return (
    <group>
      <Label position={[0, 1.74, 0]} size={0.21} color="#1e3a8a">
        {attach > 0.5
          ? `2. Attach ${pick} before Vase as the new head -> O(1) move-to-front`
          : bypass > 0.4
            ? `1. Bypass ${pick}: prev.next = node.next & next.prev = node.prev`
            : `Shopper clicks ${pick}: unlink using its prev & next pointers`}
      </Label>

      {/* Stationary neighbors */}
      {baseNames.map((name, k) => {
        if (k === pickIdx) return null;
        return (
          <ListNode3D
            key={name}
            position={[xs[k], -0.32, 0]}
            w={1.5}
            h={0.84}
            doubly
            value={name}
            sub={k === 0 ? (attach > 0.5 ? 'old head' : 'head') : undefined}
            color="#60a5fa"
            border="#1d4ed8"
          />
        );
      })}

      {/* Active links that stay intact */}
      {pickIdx === 2 && (
        <>
          <LinkArrow from={[xs[0] + 0.76, -0.18, 0.1]} to={[xs[1] - 0.78, -0.18, 0.1]} color="#1d4ed8" />
          <LinkArrow from={[xs[1] - 0.76, -0.46, 0.1]} to={[xs[0] + 0.78, -0.46, 0.1]} color="#0f766e" />
        </>
      )}
      {pickIdx === 1 && (
        <>
          <LinkArrow from={[xs[2] + 0.76, -0.18, 0.1]} to={[xs[3] - 0.78, -0.18, 0.1]} color="#1d4ed8" />
          <LinkArrow from={[xs[3] - 0.76, -0.46, 0.1]} to={[xs[2] + 0.78, -0.46, 0.1]} color="#0f766e" />
        </>
      )}

      {/* Bypass curved prev <-> next bridge */}
      {bypass > 0.05 && (
        <>
          <QuadraticBezierLine
            start={[xs[pickIdx - 1] + 0.72, -0.14, 0.15]}
            end={[xs[pickIdx + 1] - 0.72, -0.14, 0.15]}
            mid={[xs[pickIdx], -1.18, 0.25]}
            color="#d97706"
            lineWidth={4}
            transparent
            opacity={bypass}
          />
          <Label position={[xs[pickIdx], -1.08, 0.3]} size={0.19} color="#b45309">
            {`${baseNames[pickIdx - 1]} <-> ${baseNames[pickIdx + 1]} (bypass)`}
          </Label>
        </>
      )}

      {/* Moving clicked node */}
      <ListNode3D
        position={[pickedX, pickedY, 0.15]}
        w={1.54}
        h={0.84}
        doubly
        value={pick}
        sub={attach > 0.5 ? 'new head!' : 'clicked'}
        color={attach > 0.5 ? '#22c55e' : '#fbbf24'}
        border={attach > 0.5 ? '#15803d' : '#b45309'}
        textColor={attach > 0.5 ? '#ffffff' : DARK_INK}
        glow={attach > 0.5 ? 0.3 : 0.15}
      />

      {/* New head -> Vase splice */}
      {attach > 0.1 && (
        <LinkArrow from={[-3.45, 0.52, 0.2]} to={[-3.45, 0.14, 0.2]} color="#15803d" scale={attach} opacity={attach} />
      )}

      <Card
        position={[0, -1.78, 0]}
        w={8.5}
        h={0.54}
        color={attach > 0.5 ? '#4ade80' : '#fde68a'}
        border={attach > 0.5 ? '#15803d' : '#d97706'}
        title="4 pointer edits (prev.next, next.prev, node.next, head) -> O(1) without scanning!"
        textColor={DARK_INK}
        titleSize={0.19}
      />
    </group>
  );
}

export function DoublyUnlinkMovie() {
  const [pick, setPick] = useState<'Lamp' | 'Mug'>('Lamp');
  return (
    <Movie3D
      duration={6}
      camera={[0, 0.5, 8.3]}
      caption={(t) =>
        t < 2.5
          ? `Neighbor pointers bridge past ${pick} in O(1)`
          : `${pick} lifts cleanly and links before Vase as the new head`
      }
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Pick a node to move to front">
            {(['Lamp', 'Mug'] as const).map((item) => (
              <button key={item} type="button" aria-pressed={pick === item} onClick={() => setPick(item)}>
                {`Click ${item}`}
              </button>
            ))}
          </div>
          <p className="m3d-controls__note">
            Choose which node Maya clicks, or switch to the Try recent list tab to reorder items yourself.
          </p>
        </>
      }
    >
      <DoublyUnlinkScene pick={pick} />
    </Movie3D>
  );
}

/* ---------- 5. Singly, doubly, circular and the sentinel (INTERACTIVE #3) ---------- */
function ListVariantsScene({ focus }: { focus: 'all' | 'circular' | 'sentinel' }) {
  const t = useSceneTime();
  const loopP = (t * 0.45) % 1;
  const insertP = ease(seg(t, 1.2, 3.6));

  if (focus === 'circular') {
    const xs = [-3.0, 0, 3.0];
    const orbX = loopP < 0.66 ? lerp(-3.0, 3.0, loopP / 0.66) : lerp(3.0, -3.0, (loopP - 0.66) / 0.34);
    const orbY = loopP < 0.66 ? 0.42 : 0.42 - Math.sin(((loopP - 0.66) / 0.34) * Math.PI) * 1.45;
    return (
      <group>
        <Label position={[0, 1.72, 0]} size={0.22} color="#312e81">
          Circular linked list: tail.next wraps back to head (round-robin scheduler)
        </Label>
        {['Task A', 'Task B', 'Task C'].map((name, k) => (
          <group key={name}>
            <ListNode3D
              position={[xs[k], 0.42, 0]}
              w={1.85}
              h={0.96}
              value={name}
              sub={k === 0 ? 'head' : k === 2 ? 'tail -> head' : 'worker'}
              color={Math.abs(orbX - xs[k]) < 0.85 && loopP < 0.72 ? '#4ade80' : '#60a5fa'}
              border="#1d4ed8"
            />
            {k < 2 && <LinkArrow from={[xs[k] + 0.94, 0.42, 0.1]} to={[xs[k + 1] - 0.96, 0.42, 0.1]} color="#1d4ed8" />}
          </group>
        ))}
        <QuadraticBezierLine start={[3.0, -0.08, 0.1]} end={[-3.0, -0.08, 0.1]} mid={[0, -1.75, 0.1]} color="#7c3aed" lineWidth={4} />
        <ArrowHead position={[-3.0, -0.14, 0.1]} angle={Math.PI / 2} color="#7c3aed" scale={0.85} />
        <Packet position={[orbX, orbY + 0.42, 0.35]} color="#f59e0b" radius={0.18} glow={0.7} />
        <Label position={[0, -1.58, 0.2]} size={0.22} color="#5b21b6">
          {'tail.next = head -> endless round-robin cycle with zero resets'}
        </Label>
      </group>
    );
  }

  if (focus === 'sentinel') {
    return (
      <group>
        <Label position={[0, 1.72, 0]} size={0.22} color="#15803d">
          Dummy Sentinels: fixed HEAD* and TAIL* remove empty-list edge bugs
        </Label>
        <ListNode3D position={[-3.5, 0.2, 0]} w={1.55} h={0.95} doubly value="HEAD*" sub="sentinel" color="#fbbf24" border="#b45309" />
        <ListNode3D position={[3.5, 0.2, 0]} w={1.55} h={0.95} doubly value="TAIL*" sub="sentinel" color="#fbbf24" border="#b45309" />
        {insertP < 0.35 && (
          <LinkArrow from={[-2.7, 0.2, 0.1]} to={[2.68, 0.2, 0.1]} color="#475569" opacity={1 - insertP * 2} />
        )}
        <ListNode3D
          position={[0, lerp(1.25, 0.2, insertP), 0]}
          w={1.75}
          h={0.95}
          doubly
          value="Mug"
          sub="inserted cleanly!"
          color="#22c55e"
          border="#15803d"
          textColor="#ffffff"
          scale={Math.max(0.01, insertP)}
        />
        {insertP > 0.4 && (
          <>
            <LinkArrow from={[-2.7, 0.2, 0.1]} to={[-0.92, 0.2, 0.1]} color="#15803d" scale={insertP} />
            <LinkArrow from={[0.9, 0.2, 0.1]} to={[2.68, 0.2, 0.1]} color="#15803d" scale={insertP} />
          </>
        )}
        <Card
          position={[0, -1.55, 0]}
          w={8.4}
          h={0.64}
          color="#4ade80"
          border="#15803d"
          title="Every real node always has a non-None prev and next -> zero if head is None checks!"
          textColor={DARK_INK}
          titleSize={0.2}
        />
      </group>
    );
  }

  return (
    <group>
      {/* Top-Left: Singly */}
      <group position={[-2.3, 1.08, 0]}>
        <RoundedBox args={[4.44, 2.02, 0.08]} radius={0.12} position={[0, 0, -0.22]}><meshStandardMaterial color="#1d4ed8" /></RoundedBox>
        <RoundedBox args={[4.34, 1.92, 0.1]} radius={0.1} position={[0, 0, -0.15]}><meshStandardMaterial color="#bfdbfe" /></RoundedBox>
        <Label position={[0, 0.68, 0.1]} size={0.21} color="#1e3a8a">Singly (next only)</Label>
        {['A', 'B', 'C'].map((v, k) => (
          <group key={v}>
            <ListNode3D position={[-1.3 + k * 1.15, 0.02, 0]} w={0.78} h={0.56} value={v} color="#60a5fa" border="#1d4ed8" />
            {k < 2 && <LinkArrow from={[-0.88 + k * 1.15, 0.02, 0.1]} to={[-0.56 + k * 1.15, 0.02, 0.1]} color="#1d4ed8" />}
          </group>
        ))}
        <Packet position={[lerp(-1.3, 1.0, loopP), 0.44, 0.25]} radius={0.11} color="#1d4ed8" />
        <Label position={[0, -0.68, 0.1]} size={0.18} color={DARK_INK}>Smallest RAM; needs prev to delete</Label>
      </group>

      {/* Top-Right: Doubly */}
      <group position={[2.3, 1.08, 0]}>
        <RoundedBox args={[4.44, 2.02, 0.08]} radius={0.12} position={[0, 0, -0.22]}><meshStandardMaterial color="#15803d" /></RoundedBox>
        <RoundedBox args={[4.34, 1.92, 0.1]} radius={0.1} position={[0, 0, -0.15]}><meshStandardMaterial color="#bbf7d0" /></RoundedBox>
        <Label position={[0, 0.68, 0.1]} size={0.21} color="#14532d">Doubly (prev + next)</Label>
        {['A', 'B', 'C'].map((v, k) => (
          <group key={v}>
            <ListNode3D position={[-1.25 + k * 1.25, 0.02, 0]} w={0.86} h={0.56} doubly value={v} color="#4ade80" border="#15803d" />
            {k < 2 && (
              <>
                <LinkArrow from={[-0.78 + k * 1.25, 0.12, 0.1]} to={[-0.46 + k * 1.25, 0.12, 0.1]} color="#15803d" />
                <LinkArrow from={[-0.44 + k * 1.25, -0.08, 0.1]} to={[-0.76 + k * 1.25, -0.08, 0.1]} color="#0f766e" />
              </>
            )}
          </group>
        ))}
        <Label position={[0, -0.68, 0.1]} size={0.18} color={DARK_INK}>O(1) self-unlink; ideal for LRU</Label>
      </group>

      {/* Bottom-Left: Circular */}
      <group position={[-2.3, -1.08, 0]}>
        <RoundedBox args={[4.44, 2.02, 0.08]} radius={0.12} position={[0, 0, -0.22]}><meshStandardMaterial color="#5b21b6" /></RoundedBox>
        <RoundedBox args={[4.34, 1.92, 0.1]} radius={0.1} position={[0, 0, -0.15]}><meshStandardMaterial color="#ddd6fe" /></RoundedBox>
        <Label position={[0, 0.68, 0.1]} size={0.21} color="#4c1d95">Circular (tail -&gt; head)</Label>
        {['A', 'B', 'C'].map((v, k) => (
          <group key={v}>
            <ListNode3D position={[-1.25 + k * 1.25, 0.12, 0]} w={0.78} h={0.52} value={v} color="#a78bfa" border="#5b21b6" />
            {k < 2 && <LinkArrow from={[-0.82 + k * 1.25, 0.12, 0.1]} to={[-0.46 + k * 1.25, 0.12, 0.1]} color="#5b21b6" />}
          </group>
        ))}
        <QuadraticBezierLine start={[1.25, -0.14, 0.1]} end={[-1.25, -0.14, 0.1]} mid={[0, -0.58, 0.1]} color="#5b21b6" lineWidth={3} />
        <Label position={[0, -0.72, 0.1]} size={0.18} color={DARK_INK}>Wraps for round-robin schedulers</Label>
      </group>

      {/* Bottom-Right: Dummy Sentinel */}
      <group position={[2.3, -1.08, 0]}>
        <RoundedBox args={[4.44, 2.02, 0.08]} radius={0.12} position={[0, 0, -0.22]}><meshStandardMaterial color="#b45309" /></RoundedBox>
        <RoundedBox args={[4.34, 1.92, 0.1]} radius={0.1} position={[0, 0, -0.15]}><meshStandardMaterial color="#fde68a" /></RoundedBox>
        <Label position={[0, 0.68, 0.1]} size={0.21} color="#78350f">Dummy Sentinel</Label>
        {['H*', 'A', 'B', 'T*'].map((v, k) => (
          <group key={v}>
            <ListNode3D
              position={[-1.44 + k * 0.96, 0.02, 0]}
              w={0.68}
              h={0.54}
              value={v}
              color={k === 0 || k === 3 ? '#fbbf24' : '#4ade80'}
              border={k === 0 || k === 3 ? '#b45309' : '#15803d'}
            />
            {k < 3 && <LinkArrow from={[-1.08 + k * 0.96, 0.02, 0.1]} to={[-0.82 + k * 0.96, 0.02, 0.1]} color="#78350f" />}
          </group>
        ))}
        <Label position={[0, -0.68, 0.1]} size={0.18} color={DARK_INK}>Anchor nodes prevent None bugs</Label>
      </group>
    </group>
  );
}

export function ListVariantsMovie() {
  const [focus, setFocus] = useState<'all' | 'circular' | 'sentinel'>('all');
  return (
    <Movie3D
      duration={5.2}
      camera={[0, 0.5, 8.3]}
      caption={() =>
        focus === 'circular'
          ? 'Circular lists wrap tail.next back to head for round-robin rotation'
          : focus === 'sentinel'
            ? 'Dummy head/tail sentinels eliminate special-case None checks'
            : 'Four node layouts: singly, doubly, circular, and dummy sentinel'
      }
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Focus layout">
            <button type="button" aria-pressed={focus === 'all'} onClick={() => setFocus('all')}>All 4 layouts</button>
            <button type="button" aria-pressed={focus === 'circular'} onClick={() => setFocus('circular')}>Circular loop</button>
            <button type="button" aria-pressed={focus === 'sentinel'} onClick={() => setFocus('sentinel')}>Dummy Sentinel</button>
          </div>
          <p className="m3d-controls__note">
            Zoom into the Circular loop or Dummy Sentinel mechanism, or inspect all four side by side.
          </p>
        </>
      }
    >
      <ListVariantsScene focus={focus} />
    </Movie3D>
  );
}

/* ---------- 6. Reverse step 1: turn each pointer around (INTERACTIVE #4) ---------- */
const REV_VALS = ['Mug', 'Lamp', 'Rug', 'Pot'];

function ReverseFlipScene({ saveNxt }: { saveNxt: boolean }) {
  const t = useSceneTime();
  const xs = [-3.35, -1.12, 1.12, 3.35];

  if (!saveNxt) {
    const flip = ease(seg(t, 1.0, 2.5));
    const lostDrop = ease(seg(t, 2.2, 4.5));
    return (
      <group>
        <Label position={[0, 1.7, 0]} size={0.21} color="#b91c1c">
          BUG: flipping cur.next = prev BEFORE saving nxt drops the rest of the list!
        </Label>
        <ListNode3D position={[xs[0], 0.25, 0]} w={1.48} h={0.86} value="Mug" color="#fbbf24" border="#b45309" />
        <LinkArrow from={[-4.05, 0.25, 0.1]} to={[-4.5, 0.25, 0.1]} color="#dc2626" scale={flip} opacity={flip} />
        <LinkArrow from={[xs[0] + 0.76, 0.25, 0.1]} to={[xs[1] - 0.78, 0.25, 0.1]} color="#1d4ed8" opacity={1 - flip} />

        {[1, 2, 3].map((k) => (
          <group key={k} position={[xs[k], lerp(0.25, -0.75, lostDrop), 0]}>
            <ListNode3D position={[0, 0, 0]} w={1.48} h={0.86} value={REV_VALS[k]} color="#f87171" border="#dc2626" opacity={lerp(1, 0.45, lostDrop)} />
            {k < 3 && <LinkArrow from={[0.76, 0, 0.1]} to={[1.46, 0, 0.1]} color="#dc2626" opacity={lerp(1, 0.45, lostDrop)} />}
          </group>
        ))}

        <CrossMark position={[-2.24, 0.25, 0.3]} scale={0.7 * flip} />
        <Card
          position={[0, -1.78, 0]}
          w={8.4}
          h={0.56}
          color="#fca5a5"
          border="#dc2626"
          title="Pointer to Lamp overwritten -> Lamp -> Rug -> Pot orphaned in RAM!"
          textColor="#450a0a"
          titleSize={0.21}
        />
      </group>
    );
  }

  // 4 clean reversal steps over t in [0.4, 5.6]
  const raw = seg(t, 0.4, 5.6) * 4;
  const step = Math.min(3, Math.floor(raw));
  const local = raw - step;
  const flippedCount = Math.min(4, step + (local > 0.55 ? 1 : 0));
  const done = t >= 5.6;

  const curIdx = done ? 4 : step;
  const prevIdx = done ? 3 : step - 1;
  const nxtIdx = done ? 4 : Math.min(4, step + (local > 0.15 ? 1 : 0));
  const posAt = (idx: number) => (idx < 0 ? -4.35 : idx >= 4 ? 4.35 : xs[idx]);

  return (
    <group>
      <Label position={[0, 1.68, 0]} size={0.21} color="#1e3a8a">
        {done
          ? 'All 4 pointers reversed in place! prev lands on Pot (new head)'
          : `Step ${step + 1}: save nxt=${nxtIdx < 4 ? REV_VALS[nxtIdx] : 'None'}, flip ${REV_VALS[step]}.next -> ${prevIdx >= 0 ? REV_VALS[prevIdx] : 'None'}`}
      </Label>

      {/* Nodes */}
      {REV_VALS.map((val, k) => {
        const isFlipped = k < flippedCount;
        const isCur = !done && k === curIdx;
        return (
          <ListNode3D
            key={val}
            position={[xs[k], 0.08, 0]}
            w={1.48}
            h={0.84}
            value={val}
            color={isFlipped ? '#4ade80' : isCur ? '#fbbf24' : '#60a5fa'}
            border={isFlipped ? '#15803d' : isCur ? '#b45309' : '#1d4ed8'}
          />
        );
      })}

      {/* Original forward links not yet flipped */}
      {[0, 1, 2].map((k) => {
        if (k < flippedCount) return null;
        return <LinkArrow key={`fwd-${k}`} from={[xs[k] + 0.76, 0.08, 0.1]} to={[xs[k + 1] - 0.78, 0.08, 0.1]} color="#1d4ed8" />;
      })}

      {/* Reversed backward links */}
      {Array.from({ length: flippedCount }, (_, k) => {
        const targetX = k === 0 ? -4.45 : xs[k - 1] + 0.78;
        return <LinkArrow key={`rev-${k}`} from={[xs[k] - 0.76, 0.08, 0.15]} to={[targetX, 0.08, 0.15]} color="#15803d" />;
      })}

      {/* Pointer badges */}
      <Label position={[posAt(prevIdx), 0.98, 0.2]} size={0.21} color="#b45309">
        {`prev`}
      </Label>
      <Label position={[posAt(curIdx), -0.88, 0.2]} size={0.21} color="#1d4ed8">
        {curIdx >= 4 ? 'cur=None' : 'cur'}
      </Label>
      {!done && (
        <Label position={[posAt(nxtIdx), -1.24, 0.2]} size={0.21} color="#9d174d">
          {nxtIdx >= 4 ? 'nxt=None' : 'nxt'}
        </Label>
      )}

      <Card
        position={[0, -1.84, 0]}
        w={8.4}
        h={0.52}
        color={done ? '#4ade80' : '#93c5fd'}
        border={done ? '#15803d' : '#1d4ed8'}
        title="1) nxt = cur.next   2) cur.next = prev   3) prev = cur   4) cur = nxt"
        textColor={DARK_INK}
        titleSize={0.2}
      />
    </group>
  );
}

export function ReverseFlipMovie() {
  const [saveNxt, setSaveNxt] = useState(true);
  return (
    <Movie3D
      duration={6.2}
      camera={[0, 0.5, 8.3]}
      caption={() =>
        saveNxt
          ? 'Saving nxt before flipping cur.next keeps the rest of the list reachable'
          : 'Forgetting to save nxt breaks the bridge and leaks the remaining nodes!'
      }
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Pointer order">
            <button type="button" aria-pressed={saveNxt} onClick={() => setSaveNxt(true)}>
              Safe: save nxt first
            </button>
            <button type="button" aria-pressed={!saveNxt} onClick={() => setSaveNxt(false)}>
              Bug: forget nxt
            </button>
          </div>
          <p className="m3d-controls__note">
            Toggle to see why saving nxt = cur.next MUST happen before flipping cur.next = prev.
          </p>
        </>
      }
    >
      <ReverseFlipScene saveNxt={saveNxt} />
    </Movie3D>
  );
}

/* ---------- 7. Reverse step 2: prev becomes the new head ---------- */
function ReverseFinishScene() {
  const t = useSceneTime();
  const flipLast = ease(seg(t, 0.6, 2.4));
  const promotePrev = ease(seg(t, 2.5, 4.2));
  const xs = [-3.35, -1.12, 1.12, 3.35];

  return (
    <group>
      <Label position={[0, 1.74, 0]} size={0.22} color="#15803d">
        {promotePrev > 0.6
          ? 'Loop exits (cur == None): return prev -> Pot is the new head!'
          : 'Final step: Pot flips its pointer back to Rug'}
      </Label>

      {REV_VALS.map((val, k) => {
        const isPot = k === 3;
        return (
          <ListNode3D
            key={val}
            position={[xs[k], 0.15, 0]}
            w={1.48}
            h={0.86}
            value={val}
            sub={isPot && promotePrev > 0.6 ? 'new head!' : k === 0 ? 'new tail -> None' : 'flipped'}
            color={isPot && promotePrev > 0.6 ? '#22c55e' : '#4ade80'}
            border="#15803d"
            textColor={isPot && promotePrev > 0.6 ? '#ffffff' : DARK_INK}
            glow={isPot && promotePrev > 0.6 ? 0.35 : 0}
          />
        );
      })}

      {/* Mug -> None, Lamp -> Mug, Rug -> Lamp */}
      <LinkArrow from={[xs[0] - 0.76, 0.15, 0.1]} to={[-4.45, 0.15, 0.1]} color="#15803d" />
      <LinkArrow from={[xs[1] - 0.76, 0.15, 0.1]} to={[xs[0] + 0.78, 0.15, 0.1]} color="#15803d" />
      <LinkArrow from={[xs[2] - 0.76, 0.15, 0.1]} to={[xs[1] + 0.78, 0.15, 0.1]} color="#15803d" />

      {/* Pot -> Rug animates */}
      <LinkArrow
        from={[xs[3] - 0.76, 0.15, 0.15]}
        to={[xs[2] + 0.78, 0.15, 0.15]}
        color="#15803d"
        scale={flipLast}
        opacity={flipLast}
      />

      {/* Moving prev & cur pointers */}
      <Card
        position={[lerp(xs[2], xs[3], promotePrev), 1.24, 0.2]}
        w={1.55}
        h={0.46}
        color="#fbbf24"
        border="#b45309"
        title={promotePrev > 0.6 ? 'prev (HEAD)' : 'prev'}
        titleSize={0.2}
      />
      <Label position={[lerp(xs[3], 4.35, promotePrev), -1.02, 0.2]} size={0.21} color="#dc2626">
        {promotePrev > 0.6 ? 'cur = None (exit)' : 'cur'}
      </Label>

      <Card
        position={[0, -1.78, 0]}
        w={8.4}
        h={0.56}
        color="#4ade80"
        border="#15803d"
        title="Result: Pot -> Rug -> Lamp -> Mug -> None (O(n) time · O(1) space)"
        textColor={DARK_INK}
        titleSize={0.21}
      />
    </group>
  );
}

/* ---------- 8. Merge phone and laptop histories in one pass ---------- */
function MergeTwoListsScene() {
  const t = useSceneTime();
  const s1 = ease(seg(t, 0.8, 1.8)); // 10 wins
  const s2 = ease(seg(t, 2.0, 3.0)); // 15 wins
  const s3 = ease(seg(t, 3.2, 4.2)); // 22 wins
  const s4 = ease(seg(t, 4.4, 5.4)); // 30 wins

  const mergedXs = [-3.6, -1.8, 0.0, 1.8, 3.6];
  const tailIdx = s4 > 0.7 ? 4 : s3 > 0.7 ? 3 : s2 > 0.7 ? 2 : s1 > 0.7 ? 1 : 0;

  return (
    <group>
      <Label position={[-2.2, 1.72, 0]} size={0.21} color="#1d4ed8">
        Phone chain: 10 -&gt; 22
      </Label>
      <ListNode3D position={[-3.3, 1.22, 0]} w={1.36} h={0.68} value="10" color="#60a5fa" border="#1d4ed8" opacity={s1 > 0.7 ? 0.35 : 1} />
      <LinkArrow from={[-2.6, 1.22, 0.1]} to={[-1.95, 1.22, 0.1]} color="#1d4ed8" opacity={s1 > 0.7 ? 0.35 : 1} />
      <ListNode3D position={[-1.25, 1.22, 0]} w={1.36} h={0.68} value="22" color="#60a5fa" border="#1d4ed8" opacity={s3 > 0.7 ? 0.35 : 1} />

      <Label position={[2.2, 1.72, 0]} size={0.21} color="#5b21b6">
        Laptop chain: 15 -&gt; 30
      </Label>
      <ListNode3D position={[1.25, 1.22, 0]} w={1.36} h={0.68} value="15" color="#a78bfa" border="#5b21b6" opacity={s2 > 0.7 ? 0.35 : 1} />
      <LinkArrow from={[1.95, 1.22, 0.1]} to={[2.6, 1.22, 0.1]} color="#5b21b6" opacity={s2 > 0.7 ? 0.35 : 1} />
      <ListNode3D position={[3.3, 1.22, 0]} w={1.36} h={0.68} value="30" color="#a78bfa" border="#5b21b6" opacity={s4 > 0.7 ? 0.35 : 1} />

      {/* Live comparison banner */}
      <Card
        position={[0, 0.28, 0]}
        w={5.6}
        h={0.52}
        color="#fde68a"
        border="#b45309"
        title={
          s4 > 0.7
            ? 'All 4 merged in one O(n + m) pass!'
            : s3 > 0.7
              ? '22 > None -> attach 30 (Laptop)'
              : s2 > 0.7
                ? '22 < 30 -> attach 22 (Phone)'
                : s1 > 0.7
                  ? '22 > 15 -> attach 15 (Laptop)'
                  : '10 < 15 -> attach 10 (Phone)'
        }
        textColor={DARK_INK}
        titleSize={0.2}
      />

      {/* Merged dummy + output chain */}
      <ListNode3D position={[mergedXs[0], -0.95, 0]} w={1.32} h={0.74} value="Dummy" sub="sentinel" color="#fbbf24" border="#b45309" />
      {[
        { x: mergedXs[1], v: '10', sub: 'Phone', prog: s1, col: '#60a5fa', bor: '#1d4ed8' },
        { x: mergedXs[2], v: '15', sub: 'Laptop', prog: s2, col: '#a78bfa', bor: '#5b21b6' },
        { x: mergedXs[3], v: '22', sub: 'Phone', prog: s3, col: '#60a5fa', bor: '#1d4ed8' },
        { x: mergedXs[4], v: '30', sub: 'Laptop', prog: s4, col: '#a78bfa', bor: '#5b21b6' },
      ].map((nd, k) => (
        <group key={nd.v}>
          {nd.prog > 0.05 && (
            <>
              <LinkArrow from={[mergedXs[k] + 0.68, -0.95, 0.1]} to={[nd.x - 0.68, -0.95, 0.1]} color="#15803d" scale={nd.prog} />
              <ListNode3D
                position={[nd.x, -0.95, 0]}
                w={1.32}
                h={0.74}
                value={nd.v}
                sub={nd.sub}
                color={nd.col}
                border={nd.bor}
                scale={nd.prog}
              />
            </>
          )}
        </group>
      ))}

      <Label position={[mergedXs[tailIdx], -1.86, 0.2]} size={0.2} color="#15803d">
        tail
      </Label>
    </group>
  );
}

/* ---------- 9. Lost nodes, None checks and cache misses ---------- */
function PitfallsScene() {
  const t = useSceneTime();
  const drop = ease(seg(t, 0.6, 3.6));
  const shield = ease(seg(t, 0.8, 3.4));
  const hop = (t * 0.9) % 1;

  return (
    <group>
      {/* Left: Lost tail */}
      <group position={[-3.05, 0, 0]}>
        <RoundedBox args={[2.86, 3.9, 0.08]} radius={0.12} position={[0, 0, -0.22]}><meshStandardMaterial color="#dc2626" /></RoundedBox>
        <RoundedBox args={[2.76, 3.8, 0.1]} radius={0.1} position={[0, 0, -0.15]}><meshStandardMaterial color="#fecaca" /></RoundedBox>
        <Label position={[0, 1.56, 0.1]} size={0.21} color="#7f1d1d">1. Save nxt first</Label>
        <ListNode3D position={[-0.55, 0.55, 0]} w={0.96} h={0.6} value="Mug" color="#fbbf24" border="#b45309" />
        <ListNode3D position={[0.65, lerp(0.55, -0.45, drop), 0]} w={0.96} h={0.6} value="Lamp" color="#ef4444" border="#991b1b" textColor="#ffffff" opacity={lerp(1, 0.45, drop)} />
        <CrossMark position={[0.05, 0.55, 0.3]} scale={0.55 * drop} />
        <Label position={[0, -1.28, 0.1]} size={0.18} color="#7f1d1d">Flipping early leaks tail</Label>
      </group>

      {/* Center: None guard */}
      <group position={[0, 0, 0]}>
        <RoundedBox args={[2.86, 3.9, 0.08]} radius={0.12} position={[0, 0, -0.22]}><meshStandardMaterial color="#d97706" /></RoundedBox>
        <RoundedBox args={[2.76, 3.8, 0.1]} radius={0.1} position={[0, 0, -0.15]}><meshStandardMaterial color="#fde68a" /></RoundedBox>
        <Label position={[0, 1.56, 0.1]} size={0.21} color="#78350f">2. Check None edges</Label>
        <Card position={[0, 0.65, 0]} w={1.95} h={0.68} color="#94a3b8" border="#475569" title="head = None" titleSize={0.2} />
        <Card position={[0, -0.32, 0]} w={2.15} h={0.68} color="#4ade80" border="#15803d" title="if head is None:" sub="guard .next" titleSize={0.19} subSize={0.18} scale={0.5 + shield * 0.5} />
        <CheckMark position={[0, -0.98, 0.3]} scale={0.55 * shield} />
        <Label position={[0, -1.42, 0.1]} size={0.18} color="#78350f">Prevents Null crash</Label>
      </group>

      {/* Right: CPU Cache misses */}
      <group position={[3.05, 0, 0]}>
        <RoundedBox args={[2.86, 3.9, 0.08]} radius={0.12} position={[0, 0, -0.22]}><meshStandardMaterial color="#1d4ed8" /></RoundedBox>
        <RoundedBox args={[2.76, 3.8, 0.1]} radius={0.1} position={[0, 0, -0.15]}><meshStandardMaterial color="#bfdbfe" /></RoundedBox>
        <Label position={[0, 1.56, 0.1]} size={0.21} color="#1e3a8a">3. Heap cache misses</Label>
        <Card position={[-0.7, 0.72, 0]} w={0.9} h={0.48} color="#60a5fa" border="#1d4ed8" title="0x1F" titleSize={0.19} />
        <Card position={[0.7, -0.22, 0]} w={0.9} h={0.48} color="#60a5fa" border="#1d4ed8" title="0x9A" titleSize={0.19} />
        <Card position={[-0.6, -0.78, 0]} w={0.9} h={0.48} color="#60a5fa" border="#1d4ed8" title="0x04" titleSize={0.19} />
        <Line points={[[-0.7, 0.45, 0.1], [0.7, 0.05, 0.1], [-0.6, -0.5, 0.1]]} color="#dc2626" lineWidth={2.5} dashed dashScale={6} />
        <Packet position={[lerp(-0.7, 0.7, Math.sin(hop * Math.PI)), lerp(0.72, -0.22, hop), 0.3]} radius={0.12} color="#dc2626" />
        <Label position={[0, -1.38, 0.1]} size={0.18} color="#1e3a8a">Random RAM hops miss L1</Label>
      </group>
    </group>
  );
}

/* ---------- 10. Rewire pointers instead of shifting items ---------- */
const RECAP_CARDS = [
  { x: -3.45, title: '1. Save links', sub: 'hold nxt / prev', color: '#60a5fa', border: '#1d4ed8' },
  { x: -1.15, title: '2. Unlink O(1)', sub: 'bypass node cleanly', color: '#fbbf24', border: '#b45309' },
  { x: 1.15, title: '3. Splice node', sub: 'attach at target', color: '#a78bfa', border: '#5b21b6' },
  { x: 3.45, title: '4. Zero shifts', sub: 'keep sentinels neat', color: '#4ade80', border: '#15803d' },
];

function LinkedListRecapScene() {
  const t = useSceneTime();
  const fly = seg(t, 0.3, 4.8);
  const active = Math.min(3, Math.floor(fly * 4));
  const xs = [-3.45, -1.15, 1.15, 3.45];

  return (
    <group>
      {RECAP_CARDS.slice(1).map((c, k) => (
        <group key={c.title}>
          <Line points={[[RECAP_CARDS[k].x + 1.02, 0.92, 0], [c.x - 1.02, 0.92, 0]]} color="#475569" lineWidth={3} />
          <ArrowHead position={[c.x - 1.04, 0.92, 0]} angle={0} color="#334155" scale={0.72} />
        </group>
      ))}
      {RECAP_CARDS.map((c, k) => (
        <Card
          key={c.title}
          position={[c.x, 0.92, 0]}
          w={2.02}
          h={1.24}
          d={0.2}
          color={c.color}
          border={c.border}
          title={c.title}
          sub={c.sub}
          textColor={DARK_INK}
          titleSize={0.22}
          subSize={0.18}
          glow={k === active ? 0.25 : 0}
        />
      ))}
      {fly > 0 && fly < 1 && <Packet position={[lerp(-3.45, 3.45, fly), 1.76, 0.35]} color="#1d4ed8" radius={0.17} glow={0.65} />}

      {/* Rewired doubly-linked chain underneath */}
      {['Vase', 'Mug', 'Lamp', 'Pot'].map((v, k) => (
        <group key={v}>
          <ListNode3D
            position={[xs[k], -0.82, 0]}
            w={1.5}
            h={0.76}
            doubly
            value={v}
            color={k === 0 ? '#22c55e' : '#60a5fa'}
            border={k === 0 ? '#15803d' : '#1d4ed8'}
            textColor={k === 0 ? '#ffffff' : DARK_INK}
          />
          {k < 3 && <LinkArrow from={[xs[k] + 0.76, -0.82, 0.1]} to={[xs[k + 1] - 0.78, -0.82, 0.1]} color="#15803d" />}
        </group>
      ))}

      <Label position={[0, -1.82, 0]} size={0.22} color="#15803d">
        O(1) pointer splices beat O(n) array shifts whenever you reorder known nodes
      </Label>
    </group>
  );
}

/* ---------- exported movies ---------- */
export const ArrayVsLinkedMovie = () => (
  <Movie3D
    duration={5.4}
    camera={[0, 0.5, 8.3]}
    caption={(t) =>
      t < 2.6
        ? 'Arrays must shift every neighbor right on a front insert'
        : 'Linked nodes stay put in RAM and only rewire head and next pointers'
    }
  >
    <ArrayVsLinkedScene />
  </Movie3D>
);

export const PrependHeadMovie = () => (
  <Movie3D
    duration={5.6}
    camera={[0, 0.5, 8.3]}
    caption={(t) =>
      t < 3.0
        ? '1. Aim Vase.next directly at the old head (Mug)'
        : '2. Move head to Vase — existing nodes never shift in memory'
    }
  >
    <PrependHeadScene />
  </Movie3D>
);

export const ReverseFinishMovie = () => (
  <Movie3D
    duration={5.4}
    camera={[0, 0.5, 8.3]}
    caption={(t) =>
      t < 2.4
        ? 'Pot flips its pointer back to Rug while cur reaches None'
        : 'prev stops on Pot — returning prev gives the reversed chain in O(1) space'
    }
  >
    <ReverseFinishScene />
  </Movie3D>
);

export const MergeTwoListsMovie = () => (
  <Movie3D
    duration={5.8}
    camera={[0, 0.5, 8.3]}
    caption={() => 'Compare front nodes 10 vs 15 -> 22 vs 15 -> 22 vs 30 in one O(n + m) pass'}
  >
    <MergeTwoListsScene />
  </Movie3D>
);

export const PitfallsMovie = () => (
  <Movie3D
    duration={5}
    camera={[0, 0.5, 8.3]}
    caption={() => 'Save nxt before flipping, guard None edges, and weigh heap cache misses vs arrays'}
  >
    <PitfallsScene />
  </Movie3D>
);

export const LinkedListRecapMovie = () => (
  <Movie3D
    duration={5.2}
    camera={[0, 0.5, 8.3]}
    caption={() => 'Save links -> unlink O(1) -> splice at target -> zero neighbor element shifts'}
  >
    <LinkedListRecapScene />
  </Movie3D>
);
