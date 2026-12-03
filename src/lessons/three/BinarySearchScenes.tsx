import { Line, RoundedBox, Text } from '@react-three/drei';
import { useMemo, useState } from 'react';
import Movie3D, { FONT, ease, lerp, seg, useSceneTime } from './Movie3D';
import { ArrowHead, Card, CheckMark, CrossMark, INK, Label, MeterBar, Packet } from './parts';

const PRICES = [8, 14, 19, 25, 31, 42, 55, 68];

interface TraceFrame {
  lo: number;
  hi: number;
  mid: number;
  nextLo: number;
  nextHi: number;
  outcome: 'hit' | 'go-right' | 'go-left';
}

function buildSearchTrace(values: number[], target: number): { frames: TraceFrame[]; foundIdx: number } {
  const frames: TraceFrame[] = [];
  let lo = 0;
  let hi = values.length - 1;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (values[mid] === target) {
      frames.push({ lo, hi, mid, nextLo: mid, nextHi: mid, outcome: 'hit' });
      return { frames, foundIdx: mid };
    }
    if (values[mid] < target) {
      const nextLo = mid + 1;
      frames.push({ lo, hi, mid, nextLo, nextHi: hi, outcome: 'go-right' });
      lo = nextLo;
    } else {
      const nextHi = mid - 1;
      frames.push({ lo, hi, mid, nextLo: lo, nextHi, outcome: 'go-left' });
      hi = nextHi;
    }
  }
  return { frames, foundIdx: -1 };
}

function RangeBracket({ xStart, xEnd, y, color = '#2563eb' }: { xStart: number; xEnd: number; y: number; color?: string }) {
  if (xEnd < xStart - 0.05) return null;
  const w = Math.max(0.2, xEnd - xStart);
  const cx = (xStart + xEnd) / 2;
  return (
    <group position={[cx, y, 0.1]}>
      <mesh>
        <boxGeometry args={[w, 0.06, 0.06]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.25} />
      </mesh>
      <mesh position={[-w / 2, 0.1, 0]}>
        <boxGeometry args={[0.06, 0.22, 0.06]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[w / 2, 0.1, 0]}>
        <boxGeometry args={[0.06, 0.22, 0.06]} />
        <meshStandardMaterial color={color} />
      </mesh>
    </group>
  );
}

function ArrayCell({
  x,
  y,
  value,
  index,
  w = 0.86,
  h = 0.74,
  color,
  textColor = INK,
  opacity = 1,
  glow = 0,
  showIndex = true,
}: {
  x: number;
  y: number;
  value: string | number;
  index?: number;
  w?: number;
  h?: number;
  color: string;
  textColor?: string;
  opacity?: number;
  glow?: number;
  showIndex?: boolean;
}) {
  return (
    <group position={[x, y, 0]}>
      <RoundedBox args={[w, h, 0.42]} radius={0.07}>
        <meshStandardMaterial
          color={color}
          transparent
          opacity={opacity}
          emissive={color}
          emissiveIntensity={glow}
          roughness={0.4}
        />
      </RoundedBox>
      <Text
        font={FONT}
        position={[0, 0, 0.22]}
        fontSize={Math.min(0.28, w * 0.34)}
        color={textColor}
        anchorX="center"
        anchorY="middle"
        fillOpacity={opacity}
      >
        {String(value)}
      </Text>
      {showIndex && index !== undefined && (
        <Label position={[0, -h / 2 - 0.22, 0.1]} size={0.18} color="#64748b">
          {String(index)}
        </Label>
      )}
    </group>
  );
}

/* ---------- 1. A price filter that reads a million rows ---------- */
const SCALE_BARS = [
  { label: '1K', steps: 10, highlight: false },
  { label: '10K', steps: 14, highlight: false },
  { label: '100K', steps: 17, highlight: false },
  { label: '1M', steps: 20, highlight: true },
];

