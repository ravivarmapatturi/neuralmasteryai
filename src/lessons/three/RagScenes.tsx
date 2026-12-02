import { Line, RoundedBox, Text } from '@react-three/drei';
import { useMemo, useState } from 'react';
import { Quaternion, Vector3 } from 'three';
import Movie3D, { FONT, ease, lerp, seg, useSceneTime } from './Movie3D';
import { INK, Label, TCOL } from './parts';

type Vec3 = [number, number, number];

const UP = new Vector3(0, 1, 0);

function lerp3(a: Vec3, b: Vec3, v: number): Vec3 {
  return [lerp(a[0], b[0], v), lerp(a[1], b[1], v), lerp(a[2], b[2], v)];
}

function sampleLoop(points: Vec3[], phase: number): Vec3 {
  const n = points.length - 1;
  const scaled = ((phase % 1) + 1) % 1 * n;
  const idx = Math.min(n - 1, Math.floor(scaled));
  return lerp3(points[idx], points[idx + 1], scaled - idx);
}

/** 3D vector arrow starting at `origin` and pointing along `dir`. */
function VectorArrow({
  origin,
  dir,
  length = 0.9,
  color = '#2563eb',
  radius = 0.05,
  scale = 1,
  glow = 0,
}: {
  origin: Vec3;
  dir: Vec3;
  length?: number;
  color?: string;
  radius?: number;
  scale?: number;
  glow?: number;
}) {
  const quat = useMemo(() => {
    const v = new Vector3(dir[0], dir[1], dir[2]);
    if (v.lengthSq() < 1e-6) v.set(1, 0, 0);
    return new Quaternion().setFromUnitVectors(UP, v.normalize());
  }, [dir[0], dir[1], dir[2]]);

  if (scale <= 0.001) return null;
  const head = Math.min(0.26, length * 0.34);
  const shaft = Math.max(0.05, length - head);
  return (
    <group position={origin} quaternion={quat} scale={scale}>
      <mesh>
        <sphereGeometry args={[radius * 1.35, 12, 12]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} />
      </mesh>
      <mesh position={[0, shaft / 2, 0]}>
        <cylinderGeometry args={[radius, radius, shaft, 14]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} roughness={0.35} />
      </mesh>
      <mesh position={[0, shaft + head / 2, 0]}>
        <coneGeometry args={[radius * 2.3, head, 16]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} roughness={0.35} />
      </mesh>
    </group>
  );
}

function Card({
  position,
  w,
  h,
  d = 0.14,
  color,
  border,
  title,
  sub,
  textColor = INK,
  titleSize = 0.21,
  subSize = 0.15,
  opacity = 1,
  scale = 1,
  glow = 0,
}: {
  position: Vec3;
  w: number;
  h: number;
  d?: number;
  color: string;
  border?: string;
  title: string;
  sub?: string;
  textColor?: string;
  titleSize?: number;
  subSize?: number;
  opacity?: number;
  scale?: number;
  glow?: number;
}) {
  if (scale <= 0.001 || opacity <= 0.001) return null;
  return (
    <group position={position} scale={scale}>
      {border && (
        <RoundedBox args={[w + 0.08, h + 0.08, d * 0.72]} radius={0.07} position={[0, 0, -0.02]}>
          <meshStandardMaterial color={border} transparent opacity={opacity} roughness={0.5} />
        </RoundedBox>
      )}
      <RoundedBox args={[w, h, d]} radius={0.07}>
        <meshStandardMaterial
          color={color}
          transparent
          opacity={opacity}
          emissive={color}
          emissiveIntensity={glow}
          roughness={0.45}
        />
      </RoundedBox>
      <Text
        font={FONT}
        position={[0, sub ? h * 0.16 : 0, d / 2 + 0.015]}
        fontSize={titleSize}
        color={textColor}
        anchorX="center"
        anchorY="middle"
        maxWidth={w * 0.88}
        fillOpacity={opacity}
      >
        {title}
      </Text>
      {sub && (
        <Text
          font={FONT}
          position={[0, -h * 0.22, d / 2 + 0.015]}
          fontSize={subSize}
          color={textColor}
          anchorX="center"
          anchorY="middle"
          maxWidth={w * 0.88}
          fillOpacity={opacity * 0.85}
        >
          {sub}
        </Text>
      )}
    </group>
  );
}

