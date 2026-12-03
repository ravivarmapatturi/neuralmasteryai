import { Line, RoundedBox, Text } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { FONT, ease, lerp, seg, useSceneTime } from './Movie3D';
import { ArrowHead, Card, CheckMark, Label, MeterBar, Packet, ToolPod, lerp3, type Vec3 } from './parts';

const DARK_INK = '#0f172a';
const EMPTY_BG = '#cbd5e1';
const EMPTY_BORDER = '#64748b';

function BucketCell({
  x,
  y,
  idx,
  value,
  color = EMPTY_BG,
  border = EMPTY_BORDER,
  textColor = DARK_INK,
  w = 1.02,
  h = 0.8,
  opacity = 1,
  glow = 0,
}: {
  x: number;
  y: number;
  idx: number;
  value?: string;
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
      {border && (
        <RoundedBox args={[w + 0.07, h + 0.07, 0.28]} radius={0.08} position={[0, 0, -0.02]}>
          <meshStandardMaterial color={border} transparent opacity={opacity} roughness={0.45} />
        </RoundedBox>
      )}
      <RoundedBox args={[w, h, 0.36]} radius={0.08}>
        <meshStandardMaterial color={color} transparent opacity={opacity} emissive={color} emissiveIntensity={glow} roughness={0.38} />
      </RoundedBox>
      <Text font={FONT} position={[0, 0, 0.2]} fontSize={Math.min(0.28, w * 0.3)} color={textColor} anchorX="center" anchorY="middle" fillOpacity={opacity}>
        {value ?? '—'}
      </Text>
      <Label position={[0, -h / 2 - 0.22, 0.08]} size={0.19} color="#334155">
        {String(idx)}
      </Label>
    </group>
  );
}

/* ---------- 1. Every page view scans two million sessions ---------- */
const UNSORTED_SESSIONS = ['s91', 's04', 's77', 's12', 's55', 's83', 's18'];

function LinearSessionScanScene() {
  const t = useSceneTime();
  const scan = seg(t, 0.5, 5.0) * 6;
  const checked = Math.floor(scan) + (t > 0.5 ? 1 : 0);
  const hit = scan >= 5.95;
  const xAt = (k: number) => -1.65 + k * 0.96;

  return (
    <group>
      <Card
        position={[-3.45, 0.85, 0]}
        w={2.05}
        h={1.14}
        d={0.22}
        color="#60a5fa"
        border="#1d4ed8"
        title="Page click"
        sub="find s18"
        textColor={DARK_INK}
        titleSize={0.23}
        subSize={0.2}
      />

      <Label position={[1.25, 1.88, 0]} size={0.22} color="#991b1b">
        Unsorted session table (2,000,000 rows)
      </Label>

      {UNSORTED_SESSIONS.map((s, k) => {
        const seen = k < checked;
        const isHit = hit && k === 6;
        return (
          <BucketCell
            key={s}
            x={xAt(k)}
            y={0.85}
            idx={k}
            value={s}
            w={0.86}
            h={0.8}
            color={isHit ? '#22c55e' : seen ? '#f87171' : EMPTY_BG}
            border={isHit ? '#15803d' : seen ? '#dc2626' : EMPTY_BORDER}
            textColor={isHit ? '#ffffff' : seen ? '#450a0a' : DARK_INK}
            glow={isHit ? 0.3 : 0}
          />
        );
      })}

      <group position={[lerp(xAt(0), xAt(6), seg(t, 0.5, 5.0)), 1.48, 0.25]}>
        <mesh rotation={[0, 0, Math.PI]}>
          <coneGeometry args={[0.14, 0.28, 12]} />
          <meshStandardMaterial color={hit ? '#16a34a' : '#dc2626'} />
        </mesh>
      </group>

      <MeterBar
        position={[0, -0.78, 0]}
        w={8.4}
        h={0.34}
        fill={seg(t, 0.5, 5.0)}
        color="#ef4444"
        trackColor="#94a3b8"
        label={
          hit
            ? '~1,000,000 checks on avg -> 45 ms per click!'
            : `Scanning row ${Math.min(7, checked)} ... O(n) linear scan`
        }
        labelColor="#991b1b"
        labelSize={0.22}
      />

      <Label position={[0, -1.86, 0]} size={0.21} color="#334155">
        Every HTTP request walks token after token until a match
      </Label>
    </group>
  );
}

/* ---------- 2. Compute where the data lives (INTERACTIVE) ---------- */
const HASH_KEY_CHOICES = [
  { key: 's42', num: 42 },
  { key: 's21', num: 21 },
  { key: 's18', num: 18 },
  { key: 's35', num: 35 },
] as const;