function CatalogScaleScene() {
  const t = useSceneTime();
  const scanPos = seg(t, 0.4, 5.2) * 5;
  const binPhase = seg(t, 1.0, 5.4);
  const loIdx = binPhase < 0.45 ? 0 : 4;
  const midIdx = binPhase < 0.45 ? 3 : 5;
  const grow = ease(seg(t, 0.8, 4.2));
  const lit = seg(t, 4.2, 5.4);

  return (
    <group>
      {/* Left: Linear scan vs Binary halving */}
      <Label position={[-2.2, 1.88, 0]} size={0.19} color="#991b1b">
        Linear scan: checks 1 row at a time
      </Label>
      {PRICES.map((p, k) => {
        const checked = scanPos >= k;
        const hit = k === 5 && scanPos >= 5;
        return (
          <ArrayCell
            key={`lin-${p}`}
            x={-4.05 + k * 0.53}
            y={1.2}
            w={0.47}
            h={0.5}
            value={p}
            color={hit ? '#86efac' : checked ? '#fee2e2' : '#e2e8f0'}
            textColor={hit ? '#14532d' : checked ? '#991b1b' : INK}
            showIndex={false}
          />
        );
      })}
      <group position={[-4.05 + Math.min(5, scanPos) * 0.53, 1.56, 0.2]}>
        <mesh rotation={[0, 0, Math.PI]}>
          <coneGeometry args={[0.1, 0.2, 10]} />
          <meshStandardMaterial color="#dc2626" />
        </mesh>
      </group>

      <Label position={[-2.2, 0.22, 0]} size={0.19} color="#15803d">
        Binary search: drops half on every check
      </Label>
      {PRICES.map((p, k) => {
        const active = k >= loIdx && k <= 7;
        const isHit = k === 5 && binPhase >= 0.85;
        return (
          <ArrayCell
            key={`bin-${p}`}
            x={-4.05 + k * 0.53}
            y={active ? -0.45 : -0.68}
            w={0.47}
            h={0.5}
            value={p}
            color={isHit ? '#86efac' : k === midIdx ? '#fde68a' : active ? '#dbeafe' : '#e2e8f0'}
            opacity={active ? 1 : 0.3}
            showIndex={false}
          />
        );
      })}
      <RangeBracket xStart={-4.05 + loIdx * 0.53 - 0.22} xEnd={-4.05 + 7 * 0.53 + 0.22} y={-0.98} color="#2563eb" />

      <Card
        position={[-2.2, -1.65, 0]}
        w={3.9}
        h={0.68}
        color={binPhase > 0.8 ? '#dcfce7' : '#eff6ff'}
        border={binPhase > 0.8 ? '#16a34a' : '#3b82f6'}
        title={binPhase > 0.8 ? '1,000,000 rows -> 20 steps max' : 'Each check cuts remaining rows by 50%'}
        textColor={binPhase > 0.8 ? '#14532d' : '#1e3a8a'}
        titleSize={0.19}
      />

      {/* Right: 1000x growth -> only +10 steps */}
      <Label position={[2.4, 1.88, 0]} size={0.19} color="#334155">
        Max steps vs catalog size
      </Label>
      <mesh position={[2.4, -1.35, 0]}>
        <boxGeometry args={[3.7, 0.08, 0.9]} />
        <meshStandardMaterial color="#cbd5e1" />
      </mesh>
      {SCALE_BARS.map((b, k) => {
        const x = 1.15 + k * 0.84;
        const h = Math.max(0.05, (b.steps / 20) * 2.35 * grow);
        const isHi = b.highlight && lit > 0.3;
        return (
          <group key={b.label} position={[x, -1.31, 0]}>
            <mesh position={[0, h / 2, 0]}>
              <boxGeometry args={[0.52, h, 0.52]} />
              <meshStandardMaterial
                color={isHi ? '#22c55e' : '#818cf8'}
                emissive={isHi ? '#22c55e' : '#000000'}
                emissiveIntensity={isHi ? 0.35 : 0}
              />
            </mesh>
            <Label position={[0, -0.34, 0.3]} size={0.18} color="#475569">
              {b.label}
            </Label>
            {grow > 0.5 && (
              <Label position={[0, h + 0.24, 0.2]} size={0.19} color={isHi ? '#15803d' : '#334155'}>
                {String(b.steps)}
              </Label>
            )}
          </group>
        );
      })}
    </group>
  );
}

/* ---------- 2. Halve the range with every comparison (INTERACTIVE) ---------- */
const RACE_TARGETS = [14, 25, 42, 68, 50] as const;