/* ---------- 1. The model has never read your documents ---------- */
function NoDocsScene() {
  const t = useSceneTime();
  const fly = ease(seg(t, 0.7, 2.5));
  const glow = Math.sin(seg(t, 2.3, 3.4) * Math.PI) * 0.45;
  const ans = ease(seg(t, 2.8, 3.8));
  const docLit = ease(seg(t, 3.8, 4.8));
  const xMark = ease(seg(t, 4.9, 5.9));

  return (
    <group>
      {/* Left: employee question card */}
      <Card
        position={[-3.45, 0.45, 0]}
        w={2.3}
        h={1.4}
        color="#eff6ff"
        border="#60a5fa"
        title="How many days to return a work laptop?"
        sub="employee asks"
        textColor="#1e3a8a"
        titleSize={0.19}
        subSize={0.14}
      />

      {/* Flying question bubble */}
      {fly > 0 && fly < 1 && (
        <Card
          position={[lerp(-3.1, -0.45, fly), lerp(0.45, 0.55, fly) + Math.sin(fly * Math.PI) * 1.15, 0.38]}
          w={1.45}
          h={0.56}
          color="#60a5fa"
          title="Return laptop?"
          textColor="#ffffff"
          titleSize={0.18}
          scale={1 - fly * 0.25}
        />
      )}

      {/* Center: model box */}
      <group position={[-0.45, 0.55, 0]}>
        <RoundedBox args={[1.95, 1.45, 1.1]} radius={0.12}>
          <meshStandardMaterial color="#e0e7ff" emissive="#6366f1" emissiveIntensity={glow} roughness={0.4} />
        </RoundedBox>
        <Text font={FONT} position={[0, 0.14, 0.57]} fontSize={0.38} color="#3730a3" anchorX="center" anchorY="middle">
          LLM
        </Text>
        <Text font={FONT} position={[0, -0.28, 0.57]} fontSize={0.16} color="#4338ca" anchorX="center" anchorY="middle">
          frozen weights
        </Text>
      </group>

      {/* Wrong guessed answer in red */}
      <Card
        position={[-0.45, -1.15, 0.2]}
        w={2.15}
        h={0.92}
        color="#fee2e2"
        border="#ef4444"
        title="30 days"
        sub="guessed (wrong)"
        textColor="#dc2626"
        titleSize={0.33}
        subSize={0.16}
        scale={ans}
      />

      {/* Right: unread document page */}
      <group position={[3.25, 0.15, 0]}>
        <RoundedBox args={[2.42, 2.75, 0.1]} radius={0.06}>
          <meshStandardMaterial color="#94a3b8" roughness={0.6} />
        </RoundedBox>
        <RoundedBox args={[2.28, 2.6, 0.12]} radius={0.05} position={[0, 0, 0.02]}>
          <meshStandardMaterial color="#ffffff" roughness={0.5} />
        </RoundedBox>
        <Text font={FONT} position={[0, 0.98, 0.1]} fontSize={0.22} color="#1e293b" anchorX="center" anchorY="middle">
          IT policy p.6
        </Text>
        {[0.62, 0.42, -0.78, -0.98].map((ly) => (
          <mesh key={ly} position={[0, ly, 0.09]}>
            <boxGeometry args={[1.75, 0.07, 0.02]} />
            <meshStandardMaterial color="#cbd5e1" />
          </mesh>
        ))}
        <RoundedBox args={[1.98, 0.82, 0.04]} radius={0.05} position={[0, -0.15, 0.09]}>
          <meshStandardMaterial color={docLit > 0.2 ? '#dcfce7' : '#f1f5f9'} emissive="#22c55e" emissiveIntensity={docLit * 0.22} />
        </RoundedBox>
        <Text font={FONT} position={[0, -0.02, 0.13]} fontSize={0.33} color={docLit > 0.2 ? '#15803d' : '#64748b'} anchorX="center" anchorY="middle">
          14 days
        </Text>
        <Text font={FONT} position={[0, -0.34, 0.13]} fontSize={0.14} color={docLit > 0.2 ? '#166534' : '#64748b'} anchorX="center" anchorY="middle">
          return work laptop
        </Text>
      </group>

      {/* Red X between model answer and document */}
      {xMark > 0.05 && (
        <group>
          <Line
            points={[
              [0.65, -0.95, 0.2],
              [2.05, -0.15, 0.2],
            ]}
            color="#ef4444"
            lineWidth={2.5}
            dashed
            dashScale={6}
            transparent
            opacity={xMark * 0.8}
          />
          <group position={[1.35, -0.55, 0.45]} scale={xMark}>
            <RoundedBox args={[0.72, 0.14, 0.14]} radius={0.04} rotation={[0, 0, Math.PI / 4]}>
              <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.25} />
            </RoundedBox>
            <RoundedBox args={[0.72, 0.14, 0.14]} radius={0.04} rotation={[0, 0, -Math.PI / 4]}>
              <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.25} />
            </RoundedBox>
          </group>
        </group>
      )}
    </group>
  );
}

/* ---------- 2. Meaning becomes coordinates ---------- */
interface PhrasePoint {
  text: string;
  pos: Vec3;
  color: string;
  radius: number;
  labelOffset: Vec3;
  anchorX?: 'center' | 'left' | 'right';
}

const PHRASES: PhrasePoint[] = [
  { text: 'return a laptop', pos: [-2.35, 0.85, 0.45], color: '#2563eb', radius: 0.24, labelOffset: [-0.32, 0, 0], anchorX: 'right' },
  { text: 'send back company computer', pos: [-0.85, 1.65, -0.2], color: '#60a5fa', radius: 0.18, labelOffset: [0, 0.32, 0] },
  { text: 'device return deadline', pos: [-2.15, -0.35, -0.35], color: '#34d399', radius: 0.18, labelOffset: [0, -0.32, 0] },
  { text: 'IT hardware offboarding', pos: [-1.2, -1.45, 0.5], color: '#2dd4bf', radius: 0.18, labelOffset: [0, -0.32, 0] },
  { text: 'office wifi password', pos: [1.95, -1.05, 0.45], color: '#f59e0b', radius: 0.18, labelOffset: [0, -0.32, 0] },
  { text: 'reset VPN token', pos: [0.75, -1.85, -0.45], color: '#fbbf24', radius: 0.18, labelOffset: [0, -0.32, 0] },
  { text: 'lunch menu', pos: [2.95, 1.35, 0.25], color: '#f472b6', radius: 0.18, labelOffset: [0, 0.32, 0] },
  { text: 'coffee machine guide', pos: [2.75, 0.15, -0.65], color: '#a78bfa', radius: 0.18, labelOffset: [0, 0.32, 0] },
];

const COSINE_LINKS: { targetIdx: number; score: string; scorePos: Vec3; color: string; start: number; end: number }[] = [
  { targetIdx: 1, score: '0.91', scorePos: [-1.55, 1.34, 0.15], color: '#16a34a', start: 2.6, end: 3.8 },
  { targetIdx: 2, score: '0.84', scorePos: [-2.32, 0.25, 0.05], color: '#059669', start: 4.2, end: 5.4 },
  { targetIdx: 4, score: '0.08', scorePos: [-0.1, -0.02, 0.48], color: '#ef4444', start: 5.8, end: 7.2 },
];