function HashJumpScene({ keyChoice }: { keyChoice: (typeof HASH_KEY_CHOICES)[number] }) {
  const t = useSceneTime();
  const bucket = keyChoice.num % 8;
  const toHash = ease(seg(t, 0.3, 1.8));
  const spin = seg(t, 1.8, 3.0);
  const toSlot = ease(seg(t, 3.0, 4.7));
  const xAt = (k: number) => -4.025 + k * 1.15;

  const arcPos: Vec3 =
    toSlot > 0
      ? [lerp(0, xAt(bucket), toSlot), lerp(1.15, -0.78, toSlot) + Math.sin(toSlot * Math.PI) * 0.82, 0.45]
      : [lerp(-3.35, -0.35, toHash), 1.15 + Math.sin(toHash * Math.PI) * 0.4, 0.45];

  return (
    <group>
      <Card
        position={[-3.35, 1.15, 0]}
        w={2.25}
        h={1.12}
        d={0.2}
        color="#60a5fa"
        border="#1d4ed8"
        title={`Key "${keyChoice.key}"`}
        sub={`int = ${keyChoice.num}`}
        textColor={DARK_INK}
        titleSize={0.24}
        subSize={0.2}
      />

      <ToolPod
        position={[0, 1.15, 0]}
        label="hash % 8"
        sub={`${keyChoice.num} % 8 = ${bucket}`}
        color="#fbbf24"
        border="#b45309"
        textColor="#451a03"
        w={2.45}
        h={1.12}
        spin={spin * 10}
        glow={spin > 0 && spin < 1 ? 0.5 : 0}
      />

      <Card
        position={[3.35, 1.15, 0]}
        w={2.25}
        h={1.12}
        d={0.2}
        color={toSlot > 0.85 ? '#4ade80' : EMPTY_BG}
        border={toSlot > 0.85 ? '#15803d' : EMPTY_BORDER}
        title={`Bucket ${bucket}`}
        sub="O(1) direct jump"
        textColor={DARK_INK}
        titleSize={0.24}
        subSize={0.2}
      />

      {(toHash > 0.02 || toSlot > 0.02) && toSlot < 0.98 && (
        <Packet position={arcPos} color="#f59e0b" radius={0.17} glow={0.65} />
      )}

      {Array.from({ length: 8 }, (_, k) => {
        const hit = k === bucket && toSlot > 0.85;
        return (
          <BucketCell
            key={k}
            x={xAt(k)}
            y={-0.82}
            idx={k}
            value={hit ? keyChoice.key : '—'}
            w={1.02}
            h={0.82}
            color={hit ? '#22c55e' : EMPTY_BG}
            border={hit ? '#15803d' : EMPTY_BORDER}
            textColor={hit ? '#ffffff' : DARK_INK}
            glow={hit ? 0.3 : 0}
          />
        );
      })}

      <Label position={[0, -1.88, 0]} size={0.22} color="#1e3a8a">
        {`Deterministic math maps "${keyChoice.key}" straight to bucket ${bucket} without scanning`}
      </Label>
    </group>
  );
}

export function HashJumpMovie() {
  const [choiceIdx, setChoiceIdx] = useState(0);
  const cur = HASH_KEY_CHOICES[choiceIdx];
  return (
    <Movie3D
      duration={5.4}
      camera={[0, 0.5, 8.3]}
      caption={() => `"${cur.key}" -> ${cur.num} % 8 = ${cur.num % 8} -> direct O(1) jump to bucket ${cur.num % 8}`}
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Choose a session key to hash">
            {HASH_KEY_CHOICES.map((c, idx) => (
              <button key={c.key} type="button" aria-pressed={choiceIdx === idx} onClick={() => setChoiceIdx(idx)}>
                {c.key} ({c.num})
              </button>
            ))}
          </div>
          <p className="m3d-controls__note">
            Pick different session keys to watch the hash modulo jump straight to each bucket index.
          </p>
        </>
      }
    >
      <HashJumpScene keyChoice={cur} />
    </Movie3D>
  );
}

/* ---------- 3. Step 1: hash two session ids into buckets ---------- */
function TwoKeysBucketScene() {
  const t = useSceneTime();
  const fly1 = ease(seg(t, 0.5, 2.0));
  const fly2 = ease(seg(t, 2.3, 3.8));
  const lookup = ease(seg(t, 4.1, 5.4));
  const xAt = (k: number) => -4.025 + k * 1.15;

  return (
    <group>
      <Card
        position={[lerp(-3.5, xAt(2), fly1), lerp(1.35, -0.5, fly1), 0.35]}
        w={1.78}
        h={0.68}
        color="#60a5fa"
        border="#1d4ed8"
        title="s42 -> 42%8=2"
        textColor={DARK_INK}
        titleSize={0.2}
        opacity={fly1 > 0 && fly1 < 0.96 ? 1 : 0}
      />

      <Card
        position={[lerp(3.5, xAt(5), fly2), lerp(1.35, -0.5, fly2), 0.35]}
        w={1.78}
        h={0.68}
        color="#4ade80"
        border="#15803d"
        title="s21 -> 21%8=5"
        textColor={DARK_INK}
        titleSize={0.2}
        opacity={fly2 > 0 && fly2 < 0.96 ? 1 : 0}
      />

      <Label position={[-2.25, 1.78, 0]} size={0.23} color="#1d4ed8">
        {'42 % 8 = 2 -> Bucket 2'}
      </Label>
      <Label position={[2.25, 1.78, 0]} size={0.23} color="#15803d">
        {'21 % 8 = 5 -> Bucket 5'}
      </Label>

      {Array.from({ length: 8 }, (_, k) => {
        const has42 = k === 2 && fly1 >= 0.9;
        const has21 = k === 5 && fly2 >= 0.9;
        const val = has42 ? 's42' : has21 ? 's21' : '—';
        return (
          <BucketCell
            key={k}
            x={xAt(k)}
            y={-0.62}
            idx={k}
            value={val}
            w={1.02}
            h={0.86}
            color={has42 ? '#60a5fa' : has21 ? '#22c55e' : EMPTY_BG}
            border={has42 ? '#1d4ed8' : has21 ? '#15803d' : EMPTY_BORDER}
            textColor={has21 ? '#ffffff' : DARK_INK}
            glow={has21 && lookup > 0.7 ? 0.3 : 0}
          />
        );
      })}

      {lookup > 0.1 && (
        <group position={[xAt(5), 0.65, 0.25]}>
          <Label position={[0, 0.34, 0]} size={0.21} color="#15803d">
            {'lookup(s21) -> idx 5'}
          </Label>
          <CheckMark position={[0, -0.2, 0]} scale={0.75 * lookup} />
        </group>
      )}

      <Label position={[0, -1.82, 0]} size={0.21} color="#334155">
        Six empty slots stay untouched; reads jump straight to index 2 or 5
      </Label>
    </group>
  );
}