function HalvingRaceScene({ target }: { target: number }) {
  const t = useSceneTime();
  const { frames, foundIdx } = useMemo(() => buildSearchTrace(PRICES, target), [target]);

  // Linear scan steps 0..PRICES.length
  const linLimit = foundIdx >= 0 ? foundIdx + 1 : PRICES.findIndex((v) => v > target) + 1 || PRICES.length;
  const linStep = Math.min(linLimit, Math.floor(seg(t, 0.4, 5.4) * linLimit + 0.999));

  // Binary search phases: one phase per frame over [0.4, 5.6]
  const totalF = frames.length;
  const rawPhase = seg(t, 0.4, 5.4) * totalF;
  const frameIdx = Math.min(totalF - 1, Math.floor(rawPhase));
  const localP = rawPhase - frameIdx;
  const cur = frames[frameIdx];
  const shrink = seg(localP, 0.45, 0.9);
  const doneBin = t >= 5.4;

  const activeLo = doneBin
    ? foundIdx >= 0
      ? foundIdx
      : 1
    : shrink > 0.5
      ? cur.nextLo
      : cur.lo;
  const activeHi = doneBin
    ? foundIdx >= 0
      ? foundIdx
      : 0
    : shrink > 0.5
      ? cur.nextHi
      : cur.hi;

  const xAt = (idx: number) => -3.5 + idx * 1.0;

  return (
    <group>
      <Label position={[-4.2, 1.9, 0]} size={0.19} anchorX="left" color="#991b1b">
        {`Linear scan for $${target}: checks 1 element per step`}
      </Label>
      <Label position={[4.2, 1.9, 0]} size={0.19} anchorX="right" color="#991b1b">
        {`${linStep} checks`}
      </Label>

      {PRICES.map((v, k) => {
        const visited = k < linStep;
        const isHit = visited && v === target;
        return (
          <ArrayCell
            key={`l-${k}`}
            x={xAt(k)}
            y={1.2}
            w={0.86}
            h={0.62}
            value={v}
            color={isHit ? '#86efac' : visited ? '#fee2e2' : '#e2e8f0'}
            textColor={isHit ? '#14532d' : visited ? '#991b1b' : INK}
            opacity={visited && !isHit ? 0.55 : 1}
            showIndex={false}
          />
        );
      })}
      {linStep > 0 && (
        <Label position={[xAt(Math.min(PRICES.length - 1, linStep - 1)), 0.65, 0.1]} size={0.18} color="#dc2626">
          {foundIdx >= 0 && linStep - 1 === foundIdx ? 'found!' : 'next'}
        </Label>
      )}

      <Line points={[[-4.2, 0.36, 0], [4.2, 0.36, 0]]} color="#cbd5e1" lineWidth={1.5} />

      <Label position={[-4.2, 0.08, 0]} size={0.19} anchorX="left" color="#15803d">
        {`Binary search for $${target}: halves [lo..hi] per check`}
      </Label>
      <Label position={[4.2, 0.08, 0]} size={0.19} anchorX="right" color="#15803d">
        {`${Math.min(totalF, frameIdx + (t > 0.4 ? 1 : 0))} checks`}
      </Label>

      {PRICES.map((v, k) => {
        const inside = k >= activeLo && k <= activeHi;
        const isMid = !doneBin && k === cur.mid;
        const isHit = (doneBin || (cur.outcome === 'hit' && shrink > 0.3)) && k === foundIdx;
        return (
          <ArrayCell
            key={`b-${k}`}
            x={xAt(k)}
            y={inside || isHit ? -0.68 : -0.94}
            w={0.86}
            h={0.62}
            value={v}
            color={isHit ? '#86efac' : isMid ? '#fde68a' : inside ? '#dbeafe' : '#e2e8f0'}
            textColor={isHit ? '#14532d' : inside ? '#1e3a8a' : '#64748b'}
            opacity={inside || isHit ? 1 : 0.28}
            glow={isHit ? 0.25 : 0}
            showIndex={false}
          />
        );
      })}

      {!doneBin && t > 0.4 && (
        <group position={[xAt(cur.mid), -1.42, 0.2]}>
          <Label position={[0, 0, 0]} size={0.18} color="#b45309">
            {cur.outcome === 'hit'
              ? `mid=${cur.mid}: ${PRICES[cur.mid]} == ${target}`
              : cur.outcome === 'go-right'
                ? `mid=${cur.mid}: ${PRICES[cur.mid]} < ${target} -> drop left`
                : `mid=${cur.mid}: ${PRICES[cur.mid]} > ${target} -> drop right`}
          </Label>
        </group>
      )}
      {doneBin && (
        <Label position={[0, -1.52, 0.2]} size={0.21} color={foundIdx >= 0 ? '#15803d' : '#b91c1c'}>
          {foundIdx >= 0
            ? `Found $${target} at index ${foundIdx} in ${totalF} checks!`
            : `$${target} not present — interval emptied in ${totalF} checks`}
        </Label>
      )}
    </group>
  );
}

export function HalvingRaceMovie() {
  const [target, setTarget] = useState<number>(42);
  return (
    <Movie3D
      duration={6.2}
      camera={[0, 0.7, 10.2]}
      caption={(t) =>
        t < 2
          ? `Searching sorted prices for $${target}: linear checks 1 by 1`
          : 'Binary search drops half the array on every single comparison'
      }
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Pick a target price">
            {RACE_TARGETS.map((val) => (
              <button key={val} type="button" aria-pressed={target === val} onClick={() => setTarget(val)}>
                {val === 50 ? '$50 (miss)' : `$${val}`}
              </button>
            ))}
          </div>
          <p className="m3d-controls__note">
            Pick a target price to compare how many elements linear scan vs binary search inspects.
          </p>
        </>
      }
    >
      <HalvingRaceScene target={target} />
    </Movie3D>
  );
}