function MeaningSpaceScene() {
  const t = useSceneTime();
  const rotY = lerp(-0.3, 0.38, seg(t, 0, 9));
  const origin = PHRASES[0].pos;

  return (
    <group rotation={[0.1, rotY, 0]}>
      {/* Faint 3D coordinate axes */}
      <Line points={[[-3.6, -2.0, -0.9], [-1.2, -2.0, -0.9]]} color="#cbd5e1" lineWidth={1.5} />
      <Line points={[[-3.6, -2.0, -0.9], [-3.6, 0.4, -0.9]]} color="#cbd5e1" lineWidth={1.5} />
      <Line points={[[-3.6, -2.0, -0.9], [-3.6, -2.0, 1.2]]} color="#cbd5e1" lineWidth={1.5} />

      {PHRASES.map((ph, idx) => {
        const pop = ease(seg(t, idx * 0.18, idx * 0.18 + 0.7));
        if (pop <= 0.01) return null;
        return (
          <group key={ph.text} position={ph.pos} scale={pop}>
            <mesh>
              <sphereGeometry args={[ph.radius, 20, 20]} />
              <meshStandardMaterial color={ph.color} emissive={ph.color} emissiveIntensity={idx === 0 ? 0.3 : 0.12} roughness={0.35} />
            </mesh>
            <Label
              position={ph.labelOffset}
              size={idx === 0 ? 0.22 : 0.19}
              color={idx === 0 ? '#1e3a8a' : INK}
              anchorX={ph.anchorX ?? 'center'}
              maxWidth={1.7}
            >
              {ph.text}
            </Label>
          </group>
        );
      })}

      {COSINE_LINKS.map((link) => {
        const p = ease(seg(t, link.start, link.end));
        if (p <= 0.03) return null;
        const target = PHRASES[link.targetIdx].pos;
        const endPt = lerp3(origin, target, p);
        return (
          <group key={link.score}>
            <Line
              points={[origin, endPt]}
              color={link.color}
              lineWidth={link.score === '0.08' ? 2 : 3.2}
              dashed
              dashScale={6}
              transparent
              opacity={0.9}
            />
            {p > 0.75 && (
              <Label position={link.scorePos} size={0.22} color={link.color}>
                {link.score}
              </Label>
            )}
          </group>
        );
      })}
    </group>
  );
}

/* ---------- 3. Ingestion: chunk, embed, store ---------- */
const CHUNK_SLABS = ['intro & scope', 'equipment rules', 'p.6: 14 days', 'return shipping'];
const SLAB_Y0 = [0.69, 0.23, -0.23, -0.69];
const SLAB_Y1 = [0.96, 0.32, -0.32, -0.96];
const INDEX_SLOTS_Y = [0.92, 0.31, -0.31, -0.92];
const VEC_DIRS: Vec3[] = [
  [0.7, 0.55, 0.2],
  [0.85, 0.25, -0.2],
  [0.65, 0.7, 0.15],
  [0.9, -0.2, 0.25],
];

function IngestScene() {
  const t = useSceneTime();
  const slide = ease(seg(t, 0.3, 1.3));
  const cut = seg(t, 1.4, 2.7);
  const split = ease(seg(t, 2.75, 3.7));
  const morph = ease(seg(t, 3.85, 5.0));

  return (
    <group>
      {/* Left: document stack */}
      <group position={[-3.65, 0.05, 0]}>
        {[0, 1, 2, 3].map((k) => (
          <group key={k} position={[-k * 0.08, k * 0.06, -k * 0.12]}>
            <RoundedBox args={[1.38, 1.88, 0.07]} radius={0.04}>
              <meshStandardMaterial color="#94a3b8" />
            </RoundedBox>
            <RoundedBox args={[1.28, 1.78, 0.08]} radius={0.03} position={[0, 0, 0.015]}>
              <meshStandardMaterial color="#ffffff" />
            </RoundedBox>
          </group>
        ))}
        <Label position={[0, -1.45, 0]} size={0.22}>IT policy & docs</Label>
      </group>

      {/* Middle-left: page cut into 4 chunk slabs */}
      {CHUNK_SLABS.map((title, k) => {
        const fly = ease(seg(t, 5.1 + k * 0.42, 6.7 + k * 0.42));
        const cx = lerp(-3.65, -1.3, slide);
        const cy = lerp(SLAB_Y0[k], SLAB_Y1[k], split);
        const targetPos: Vec3 = [3.18, INDEX_SLOTS_Y[k] - 0.12, 0.32];
        const vecPos = lerp3([cx, cy, 0.25], targetPos, fly);
        const slabScale = 1 - morph;
        const vecScale = morph * lerp(1, 0.56, fly);

        return (
          <group key={title}>
            {/* Keep a subtle ghost chip in the split zone after chunks fly */}
            {morph > 0.3 && (
              <RoundedBox args={[1.28, 0.42, 0.06]} radius={0.04} position={[-1.3, SLAB_Y1[k], -0.1]}>
                <meshStandardMaterial color={TCOL[k]} transparent opacity={0.24} />
              </RoundedBox>
            )}

            {slabScale > 0.02 && (
              <Card
                position={[cx, cy, 0.1]}
                w={1.34}
                h={0.44}
                d={0.1}
                color={split > 0.1 ? TCOL[k] : '#ffffff'}
                border={split > 0.1 ? undefined : '#94a3b8'}
                title={split > 0.25 ? title : k === 0 ? 'IT policy p.6' : '--- --- ---'}
                textColor={INK}
                titleSize={0.14}
                scale={slabScale}
              />
            )}

            {vecScale > 0.02 && (
              <VectorArrow
                origin={vecPos}
                dir={VEC_DIRS[k]}
                length={0.78}
                color={TCOL[k]}
                radius={0.045}
                scale={vecScale}
                glow={fly > 0.9 ? 0.35 : 0.15}
              />
            )}
          </group>
        );
      })}

      {/* 3 red knife blades slicing horizontally */}
      {cut > 0 && split < 0.3 && [0.46, 0, -0.46].map((ky, idx) => {
        const blade = ease(seg(cut, idx * 0.2, idx * 0.2 + 0.5));
        const z = lerp(1.1, 0, blade);
        return (
          <mesh key={ky} position={[-1.3, ky, z]}>
            <boxGeometry args={[1.65, 0.035, 0.7]} />
            <meshStandardMaterial color="#ef4444" transparent opacity={0.85 * (1 - split * 3)} />
          </mesh>
        );
      })}

      {split > 0.5 && <Label position={[-1.3, -1.55, 0]} size={0.21} color="#475569">4 chunks</Label>}

      {/* Middle stage label aligned cleanly on the bottom axis */}
      {morph > 0.4 && (
        <Label position={[0.62, -1.55, 0]} size={0.21} color="#4338ca">embed</Label>
      )}

      {/* Right: vector index grid of shelves */}
      <group position={[2.8, 0.0, 0]}>
        <RoundedBox args={[2.35, 2.75, 0.5]} radius={0.08} position={[0, 0, -0.1]}>
          <meshStandardMaterial color="#1e293b" roughness={0.55} />
        </RoundedBox>
        {[0, 1].map((col) =>
          INDEX_SLOTS_Y.map((sy, row) => {
            const slotX = col === 0 ? -0.55 : 0.55;
            return (
              <group key={`${col}-${row}`} position={[slotX, sy, 0.16]}>
                <RoundedBox args={[0.96, 0.48, 0.08]} radius={0.04}>
                  <meshStandardMaterial color="#334155" />
                </RoundedBox>
                {col === 0 && (
                  <VectorArrow
                    origin={[-0.2, -0.12, 0.12]}
                    dir={VEC_DIRS[(row + 1) % 4]}
                    length={0.44}
                    color="#94a3b8"
                    radius={0.03}
                  />
                )}
              </group>
            );
          }),
        )}
        <Label position={[0, -1.7, 0]} size={0.24} color="#1e293b">vector index</Label>
      </group>
    </group>
  );
}

