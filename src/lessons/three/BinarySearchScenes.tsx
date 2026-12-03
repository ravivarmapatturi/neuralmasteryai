import { Line, RoundedBox, Text } from '@react-three/drei';
import { useMemo, useState } from 'react';
import Movie3D, { FONT, ease, lerp, seg, useSceneTime } from './Movie3D';
import { ArrowHead, Card, CheckMark, CrossMark, Label, MeterBar, Packet } from './parts';

const PRICES = [8, 14, 19, 25, 31, 42, 55, 68];
const DARK_INK = '#0f172a';
const MUTED_CELL = '#cbd5e1';
const MUTED_BORDER = '#64748b';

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

function RangeBracket({ xStart, xEnd, y, color = '#1d4ed8' }: { xStart: number; xEnd: number; y: number; color?: string }) {
  if (xEnd < xStart - 0.05) return null;
  const w = Math.max(0.24, xEnd - xStart);
  const cx = (xStart + xEnd) / 2;
  return (
    <group position={[cx, y, 0.12]}>
      <mesh>
        <boxGeometry args={[w, 0.08, 0.08]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.3} />
      </mesh>
      <mesh position={[-w / 2, 0.12, 0]}>
        <boxGeometry args={[0.08, 0.28, 0.08]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.2} />
      </mesh>
      <mesh position={[w / 2, 0.12, 0]}>
        <boxGeometry args={[0.08, 0.28, 0.08]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.2} />
      </mesh>
    </group>
  );
}