/* ---------- 3. Step 1: compare the middle, drop the left half ---------- */
function DropLeftHalfScene() {
  const t = useSceneTime();
  const findMid = ease(seg(t, 0.6, 1.8));
  const compare = ease(seg(t, 2.0, 3.3));
  const dropLeft = ease(seg(t, 3.5, 5.0));
  const moveLo = ease(seg(t, 4.0, 5.4));
  const xAt = (idx: number) => -3.5 + idx * 1.0;
  const loX = lerp(xAt(0), xAt(4), moveLo);

  return (
    <group>
      <Label position={[0, 1.88, 0]} size={0.22} color="#1e3a8a">
        {'target = 42   ·   mid = (0 + 7) // 2 = 3'}
      </Label>

      {findMid > 0.1 && (
        <group position={[xAt(3), 1.02, 0.2]}>
          <mesh rotation={[0, 0, Math.PI]} position={[0, -0.25, 0]}>
            <coneGeometry args={[0.14, 0.3, 12]} />
            <meshStandardMaterial color="#db2777" />
          </mesh>
          <Label position={[0, 0.12, 0]} size={0.2} color="#be185d">
            {compare > 0.4 ? 'mid = 3 (25 < 42)' : 'mid = 3'}
          </Label>
        </group>
      )}

      {PRICES.map((v, k) => {
        const isLeft = k <= 3;
        const y = isLeft ? lerp(0.05, -0.34, dropLeft) : 0.05;
        const op = isLeft ? lerp(1, 0.25, dropLeft) : 1;
        const color =
          k === 3 && compare > 0.2 && dropLeft < 0.5
            ? '#fde68a'
            : isLeft && dropLeft > 0.4
              ? '#fee2e2'
              : k >= 4
                ? '#bbf7d0'
                : '#dbeafe';
        return (
          <ArrayCell
            key={k}
            x={xAt(k)}
            y={y}
            w={0.86}
            h={0.74}
            value={v}
            index={k}
            color={color}
            opacity={op}
          />
        );
      })}

      <RangeBracket xStart={loX - 0.38} xEnd={xAt(7) + 0.38} y={-0.84} color="#2563eb" />

      <group position={[loX, -1.24, 0.2]}>
        <Label position={[0, 0, 0]} size={0.2} color="#2563eb">
          {moveLo > 0.6 ? 'lo = 4' : 'lo = 0'}
        </Label>
      </group>
      <group position={[xAt(7), -1.64, 0.2]}>
        <Label position={[0, 0, 0]} size={0.2} color="#475569">
          hi = 7
        </Label>
      </group>

      {dropLeft > 0.35 && (
        <Label position={[-1.9, -1.96, 0.2]} size={0.19} color="#b91c1c">
          [0..3] discarded: all &lt;= 25 &lt; 42
        </Label>
      )}
    </group>
  );
}

/* ---------- 4. Step 2: the range shrinks to the right half ---------- */
function ShrinkRightHalfScene() {
  const t = useSceneTime();
  const findMid = ease(seg(t, 0.6, 1.8));
  const hit = ease(seg(t, 2.2, 3.6));
  const collapseHi = ease(seg(t, 3.8, 5.2));
  const xAt = (idx: number) => -3.5 + idx * 1.0;
  const hiX = lerp(xAt(7), xAt(5), collapseHi);

  return (
    <group>
      <Label position={[0, 1.88, 0]} size={0.22} color="#15803d">
        {'Active window [4..7]   ·   mid = (4 + 7) // 2 = 5'}
      </Label>

      {findMid > 0.1 && (
        <group position={[xAt(5), 1.02, 0.2]}>
          <mesh rotation={[0, 0, Math.PI]} position={[0, -0.25, 0]}>
            <coneGeometry args={[0.14, 0.3, 12]} />
            <meshStandardMaterial color="#16a34a" />
          </mesh>
          <Label position={[0, 0.14, 0]} size={0.2} color="#15803d">
            {hit > 0.4 ? 'mid = 5 · 42 == 42!' : 'mid = 5'}
          </Label>
        </group>
      )}

      {PRICES.map((v, k) => {
        const isDiscarded = k <= 3;
        const isMatch = k === 5 && hit > 0.3;
        return (
          <ArrayCell
            key={k}
            x={xAt(k)}
            y={isDiscarded ? -0.34 : 0.05}
            w={0.86}
            h={0.74}
            value={v}
            index={k}
            color={isMatch ? '#4ade80' : isDiscarded ? '#fee2e2' : '#dbeafe'}
            textColor={isMatch ? '#064e3b' : INK}
            opacity={isDiscarded ? 0.24 : 1}
            glow={isMatch ? 0.3 : 0}
          />
        );
      })}

      {hit > 0.5 && <CheckMark position={[xAt(5) + 0.56, 0.45, 0.45]} scale={0.75 * hit} />}

      <RangeBracket xStart={xAt(4) - 0.38} xEnd={hiX + 0.38} y={-0.84} color="#16a34a" />

      <Label position={[xAt(4), -1.24, 0.2]} size={0.2} color="#2563eb">
        lo = 4
      </Label>
      <Label position={[hiX, -1.64, 0.2]} size={0.2} color="#475569">
        {collapseHi > 0.6 ? 'hi = 5' : 'hi = 7'}
      </Label>

      {hit > 0.6 && (
        <Label position={[0, -2.02, 0.2]} size={0.2} color="#15803d">
          Found index 5 in 2 comparisons
        </Label>
      )}
    </group>
  );
}

/* ---------- 5. The loop Maya ships, with its invariant (INTERACTIVE) ---------- */
const LOOP_TARGETS = [8, 19, 42, 68, 20] as const;