/* ---------- 4. Step 2: a collision, resolved by chaining ---------- */
function ChainingScene() {
  const t = useSceneTime();
  const s18In = ease(seg(t, 0.5, 2.2));
  const s26In = ease(seg(t, 2.5, 4.0));
  const find18 = ease(seg(t, 4.3, 5.8));
  const bucketYs = Array.from({ length: 8 }, (_, k) => 1.75 - k * 0.49);

  const probePos: Vec3 =
    find18 < 0.4
      ? lerp3([-4.2, bucketYs[2], 0.4], [-3.65, bucketYs[2], 0.4], find18 / 0.4)
      : find18 < 0.7
        ? lerp3([-3.65, bucketYs[2], 0.4], [-1.25, bucketYs[2], 0.4], (find18 - 0.4) / 0.3)
        : lerp3([-1.25, bucketYs[2], 0.4], [1.1, bucketYs[2], 0.4], (find18 - 0.7) / 0.3);

  return (
    <group>
      {/* 8 buckets vertically on left */}
      {bucketYs.map((y, k) => (
        <Card
          key={k}
          position={[-3.65, y, 0]}
          w={1.72}
          h={0.41}
          d={0.2}
          color={k === 2 ? '#fbbf24' : k === 5 ? '#4ade80' : EMPTY_BG}
          border={k === 2 ? '#b45309' : k === 5 ? '#15803d' : EMPTY_BORDER}
          textColor={DARK_INK}
          title={`Bucket ${k}`}
          titleSize={0.19}
        />
      ))}

      {/* Bucket 5 chain -> s21 */}
      <Line points={[[-2.75, bucketYs[5], 0], [-2.08, bucketYs[5], 0]]} color="#15803d" lineWidth={3} />
      <ArrowHead position={[-2.12, bucketYs[5], 0]} angle={0} color="#15803d" scale={0.68} />
      <Card position={[-1.25, bucketYs[5], 0]} w={1.58} h={0.48} d={0.2} color="#22c55e" border="#15803d" textColor="#ffffff" title="s21" titleSize={0.22} />

      {/* Bucket 2 chain: s42 -> s18 -> s26 */}
      <Line points={[[-2.75, bucketYs[2], 0], [-2.08, bucketYs[2], 0]]} color="#1d4ed8" lineWidth={3} />
      <ArrowHead position={[-2.12, bucketYs[2], 0]} angle={0} color="#1d4ed8" scale={0.68} />
      <Card position={[-1.25, bucketYs[2], 0]} w={1.58} h={0.5} d={0.2} color="#60a5fa" border="#1d4ed8" textColor={DARK_INK} title="s42" titleSize={0.22} />

      {s18In > 0.05 && (
        <group>
          <Line points={[[-0.42, bucketYs[2], 0], [0.28, bucketYs[2], 0]]} color="#b45309" lineWidth={3} />
          <ArrowHead position={[0.24, bucketYs[2], 0]} angle={0} color="#b45309" scale={0.68} />
          <Card
            position={[lerp(2.1, 1.1, s18In), lerp(1.55, bucketYs[2], s18In), 0]}
            w={1.58}
            h={0.5}
            d={0.2}
            color={find18 > 0.9 ? '#4ade80' : '#fbbf24'}
            border={find18 > 0.9 ? '#15803d' : '#b45309'}
            textColor={DARK_INK}
            title="s18"
            titleSize={0.22}
            glow={find18 > 0.9 ? 0.35 : 0}
          />
        </group>
      )}

      {s26In > 0.05 && (
        <group>
          <Line points={[[1.92, bucketYs[2], 0], [2.62, bucketYs[2], 0]]} color="#b45309" lineWidth={3} />
          <ArrowHead position={[2.58, bucketYs[2], 0]} angle={0} color="#b45309" scale={0.68} />
          <Card
            position={[lerp(3.8, 3.45, s26In), lerp(1.55, bucketYs[2], s26In), 0]}
            w={1.58}
            h={0.5}
            d={0.2}
            color="#fbbf24"
            border="#b45309"
            textColor={DARK_INK}
            title="s26"
            titleSize={0.22}
          />
        </group>
      )}

      {find18 > 0.05 && find18 < 0.98 && <Packet position={probePos} color="#16a34a" radius={0.16} glow={0.65} />}
      {find18 > 0.9 && <CheckMark position={[1.1, bucketYs[2] + 0.48, 0.3]} scale={0.7} />}

      <Label position={[1.05, 1.82, 0]} size={0.22} color="#b45309">
        {find18 > 0.3 ? 'find s18: jump to b2, walk s42 -> s18' : '18 % 8 = 2 and 26 % 8 = 2 collide with s42'}
      </Label>
      <Label position={[1.05, -1.74, 0]} size={0.2} color="#334155">
        Separate chaining appends colliding keys in a short per-bucket list
      </Label>
    </group>
  );
}