/* ---------- 4. Query time: find the nearest chunks ---------- */
const TOP_CHUNKS: { pos: Vec3; label: string }[] = [
  { pos: [1.35, 1.35, 0.3], label: '0.93 · IT policy p.6 (14d)' },
  { pos: [1.55, 0.15, 0.4], label: '0.88 · Laptop return guide' },
  { pos: [1.25, -1.05, 0.0], label: '0.81 · Offboarding checklist' },
];

const FAR_CHUNKS: Vec3[] = [
  [3.1, 1.55, -0.4],
  [3.9, 0.9, 0.2],
  [3.4, -0.4, -0.6],
  [4.1, -1.15, 0.3],
  [2.7, -1.65, -0.3],
  [3.8, -1.75, -0.2],
  [2.6, 1.7, 0.1],
  [4.2, 0.2, -0.5],
];

function QuerySearchScene() {
  const t = useSceneTime();
  const morph = ease(seg(t, 1.1, 2.2));
  const shoot = ease(seg(t, 2.3, 4.0));
  const pulse = seg(t, 4.0, 5.5);
  const lit = ease(seg(t, 4.4, 6.2));

  const queryEnd: Vec3 = [0.0, 0.15, 0.25];
  const arrowPos: Vec3 = [
    lerp(-3.1, queryEnd[0], shoot),
    lerp(0.25, queryEnd[1], shoot) + Math.sin(shoot * Math.PI) * 0.45,
    0.25,
  ];

  return (
    <group>
      {/* Left: question card stays gently visible for context */}
      <Card
        position={[-3.35, 0.25, 0]}
        w={2.15}
        h={1.25}
        color="#eff6ff"
        border="#60a5fa"
        title="How many days to return a work laptop?"
        textColor="#1e3a8a"
        titleSize={0.18}
        opacity={1 - shoot * 0.3}
      />

      {/* Query vector arrow shooting into cloud */}
      {morph > 0.02 && (
        <group>
          <VectorArrow
            origin={arrowPos}
            dir={[1, 0.15, 0]}
            length={0.85}
            color="#2563eb"
            radius={0.055}
            scale={morph}
            glow={0.35}
          />
          {shoot > 0.65 && (
            <Label position={[0.0, 0.78, 0.25]} size={0.21} color="#1d4ed8">
              query vector
            </Label>
          )}
        </group>
      )}

      {/* Expanding search wave */}
      {pulse > 0 && pulse < 1 && (
        <mesh position={queryEnd} scale={lerp(0.2, 2.2, pulse)}>
          <torusGeometry args={[0.85, 0.025, 12, 48]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={(1 - pulse) * 0.75} />
        </mesh>
      )}

      {/* Distant chunks dim down */}
      {FAR_CHUNKS.map((pos, i) => (
        <mesh key={i} position={pos}>
          <sphereGeometry args={[0.14, 16, 16]} />
          <meshStandardMaterial color={lit > 0.2 ? '#cbd5e1' : '#94a3b8'} transparent opacity={lerp(0.85, 0.22, lit)} />
        </mesh>
      ))}

      {/* Top 3 nearest chunks light up with scores */}
      {TOP_CHUNKS.map((ch) => (
        <group key={ch.label}>
          {lit > 0.04 && (
            <Line
              points={[queryEnd, ch.pos]}
              color="#16a34a"
              lineWidth={3}
              transparent
              opacity={lit * 0.85}
            />
          )}
          <mesh position={ch.pos} scale={lerp(1, 1.32, lit)}>
            <sphereGeometry args={[0.18, 20, 20]} />
            <meshStandardMaterial
              color={lit > 0.2 ? '#22c55e' : '#60a5fa'}
              emissive="#22c55e"
              emissiveIntensity={lit * 0.45}
            />
          </mesh>
          {lit > 0.35 && (
            <Label position={[ch.pos[0] + 0.32, ch.pos[1], ch.pos[2]]} size={0.19} color="#15803d" anchorX="left">
              {ch.label}
            </Label>
          )}
        </group>
      ))}

      {lit > 0.45 && (
        <Label position={[2.45, -1.85, 0]} size={0.22} color="#15803d">
          top-k = 3 matches
        </Label>
      )}
    </group>
  );
}

/* ---------- 5. Add the chunks to the prompt, then answer ---------- */
const PROMPT_ITEMS = [
  { label: '1. IT policy p.6: "14 days"', y: 1.15, color: '#86efac' },
  { label: '2. Laptop return guide', y: 0.42, color: '#bbf7d0' },
  { label: '3. Offboarding checklist', y: -0.31, color: '#a7f3d0' },
  { label: 'Q: Return a work laptop?', y: -1.06, color: '#bfdbfe' },
];

function GroundedAnswerScene() {
  const t = useSceneTime();
  const pack = ease(seg(t, 0.7, 2.7));
  const enter = ease(seg(t, 3.0, 5.2));
  const ans = ease(seg(t, 5.3, 7.1));

  const promptX = lerp(-2.0, -1.4, enter);
  const promptScale = 1;

  return (
    <group>
      {/* Faint left label once chunks have moved into the prompt box */}
      {pack > 0.75 && (
        <Label position={[-2.0, 1.95, 0]} size={0.2} color="#64748b">
          3 chunks + question
        </Label>
      )}

      {/* Tall prompt container holding the 4 packed items */}
      <group position={[promptX, 0.05, 0.1]} scale={promptScale}>
        <RoundedBox args={[2.35, 3.15, 0.08]} radius={0.06} position={[0, 0, -0.12]}>
          <meshStandardMaterial color="#e0e7ff" roughness={0.4} />
        </RoundedBox>
        {PROMPT_ITEMS.map((item) => {
          const itemX = lerp(-2.2, 0, pack);
          return (
            <Card
              key={item.label}
              position={[itemX, item.y, 0.12]}
              w={2.05}
              h={0.56}
              d={0.12}
              color={item.color}
              title={item.label}
              textColor={INK}
              titleSize={0.15}
            />
          );
        })}
        <Label position={[0, -1.86, 0.1]} size={0.24} color="#3730a3">
          prompt
        </Label>
      </group>

      {enter > 0.05 && (
        <mesh position={[-0.05, 0.05, 0]} rotation={[0, 0, -Math.PI / 2]} scale={[1, enter, 1]}>
          <coneGeometry args={[0.22, 0.6, 16]} />
          <meshStandardMaterial color="#6366f1" />
        </mesh>
      )}
      {/* LLM box */}
      <group position={[1.1, 0.05, 0]}>
        <RoundedBox args={[1.6, 1.6, 1.2]} radius={0.14}>
          <meshStandardMaterial
            color="#c7d2fe"
            emissive="#6366f1"
            emissiveIntensity={Math.sin(enter * Math.PI) * 0.45}
            roughness={0.25}
          />
        </RoundedBox>
        <Label position={[0, 0, 0.75]} size={0.34} color="#3730a3">
          LLM
        </Label>
      </group>

      {/* Grounded green answer comes out on the right */}
      {ans > 0.02 && (
        <Card
          position={[lerp(1.6, 3.35, ans), 0.05, 0.2]}
          w={1.9}
          h={1.35}
          color="#dcfce7"
          border="#16a34a"
          title="14 days"
          sub="(IT policy p.6)"
          textColor="#15803d"
          titleSize={0.36}
          subSize={0.21}
          scale={ans}
          glow={0.18}
        />
      )}
    </group>
  );
}

/* ---------- 6. Hybrid search and reranking ---------- */
interface HybridCard {
  id: string;
  label: string;
  lane: 0 | 1;
  laneRank: number;
  mergedRank: number;
  rerankRank: number;
  isDup?: boolean;
}

const HYBRID_CARDS: HybridCard[] = [
  // Lane 0: keyword search (BM25)
  { id: 'w', label: 'laptop warranty', lane: 0, laneRank: 0, mergedRank: 3, rerankRank: 4 },
  { id: 'rl', label: 'return label', lane: 0, laneRank: 1, mergedRank: 4, rerankRank: 3 },
  { id: 'p6', label: 'IT policy p.6', lane: 0, laneRank: 2, mergedRank: 1, rerankRank: 0 },
  { id: 'at', label: 'asset tag form', lane: 0, laneRank: 3, mergedRank: 5, rerankRank: 5 },
  { id: 'ds', label: 'dock setup', lane: 0, laneRank: 4, mergedRank: 6, rerankRank: 6 },
  // Lane 1: vector search (3 overlap with BM25)
  { id: 'rg', label: 'return guide', lane: 1, laneRank: 0, mergedRank: 0, rerankRank: 1 },
  { id: 'p6-d', label: 'IT policy p.6', lane: 1, laneRank: 1, mergedRank: 1, rerankRank: 0, isDup: true },
  { id: 'ob', label: 'offboarding', lane: 1, laneRank: 2, mergedRank: 2, rerankRank: 2 },
  { id: 'w-d', label: 'laptop warranty', lane: 1, laneRank: 3, mergedRank: 3, rerankRank: 4, isDup: true },
  { id: 'rl-d', label: 'return label', lane: 1, laneRank: 4, mergedRank: 4, rerankRank: 3, isDup: true },
];

const laneY = (r: number) => 1.15 - r * 0.56;
const mergedY = (r: number) => 1.32 - r * 0.46;
const rerankY = (r: number) => (r < 3 ? 1.22 - r * 0.56 : -0.48 - (r - 3) * 0.44);

function HybridRerankScene() {
  const t = useSceneTime();
  const merge = ease(seg(t, 2.3, 4.3));
  const rerank = ease(seg(t, 4.7, 7.1));
  const top3 = ease(seg(t, 7.2, 8.7));

  return (
    <group>
      {/* Column headers */}
      <Label position={[-3.7, 1.88, 0]} size={0.18} color="#92400e">keyword (BM25)</Label>
      <Label position={[-1.8, 1.88, 0]} size={0.18} color="#1d4ed8">vector search</Label>
      <Label position={[0.25, 1.88, 0]} size={0.18} color="#334155">merged</Label>
      <Label position={[1.85, 1.88, 0]} size={0.18} color="#7e22ce">reranker</Label>
      <Label position={[3.65, 1.88, 0]} size={0.18} color="#15803d">top 3</Label>

      {/* Reranker gate */}
      <RoundedBox args={[0.24, 3.2, 0.85]} radius={0.06} position={[1.85, -0.1, 0]}>
        <meshStandardMaterial
          color="#e9d5ff"
          emissive="#a855f7"
          emissiveIntensity={Math.sin(rerank * Math.PI) * 0.45 + 0.12}
          transparent
          opacity={0.65}
        />
      </RoundedBox>

      {/* Faint lane slots so original stacks stay readable */}
      {merge > 0.1 &&
        [0, 1].map((lane) =>
          [0, 1, 2, 3, 4].map((r) => (
            <RoundedBox
              key={`${lane}-${r}`}
              args={[1.46, 0.38, 0.06]}
              radius={0.04}
              position={[lane === 0 ? -3.7 : -1.8, laneY(r), -0.1]}
            >
              <meshStandardMaterial color={lane === 0 ? '#fef3c7' : '#dbeafe'} transparent opacity={0.55} />
              <Text font={FONT} position={[0, 0, 0.05]} fontSize={0.14} color="#64748b" anchorX="center" anchorY="middle" maxWidth={1.3}>
                {HYBRID_CARDS.find((c) => c.lane === lane && c.laneRank === r)?.label ?? ''}
              </Text>
            </RoundedBox>
          )),
        )}

      {/* Animated cards */}
      {HYBRID_CARDS.map((c) => {
        const appear = ease(seg(t, 0.15 + c.laneRank * 0.25, 0.75 + c.laneRank * 0.25));
        if (appear <= 0.02) return null;

        const sx = c.lane === 0 ? -3.7 : -1.8;
        const sy = laneY(c.laneRank);
        const mx = 0.25;
        const my = mergedY(c.mergedRank);
        const rx = 3.65;
        const ry = rerankY(c.rerankRank);

        const x = rerank > 0 ? lerp(mx, rx, rerank) : lerp(sx, mx, merge);
        const y = rerank > 0 ? lerp(my, ry, rerank) : lerp(sy, my, merge);
        const z = rerank > 0 ? Math.sin(rerank * Math.PI) * 0.35 : 0;

        // Deduplicate overlapping lane-2 cards cleanly once merged
        const dupFade = c.isDup ? 1 - seg(merge, 0.65, 1) : 1;
        const isWinner = c.rerankRank < 3;
        const tailDim = isWinner ? 1 : 1 - top3 * 0.78;
        const opacity = dupFade * tailDim;

        const baseColor = c.lane === 0 ? '#fef3c7' : '#dbeafe';
        const color = isWinner && top3 > 0.3 ? '#86efac' : merge > 0.7 ? '#f1f5f9' : baseColor;

        return (
          <Card
            key={`${c.lane}-${c.id}`}
            position={[x, y, z]}
            w={1.48}
            h={0.38}
            d={0.14}
            color={color}
            border={isWinner && top3 > 0.3 ? '#16a34a' : undefined}
            title={c.label}
            textColor={isWinner && top3 > 0.3 ? '#14532d' : INK}
            titleSize={0.15}
            opacity={opacity}
            scale={appear * (isWinner ? lerp(1, 1.07, top3) : 1)}
            glow={isWinner && top3 > 0.3 ? 0.22 : 0}
          />
        );
      })}
    </group>
  );
}

/* ---------- 7. The knobs that decide quality (INTERACTIVE) ---------- */
const DOC_TOKENS = 2000;

function KnobsScene({ chunkSize, topK }: { chunkSize: number; topK: number }) {
  const t = useSceneTime();
  const blockCount = Math.max(2, Math.round(DOC_TOKENS / chunkSize));
  const activeK = Math.min(topK, blockCount);

  const ranked = useMemo(() => {
    const scores = Array.from({ length: blockCount }, (_, b) => {
      const center = (b + 0.5) / blockCount;
      const primary = Math.exp(-Math.pow((center - 0.34) / 0.14, 2));
      const secondary = 0.55 * Math.exp(-Math.pow((center - 0.68) / 0.12, 2));
      return { b, score: primary + secondary };
    });
    scores.sort((a, b) => b.score - a.score);
    const rankMap = new Map<number, number>();
    scores.forEach((item, rank) => rankMap.set(item.b, rank));
    return { rankMap, bestIdx: scores[0].b };
  }, [blockCount]);

  const totalW = 8.4;
  const gap = blockCount > 12 ? 0.06 : 0.12;
  const bw = (totalW - (blockCount - 1) * gap) / blockCount;
  const promptTokens = activeK * chunkSize;
  const budgetFrac = Math.min(1, promptTokens / 3500);
  const budgetColor = promptTokens <= 1200 ? '#22c55e' : promptTokens <= 2400 ? '#f59e0b' : '#ef4444';

  const bestX = -totalW / 2 + bw / 2 + ranked.bestIdx * (bw + gap);

  return (
    <group>
      <Label position={[0, 1.85, 0]} size={0.22} color="#1e293b">
        {`2,000-token IT policy -> ${blockCount} chunks (${chunkSize} tokens each)`}
      </Label>

      {Array.from({ length: blockCount }, (_, b) => {
        const rank = ranked.rankMap.get(b) ?? blockCount;
        const isHit = rank < activeK;
        const isBest = rank === 0;
        const x = -totalW / 2 + bw / 2 + b * (bw + gap);
        const pulse = isHit ? 0.15 + 0.12 * Math.sin(t * 2.4 - b * 0.45) : 0;

        return (
          <RoundedBox
            key={b}
            args={[bw, isHit ? 1.55 : 1.25, isHit ? 0.65 : 0.42]}
            radius={Math.min(0.06, bw * 0.2)}
            position={[x, 0.25, isHit ? 0.15 : 0]}
          >
            <meshStandardMaterial
              color={isBest ? '#22c55e' : isHit ? '#6ee7b7' : '#e2e8f0'}
              emissive={isHit ? '#22c55e' : '#000000'}
              emissiveIntensity={pulse}
              roughness={0.4}
            />
          </RoundedBox>
        );
      })}

      <Label position={[bestX, 1.28, 0.2]} size={0.21} color="#15803d">
        14 days
      </Label>

      {/* Prompt size meter */}
      <group position={[0, -1.2, 0]}>
        <RoundedBox args={[8.0, 0.28, 0.18]} radius={0.05}>
          <meshStandardMaterial color="#e2e8f0" />
        </RoundedBox>
        <RoundedBox
          args={[Math.max(0.24, 8.0 * budgetFrac), 0.3, 0.22]}
          radius={0.05}
          position={[-4.0 + Math.max(0.24, 8.0 * budgetFrac) / 2, 0, 0.02]}
        >
          <meshStandardMaterial color={budgetColor} />
        </RoundedBox>
        <Label position={[0, -0.5, 0]} size={0.21} color="#334155">
          {`sent to prompt: ${activeK} chunks (~${promptTokens} tokens)`}
        </Label>
      </group>
    </group>
  );
}

export function KnobsMovie() {
  const [chunkSize, setChunkSize] = useState(250);
  const [topK, setTopK] = useState(3);
  const blockCount = Math.max(2, Math.round(DOC_TOKENS / chunkSize));
  const activeK = Math.min(topK, blockCount);

  return (
    <Movie3D
      duration={6}
      camera={[0, 1.3, 9.5]}
      caption={() => `Chunk size ${chunkSize} tokens (${blockCount} blocks) · top-k = ${topK} (${activeK * chunkSize} tokens sent)`}
      controls={
        <>
          <label className="m3d-range">
            Chunk size <b>{chunkSize} tokens</b>
            <input
              type="range"
              min={100}
              max={1000}
              step={50}
              value={chunkSize}
              onChange={(e) => setChunkSize(Number(e.target.value))}
            />
          </label>
          <label className="m3d-range">
            Top-k <b>{topK}</b>
            <input
              type="range"
              min={1}
              max={10}
              step={1}
              value={topK}
              onChange={(e) => setTopK(Number(e.target.value))}
            />
          </label>
          <p className="m3d-controls__note">
            Small chunks = precise but lose context; big chunks = more context but more noise; more k = more recall but a longer prompt.
          </p>
        </>
      }
    >
      <KnobsScene chunkSize={chunkSize} topK={topK} />
    </Movie3D>
  );
}

/* ---------- 8. Two pipelines, one answer (continuous loop) ---------- */
const INGEST_PATH: Vec3[] = [
  [-3.75, 1.15, 0],
  [-3.75, -0.45, 0],
  [-2.0, -1.3, 0],
  [0, 0, 0],
  [-2.0, 1.25, 0],
  [-3.75, 1.15, 0],
];

const ASK_PATH: Vec3[] = [
  [3.75, 1.15, 0],
  [1.95, 1.25, 0],
  [1.65, 0.15, 0],
  [0, 0, 0],
  [1.95, -1.25, 0],
  [3.8, -0.55, 0],
  [3.75, 1.15, 0],
];

function TwoPipelinesScene() {
  const t = useSceneTime();
  const base = t / 8;

  const indexPulse = 0.12 + 0.18 * Math.abs(Math.sin(t * 2.2));

  return (
    <group>
      {/* Headers */}
      <Label position={[-2.6, 2.02, 0]} size={0.24} color="#0369a1">offline: ingest</Label>
      <Label position={[2.65, 2.02, 0]} size={0.24} color="#15803d">online: ask</Label>

      {/* Center shared vector index */}
      <group position={[0, 0, 0]}>
        <RoundedBox args={[1.5, 1.5, 0.5]} radius={0.12}>
          <meshStandardMaterial color="#312e81" emissive="#4f46e5" emissiveIntensity={indexPulse} roughness={0.45} />
        </RoundedBox>
        {[-0.38, 0, 0.38].map((gx) =>
          [-0.38, 0, 0.38].map((gy) => (
            <mesh key={`${gx}-${gy}`} position={[gx, gy, 0.27]}>
              <sphereGeometry args={[0.075, 12, 12]} />
              <meshStandardMaterial color="#34d399" emissive="#34d399" emissiveIntensity={0.7} />
            </mesh>
          )),
        )}
        <Label position={[0, -1.12, 0]} size={0.23} color="#312e81">vector index</Label>
      </group>

      {/* Left loop: offline ingest */}
      <Line points={INGEST_PATH.slice(0, 4)} color="#0ea5e9" lineWidth={3} />
      <Line points={INGEST_PATH.slice(3)} color="#93c5fd" lineWidth={2} dashed dashScale={6} />
      <Card position={[-3.75, 1.15, 0]} w={1.3} h={0.6} color="#f1f5f9" border="#94a3b8" title="pages" titleSize={0.2} />
      <Card position={[-3.75, -0.45, 0]} w={1.3} h={0.6} color="#bfdbfe" border="#38bdf8" title="chunks" titleSize={0.2} />
      <Card position={[-2.0, -1.3, 0]} w={1.3} h={0.6} color="#99f6e4" border="#14b8a6" title="vectors" titleSize={0.2} />

      {[0, 0.5].map((off) => {
        const p = sampleLoop(INGEST_PATH, base + off);
        return (
          <mesh key={`in-${off}`} position={[p[0], p[1], 0.34]}>
            <sphereGeometry args={[0.14, 16, 16]} />
            <meshStandardMaterial color="#0284c7" emissive="#38bdf8" emissiveIntensity={0.6} />
          </mesh>
        );
      })}

      {/* Right loop: online ask */}
      <Line points={ASK_PATH.slice(0, 6)} color="#16a34a" lineWidth={3} />
      <Line points={ASK_PATH.slice(5)} color="#86efac" lineWidth={2} dashed dashScale={6} />
      <Card position={[3.75, 1.15, 0]} w={1.35} h={0.6} color="#dbeafe" border="#3b82f6" title="question" titleSize={0.19} />
      <Card position={[1.95, 1.25, 0]} w={1.2} h={0.58} color="#c7d2fe" border="#6366f1" title="vector" titleSize={0.19} />
      <Card position={[1.65, 0.15, 0]} w={1.2} h={0.56} color="#fde68a" border="#f59e0b" title="search" titleSize={0.19} />
      <Card position={[1.95, -1.25, 0]} w={1.25} h={0.58} color="#fed7aa" border="#f97316" title="prompt" titleSize={0.19} />
      <Card position={[3.8, -0.55, 0]} w={1.45} h={0.66} color="#bbf7d0" border="#16a34a" title="14 days" sub="answer" textColor="#15803d" titleSize={0.21} subSize={0.13} />

      {[0.2, 0.7].map((off) => {
        const p = sampleLoop(ASK_PATH, base + off);
        return (
          <mesh key={`ask-${off}`} position={[p[0], p[1], 0.34]}>
            <sphereGeometry args={[0.14, 16, 16]} />
            <meshStandardMaterial color="#16a34a" emissive="#22c55e" emissiveIntensity={0.65} />
          </mesh>
        );
      })}
    </group>
  );
}

/* ---------- exported movies ---------- */
export const NoDocsMovie = () => (
  <Movie3D
    duration={7}
    camera={[0, 1.2, 9.5]}
    caption={(t) =>
      t < 2.6
        ? 'Your question goes straight to the model'
        : t < 4.7
          ? 'Without your files, the model guesses "30 days"'
          : 'The true answer "14 days" sits unread in IT policy p.6'
    }
  >
    <NoDocsScene />
  </Movie3D>
);

export const MeaningSpaceMovie = () => (
  <Movie3D
    duration={9}
    camera={[0, 1.35, 9.6]}
    caption={(t) =>
      t < 2.6
        ? 'Embeddings place similar meanings close together in 3D space'
        : t < 5.6
          ? 'Cosine similarity gives 0.91 and 0.84 for laptop return phrases'
          : 'Unrelated phrases like "office wifi password" score near zero (0.08)'
    }
  >
    <MeaningSpaceScene />
  </Movie3D>
);

export const IngestMovie = () => (
  <Movie3D
    duration={8.5}
    camera={[0, 1.3, 9.6]}
    caption={(t) =>
      t < 1.4
        ? 'Start with your stack of internal documents'
        : t < 3.8
          ? 'A splitter cuts each page into small chunks'
          : t < 5.1
            ? 'Each chunk becomes a vector arrow'
            : 'Every vector is stored in the vector index'
    }
  >
    <IngestScene />
  </Movie3D>
);

export const QuerySearchMovie = () => (
  <Movie3D
    duration={7.5}
    camera={[0, 1.3, 9.6]}
    caption={(t) =>
      t < 2.3
        ? 'Your question becomes a vector in the same space'
        : t < 4.4
          ? 'The query vector shoots into the cloud of stored chunks'
          : 'The top-3 nearest chunks light up with scores; the rest dim'
    }
  >
    <QuerySearchScene />
  </Movie3D>
);

export const GroundedAnswerMovie = () => (
  <Movie3D
    duration={8}
    camera={[0, 1.3, 9.6]}
    caption={(t) =>
      t < 2.8
        ? 'The 3 found chunks and your question slide into one tall prompt'
        : t < 5.3
          ? 'The model reads those passages inside its input window'
          : 'The grounded answer "14 days (IT policy p.6)" comes out in green'
    }
  >
    <GroundedAnswerScene />
  </Movie3D>
);

export const HybridRerankMovie = () => (
  <Movie3D
    duration={9.5}
    camera={[0, 1.25, 9.8]}
    caption={(t) =>
      t < 2.3
        ? 'Keyword search (BM25) and vector search each rank 5 cards'
        : t < 4.7
          ? 'Both stacks merge into one combined candidate list'
          : 'The reranker reorders them so the top 3 continue'
    }
  >
    <HybridRerankScene />
  </Movie3D>
);

export const TwoPipelinesMovie = () => (
  <Movie3D
    duration={8}
    loop
    camera={[0, 1.2, 9.8]}
    caption={(t) =>
      t < 4
        ? 'Left loop (offline): pages become chunks, vectors and index entries'
        : 'Right loop (online): questions search the index to ground the answer'
    }
  >
    <TwoPipelinesScene />
  </Movie3D>
);