function LoopInvariantScene({ target }: { target: number }) {
  const t = useSceneTime();
  const { frames, foundIdx } = useMemo(() => buildSearchTrace(PRICES, target), [target]);
  const n = frames.length;
  const raw = seg(t, 0.4, 5.6) * n;
  const idx = Math.min(n - 1, Math.floor(raw));
  const local = raw - idx;
  const frame = frames[idx];
  const update = ease(seg(local, 0.52, 0.94));
  const done = t >= 5.6;

  const curLo = done
    ? foundIdx >= 0
      ? frame.lo
      : frame.nextLo
    : Math.round(lerp(frame.lo, frame.nextLo, update));
  const curHi = done
    ? foundIdx >= 0
      ? frame.hi
      : frame.nextHi
    : Math.round(lerp(frame.hi, frame.nextHi, update));

  const xAt = (i: number) => -3.5 + i * 1.0;

  return (
    <group>
      <Label position={[0, 1.88, 0]} size={0.2} color="#3730a3">
        {done && foundIdx < 0
          ? `lo (${curLo}) > hi (${curHi}) -> loop exits, return -1`
          : `while lo <= hi:  target = ${target}  ·  mid = (${frame.lo} + ${frame.hi}) // 2 = ${frame.mid}`}
      </Label>

      <group position={[xAt(frame.mid), 1.08, 0.2]}>
        <mesh rotation={[0, 0, Math.PI]} position={[0, -0.22, 0]}>
          <coneGeometry args={[0.13, 0.28, 12]} />
          <meshStandardMaterial color={frame.outcome === 'hit' ? '#16a34a' : '#d97706'} />
        </mesh>
        <Label position={[0, 0.14, 0]} size={0.19} color={frame.outcome === 'hit' ? '#15803d' : '#b45309'}>
          {frame.outcome === 'hit'
            ? `arr[${frame.mid}] == ${target}`
            : frame.outcome === 'go-right'
              ? `${PRICES[frame.mid]} < ${target} -> lo = mid+1`
              : `${PRICES[frame.mid]} > ${target} -> hi = mid-1`}
        </Label>
      </group>

      {PRICES.map((v, k) => {
        const inRange = k >= curLo && k <= curHi;
        const isHit = done && k === foundIdx;
        return (
          <ArrayCell
            key={k}
            x={xAt(k)}
            y={inRange || isHit ? 0.12 : -0.18}
            w={0.86}
            h={0.72}
            value={v}
            index={k}
            color={isHit ? '#4ade80' : k === frame.mid ? '#fde68a' : inRange ? '#dbeafe' : '#e2e8f0'}
            opacity={inRange || isHit ? 1 : 0.26}
            glow={isHit ? 0.25 : 0}
          />
        );
      })}

      <RangeBracket xStart={xAt(curLo) - 0.36} xEnd={xAt(curHi) + 0.36} y={-0.72} color={curLo > curHi ? '#dc2626' : '#2563eb'} />

      <Label position={[xAt(Math.max(0, Math.min(7, curLo))), -1.12, 0.2]} size={0.19} color="#2563eb">
        {`lo = ${curLo}`}
      </Label>
      <Label position={[xAt(Math.max(0, Math.min(7, curHi))), -1.52, 0.2]} size={0.19} color="#475569">
        {`hi = ${curHi}`}
      </Label>

      <Card
        position={[0, -1.98, 0]}
        w={6.4}
        h={0.48}
        color={done && foundIdx < 0 ? '#fee2e2' : '#eff6ff'}
        border={done && foundIdx < 0 ? '#ef4444' : '#3b82f6'}
        title={
          done && foundIdx < 0
            ? 'Invariant kept: [lo, hi] shrank cleanly until lo > hi -> -1'
            : 'Invariant: if target exists, it is inside inclusive [lo, hi]'
        }
        textColor={done && foundIdx < 0 ? '#991b1b' : '#1e3a8a'}
        titleSize={0.18}
      />
    </group>
  );
}

export function LoopInvariantMovie() {
  const [target, setTarget] = useState<number>(42);
  return (
    <Movie3D
      duration={6.2}
      camera={[0, 0.7, 10.2]}
      caption={() => `Inclusive [lo, hi] trace for target ${target}${target === 20 ? ' (missing)' : ''}`}
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Choose a target to trace">
            {LOOP_TARGETS.map((val) => (
              <button key={val} type="button" aria-pressed={target === val} onClick={() => setTarget(val)}>
                {val === 20 ? '20 (missing)' : String(val)}
              </button>
            ))}
          </div>
          <p className="m3d-controls__note">
            Try target 20 (not in the array) to watch lo cross past hi cleanly without looping forever.
          </p>
        </>
      }
    >
      <LoopInvariantScene target={target} />
    </Movie3D>
  );
}

/* ---------- 6. Lower bound and searching the answer space (INTERACTIVE + extra) ---------- */
const VAN_ORDERS = [6, 4, 8, 5, 7, 3];
const CAPACITIES = [10, 12, 14, 16, 18, 20, 22];

function daysNeeded(orders: number[], cap: number): number {
  let days = 1;
  let load = 0;
  for (const w of orders) {
    if (w > cap) return 999;
    if (load + w > cap) {
      days++;
      load = w;
    } else {
      load += w;
    }
  }
  return days;
}

interface LowerFrame {
  lo: number;
  hi: number;
  mid: number;
  ok: boolean;
  bestIdx: number | null;
  nextLo: number;
  nextHi: number;
}