/* ---------- 5. Step 3: the same collision with linear probing ---------- */
function LinearProbingScene() {
  const t = useSceneTime();
  const arrive18 = ease(seg(t, 0.4, 1.8));
  const probeStep = ease(seg(t, 2.1, 3.6));
  const lookup18 = ease(seg(t, 4.0, 5.6));
  const xAt = (k: number) => -4.025 + k * 1.15;

  const s18X = probeStep > 0 ? lerp(xAt(2), xAt(3), probeStep) : lerp(-3.6, xAt(2), arrive18);
  const s18Y = probeStep > 0 ? lerp(1.08, -0.05, probeStep) : lerp(1.6, 1.08, arrive18);
  const probeX = lerp(xAt(2), xAt(3), seg(lookup18, 0.35, 0.85));

  return (
    <group>
      <Label position={[0, 1.72, 0]} size={0.22} color={DARK_INK}>
        {lookup18 > 0.1
          ? 'Lookup(s18): checks slot 2 (s42 != s18) -> steps +1 to slot 3!'
          : probeStep > 0.2
            ? 'Slot 2 occupied! Probe (2 + 1) % 8 = 3 -> open!'
            : '18 % 8 = 2 collides with s42 in flat array'}
      </Label>

      {Array.from({ length: 8 }, (_, k) => {
        const is42 = k === 2;
        const is21 = k === 5;
        const has18 = k === 3 && probeStep >= 0.9;
        return (
          <BucketCell
            key={k}
            x={xAt(k)}
            y={-0.05}
            idx={k}
            value={is42 ? 's42' : has18 ? 's18' : is21 ? 's21' : '—'}
            w={1.02}
            h={0.86}
            color={has18 ? '#fbbf24' : is42 ? '#60a5fa' : is21 ? '#4ade80' : EMPTY_BG}
            border={
              has18 && lookup18 > 0.9
                ? '#15803d'
                : k === 2 && probeStep > 0 && probeStep < 0.7
                  ? '#dc2626'
                  : has18
                    ? '#b45309'
                    : is42
                      ? '#1d4ed8'
                      : is21
                        ? '#15803d'
                        : EMPTY_BORDER
            }
            textColor={DARK_INK}
          />
        );
      })}

      {probeStep < 0.9 && arrive18 > 0.1 && (
        <Card position={[s18X, s18Y, 0.28]} w={1.32} h={0.66} color="#fbbf24" border="#b45309" textColor={DARK_INK} title="s18" titleSize={0.23} />
      )}

      {lookup18 > 0.05 && (
        <group position={[probeX, -1.2, 0.25]}>
          <mesh position={[0, 0.24, 0]}>
            <coneGeometry args={[0.15, 0.3, 12]} />
            <meshStandardMaterial color={lookup18 > 0.85 ? '#16a34a' : '#db2777'} />
          </mesh>
          <Label position={[0, -0.1, 0]} size={0.21} color={lookup18 > 0.85 ? '#15803d' : '#9d174d'}>
            {lookup18 > 0.85 ? 'found at 3!' : 'probe'}
          </Label>
        </group>
      )}

      <Label position={[0, -1.88, 0]} size={0.21} color="#334155">
        Open addressing packs entries in one flat cache-friendly array (tombstones on delete)
      </Label>
    </group>
  );
}

/* ---------- 6. Step 4: the load factor crosses 0.75, so grow (INTERACTIVE) ---------- */
const INSERT_BATCH = [
  { key: 's42', n: 42 },
  { key: 's21', n: 21 },
  { key: 's18', n: 18 },
  { key: 's26', n: 26 },
  { key: 's35', n: 35 },
  { key: 's12', n: 12 },
  { key: 's50', n: 50 },
  { key: 's66', n: 66 },
];

function placeLinear(items: { key: string; n: number }[], cap: number): (string | null)[] {
  const slots: (string | null)[] = Array(cap).fill(null);
  for (const it of items) {
    let idx = it.n % cap;
    while (slots[idx] !== null) idx = (idx + 1) % cap;
    slots[idx] = it.key;
  }
  return slots;
}