function ArrayCell({
  x,
  y,
  value,
  index,
  w = 1.02,
  h = 0.84,
  color,
  border,
  textColor = DARK_INK,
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
  border?: string;
  textColor?: string;
  opacity?: number;
  glow?: number;
  showIndex?: boolean;
}) {
  return (
    <group position={[x, y, 0]}>
      {border && (
        <RoundedBox args={[w + 0.07, h + 0.07, 0.36]} radius={0.08} position={[0, 0, -0.02]}>
          <meshStandardMaterial color={border} transparent opacity={opacity} roughness={0.45} />
        </RoundedBox>
      )}
      <RoundedBox args={[w, h, 0.44]} radius={0.08}>
        <meshStandardMaterial
          color={color}
          transparent
          opacity={opacity}
          emissive={color}
          emissiveIntensity={glow}
          roughness={0.38}
        />
      </RoundedBox>
      <Text
        font={FONT}
        position={[0, 0, 0.23]}
        fontSize={Math.min(0.32, w * 0.36)}
        color={textColor}
        anchorX="center"
        anchorY="middle"
        fillOpacity={opacity}
      >
        {String(value)}
      </Text>
      {showIndex && index !== undefined && (
        <Label position={[0, -h / 2 - 0.22, 0.1]} size={0.19} color="#334155">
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
      <Label position={[-2.1, 1.74, 0]} size={0.21} color="#991b1b">
        Linear scan: checks 1 row at a time
      </Label>
      {PRICES.map((p, k) => {
        const checked = scanPos >= k;
        const hit = k === 5 && scanPos >= 5;
        return (
          <ArrayCell
            key={`lin-${p}`}
            x={-4.24 + k * 0.61}
            y={1.06}
            w={0.54}
            h={0.58}
            value={p}
            color={hit ? '#22c55e' : checked ? '#f87171' : MUTED_CELL}
            border={hit ? '#15803d' : checked ? '#dc2626' : MUTED_BORDER}
            textColor={hit ? '#ffffff' : checked ? '#450a0a' : DARK_INK}
            glow={hit ? 0.25 : 0}
            showIndex={false}
          />
        );
      })}
      <group position={[-4.24 + Math.min(5, scanPos) * 0.61, 1.5, 0.2]}>
        <mesh rotation={[0, 0, Math.PI]}>
          <coneGeometry args={[0.12, 0.22, 12]} />
          <meshStandardMaterial color="#dc2626" />
        </mesh>
      </group>

      <Label position={[-2.1, 0.24, 0]} size={0.21} color="#15803d">
        Binary search: drops half on every check
      </Label>
      {PRICES.map((p, k) => {
        const active = k >= loIdx && k <= 7;
        const isHit = k === 5 && binPhase >= 0.85;
        return (
          <ArrayCell
            key={`bin-${p}`}
            x={-4.24 + k * 0.61}
            y={active ? -0.4 : -0.64}
            w={0.54}
            h={0.58}
            value={p}
            color={isHit ? '#22c55e' : k === midIdx ? '#fbbf24' : active ? '#60a5fa' : MUTED_CELL}
            border={isHit ? '#15803d' : k === midIdx ? '#b45309' : active ? '#1d4ed8' : MUTED_BORDER}
            textColor={isHit ? '#ffffff' : DARK_INK}
            opacity={active ? 1 : 0.35}
            glow={isHit ? 0.25 : 0}
            showIndex={false}
          />
        );
      })}
      <RangeBracket xStart={-4.24 + loIdx * 0.61 - 0.26} xEnd={-4.24 + 7 * 0.61 + 0.26} y={-1.02} color="#1d4ed8" />

      <Card
        position={[-2.05, -1.72, 0]}
        w={4.9}
        h={0.7}
        color={binPhase > 0.8 ? '#4ade80' : '#93c5fd'}
        border={binPhase > 0.8 ? '#15803d' : '#1d4ed8'}
        title={binPhase > 0.8 ? '1,000,000 rows -> 20 steps max' : 'Each check cuts remaining rows by 50%'}
        textColor={DARK_INK}
        titleSize={0.22}
      />

      {/* Right: 1000x growth -> only +10 steps */}
      <Label position={[2.65, 1.74, 0]} size={0.21} color="#1e293b">
        Max steps vs catalog size
      </Label>
      <mesh position={[2.65, -1.38, 0]}>
        <boxGeometry args={[3.7, 0.12, 1.0]} />
        <meshStandardMaterial color="#94a3b8" />
      </mesh>
      {SCALE_BARS.map((b, k) => {
        const x = 1.32 + k * 0.88;
        const h = Math.max(0.06, (b.steps / 20) * 2.4 * grow);
        const isHi = b.highlight && lit > 0.3;
        return (
          <group key={b.label} position={[x, -1.32, 0]}>
            <mesh position={[0, h / 2, 0]}>
              <boxGeometry args={[0.58, h, 0.58]} />
              <meshStandardMaterial
                color={isHi ? '#16a34a' : '#6366f1'}
                emissive={isHi ? '#22c55e' : '#4f46e5'}
                emissiveIntensity={isHi ? 0.4 : 0.12}
              />
            </mesh>
            <Label position={[0, -0.38, 0.35]} size={0.2} color="#1e293b">
              {b.label}
            </Label>
            {grow > 0.5 && (
              <Label position={[0, h + 0.26, 0.2]} size={0.21} color={isHi ? '#15803d' : '#312e81'}>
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

  const linLimit = foundIdx >= 0 ? foundIdx + 1 : PRICES.findIndex((v) => v > target) + 1 || PRICES.length;
  const linStep = Math.min(linLimit, Math.floor(seg(t, 0.4, 5.4) * linLimit + 0.999));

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

  const xAt = (idx: number) => -4.025 + idx * 1.15;

  return (
    <group>
      <Label position={[-4.52, 1.7, 0]} size={0.21} anchorX="left" color="#991b1b">
        {`Linear scan for $${target}: checks 1 element per step`}
      </Label>
      <Label position={[4.52, 1.7, 0]} size={0.21} anchorX="right" color="#991b1b">
        {`${linStep} checks`}
      </Label>

      {PRICES.map((v, k) => {
        const visited = k < linStep;
        const isHit = visited && v === target;
        return (
          <ArrayCell
            key={`l-${k}`}
            x={xAt(k)}
            y={1.06}
            w={1.02}
            h={0.68}
            value={v}
            color={isHit ? '#22c55e' : visited ? '#f87171' : MUTED_CELL}
            border={isHit ? '#15803d' : visited ? '#dc2626' : MUTED_BORDER}
            textColor={isHit ? '#ffffff' : visited ? '#450a0a' : DARK_INK}
            opacity={visited && !isHit ? 0.65 : 1}
            glow={isHit ? 0.25 : 0}
            showIndex={false}
          />
        );
      })}
      {linStep > 0 && (
        <Label position={[xAt(Math.min(PRICES.length - 1, linStep - 1)), 0.48, 0.1]} size={0.18} color="#b91c1c">
          {foundIdx >= 0 && linStep - 1 === foundIdx ? 'found!' : 'scan'}
        </Label>
      )}

      <Line points={[[-4.55, 0.24, 0], [4.55, 0.24, 0]]} color="#64748b" lineWidth={2} />

      <Label position={[-4.52, -0.02, 0]} size={0.21} anchorX="left" color="#15803d">
        {`Binary search for $${target}: halves [lo..hi] per check`}
      </Label>
      <Label position={[4.52, -0.02, 0]} size={0.21} anchorX="right" color="#15803d">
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
            y={inside || isHit ? -0.72 : -0.98}
            w={1.02}
            h={0.68}
            value={v}
            color={isHit ? '#22c55e' : isMid ? '#fbbf24' : inside ? '#60a5fa' : MUTED_CELL}
            border={isHit ? '#15803d' : isMid ? '#b45309' : inside ? '#1d4ed8' : MUTED_BORDER}
            textColor={isHit ? '#ffffff' : DARK_INK}
            opacity={inside || isHit ? 1 : 0.32}
            glow={isHit ? 0.3 : 0}
            showIndex={false}
          />
        );
      })}

      {!doneBin && t > 0.4 && (
        <Label position={[xAt(cur.mid), -1.34, 0.2]} size={0.18} color="#b45309">
          {`mid=${cur.mid}`}
        </Label>
      )}

      <Card
        position={[0, -1.88, 0]}
        w={7.8}
        h={0.54}
        color={doneBin ? (foundIdx >= 0 ? '#4ade80' : '#fca5a5') : '#fde68a'}
        border={doneBin ? (foundIdx >= 0 ? '#15803d' : '#dc2626') : '#d97706'}
        title={
          doneBin
            ? foundIdx >= 0
              ? `Found $${target} at index ${foundIdx} in ${totalF} checks!`
              : `$${target} not present — interval emptied in ${totalF} checks`
            : cur.outcome === 'hit'
              ? `mid=${cur.mid}: ${PRICES[cur.mid]} == ${target} (match!)`
              : cur.outcome === 'go-right'
                ? `mid=${cur.mid}: ${PRICES[cur.mid]} < ${target} -> drop left half`
                : `mid=${cur.mid}: ${PRICES[cur.mid]} > ${target} -> drop right half`
        }
        textColor={DARK_INK}
        titleSize={0.21}
      />
    </group>
  );
}

export function HalvingRaceMovie() {
  const [target, setTarget] = useState<number>(42);
  return (
    <Movie3D
      duration={6.2}
      camera={[0, 0.5, 8.3]}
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
  const xAt = (idx: number) => -4.025 + idx * 1.15;
  const loX = lerp(xAt(0), xAt(4), moveLo);

  return (
    <group>
      <Label position={[0, 1.72, 0]} size={0.22} color="#1e3a8a">
        {'target = 42   ·   mid = (0 + 7) // 2 = 3'}
      </Label>

      {findMid > 0.1 && (
        <group position={[xAt(3), 1.18, 0.2]}>
          <mesh rotation={[0, 0, Math.PI]} position={[0, -0.28, 0]}>
            <coneGeometry args={[0.16, 0.34, 14]} />
            <meshStandardMaterial color="#db2777" emissive="#db2777" emissiveIntensity={0.25} />
          </mesh>
          <Label position={[0, 0.16, 0]} size={0.22} color="#9d174d">
            {compare > 0.4 ? 'mid = 3 (25 < 42)' : 'mid = 3'}
          </Label>
        </group>
      )}

      {PRICES.map((v, k) => {
        const isLeft = k <= 3;
        const y = isLeft ? lerp(0.12, -0.34, dropLeft) : 0.12;
        const op = isLeft ? lerp(1, 0.32, dropLeft) : 1;
        const color =
          k === 3 && compare > 0.2 && dropLeft < 0.5
            ? '#fbbf24'
            : isLeft && dropLeft > 0.4
              ? '#f87171'
              : k >= 4
                ? '#4ade80'
                : '#60a5fa';
        const border =
          k === 3 && compare > 0.2 && dropLeft < 0.5
            ? '#b45309'
            : isLeft && dropLeft > 0.4
              ? '#dc2626'
              : k >= 4
                ? '#15803d'
                : '#1d4ed8';
        return (
          <ArrayCell
            key={k}
            x={xAt(k)}
            y={y}
            w={1.02}
            h={0.84}
            value={v}
            index={k}
            color={color}
            border={border}
            textColor={DARK_INK}
            opacity={op}
          />
        );
      })}

      <RangeBracket xStart={loX - 0.48} xEnd={xAt(7) + 0.48} y={-0.94} color="#1d4ed8" />

      <Label position={[loX, -1.34, 0.2]} size={0.22} color="#1d4ed8">
        {moveLo > 0.6 ? 'lo = 4' : 'lo = 0'}
      </Label>
      <Label position={[xAt(7), -1.34, 0.2]} size={0.22} color="#334155">
        hi = 7
      </Label>

      {dropLeft > 0.35 && (
        <Card
          position={[0, -1.9, 0.1]}
          w={6.8}
          h={0.52}
          color="#fca5a5"
          border="#dc2626"
          title="[0..3] discarded: all <= 25 < 42"
          textColor="#450a0a"
          titleSize={0.22}
        />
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
  const xAt = (idx: number) => -4.025 + idx * 1.15;
  const hiX = lerp(xAt(7), xAt(5), collapseHi);

  return (
    <group>
      <Label position={[0, 1.72, 0]} size={0.22} color="#15803d">
        {'Active window [4..7]   ·   mid = (4 + 7) // 2 = 5'}
      </Label>

      {findMid > 0.1 && (
        <group position={[xAt(5), 1.18, 0.2]}>
          <mesh rotation={[0, 0, Math.PI]} position={[0, -0.28, 0]}>
            <coneGeometry args={[0.16, 0.34, 14]} />
            <meshStandardMaterial color="#16a34a" emissive="#16a34a" emissiveIntensity={0.25} />
          </mesh>
          <Label position={[0, 0.16, 0]} size={0.22} color="#15803d">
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
            y={isDiscarded ? -0.34 : 0.12}
            w={1.02}
            h={0.84}
            value={v}
            index={k}
            color={isMatch ? '#22c55e' : isDiscarded ? '#fca5a5' : '#60a5fa'}
            border={isMatch ? '#15803d' : isDiscarded ? '#dc2626' : '#1d4ed8'}
            textColor={isMatch ? '#ffffff' : DARK_INK}
            opacity={isDiscarded ? 0.3 : 1}
            glow={isMatch ? 0.35 : 0}
          />
        );
      })}

      {hit > 0.5 && <CheckMark position={[xAt(5) + 0.62, 0.56, 0.45]} scale={0.8 * hit} />}

      <RangeBracket xStart={xAt(4) - 0.48} xEnd={hiX + 0.48} y={-0.94} color="#15803d" />

      <Label position={[xAt(4), -1.32, 0.2]} size={0.21} color="#1d4ed8">
        lo = 4
      </Label>
      <Label position={[hiX, -1.66, 0.2]} size={0.21} color="#334155">
        {collapseHi > 0.6 ? 'hi = 5' : 'hi = 7'}
      </Label>

      {hit > 0.6 && (
        <Label position={[0, -2.04, 0.2]} size={0.22} color="#15803d">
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

  const xAt = (i: number) => -4.025 + i * 1.15;

  return (
    <group>
      <Label position={[0, 1.72, 0]} size={0.21} color="#312e81">
        {done && foundIdx < 0
          ? `lo (${curLo}) > hi (${curHi}) -> loop exits, return -1`
          : `while lo <= hi: target = ${target} · mid = (${frame.lo}+${frame.hi})//2 = ${frame.mid}`}
      </Label>

      <group position={[xAt(frame.mid), 1.18, 0.2]}>
        <mesh rotation={[0, 0, Math.PI]} position={[0, -0.26, 0]}>
          <coneGeometry args={[0.15, 0.32, 12]} />
          <meshStandardMaterial color={frame.outcome === 'hit' ? '#16a34a' : '#d97706'} />
        </mesh>
        <Label position={[0, 0.14, 0]} size={0.21} color={frame.outcome === 'hit' ? '#15803d' : '#b45309'}>
          {`mid=${frame.mid}`}
        </Label>
      </group>

      {PRICES.map((v, k) => {
        const inRange = k >= curLo && k <= curHi;
        const isHit = done && k === foundIdx;
        return (
          <ArrayCell
            key={k}
            x={xAt(k)}
            y={inRange || isHit ? 0.16 : -0.16}
            w={1.02}
            h={0.8}
            value={v}
            index={k}
            color={isHit ? '#22c55e' : k === frame.mid ? '#fbbf24' : inRange ? '#60a5fa' : MUTED_CELL}
            border={isHit ? '#15803d' : k === frame.mid ? '#b45309' : inRange ? '#1d4ed8' : MUTED_BORDER}
            textColor={isHit ? '#ffffff' : DARK_INK}
            opacity={inRange || isHit ? 1 : 0.3}
            glow={isHit ? 0.3 : 0}
          />
        );
      })}

      <RangeBracket xStart={xAt(curLo) - 0.46} xEnd={xAt(curHi) + 0.46} y={-0.76} color={curLo > curHi ? '#dc2626' : '#1d4ed8'} />

      <Label position={[xAt(Math.max(0, Math.min(7, curLo))), -1.14, 0.2]} size={0.21} color="#1d4ed8">
        {`lo = ${curLo}`}
      </Label>
      <Label position={[xAt(Math.max(0, Math.min(7, curHi))), -1.48, 0.2]} size={0.21} color="#334155">
        {`hi = ${curHi}`}
      </Label>

      <Card
        position={[0, -1.96, 0]}
        w={8.4}
        h={0.54}
        color={done && foundIdx < 0 ? '#fca5a5' : frame.outcome === 'hit' && done ? '#4ade80' : '#93c5fd'}
        border={done && foundIdx < 0 ? '#dc2626' : frame.outcome === 'hit' && done ? '#15803d' : '#1d4ed8'}
        title={
          done && foundIdx < 0
            ? 'Invariant kept: [lo, hi] shrank cleanly until lo > hi -> return -1'
            : frame.outcome === 'hit'
              ? `arr[${frame.mid}] == ${target} -> match inside [lo, hi]!`
              : frame.outcome === 'go-right'
                ? `${PRICES[frame.mid]} < ${target} -> set lo = mid + 1 (${frame.nextLo})`
                : `${PRICES[frame.mid]} > ${target} -> set hi = mid - 1 (${frame.nextHi})`
        }
        textColor={DARK_INK}
        titleSize={0.2}
      />
    </group>
  );
}

export function LoopInvariantMovie() {
  const [target, setTarget] = useState<number>(42);
  return (
    <Movie3D
      duration={6.2}
      camera={[0, 0.5, 8.3]}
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
  const xAt = (i: number) => -3.9 + i * 1.3;

  return (
    <group>
      <Label position={[0, 1.66, 0]} size={0.22} color="#0f172a">
        {`Van capacity C in [10..22]  ·  goal: ship within ${maxDays} days`}
      </Label>

      <Label position={[0, 1.18, 0]} size={0.2} color="#334155">
        {`Testing C = ${CAPACITIES[frame.mid]}: needs ${daysNeeded(VAN_ORDERS, CAPACITIES[frame.mid])} days -> ok(${CAPACITIES[frame.mid]}) = ${frame.ok ? 'True' : 'False'}`}
      </Label>

      {CAPACITIES.map((c, k) => {
        const ok = daysNeeded(VAN_ORDERS, c) <= maxDays;
        const inWin = k >= curLo && k <= curHi;
        const isBest = (done || frame.bestIdx === k) && k === answerIdx && t > 1.2;
        const isMid = !done && k === frame.mid;
        return (
          <group key={c} position={[xAt(k), inWin || isBest ? 0.08 : -0.14, 0]}>
            <Card
              position={[0, 0, 0]}
              w={1.18}
              h={1.08}
              d={0.26}
              color={isBest && done ? '#16a34a' : ok ? '#4ade80' : '#f87171'}
              border={isMid ? '#d97706' : isBest ? '#14532d' : ok ? '#15803d' : '#b91c1c'}
              title={ok ? 'T' : 'F'}
              sub={`C=${c}`}
              textColor={isBest && done ? '#ffffff' : DARK_INK}
              titleSize={0.34}
              subSize={0.2}
              opacity={inWin || isBest ? 1 : 0.34}
              glow={isBest && done ? 0.3 : 0}
            />
          </group>
        );
      })}

      <RangeBracket xStart={xAt(Math.min(6, curLo)) - 0.54} xEnd={xAt(Math.max(0, curHi)) + 0.54} y={-0.68} color="#1d4ed8" />

      <Label position={[xAt(Math.max(0, Math.min(6, curLo))), -1.06, 0.2]} size={0.21} color="#1d4ed8">
        {`lo=${curLo}`}
      </Label>
      <Label position={[xAt(Math.max(0, Math.min(6, curHi))), -1.42, 0.2]} size={0.21} color="#334155">
        {`hi=${curHi}`}
      </Label>

      <Card
        position={[0, -1.94, 0]}
        w={8.5}
        h={0.56}
        color={done ? '#4ade80' : '#fcd34d'}
        border={done ? '#15803d' : '#d97706'}
        title={
          done
            ? `First True is capacity ${CAPACITIES[answerIdx]} (${daysNeeded(VAN_ORDERS, CAPACITIES[answerIdx])} days)`
            : frame.ok
              ? `ok(${CAPACITIES[frame.mid]}) = True -> save ans=${CAPACITIES[frame.mid]}, try smaller (hi=mid-1)`
              : `ok(${CAPACITIES[frame.mid]}) = False -> too small, raise lo=mid+1`
        }
        textColor={DARK_INK}
        titleSize={0.2}
      />
    </group>
  );
}

export function AnswerSpaceMovie() {
  const [maxDays, setMaxDays] = useState(3);
  return (
    <Movie3D
      duration={6}
      camera={[0, 0.5, 8.3]}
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
      <group position={[-2.3, 1.08, 0]}>
        <RoundedBox args={[4.44, 2.04, 0.08]} radius={0.12} position={[0, 0, -0.2]}>
          <meshStandardMaterial color="#dc2626" />
        </RoundedBox>
        <RoundedBox args={[4.34, 1.94, 0.1]} radius={0.1} position={[0, 0, -0.14]}>
          <meshStandardMaterial color="#fecaca" />
        </RoundedBox>
        <Label position={[0, 0.72, 0.1]} size={0.21} color="#7f1d1d">
          1. Endless lo = mid loop
        </Label>
        <ArrayCell x={-0.75} y={0.0} w={0.86} h={0.62} value={4} color="#fbbf24" border="#b45309" showIndex={false} />
        <ArrayCell x={0.75} y={0.0} w={0.86} h={0.62} value={5} color="#cbd5e1" border="#64748b" showIndex={false} />
        <Packet position={[lerp(-0.75, 0.35, Math.sin(loopCycle * Math.PI)), 0.42, 0.25]} radius={0.12} color="#dc2626" />
        <Label position={[0, -0.66, 0.1]} size={0.19} color="#7f1d1d">
          mid=(4+5)//2=4 stalls forever
        </Label>
      </group>

      {/* Top-Right: Consistent template */}
      <group position={[2.3, 1.08, 0]}>
        <RoundedBox args={[4.44, 2.04, 0.08]} radius={0.12} position={[0, 0, -0.2]}>
          <meshStandardMaterial color="#16a34a" />
        </RoundedBox>
        <RoundedBox args={[4.34, 1.94, 0.1]} radius={0.1} position={[0, 0, -0.14]}>
          <meshStandardMaterial color="#bbf7d0" />
        </RoundedBox>
        <Label position={[0, 0.72, 0.1]} size={0.21} color="#14532d">
          2. Consistent template
        </Label>
        {[0, 1, 2].map((k) => (
          <ArrayCell
            key={k}
            x={-1.05 + k * 0.92}
            y={0.0}
            w={0.76}
            h={0.62}
            value={k === 1 ? 'T' : k === 0 ? 'F' : 'T'}
            color={k === 1 && skipPhase > 0.5 ? '#16a34a' : k === 0 ? '#f87171' : '#4ade80'}
            border={k === 1 && skipPhase > 0.5 ? '#14532d' : k === 0 ? '#b91c1c' : '#15803d'}
            textColor={k === 1 && skipPhase > 0.5 ? '#ffffff' : DARK_INK}
            showIndex={false}
          />
        ))}
        <CheckMark position={[1.65, 0.0, 0.22]} scale={0.62 * skipPhase} />
        <Label position={[0, -0.66, 0.1]} size={0.19} color="#14532d">
          lo &lt; hi pairs with hi = mid, lo = mid+1
        </Label>
      </group>

      {/* Bottom-Left: Unsorted input silently fails */}
      <group position={[-2.3, -1.08, 0]}>
        <RoundedBox args={[4.44, 2.04, 0.08]} radius={0.12} position={[0, 0, -0.2]}>
          <meshStandardMaterial color="#d97706" />
        </RoundedBox>
        <RoundedBox args={[4.34, 1.94, 0.1]} radius={0.1} position={[0, 0, -0.14]}>
          <meshStandardMaterial color="#fde68a" />
        </RoundedBox>
        <Label position={[0, 0.72, 0.1]} size={0.21} color="#78350f">
          3. Unsorted / non-monotonic
        </Label>
        {[42, 8, 25, 14].map((v, k) => (
          <ArrayCell
            key={v}
            x={-1.4 + k * 0.8}
            y={0.0}
            w={0.7}
            h={0.58}
            value={v}
            color={k === 0 && unsortPhase > 0.5 ? '#ef4444' : '#60a5fa'}
            border={k === 0 && unsortPhase > 0.5 ? '#991b1b' : '#1d4ed8'}
            textColor={k === 0 && unsortPhase > 0.5 ? '#ffffff' : DARK_INK}
            opacity={k === 0 && unsortPhase > 0.5 ? 0.45 : 1}
            showIndex={false}
          />
        ))}
        <CrossMark position={[1.68, 0.0, 0.22]} scale={0.56 * unsortPhase} />
        <Label position={[0, -0.66, 0.1]} size={0.19} color="#78350f">
          Drops 42! Verify sorted order first
        </Label>
      </group>

      {/* Bottom-Right: Integer overflow guard */}
      <group position={[2.3, -1.08, 0]}>
        <RoundedBox args={[4.44, 2.04, 0.08]} radius={0.12} position={[0, 0, -0.2]}>
          <meshStandardMaterial color="#2563eb" />
        </RoundedBox>
        <RoundedBox args={[4.34, 1.94, 0.1]} radius={0.1} position={[0, 0, -0.14]}>
          <meshStandardMaterial color="#bfdbfe" />
        </RoundedBox>
        <Label position={[0, 0.72, 0.1]} size={0.21} color="#1e3a8a">
          4. Midpoint overflow guard
        </Label>
        <MeterBar
          position={[0, 0.05, 0.1]}
          w={3.6}
          h={0.28}
          fill={overflowPhase > 0.55 ? 0.55 : 1.0}
          color={overflowPhase > 0.55 ? '#16a34a' : '#dc2626'}
          trackColor="#94a3b8"
        />
        <Label position={[0, -0.66, 0.1]} size={0.19} color={overflowPhase > 0.55 ? '#14532d' : '#991b1b'}>
          {overflowPhase > 0.55 ? 'Safe: lo + (hi - lo) // 2' : '32-bit overflow on (lo + hi)'}
        </Label>
      </group>
    </group>
  );
}

/* ---------- 8. Halve, compare, keep the invariant ---------- */
const RECAP_NODES = [
  { x: -3.45, title: '1. Confirm', sub: 'sorted / mono', color: '#60a5fa', border: '#1d4ed8', text: DARK_INK },
  { x: -1.15, title: '2. Test mid', sub: '(lo + hi) // 2', color: '#fbbf24', border: '#b45309', text: DARK_INK },
  { x: 1.15, title: '3. Drop 50%', sub: 'lo=mid+1 / hi=mid-1', color: '#a78bfa', border: '#5b21b6', text: DARK_INK },
  { x: 3.45, title: '4. Converge', sub: '1M in 20 steps', color: '#4ade80', border: '#15803d', text: DARK_INK },
];

function SummaryPipelineScene() {
  const t = useSceneTime();
  const fly = seg(t, 0.4, 5.2);
  const activeIdx = Math.min(3, Math.floor(fly * 4));
  const halve = ease(seg(t, 1.2, 5.2));
  const remainW = lerp(8.8, 0.42, halve);

  return (
    <group>
      {RECAP_NODES.slice(1).map((n, k) => (
        <group key={n.title}>
          <Line points={[[RECAP_NODES[k].x + 1.02, 0.72, 0], [n.x - 1.02, 0.72, 0]]} color="#475569" lineWidth={3} />
          <ArrowHead position={[n.x - 1.04, 0.72, 0]} angle={0} color="#334155" scale={0.72} />
        </group>
      ))}

      {RECAP_NODES.map((n, k) => (
        <Card
          key={n.title}
          position={[n.x, 0.72, 0]}
          w={2.02}
          h={1.28}
          d={0.2}
          color={n.color}
          border={n.border}
          title={n.title}
          sub={n.sub}
          textColor={n.text}
          titleSize={0.23}
          subSize={0.18}
          glow={k === activeIdx ? 0.25 : 0}
        />
      ))}

      {fly > 0 && fly < 1 && (
        <Packet position={[lerp(-3.45, 3.45, fly), 1.62, 0.35]} color="#1d4ed8" radius={0.17} glow={0.65} />
      )}

      {/* Live shrinking interval bar underneath */}
      <Label position={[0, -0.44, 0]} size={0.22} color="#1e293b">
        {`Candidate window: ${Math.max(1, Math.round(lerp(1_000_000, 1, halve * halve))).toLocaleString()} items`}
      </Label>
      <RoundedBox args={[8.8, 0.4, 0.16]} radius={0.06} position={[0, -1.04, -0.05]}>
        <meshStandardMaterial color="#94a3b8" />
      </RoundedBox>
      <RoundedBox args={[remainW, 0.48, 0.24]} radius={0.07} position={[lerp(0, 1.5, halve), -1.04, 0.06]}>
        <meshStandardMaterial color={halve > 0.85 ? '#16a34a' : '#2563eb'} emissive={halve > 0.85 ? '#22c55e' : '#3b82f6'} emissiveIntensity={0.3} />
      </RoundedBox>
      <Label position={[0, -1.72, 0]} size={0.22} color="#15803d">
        {'One invariant, halved every round -> O(log n)'}
      </Label>
    </group>
  );
}

/* ---------- exported movies ---------- */
export const CatalogScaleMovie = () => (
  <Movie3D
    duration={6}
    camera={[0, 0.5, 8.3]}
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
    camera={[0, 0.5, 8.3]}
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
    camera={[0, 0.5, 8.3]}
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
    camera={[0, 0.5, 8.3]}
    caption={() => 'Four classic traps: lo = mid stall, mismatched bounds, unsorted input, int overflow'}
  >
    <PitfallsScene />
  </Movie3D>
);

export const SummaryPipelineMovie = () => (
  <Movie3D
    duration={5.6}
    camera={[0, 0.5, 8.3]}
    caption={() => 'Confirm monotonicity, test midpoint, discard 50%, repeat until lo > hi'}
  >
    <SummaryPipelineScene />
  </Movie3D>
);