function buildLowerBoundTrace(maxDays: number): { frames: LowerFrame[]; answerIdx: number } {
  const okFlags = CAPACITIES.map((c) => daysNeeded(VAN_ORDERS, c) <= maxDays);
  const frames: LowerFrame[] = [];
  let lo = 0;
  let hi = CAPACITIES.length - 1;
  let bestIdx: number | null = null;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    const ok = okFlags[mid];
    if (ok) {
      bestIdx = mid;
      frames.push({ lo, hi, mid, ok, bestIdx, nextLo: lo, nextHi: mid - 1 });
      hi = mid - 1;
    } else {
      frames.push({ lo, hi, mid, ok, bestIdx, nextLo: mid + 1, nextHi: hi });
      lo = mid + 1;
    }
  }
  return { frames, answerIdx: bestIdx ?? CAPACITIES.length - 1 };
}

function AnswerSpaceScene({ maxDays }: { maxDays: number }) {
  const t = useSceneTime();
  const { frames, answerIdx } = useMemo(() => buildLowerBoundTrace(maxDays), [maxDays]);
  const n = frames.length;
  const raw = seg(t, 0.4, 5.4) * n;
  const idx = Math.min(n - 1, Math.floor(raw));
  const local = raw - idx;
  const frame = frames[idx];
  const step = ease(seg(local, 0.5, 0.92));
  const done = t >= 5.4;

  const curLo = done ? answerIdx : Math.round(lerp(frame.lo, frame.nextLo, step));
  const curHi = done ? answerIdx : Math.round(lerp(frame.hi, frame.nextHi, step));
  const xAt = (i: number) => -3.3 + i * 1.1;

  return (
    <group>
      <Label position={[0, 1.88, 0]} size={0.21} color="#1e293b">
        {`Van capacity C in [10..22]  ·  goal: ship within ${maxDays} days`}
      </Label>

      <Label position={[0, 1.38, 0]} size={0.18} color="#475569">
        {`Testing C = ${CAPACITIES[frame.mid]}: needs ${daysNeeded(VAN_ORDERS, CAPACITIES[frame.mid])} days -> ok(${CAPACITIES[frame.mid]}) = ${frame.ok ? 'True' : 'False'}`}
      </Label>

      {CAPACITIES.map((c, k) => {
        const ok = daysNeeded(VAN_ORDERS, c) <= maxDays;
        const inWin = k >= curLo && k <= curHi;
        const isBest = (done || frame.bestIdx === k) && k === answerIdx && t > 1.2;
        const isMid = !done && k === frame.mid;
        return (
          <group key={c} position={[xAt(k), inWin || isBest ? 0.15 : -0.1, 0]}>
            <Card
              position={[0, 0, 0]}
              w={0.94}
              h={0.96}
              color={isBest && done ? '#4ade80' : ok ? '#dcfce7' : '#fee2e2'}
              border={isMid ? '#d97706' : isBest ? '#16a34a' : undefined}
              title={ok ? 'T' : 'F'}
              sub={`C=${c}`}
              textColor={ok ? '#14532d' : '#991b1b'}
              titleSize={0.28}
              subSize={0.18}
              opacity={inWin || isBest ? 1 : 0.3}
              glow={isBest && done ? 0.25 : 0}
            />
          </group>
        );
      })}

      <RangeBracket xStart={xAt(Math.min(6, curLo)) - 0.42} xEnd={xAt(Math.max(0, curHi)) + 0.42} y={-0.64} color="#2563eb" />

      <Label position={[xAt(Math.max(0, Math.min(6, curLo))), -1.04, 0.2]} size={0.19} color="#2563eb">
        {`lo=${curLo}`}
      </Label>
      <Label position={[xAt(Math.max(0, Math.min(6, curHi))), -1.44, 0.2]} size={0.19} color="#475569">
        {`hi=${curHi}`}
      </Label>

      <Card
        position={[0, -1.94, 0]}
        w={5.8}
        h={0.5}
        color={done ? '#dcfce7' : '#fef3c7'}
        border={done ? '#16a34a' : '#f59e0b'}
        title={
          done
            ? `First True is capacity ${CAPACITIES[answerIdx]} (${daysNeeded(VAN_ORDERS, CAPACITIES[answerIdx])} days)`
            : frame.ok
              ? `ok(${CAPACITIES[frame.mid]}) = True -> save ans=${CAPACITIES[frame.mid]}, try smaller (hi=mid-1)`
              : `ok(${CAPACITIES[frame.mid]}) = False -> too small, raise lo=mid+1`
        }
        textColor={done ? '#14532d' : '#92400e'}
        titleSize={0.18}
      />
    </group>
  );
}

export function AnswerSpaceMovie() {
  const [maxDays, setMaxDays] = useState(3);
  return (
    <Movie3D
      duration={6}
      camera={[0, 0.7, 10.2]}
      caption={() => 'Monotonic [F..T] predicate: binary search finds the first True capacity'}
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Delivery deadline in days">
            {[2, 3, 4].map((d) => (
              <button key={d} type="button" aria-pressed={maxDays === d} onClick={() => setMaxDays(d)}>
                {`Ship in ${d} days`}
              </button>
            ))}
          </div>
          <p className="m3d-controls__note">
            Tightening the deadline shifts the F/T boundary right, and binary search locates the new minimum capacity.
          </p>
        </>
      }
    >
      <AnswerSpaceScene maxDays={maxDays} />
    </Movie3D>
  );
}