function RehashLoadFactorScene({ autoRehash }: { autoRehash: boolean }) {
  const t = useSceneTime();
  const count = autoRehash
    ? Math.min(6, 2 + Math.floor(seg(t, 0.4, 3.0) * 5))
    : Math.min(8, 2 + Math.floor(seg(t, 0.4, 5.2) * 7));
  const rehash = autoRehash ? ease(seg(t, 3.3, 5.2)) : 0;

  const activeItems = INSERT_BATCH.slice(0, count);
  const oldSlots = placeLinear(activeItems, 8);
  const newSlots = placeLinear(activeItems, 16);

  const load = rehash > 0.6 ? count / 16 : count / 8;
  const xAt8 = (k: number) => -4.025 + k * 1.15;

  return (
    <group>
      <Label position={[0, 1.72, 0]} size={0.21} color={load >= 0.75 ? '#b91c1c' : '#15803d'}>
        {rehash > 0.6
          ? `Resized to 16 buckets: ${count} / 16 = ${Math.round(load * 100)}% load (O(1) restored)`
          : `8-bucket table: ${count} / 8 items (load alpha = ${load.toFixed(2)})`}
      </Label>

      {/* Top: 8-bucket array */}
      {oldSlots.map((val, k) => (
        <BucketCell
          key={`old-${k}`}
          x={xAt8(k)}
          y={1.0}
          idx={k}
          value={val ?? '—'}
          w={1.0}
          h={0.58}
          color={val ? (load >= 0.75 && rehash < 0.6 ? '#f87171' : '#60a5fa') : EMPTY_BG}
          border={val ? (load >= 0.75 && rehash < 0.6 ? '#dc2626' : '#1d4ed8') : EMPTY_BORDER}
          textColor={DARK_INK}
          opacity={rehash > 0.6 ? 0.3 : 1}
        />
      ))}

      <MeterBar
        position={[0, 0.16, 0]}
        w={8.2}
        h={0.24}
        fill={load}
        color={load >= 0.75 ? '#dc2626' : load >= 0.5 ? '#f59e0b' : '#16a34a'}
        trackColor="#94a3b8"
        label={`Load factor alpha = ${Math.round(load * 100)}% (threshold 75%)`}
        labelColor={load >= 0.75 ? '#b91c1c' : '#1e293b'}
        labelSize={0.2}
      />

      {/* Bottom: 16-bucket resized table (two neat rows of 8: 0..7 and 8..15) */}
      {autoRehash && rehash > 0.1 && (
        <group>
          {newSlots.map((val, k) => {
            const row = Math.floor(k / 8);
            const col = k % 8;
            return (
              <BucketCell
                key={`new-${k}`}
                x={xAt8(col)}
                y={row === 0 ? -0.78 : -1.72}
                idx={k}
                value={rehash > 0.55 && val ? val : '—'}
                w={1.0}
                h={0.44}
                color={rehash > 0.55 && val ? '#22c55e' : EMPTY_BG}
                border={rehash > 0.55 && val ? '#15803d' : EMPTY_BORDER}
                textColor={rehash > 0.55 && val ? '#ffffff' : DARK_INK}
                opacity={rehash}
              />
            );
          })}
        </group>
      )}

      {!autoRehash && load >= 0.75 && (
        <Card
          position={[0, -1.2, 0]}
          w={8.4}
          h={1.08}
          color="#fca5a5"
          border="#dc2626"
          title="Without resizing: table crowds to 100%!"
          sub="Every new insert collides and walks long probe chains across slots 2..7"
          textColor="#450a0a"
          titleSize={0.24}
          subSize={0.2}
        />
      )}
    </group>
  );
}

export function RehashLoadFactorMovie() {
  const [autoRehash, setAutoRehash] = useState(true);
  return (
    <Movie3D
      duration={5.8}
      camera={[0, 0.5, 8.3]}
      caption={(t) =>
        autoRehash
          ? t < 3.3
            ? 'Load reaches 6 / 8 = 0.75 (75%): collisions begin piling up'
            : 'Table doubles to 16 buckets and rehashes with % 16 -> load drops to 38%'
          : 'Without rehashing, 8 slots fill to 100% and lookups degrade into linear scans'
      }
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Choose resize policy">
            <button type="button" aria-pressed={autoRehash} onClick={() => setAutoRehash(true)}>
              Auto-rehash at 0.75 (2x to 16)
            </button>
            <button type="button" aria-pressed={!autoRehash} onClick={() => setAutoRehash(false)}>
              No rehash (stay at 8 slots)
            </button>
          </div>
          <p className="m3d-controls__note">
            Compare doubling capacity at 0.75 load factor vs letting an 8-bucket table crowd.
          </p>
        </>
      }
    >
      <RehashLoadFactorScene autoRehash={autoRehash} />
    </Movie3D>
  );
}

/* ---------- 7. The session store becomes a hash map ---------- */
const MAP_NODES = [
  { x: -3.45, title: "Req 's18'", sub: '2M active sessions', color: '#60a5fa', border: '#1d4ed8' },
  { x: -1.15, title: 'Hash % cap', sub: '1 computation', color: '#fbbf24', border: '#b45309' },
  { x: 1.15, title: '1 Bucket', sub: '~1 compare avg', color: '#a78bfa', border: '#5b21b6' },
  { x: 3.45, title: 'User Data', sub: '< 1 microsec', color: '#4ade80', border: '#15803d' },
];

function SessionMapSpeedScene() {
  const t = useSceneTime();
  const fly = seg(t, 0.4, 4.8);
  const active = Math.min(3, Math.floor(fly * 4));

  return (
    <group>
      <Label position={[0, 1.72, 0]} size={0.22} color="#15803d">
        Hash map lookup on 2,000,000 live sessions
      </Label>

      {MAP_NODES.slice(1).map((n, k) => (
        <group key={n.title}>
          <Line points={[[MAP_NODES[k].x + 1.02, 0.76, 0], [n.x - 1.02, 0.76, 0]]} color="#475569" lineWidth={3} />
          <ArrowHead position={[n.x - 1.04, 0.76, 0]} angle={0} color="#334155" scale={0.72} />
        </group>
      ))}

      {MAP_NODES.map((n, k) => (
        <Card
          key={n.title}
          position={[n.x, 0.76, 0]}
          w={2.02}
          h={1.24}
          d={0.2}
          color={n.color}
          border={n.border}
          textColor={DARK_INK}
          title={n.title}
          sub={n.sub}
          titleSize={0.23}
          subSize={0.18}
          glow={k === active ? 0.28 : 0}
        />
      ))}

      {fly > 0 && fly < 1 && (
        <Packet position={[lerp(-3.45, 3.45, fly), 1.62, 0.35]} color="#16a34a" radius={0.17} glow={0.65} />
      )}

      {/* Latency comparison bars */}
      <MeterBar
        position={[-2.25, -0.82, 0]}
        w={4.1}
        h={0.3}
        fill={1.0}
        color="#dc2626"
        trackColor="#94a3b8"
        label="Before (array scan): 45 ms"
        labelColor="#991b1b"
        labelSize={0.21}
      />
      <MeterBar
        position={[2.25, -0.82, 0]}
        w={4.1}
        h={0.3}
        fill={0.05}
        color="#16a34a"
        trackColor="#94a3b8"
        label="After (hash map): < 0.001 ms"
        labelColor="#15803d"
        labelSize={0.21}
      />

      <Label position={[0, -1.86, 0]} size={0.21} color="#334155">
        1,000,000 comparisons replaced by a single bucket jump
      </Label>
    </group>
  );
}

/* ---------- 8. Chaining or open addressing (INTERACTIVE) ---------- */
function ChainingVsOpenScene({ op }: { op: 'insert' | 'delete' }) {
  const t = useSceneTime();
  const phase = ease(seg(t, 0.6, 4.4));

  return (
    <group>
      {/* Left: Separate Chaining */}
      <group position={[-2.3, 0, 0]}>
        <RoundedBox args={[4.44, 3.92, 0.08]} radius={0.12} position={[0, 0, -0.22]}>
          <meshStandardMaterial color="#1d4ed8" />
        </RoundedBox>
        <RoundedBox args={[4.34, 3.82, 0.1]} radius={0.1} position={[0, 0, -0.15]}>
          <meshStandardMaterial color="#bfdbfe" />
        </RoundedBox>
        <Label position={[0, 1.58, 0.1]} size={0.23} color="#1e3a8a">
          Separate Chaining
        </Label>

        <Card position={[-1.4, 0.52, 0]} w={1.22} h={0.64} color="#fbbf24" border="#b45309" textColor={DARK_INK} title="Bucket 2" titleSize={0.2} />
        <Line points={[[-0.76, 0.52, 0], [-0.28, 0.52, 0]]} color="#334155" lineWidth={2.5} />

        {op === 'insert' ? (
          <>
            <Card position={[0.26, 0.52, 0]} w={1.0} h={0.64} color="#60a5fa" border="#1d4ed8" textColor={DARK_INK} title="s42" titleSize={0.22} />
            {phase > 0.2 && (
              <>
                <Line points={[[0.78, 0.52, 0], [1.15, 0.52, 0]]} color="#b45309" lineWidth={2.5} />
                <Card position={[1.6, lerp(1.32, 0.52, phase), 0]} w={0.92} h={0.64} color="#fbbf24" border="#b45309" textColor={DARK_INK} title="s18" titleSize={0.22} />
              </>
            )}
          </>
        ) : (
          <>
            <Card
              position={[0.26, lerp(0.52, -0.25, phase), 0]}
              w={1.0}
              h={0.64}
              color="#f87171"
              border="#dc2626"
              textColor={DARK_INK}
              title="s42"
              opacity={1 - phase * 0.85}
              titleSize={0.22}
            />
            <Card position={[lerp(1.55, 0.42, phase), 0.52, 0]} w={1.0} h={0.64} color="#4ade80" border="#15803d" textColor={DARK_INK} title="s18" titleSize={0.22} />
          </>
        )}

        <Label position={[0, -0.82, 0.1]} size={0.19} color={DARK_INK}>
          {op === 'insert' ? 'Extra pointer nodes, tolerates load > 0.75' : 'Delete unlinks node directly'}
        </Label>
        <Label position={[0, -1.32, 0.1]} size={0.19} color="#1e3a8a">
          Uses heap pointers per node
        </Label>
      </group>

      {/* Right: Open Addressing */}
      <group position={[2.3, 0, 0]}>
        <RoundedBox args={[4.44, 3.92, 0.08]} radius={0.12} position={[0, 0, -0.22]}>
          <meshStandardMaterial color="#15803d" />
        </RoundedBox>
        <RoundedBox args={[4.34, 3.82, 0.1]} radius={0.1} position={[0, 0, -0.15]}>
          <meshStandardMaterial color="#bbf7d0" />
        </RoundedBox>
        <Label position={[0, 1.58, 0.1]} size={0.23} color="#14532d">
          Open Addressing (Python dict)
        </Label>

        {['—', 's42', op === 'insert' && phase < 0.7 ? '—' : 's18', '—'].map((val, k) => {
          const isDel = op === 'delete' && k === 1 && phase > 0.5;
          const display = isDel ? 'TOMB' : val;
          const x = -1.44 + k * 0.96;
          return (
            <BucketCell
              key={k}
              x={x}
              y={0.52}
              idx={k + 1}
              value={display}
              w={0.86}
              h={0.64}
              color={isDel ? '#94a3b8' : display === 's18' ? '#22c55e' : display === 's42' ? '#60a5fa' : EMPTY_BG}
              border={isDel ? '#475569' : display === 's18' ? '#15803d' : display === 's42' ? '#1d4ed8' : EMPTY_BORDER}
              textColor={display === 's18' ? '#ffffff' : DARK_INK}
            />
          );
        })}

        <Label position={[0, -0.82, 0.1]} size={0.19} color={DARK_INK}>
          {op === 'insert' ? 'Probes +1 into flat CPU cache line' : 'Delete leaves TOMB so s18 probe works'}
        </Label>
        <Label position={[0, -1.32, 0.1]} size={0.19} color="#14532d">
          Keep load below ~0.75
        </Label>
      </group>
    </group>
  );
}