/* ---------- 7. Off-by-one, endless loops and unsorted data ---------- */
function PitfallsScene() {
  const t = useSceneTime();
  const loopCycle = (t * 1.4) % 1;
  const skipPhase = ease(seg(t, 0.6, 4.2));
  const unsortPhase = ease(seg(t, 0.8, 4.4));
  const overflowPhase = ease(seg(t, 1.0, 4.8));

  return (
    <group>
      {/* Top-Left: Endless lo = mid loop */}
      <group position={[-2.25, 1.05, 0]}>
        <RoundedBox args={[4.1, 1.85, 0.08]} radius={0.1} position={[0, 0, -0.15]}>
          <meshStandardMaterial color="#fef2f2" />
        </RoundedBox>
        <Label position={[0, 0.68, 0.1]} size={0.19} color="#991b1b">
          1. Endless lo = mid loop
        </Label>
        <ArrayCell x={-0.65} y={0.0} w={0.75} h={0.55} value={4} color="#fde68a" showIndex={false} />
        <ArrayCell x={0.65} y={0.0} w={0.75} h={0.55} value={5} color="#e2e8f0" showIndex={false} />
        <Packet position={[lerp(-0.65, 0.3, Math.sin(loopCycle * Math.PI)), 0.36, 0.2]} radius={0.1} color="#dc2626" />
        <Label position={[0, -0.58, 0.1]} size={0.18} color="#b91c1c">
          mid=(4+5)//2=4 stalls forever
        </Label>
      </group>

      {/* Top-Right: Consistent template */}
      <group position={[2.25, 1.05, 0]}>
        <RoundedBox args={[4.1, 1.85, 0.08]} radius={0.1} position={[0, 0, -0.15]}>
          <meshStandardMaterial color="#f0fdf4" />
        </RoundedBox>
        <Label position={[0, 0.68, 0.1]} size={0.19} color="#15803d">
          2. Consistent template
        </Label>
        {[0, 1, 2].map((k) => (
          <ArrayCell
            key={k}
            x={-0.9 + k * 0.9}
            y={0.0}
            w={0.7}
            h={0.55}
            value={k === 1 ? 'T' : k === 0 ? 'F' : 'T'}
            color={k === 1 && skipPhase > 0.5 ? '#4ade80' : '#dcfce7'}
            showIndex={false}
          />
        ))}
        <CheckMark position={[1.45, 0.0, 0.2]} scale={0.55 * skipPhase} />
        <Label position={[0, -0.58, 0.1]} size={0.18} color="#166534">
          lo &lt; hi pairs with hi = mid, lo = mid+1
        </Label>
      </group>

      {/* Bottom-Left: Unsorted input silently fails */}
      <group position={[-2.25, -1.05, 0]}>
        <RoundedBox args={[4.1, 1.85, 0.08]} radius={0.1} position={[0, 0, -0.15]}>
          <meshStandardMaterial color="#fffbeb" />
        </RoundedBox>
        <Label position={[0, 0.68, 0.1]} size={0.19} color="#92400e">
          3. Unsorted / non-monotonic
        </Label>
        {[42, 8, 25, 14].map((v, k) => (
          <ArrayCell
            key={v}
            x={-1.2 + k * 0.8}
            y={0.0}
            w={0.66}
            h={0.52}
            value={v}
            color={k === 0 && unsortPhase > 0.5 ? '#fca5a5' : '#fef3c7'}
            opacity={k === 0 && unsortPhase > 0.5 ? 0.35 : 1}
            showIndex={false}
          />
        ))}
        <CrossMark position={[1.45, 0.0, 0.2]} scale={0.5 * unsortPhase} />
        <Label position={[0, -0.58, 0.1]} size={0.18} color="#92400e">
          Drops 42! Verify sorted order first
        </Label>
      </group>

      {/* Bottom-Right: Integer overflow guard */}
      <group position={[2.25, -1.05, 0]}>
        <RoundedBox args={[4.1, 1.85, 0.08]} radius={0.1} position={[0, 0, -0.15]}>
          <meshStandardMaterial color="#fffbeb" />
        </RoundedBox>
        <Label position={[0, 0.68, 0.1]} size={0.19} color="#92400e">
          4. Midpoint overflow guard
        </Label>
        <MeterBar
          position={[0, 0.06, 0.1]}
          w={3.2}
          h={0.24}
          fill={overflowPhase > 0.55 ? 0.55 : 1.0}
          color={overflowPhase > 0.55 ? '#22c55e' : '#ef4444'}
        />
        <Label position={[0, -0.56, 0.1]} size={0.18} color={overflowPhase > 0.55 ? '#15803d' : '#b91c1c'}>
          {overflowPhase > 0.55 ? 'Safe: lo + (hi - lo) // 2' : '32-bit overflow on (lo + hi)'}
        </Label>
      </group>
    </group>
  );
}