export function ChainingVsOpenMovie() {
  const [op, setOp] = useState<'insert' | 'delete'>('insert');
  return (
    <Movie3D
      duration={5}
      camera={[0, 0.5, 8.3]}
      caption={() =>
        op === 'insert'
          ? 'Chaining allocates a linked node; open addressing probes adjacent flat array slots'
          : 'Chaining unlinks cleanly; open addressing leaves tombstones so probe chains do not break'
      }
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Operation to compare">
            <button type="button" aria-pressed={op === 'insert'} onClick={() => setOp('insert')}>
              Insert collision (s18)
            </button>
            <button type="button" aria-pressed={op === 'delete'} onClick={() => setOp('delete')}>
              Delete key (s42)
            </button>
          </div>
          <p className="m3d-controls__note">
            Switch between inserting a colliding key and deleting s42 to compare pointers vs tombstones.
          </p>
        </>
      }
    >
      <ChainingVsOpenScene op={op} />
    </Movie3D>
  );
}

/* ---------- 9. O(n) worst case and hash flooding ---------- */
function HashFloodingScene() {
  const t = useSceneTime();
  const dropYPhase = ease(seg(t, 2.4, 3.3));
  const spreadXPhase = ease(seg(t, 3.1, 4.1));
  const drop = ease(seg(t, 0.3, 2.1));
  const xAt = (k: number) => -4.025 + k * 1.15;

  return (
    <group>
      <Label position={[0, 1.74, 0]} size={0.21} color={spreadXPhase > 0.5 ? '#15803d' : '#b91c1c'}>
        {spreadXPhase > 0.5
          ? 'Random seed (SipHash): same 8 keys spread across all 8 buckets -> O(1)'
          : 'Hash flooding attack: 8 crafted keys all pile into bucket 0 -> O(n)!'}
      </Label>

      {Array.from({ length: 8 }, (_, k) => {
        const pileX = xAt(0);
        const pileY = -1.2 + k * 0.36;
        const spreadX = xAt(k);
        const spreadY = -1.2;
        const kShow = ease(seg(drop, k * 0.08, k * 0.08 + 0.3));
        const x = lerp(pileX, spreadX, spreadXPhase);
        const y = lerp(pileY + (1 - kShow) * 1.2, spreadY, dropYPhase);
        return (
          <Card
            key={k}
            position={[x, y, 0]}
            w={1.0}
            h={0.33}
            d={0.2}
            color={spreadXPhase > 0.5 ? '#22c55e' : '#ef4444'}
            border={spreadXPhase > 0.5 ? '#15803d' : '#991b1b'}
            textColor="#ffffff"
            title={`k${k + 1}`}
            titleSize={0.19}
            opacity={kShow}
          />
        );
      })}

      {Array.from({ length: 8 }, (_, k) => (
        <Label key={`b-${k}`} position={[xAt(k), -1.72, 0]} size={0.21} color="#334155">
          {`b${k}`}
        </Label>
      ))}

      <Card
        position={[2.15, 0.85, 0]}
        w={4.3}
        h={1.2}
        d={0.2}
        color={spreadXPhase > 0.5 ? '#4ade80' : '#fca5a5'}
        border={spreadXPhase > 0.5 ? '#15803d' : '#dc2626'}
        title={spreadXPhase > 0.5 ? 'SipHash Seed: 0x9f3a' : 'Predictable Hash'}
        sub={spreadXPhase > 0.5 ? 'Attackers cannot force collisions' : 'b1..b7 empty; 8-deep chain in b0'}
        textColor={DARK_INK}
        titleSize={0.23}
        subSize={0.19}
      />
    </group>
  );
}

/* ---------- 10. Hash, pick a bucket, handle collisions ---------- */
const HASH_RECAP = [
  { x: -3.45, title: '1. Immutable Key', sub: 'hash stays stable', color: '#60a5fa', border: '#1d4ed8' },
  { x: -1.15, title: '2. Hash % cap', sub: 'direct bucket index', color: '#fbbf24', border: '#b45309' },
  { x: 1.15, title: '3. Resolve Hit', sub: 'chain or linear probe', color: '#a78bfa', border: '#5b21b6' },
  { x: 3.45, title: '4. Rehash @ 0.75', sub: 'double capacity', color: '#4ade80', border: '#15803d' },
];

function HashRecapScene() {
  const t = useSceneTime();
  const fly = seg(t, 0.3, 4.8);
  const active = Math.min(3, Math.floor(fly * 4));
  const xAt = (k: number) => -4.025 + k * 1.15;

  return (
    <group>
      {HASH_RECAP.slice(1).map((n, k) => (
        <group key={n.title}>
          <Line points={[[HASH_RECAP[k].x + 1.02, 0.88, 0], [n.x - 1.02, 0.88, 0]]} color="#475569" lineWidth={3} />
          <ArrowHead position={[n.x - 1.04, 0.88, 0]} angle={0} color="#334155" scale={0.72} />
        </group>
      ))}

      {HASH_RECAP.map((n, k) => (
        <Card
          key={n.title}
          position={[n.x, 0.88, 0]}
          w={2.02}
          h={1.24}
          d={0.2}
          color={n.color}
          border={n.border}
          textColor={DARK_INK}
          title={n.title}
          sub={n.sub}
          titleSize={0.22}
          subSize={0.18}
          glow={k === active ? 0.25 : 0}
        />
      ))}

      {fly > 0 && fly < 1 && <Packet position={[lerp(-3.45, 3.45, fly), 1.72, 0.35]} color="#1d4ed8" radius={0.17} glow={0.65} />}

      {['—', '—', 's42', 's18', '—', 's21', '—', '—'].map((v, k) => (
        <BucketCell
          key={k}
          x={xAt(k)}
          y={-0.94}
          idx={k}
          value={v}
          w={1.02}
          h={0.74}
          color={v === '—' ? EMPTY_BG : v === 's18' ? '#fbbf24' : v === 's42' ? '#60a5fa' : '#22c55e'}
          border={v === '—' ? EMPTY_BORDER : v === 's18' ? '#b45309' : v === 's42' ? '#1d4ed8' : '#15803d'}
          textColor={v === 's21' ? '#ffffff' : DARK_INK}
        />
      ))}
    </group>
  );
}

/* ---------- exported movies ---------- */
export const LinearSessionScanMovie = () => (
  <Movie3D
    duration={5.6}
    camera={[0, 0.5, 8.3]}
    caption={() => 'Linear scan inspects ~1,000,000 session rows on every click (45 ms)'}
  >
    <LinearSessionScanScene />
  </Movie3D>
);

export const TwoKeysBucketMovie = () => (
  <Movie3D
    duration={5.8}
    camera={[0, 0.5, 8.3]}
    caption={(t) =>
      t < 2.2
        ? 's42 hashes 42 % 8 = 2 and drops straight into bucket 2'
        : t < 4.0
          ? 's21 hashes 21 % 8 = 5 and drops into bucket 5'
          : 'Lookup jumps straight to index 5 in O(1)'
    }
  >
    <TwoKeysBucketScene />
  </Movie3D>
);

export const ChainingMovie = () => (
  <Movie3D
    duration={6}
    camera={[0, 0.5, 8.3]}
    caption={(t) =>
      t < 2.4
        ? 's18 hashes to 2, colliding with s42'
        : 'Bucket 2 chains s42 -> s18 -> s26; lookup walks only that tiny list'
    }
  >
    <ChainingScene />
  </Movie3D>
);

export const LinearProbingMovie = () => (
  <Movie3D
    duration={6}
    camera={[0, 0.5, 8.3]}
    caption={(t) =>
      t < 2.2
        ? 's18 hashes to occupied slot 2 (s42)'
        : t < 4.0
          ? 'Linear probing steps +1 to slot 3 and places s18'
          : 'Lookup checks slot 2, steps +1 to slot 3, and matches s18'
    }
  >
    <LinearProbingScene />
  </Movie3D>
);

export const SessionMapSpeedMovie = () => (
  <Movie3D
    duration={5.2}
    camera={[0, 0.5, 8.3]}
    caption={() => 'Swapping to a hash map cuts session lookup from 45 ms to < 1 microsecond'}
  >
    <SessionMapSpeedScene />
  </Movie3D>
);

export const HashFloodingMovie = () => (
  <Movie3D
    duration={5.8}
    camera={[0, 0.5, 8.3]}
    caption={(t) =>
      t < 2.8
        ? 'Crafted keys pile into bucket 0, degrading lookup to O(n)'
        : 'Mixing a random SipHash seed scatters keys evenly across buckets again'
    }
  >
    <HashFloodingScene />
  </Movie3D>
);

export const HashRecapMovie = () => (
  <Movie3D
    duration={5.2}
    camera={[0, 0.5, 8.3]}
    caption={() => 'Immutable key -> hash % cap -> resolve collisions -> double & rehash at 0.75'}
  >
    <HashRecapScene />
  </Movie3D>
);