/* ---------- 8. Halve, compare, keep the invariant ---------- */
const RECAP_NODES = [
  { x: -3.2, title: '1. Confirm', sub: 'sorted / mono', color: '#dbeafe', border: '#3b82f6', text: '#1e3a8a' },
  { x: -1.05, title: '2. Test mid', sub: '(lo + hi) // 2', color: '#fef3c7', border: '#f59e0b', text: '#92400e' },
  { x: 1.05, title: '3. Drop 50%', sub: 'lo=mid+1 / hi=mid-1', color: '#e0e7ff', border: '#6366f1', text: '#3730a3' },
  { x: 3.2, title: '4. Converge', sub: '1M in 20 steps', color: '#dcfce7', border: '#16a34a', text: '#14532d' },
];

function SummaryPipelineScene() {
  const t = useSceneTime();
  const fly = seg(t, 0.4, 5.2);
  const activeIdx = Math.min(3, Math.floor(fly * 4));
  const halve = ease(seg(t, 1.2, 5.2));
  const remainW = lerp(7.6, 0.35, halve);

  return (
    <group>
      {RECAP_NODES.slice(1).map((n, k) => (
        <group key={n.title}>
          <Line points={[[RECAP_NODES[k].x + 0.85, 0.65, 0], [n.x - 0.85, 0.65, 0]]} color="#94a3b8" lineWidth={2.5} />
          <ArrowHead position={[n.x - 0.88, 0.65, 0]} angle={0} color="#64748b" scale={0.7} />
        </group>
      ))}

      {RECAP_NODES.map((n, k) => (
        <Card
          key={n.title}
          position={[n.x, 0.65, 0]}
          w={1.75}
          h={1.2}
          color={n.color}
          border={n.border}
          title={n.title}
          sub={n.sub}
          textColor={n.text}
          titleSize={0.21}
          subSize={0.18}
          glow={k === activeIdx ? 0.25 : 0}
        />
      ))}

      {fly > 0 && fly < 1 && (
        <Packet position={[lerp(-3.2, 3.2, fly), 1.48, 0.3]} color="#2563eb" radius={0.15} glow={0.6} />
      )}

      {/* Live shrinking interval bar underneath */}
      <Label position={[0, -0.45, 0]} size={0.2} color="#334155">
        {`Candidate window: ${Math.max(1, Math.round(lerp(1_000_000, 1, halve * halve))).toLocaleString()} items`}
      </Label>
      <RoundedBox args={[7.6, 0.34, 0.14]} radius={0.05} position={[0, -1.0, -0.05]}>
        <meshStandardMaterial color="#e2e8f0" />
      </RoundedBox>
      <RoundedBox args={[remainW, 0.42, 0.22]} radius={0.06} position={[lerp(0, 1.4, halve), -1.0, 0.05]}>
        <meshStandardMaterial color={halve > 0.85 ? '#22c55e' : '#3b82f6'} emissive="#22c55e" emissiveIntensity={halve > 0.85 ? 0.3 : 0} />
      </RoundedBox>
      <Label position={[0, -1.65, 0]} size={0.2} color="#15803d">
        {'One invariant, halved every round -> O(log n)'}
      </Label>
    </group>
  );
}

/* ---------- exported movies ---------- */
export const CatalogScaleMovie = () => (
  <Movie3D
    duration={6}
    camera={[0, 0.7, 10.2]}
    caption={(t) =>
      t < 2.5
        ? 'Linear scan checks row by row; binary search halves the range'
        : 'Growing rows 1,000x (1K -> 1M) adds only 10 binary search steps'
    }
  >
    <CatalogScaleScene />
  </Movie3D>
);

export const DropLeftHalfMovie = () => (
  <Movie3D
    duration={5.8}
    camera={[0, 0.7, 10.2]}
    caption={(t) =>
      t < 2.2
        ? 'Start at lo = 0, hi = 7; mid = (0 + 7) // 2 = 3 holds 25'
        : '25 < 42 rules out [0..3], so lo jumps to mid + 1 = 4'
    }
  >
    <DropLeftHalfScene />
  </Movie3D>
);

export const ShrinkRightHalfMovie = () => (
  <Movie3D
    duration={5.6}
    camera={[0, 0.7, 10.2]}
    caption={(t) =>
      t < 2.2
        ? 'Active range [4..7] computes mid = (4 + 7) // 2 = 5'
        : 'arr[5] == 42 matches target in just 2 comparisons'
    }
  >
    <ShrinkRightHalfScene />
  </Movie3D>
);

export const PitfallsMovie = () => (
  <Movie3D
    duration={5.4}
    camera={[0, 0.7, 10.2]}
    caption={() => 'Four classic traps: lo = mid stall, mismatched bounds, unsorted input, int overflow'}
  >
    <PitfallsScene />
  </Movie3D>
);

export const SummaryPipelineMovie = () => (
  <Movie3D
    duration={5.6}
    camera={[0, 0.7, 10.2]}
    caption={() => 'Confirm monotonicity, test midpoint, discard 50%, repeat until lo > hi'}
  >
    <SummaryPipelineScene />
  </Movie3D>
);
