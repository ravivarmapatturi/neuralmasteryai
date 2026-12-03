import { Line, RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from './Movie3D';
import { ArrowHead, Card, CheckMark, CrossMark, Label, MeterBar, Packet, lerp3, type Vec3 } from './parts';

function DbDrum({
  position,
  label,
  sub,
  color = '#bae6fd',
  glow = 0,
  opacity = 1,
}: {
  position: Vec3;
  label: string;
  sub?: string;
  color?: string;
  glow?: number;
  opacity?: number;
}) {
  return (
    <group position={position}>
      <mesh>
        <cylinderGeometry args={[0.72, 0.72, 1.05, 22]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} transparent opacity={opacity} roughness={0.45} />
      </mesh>
      <Label position={[0, -0.78, 0.1]} size={0.19} color="#1e293b">
        {label}
      </Label>
      {sub && (
        <Label position={[0, -1.08, 0.1]} size={0.18} color="#475569">
          {sub}
        </Label>
      )}
    </group>
  );
}

/* ---------- 1. The same 200 products, read a million times ---------- */
const POWER_BARS = [
  { label: 'Top 200', value: 10, color: '#ef4444' },
  { label: 'Long Tail', value: 1, color: '#60a5fa' },
  { label: '1 DB Cap', value: 2, color: '#f59e0b' },
];

function HotKeysPowerLawScene() {
  const t = useSceneTime();
  const grow = ease(seg(t, 0.5, 3.2));
  const melt = seg(t, 2.8, 5.2);

  return (
    <group>
      {/* Left: traffic sources */}
      <Card
        position={[-3.25, 0.95, 0]}
        w={2.05}
        h={0.95}
        color="#fee2e2"
        border="#ef4444"
        title="Top 200 SKUs"
        sub="10,000 req/s"
        textColor="#991b1b"
        titleSize={0.21}
        subSize={0.18}
      />
      <Card
        position={[-3.25, -0.75, 0]}
        w={2.05}
        h={0.95}
        color="#dbeafe"
        border="#3b82f6"
        title="49,800 Tail"
        sub="1,000 req/s"
        textColor="#1e3a8a"
        titleSize={0.21}
        subSize={0.18}
      />

      {/* Animated request flood hitting single Postgres DB */}
      {[0, 1, 2, 3, 4].map((k) => {
        const p = (t * 0.95 + k * 0.2) % 1;
        return (
          <Packet
            key={k}
            position={[lerp(-2.15, -0.82, p), lerp(0.95, 0.2 + (k - 2) * 0.12, p), 0.25]}
            color="#ef4444"
            radius={0.11}
            glow={0.5}
          />
        );
      })}
      <Packet
        position={[lerp(-2.15, -0.82, (t * 0.45) % 1), lerp(-0.75, -0.1, (t * 0.45) % 1), 0.25]}
        color="#3b82f6"
        radius={0.11}
      />

      <DbDrum
        position={[0.0, 0.2, 0]}
        label="Postgres DB"
        sub={melt > 0.3 ? 'Overloaded (>2k QPS)' : 'Limit: 2,000 QPS'}
        color={melt > 0.3 ? '#fca5a5' : '#cbd5e1'}
        glow={melt * 0.45}
      />

      {/* Right: Demand vs DB ceiling bars */}
      <Label position={[2.85, 1.85, 0]} size={0.19} color="#334155">
        Demand vs 1 DB limit (k req/s)
      </Label>
      <mesh position={[2.85, -1.25, 0]}>
        <boxGeometry args={[3.1, 0.08, 0.8]} />
        <meshStandardMaterial color="#cbd5e1" />
      </mesh>
      {POWER_BARS.map((b, k) => {
        const x = 1.9 + k * 0.95;
        const h = Math.max(0.06, (b.value / 10) * 2.55 * grow);
        return (
          <group key={b.label} position={[x, -1.21, 0]}>
            <mesh position={[0, h / 2, 0]}>
              <boxGeometry args={[0.56, h, 0.56]} />
              <meshStandardMaterial color={b.color} />
            </mesh>
            <Label position={[0, -0.34, 0.3]} size={0.18} color="#475569">
              {b.label}
            </Label>
            {grow > 0.5 && (
              <Label position={[0, h + 0.24, 0.2]} size={0.18} color="#1e293b">
                {`${b.value}k`}
              </Label>
            )}
          </group>
        );
      })}
    </group>
  );
}

/* ---------- 2. Keep a copy close, and skip the slow trip ---------- */
function RamVsDiskScene() {
  const t = useSceneTime();
  const slowP = (t / 4.5) % 1;
  const fastP = (t / 0.9) % 1;

  return (
    <group>
      {/* Left lane: Uncached DB */}
      <group position={[-2.25, 0, 0]}>
        <RoundedBox args={[4.1, 3.85, 0.08]} radius={0.12} position={[0, 0, -0.18]}>
          <meshStandardMaterial color="#fffbeb" />
        </RoundedBox>
        <Label position={[0, 1.62, 0.1]} size={0.21} color="#92400e">
          Uncached Database
        </Label>
        <Card position={[0, 0.92, 0]} w={3.2} h={0.5} color="#ffffff" title="1. Parse SQL & query plan" titleSize={0.18} />
        <Card position={[0, 0.22, 0]} w={3.2} h={0.5} color="#ffffff" title="2. Traverse B-tree index" titleSize={0.18} />
        <Card position={[0, -0.48, 0]} w={3.2} h={0.5} color="#fde68a" title="3. Read SSD disk pages" titleSize={0.18} />
        <Packet position={[-1.4, lerp(1.05, -0.6, slowP), 0.25]} color="#d97706" radius={0.13} glow={0.5} />
        <Label position={[0, -1.12, 0.1]} size={0.2} color="#b45309">
          ~18 ms per read · ~2,000 QPS
        </Label>
        <MeterBar position={[0, -1.55, 0]} w={3.1} h={0.22} fill={0.92} color="#f59e0b" />
      </group>

      {/* Right lane: RAM Cache (Redis) */}
      <group position={[2.25, 0, 0]}>
        <RoundedBox args={[4.1, 3.85, 0.08]} radius={0.12} position={[0, 0, -0.18]}>
          <meshStandardMaterial color="#f0fdf4" />
        </RoundedBox>
        <Label position={[0, 1.62, 0.1]} size={0.21} color="#15803d">
          RAM Cache (Redis)
        </Label>
        <Card
          position={[0, 0.45, 0]}
          w={3.2}
          h={1.05}
          color="#dcfce7"
          border="#16a34a"
          title="O(1) hash lookup in RAM"
          sub="Pre-serialized JSON · zero disk seeks"
          textColor="#14532d"
          titleSize={0.21}
          subSize={0.18}
        />
        <Packet position={[lerp(-1.3, 1.3, fastP), 0.45 + Math.sin(fastP * Math.PI) * 0.42, 0.3]} color="#16a34a" radius={0.13} glow={0.7} />
        <Label position={[0, -1.12, 0.1]} size={0.2} color="#15803d">
          &lt; 0.8 ms per read · 100,000+ QPS
        </Label>
        <MeterBar position={[0, -1.55, 0]} w={3.1} h={0.22} fill={0.08} color="#22c55e" />
      </group>
    </group>
  );
}

/* ---------- 3. Step 1: the first request is a cache miss ---------- */
function CacheMissScene() {
  const t = useSceneTime();
  const req = ease(seg(t, 0.3, 2.3));
  const check = ease(seg(t, 2.3, 3.5));
  const retNil = ease(seg(t, 3.6, 5.1));

  const pktPos: Vec3 =
    req < 1
      ? req < 0.5
        ? lerp3([-3.2, 0.55, 0.35], [-0.3, 0.55, 0.35], req * 2)
        : lerp3([-0.3, 0.55, 0.35], [2.95, 0.55, 0.35], (req - 0.5) * 2)
      : lerp3([2.95, 0.55, 0.35], [-0.3, 0.55, 0.35], retNil);

  return (
    <group>
      <Line points={[[-2.25, 0.55, 0], [-1.35, 0.55, 0]]} color="#3b82f6" lineWidth={2.5} />
      <ArrowHead position={[-1.38, 0.55, 0]} angle={0} color="#3b82f6" scale={0.7} />

      <Line points={[[0.75, 0.55, 0], [1.9, 0.55, 0]]} color="#f59e0b" lineWidth={2.5} />
      <ArrowHead position={[1.87, 0.55, 0]} angle={0} color="#f59e0b" scale={0.7} />

      <Card
        position={[-3.2, 0.55, 0]}
        w={1.85}
        h={1.05}
        color="#eff6ff"
        border="#3b82f6"
        title="Shopper A"
        sub="GET sku:9042"
        textColor="#1e3a8a"
        titleSize={0.21}
        subSize={0.18}
      />

      <Card
        position={[-0.3, 0.55, 0]}
        w={2.0}
        h={1.05}
        color="#e0e7ff"
        border="#6366f1"
        title="App Server"
        sub={retNil > 0.5 ? 'Miss -> query DB' : 'Check Redis first'}
        textColor="#3730a3"
        titleSize={0.21}
        subSize={0.18}
      />

      <Card
        position={[3.05, 0.55, 0]}
        w={2.25}
        h={1.15}
        color={check > 0.4 ? '#fef3c7' : '#f1f5f9'}
        border={check > 0.4 ? '#f59e0b' : '#94a3b8'}
        title="Redis Cache"
        sub={check > 0.4 ? 'MISS: nil (empty)' : 'product:9042 ?'}
        textColor={check > 0.4 ? '#92400e' : '#475569'}
        titleSize={0.21}
        subSize={0.18}
        glow={check > 0.4 ? 0.25 : 0}
      />

      {check > 0.5 && <CrossMark position={[3.05, 1.48, 0.2]} scale={0.65 * check} />}

      {(req > 0.02 || retNil > 0.02) && retNil < 0.98 && (
        <Packet position={pktPos} color={req < 1 ? '#3b82f6' : '#f59e0b'} radius={0.15} glow={0.6} />
      )}
      <Label position={[-0.3, 1.75, 0.1]} size={0.2} color={req < 1 ? '#1e3a8a' : '#b45309'}>
        {req < 1 ? 'GET sku:9042 -> checking Redis first' : 'Redis returns nil (cache miss) -> must query DB'}
      </Label>

      {/* Fallback DB indicator below */}
      <Line points={[[-0.3, -0.05, 0], [1.95, -1.15, 0]]} color="#94a3b8" lineWidth={2} dashed dashScale={6} />
      <DbDrum position={[3.05, -1.1, 0]} label="Postgres DB" sub="source of truth" opacity={retNil > 0.5 ? 1 : 0.6} />
    </group>
  );
}

/* ---------- 4. Step 2: read the database, then fill the cache ---------- */
function FillCacheScene() {
  const t = useSceneTime();
  const readDb = ease(seg(t, 0.3, 2.2));
  const fillRedis = ease(seg(t, 2.3, 4.0));
  const replyUser = ease(seg(t, 4.1, 5.5));

  return (
    <group>
      <Card
        position={[-3.3, 0.1, 0]}
        w={1.8}
        h={1.05}
        color={replyUser > 0.85 ? '#dcfce7' : '#eff6ff'}
        border={replyUser > 0.85 ? '#16a34a' : '#3b82f6'}
        title="Shopper A"
        sub={replyUser > 0.85 ? '$89 page (19ms)' : 'waiting...'}
        textColor={replyUser > 0.85 ? '#14532d' : '#1e3a8a'}
        titleSize={0.21}
        subSize={0.18}
      />

      <Card
        position={[-0.45, 0.1, 0]}
        w={2.05}
        h={1.1}
        color="#e0e7ff"
        border="#6366f1"
        title="App Server"
        sub={fillRedis > 0.1 && fillRedis < 0.9 ? 'SET EX 300' : 'Handles miss'}
        textColor="#3730a3"
        titleSize={0.21}
        subSize={0.18}
      />

      <Card
        position={[2.95, 1.05, 0]}
        w={2.45}
        h={1.1}
        color={fillRedis > 0.7 ? '#dcfce7' : '#f1f5f9'}
        border={fillRedis > 0.7 ? '#16a34a' : '#94a3b8'}
        title="Redis Cache"
        sub={fillRedis > 0.7 ? '9042=$89 · TTL 300s' : 'empty'}
        textColor={fillRedis > 0.7 ? '#14532d' : '#64748b'}
        titleSize={0.21}
        subSize={0.18}
        glow={fillRedis > 0.7 ? 0.25 : 0}
      />

      <DbDrum
        position={[2.95, -1.0, 0]}
        label="Postgres DB"
        sub="reads row (18ms)"
        color="#bae6fd"
        glow={readDb > 0.2 && readDb < 0.9 ? 0.3 : 0}
      />

      <Line points={[[0.6, -0.1, 0], [2.15, -0.95, 0]]} color="#0284c7" lineWidth={2.5} />
      <Line points={[[0.6, 0.35, 0], [1.7, 1.05, 0]]} color="#16a34a" lineWidth={2.5} />
      <Line points={[[-1.5, 0.1, 0], [-2.35, 0.1, 0]]} color="#16a34a" lineWidth={2.5} />

      {readDb > 0.04 && readDb < 0.96 && (
        <Packet
          position={
            readDb < 0.5
              ? lerp3([0.5, -0.1, 0.3], [2.4, -1.0, 0.3], readDb * 2)
              : lerp3([2.4, -1.0, 0.3], [0.5, -0.1, 0.3], (readDb - 0.5) * 2)
          }
          color="#0284c7"
          radius={0.14}
          glow={0.6}
        />
      )}
      {fillRedis > 0.04 && fillRedis < 0.96 && (
        <Packet position={lerp3([0.5, 0.35, 0.3], [2.4, 1.05, 0.3], fillRedis)} color="#16a34a" radius={0.14} glow={0.6} />
      )}
      {replyUser > 0.04 && replyUser < 0.96 && (
        <Packet position={lerp3([-1.4, 0.1, 0.3], [-2.4, 0.1, 0.3], replyUser)} color="#16a34a" radius={0.14} glow={0.6} />
      )}

      {fillRedis > 0.85 && <CheckMark position={[2.95, 1.88, 0.2]} scale={0.6} />}
    </group>
  );
}

/* ---------- 5. Step 3: the next shoppers get a cache hit ---------- */
function CacheHitScene() {
  const t = useSceneTime();
  const cycle = (t / 1.8) % 1;
  const toRedis = cycle < 0.5;
  const phase = toRedis ? cycle * 2 : (cycle - 0.5) * 2;
  const pktPos = toRedis
    ? lerp3([-3.2, 0.15, 0.35], [2.4, 1.05, 0.35], phase)
    : lerp3([2.4, 1.05, 0.35], [-3.2, 0.15, 0.35], phase);

  return (
    <group>
      <Card
        position={[-3.3, 0.15, 0]}
        w={1.95}
        h={1.1}
        color="#dcfce7"
        border="#16a34a"
        title="Shoppers B, C..."
        sub="$89 in 0.8 ms!"
        textColor="#14532d"
        titleSize={0.21}
        subSize={0.18}
      />

      <Card
        position={[-0.45, 0.15, 0]}
        w={1.95}
        h={1.05}
        color="#e0e7ff"
        border="#6366f1"
        title="App Server"
        sub="Reads Redis RAM"
        textColor="#3730a3"
        titleSize={0.21}
        subSize={0.18}
      />

      <Card
        position={[2.95, 1.05, 0]}
        w={2.45}
        h={1.15}
        color="#86efac"
        border="#16a34a"
        title="Redis HIT!"
        sub="product:9042 (0.8ms)"
        textColor="#064e3b"
        titleSize={0.23}
        subSize={0.18}
        glow={0.32}
      />

      <DbDrum position={[2.95, -1.05, 0]} label="Postgres DB" sub="0 QPS (idle!)" color="#e2e8f0" opacity={0.45} />

      <Line points={[[-2.3, 0.15, 0], [-1.45, 0.15, 0]]} color="#16a34a" lineWidth={3} />
      <Line points={[[0.55, 0.35, 0], [1.7, 1.05, 0]]} color="#16a34a" lineWidth={3} />
      <Line points={[[0.55, -0.1, 0], [2.15, -0.95, 0]]} color="#cbd5e1" lineWidth={1.5} dashed dashScale={6} />

      <Packet position={pktPos} color="#16a34a" radius={0.15} glow={0.7} />
      <Label position={[-1.5, 1.75, 0.1]} size={0.2} color="#15803d">
        {toRedis ? 'GET sku:9042 -> checking Redis RAM' : 'HIT! $89 returned in 0.8 ms'}
      </Label>
    </group>
  );
}

/* ---------- 6. Hit ratio: why 99% beats 90% by a mile (INTERACTIVE) ---------- */
function HitRatioScene({ hitPct }: { hitPct: number }) {
  const t = useSceneTime();
  const totalQps = 10000;
  const missQps = Math.round(totalQps * ((100 - hitPct) / 100));
  const hitQps = totalQps - missQps;
  const grow = ease(seg(t, 0.3, 2.2));
  const p = (t * 0.9) % 1;

  const refBars = [
    { label: '0% hit', val: 10000, active: hitPct === 0 },
    { label: '90% hit', val: 1000, active: hitPct === 90 },
    { label: '99% hit', val: 100, active: hitPct === 99 },
    { label: `You (${hitPct}%)`, val: missQps, active: true },
  ];

  return (
    <group>
      <Label position={[0, 1.88, 0]} size={0.21} color={missQps <= 200 ? '#15803d' : '#b91c1c'}>
        {`${hitPct}% hits -> ${100 - hitPct}% miss rate -> ${missQps.toLocaleString()} DB QPS`}
      </Label>

      {/* Left: flow split */}
      <Card
        position={[-3.35, 0.45, 0]}
        w={1.75}
        h={0.95}
        color="#eff6ff"
        border="#3b82f6"
        title="10,000 req/s"
        sub="incoming reads"
        textColor="#1e3a8a"
        titleSize={0.2}
        subSize={0.18}
      />

      <Card
        position={[-1.05, 0.95, 0]}
        w={2.05}
        h={0.85}
        color="#dcfce7"
        border="#16a34a"
        title={`Redis (${hitPct}%)`}
        sub={`${hitQps.toLocaleString()} served`}
        textColor="#14532d"
        titleSize={0.2}
        subSize={0.18}
      />

      <DbDrum
        position={[-1.05, -0.75, 0]}
        label={`DB: ${missQps.toLocaleString()} QPS`}
        color={missQps > 1500 ? '#fca5a5' : missQps > 300 ? '#fde68a' : '#86efac'}
        glow={missQps > 1500 ? 0.3 : 0}
      />

      <Packet position={[lerp(-2.45, -2.05, p), lerp(0.45, 0.95, p), 0.25]} color="#16a34a" radius={0.12} />
      {missQps > 0 && (
        <Packet position={[lerp(-2.45, -1.8, p), lerp(0.45, -0.75, p), 0.25]} color="#ef4444" radius={0.12} />
      )}

      {/* Right: DB QPS comparison bars */}
      <Label position={[2.4, 1.38, 0]} size={0.19} color="#334155">
        Database queries / sec
      </Label>
      <mesh position={[2.4, -1.25, 0]}>
        <boxGeometry args={[4.1, 0.08, 0.8]} />
        <meshStandardMaterial color="#cbd5e1" />
      </mesh>
      {refBars.map((b, k) => {
        const x = 0.95 + k * 0.98;
        const h = Math.max(0.08, (b.val / 10000) * 2.25 * grow);
        const col = k === 3 ? (missQps <= 200 ? '#22c55e' : missQps <= 1500 ? '#f59e0b' : '#ef4444') : '#94a3b8';
        return (
          <group key={b.label} position={[x, -1.21, 0]}>
            <mesh position={[0, h / 2, 0]}>
              <boxGeometry args={[0.56, h, 0.56]} />
              <meshStandardMaterial color={col} emissive={k === 3 ? col : '#000'} emissiveIntensity={k === 3 ? 0.25 : 0} />
            </mesh>
            <Label position={[0, -0.34, 0.3]} size={0.18} color={k === 3 ? '#1e293b' : '#64748b'}>
              {b.label}
            </Label>
            <Label position={[0, h + 0.24, 0.2]} size={0.18} color={k === 3 ? '#1e293b' : '#475569'}>
              {b.val >= 1000 ? `${(b.val / 1000).toFixed(b.val % 1000 === 0 ? 0 : 1)}k` : String(b.val)}
            </Label>
          </group>
        );
      })}
    </group>
  );
}

export function HitRatioMovie() {
  const [hitPct, setHitPct] = useState(99);
  return (
    <Movie3D
      duration={5}
      camera={[0, 0.7, 10.2]}
      caption={() =>
        hitPct === 99
          ? '99% hits leaves only 1% misses -> 100 QPS to Postgres (10x less load than 90%!)'
          : `At ${hitPct}% hits, ${(100 - hitPct)}% misses still send ${Math.round(100 * (100 - hitPct)).toLocaleString()} queries/sec to the DB`
      }
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Pick hit ratio preset">
            {[0, 90, 95, 99].map((pct) => (
              <button key={pct} type="button" aria-pressed={hitPct === pct} onClick={() => setHitPct(pct)}>
                {pct}% hit
              </button>
            ))}
          </div>
          <label className="m3d-range">
            Hit ratio <b>{hitPct}%</b>
            <input type="range" min={0} max={99} step={1} value={hitPct} onChange={(e) => setHitPct(Number(e.target.value))} />
          </label>
        </>
      }
    >
      <HitRatioScene hitPct={hitPct} />
    </Movie3D>
  );
}

/* ---------- 7. Where caches live: five layers deep (INTERACTIVE) ---------- */
const CACHE_LAYERS = [
  { name: '1. Browser Cache (0 ms)', sub: 'User device RAM & disk', color: '#dbeafe' },
  { name: '2. CDN Edge POP (18 ms)', sub: 'Images, CSS, public pages', color: '#cffafe' },
  { name: '3. Gateway / App Local', sub: 'Short-lived hot config', color: '#ede9fe' },
  { name: '4. Redis Cluster (0.8 ms)', sub: 'Shared sessions & SKUs', color: '#dcfce7' },
  { name: '5. DB Buffer Pool', sub: 'Hot disk pages in DB RAM', color: '#fef3c7' },
];

function FiveLayersScene({ hitLayer }: { hitLayer: number }) {
  const t = useSceneTime();
  const ys = CACHE_LAYERS.map((_, k) => 1.54 - k * 0.77);
  const down = seg(t, 0.4, 2.5);
  const up = seg(t, 2.9, 4.7);
  const targetY = ys[hitLayer];
  const pktY = up > 0 ? lerp(targetY, 1.85, ease(up)) : lerp(1.85, targetY, ease(down));
  const hitNow = down >= 0.95;

  return (
    <group>
      {CACHE_LAYERS.map((l, k) => {
        const isHit = k === hitLayer && hitNow;
        const skipped = k > hitLayer && hitNow;
        return (
          <Card
            key={l.name}
            position={[-1.05, ys[k], 0]}
            w={4.9}
            h={0.62}
            color={isHit ? '#86efac' : l.color}
            border={isHit ? '#16a34a' : undefined}
            title={l.name}
            sub={l.sub}
            titleSize={0.2}
            subSize={0.18}
            opacity={skipped ? 0.35 : 1}
            glow={isHit ? 0.28 : 0}
          />
        );
      })}

      <Line points={[[1.75, 1.85, 0], [1.75, targetY, 0]]} color={hitNow ? '#16a34a' : '#3b82f6'} lineWidth={3} />
      <Packet position={[1.75, pktY, 0.25]} color={hitNow ? '#16a34a' : '#2563eb'} radius={0.15} glow={0.65} />

      <Card
        position={[3.2, 0.0, 0]}
        w={2.25}
        h={1.45}
        color={hitNow ? '#dcfce7' : '#eff6ff'}
        border={hitNow ? '#16a34a' : '#3b82f6'}
        title={`Hit @ Layer ${hitLayer + 1}`}
        sub={
          hitLayer === 4
            ? 'Read from DB RAM, no disk seek'
            : `Skipped ${4 - hitLayer} lower ${4 - hitLayer === 1 ? 'tier' : 'tiers'}`
        }
        textColor={hitNow ? '#14532d' : '#1e3a8a'}
        titleSize={0.22}
        subSize={0.18}
      />
    </group>
  );
}

export function FiveLayersMovie() {
  const [hitLayer, setHitLayer] = useState(3);
  return (
    <Movie3D
      duration={5.2}
      camera={[0, 0.7, 10.2]}
      caption={() => `Stopping the request at ${CACHE_LAYERS[hitLayer].name} skips every tier below it`}
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Choose which cache layer serves the hit">
            {['Browser (1)', 'CDN (2)', 'Proxy (3)', 'Redis (4)', 'DB Pool (5)'].map((label, k) => (
              <button key={label} type="button" aria-pressed={hitLayer === k} onClick={() => setHitLayer(k)}>
                {label}
              </button>
            ))}
          </div>
          <p className="m3d-controls__note">
            Choose which layer gets a hit to watch deeper layers stay completely bypassed.
          </p>
        </>
      }
    >
      <FiveLayersScene hitLayer={hitLayer} />
    </Movie3D>
  );
}

/* ---------- 8. Five ways to read and write through a cache (INTERACTIVE) ---------- */
type StrategyKey = 'cache-aside' | 'read-through' | 'write-through' | 'write-back' | 'write-around';

const STRATEGIES: Record<
  StrategyKey,
  {
    label: string;
    note: string;
    tone: string;
    border: string;
    appToCache: boolean;
    appToDb: boolean;
    cacheToDb: boolean;
  }
> = {
  'cache-aside': {
    label: 'Cache-Aside',
    note: 'Read: App checks Cache -> on miss reads DB, then fills Cache',
    tone: '#dcfce7',
    border: '#16a34a',
    appToCache: true,
    appToDb: true,
    cacheToDb: false,
  },
  'read-through': {
    label: 'Read-Through',
    note: 'Read: App calls Cache only; Cache fetches DB itself on miss',
    tone: '#dbeafe',
    border: '#3b82f6',
    appToCache: true,
    appToDb: false,
    cacheToDb: true,
  },
  'write-through': {
    label: 'Write-Through',
    note: 'Write: updates Cache AND DB synchronously together (safe, slower)',
    tone: '#dcfce7',
    border: '#16a34a',
    appToCache: true,
    appToDb: false,
    cacheToDb: true,
  },
  'write-back': {
    label: 'Write-Back (Risk)',
    note: 'Write: fast ACK from Cache now, async flush to DB later (crash risk!)',
    tone: '#fef3c7',
    border: '#f59e0b',
    appToCache: true,
    appToDb: false,
    cacheToDb: true,
  },
  'write-around': {
    label: 'Write-Around',
    note: 'Write: goes straight to DB, skipping Cache so bulk jobs do not evict hot keys',
    tone: '#e0e7ff',
    border: '#6366f1',
    appToCache: false,
    appToDb: true,
    cacheToDb: false,
  },
};

function ReadWriteStrategiesScene({ strategy }: { strategy: StrategyKey }) {
  const t = useSceneTime();
  const s = STRATEGIES[strategy];
  const p = (t / 4.5) % 1;

  const APP: Vec3 = [-3.0, 0.35, 0];
  const CACHE: Vec3 = [0.0, 1.35, 0];
  const DB: Vec3 = [3.0, 0.35, 0];

  let pkt: Vec3 = APP;
  let pktColor = '#3b82f6';
  let stepLabel = '';

  if (strategy === 'cache-aside') {
    if (p < 0.33) {
      pkt = lerp3(APP, CACHE, p / 0.33);
      stepLabel = '1. check Cache (miss)';
      pktColor = '#f59e0b';
    } else if (p < 0.66) {
      pkt = lerp3(APP, DB, (p - 0.33) / 0.33);
      stepLabel = '2. App reads DB';
      pktColor = '#3b82f6';
    } else {
      pkt = lerp3(APP, CACHE, (p - 0.66) / 0.34);
      stepLabel = '3. App sets Cache';
      pktColor = '#16a34a';
    }
  } else if (strategy === 'read-through') {
    if (p < 0.45) {
      pkt = lerp3(APP, CACHE, p / 0.45);
      stepLabel = '1. App asks Cache';
      pktColor = '#3b82f6';
    } else {
      pkt = lerp3(CACHE, DB, (p - 0.45) / 0.55);
      stepLabel = '2. Cache loads from DB';
      pktColor = '#16a34a';
    }
  } else if (strategy === 'write-through') {
    if (p < 0.5) {
      pkt = lerp3(APP, CACHE, p / 0.5);
      stepLabel = '1. Write Cache';
      pktColor = '#2563eb';
    } else {
      pkt = lerp3(CACHE, DB, (p - 0.5) / 0.5);
      stepLabel = '2. Sync write DB -> ACK';
      pktColor = '#16a34a';
    }
  } else if (strategy === 'write-back') {
    if (p < 0.35) {
      pkt = lerp3(APP, CACHE, p / 0.35);
      stepLabel = '1. Write Cache -> Fast ACK!';
      pktColor = '#16a34a';
    } else {
      pkt = lerp3(CACHE, DB, (p - 0.35) / 0.65);
      stepLabel = '2. Delayed async DB flush';
      pktColor = '#f59e0b';
    }
  } else {
    pkt = lerp3(APP, DB, p);
    stepLabel = 'Bulk write goes directly to DB';
    pktColor = '#6366f1';
  }

  return (
    <group>
      {s.appToCache && <Line points={[APP, CACHE]} color="#3b82f6" lineWidth={2.5} />}
      {s.appToDb && <Line points={[APP, DB]} color="#6366f1" lineWidth={2.5} />}
      {s.cacheToDb && (
        <Line points={[CACHE, DB]} color={strategy === 'write-back' ? '#f59e0b' : '#16a34a'} lineWidth={2.5} dashed={strategy === 'write-back'} dashScale={6} />
      )}

      <Card position={APP} w={1.95} h={1.05} color="#eff6ff" border="#3b82f6" title="App Server" textColor="#1e3a8a" titleSize={0.22} />
      <Card
        position={CACHE}
        w={2.25}
        h={1.05}
        color={strategy === 'write-around' ? '#f1f5f9' : '#dcfce7'}
        border={strategy === 'write-around' ? '#94a3b8' : '#16a34a'}
        title="Redis Cache"
        sub={strategy === 'write-around' ? 'untouched' : 'fast RAM'}
        textColor={strategy === 'write-around' ? '#64748b' : '#14532d'}
        titleSize={0.22}
        subSize={0.18}
        opacity={strategy === 'write-around' ? 0.5 : 1}
      />
      <DbDrum position={[3.0, 0.35, 0]} label="Postgres DB" />

      <Packet position={[pkt[0], pkt[1] + 0.1, 0.35]} color={pktColor} radius={0.16} glow={0.7} />
      <Label position={[0, -0.75, 0.2]} size={0.21} color="#1e293b">
        {stepLabel}
      </Label>

      <Card
        position={[0, -1.62, 0]}
        w={7.6}
        h={0.72}
        color={s.tone}
        border={s.border}
        title={s.label}
        sub={s.note}
        titleSize={0.21}
        subSize={0.18}
      />
    </group>
  );
}

export function ReadWriteStrategiesMovie() {
  const [strategy, setStrategy] = useState<StrategyKey>('cache-aside');
  return (
    <Movie3D
      duration={5}
      camera={[0, 0.7, 10.2]}
      caption={() => STRATEGIES[strategy].note}
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Choose caching strategy">
            {(Object.keys(STRATEGIES) as StrategyKey[]).map((k) => (
              <button key={k} type="button" aria-pressed={strategy === k} onClick={() => setStrategy(k)}>
                {STRATEGIES[k].label}
              </button>
            ))}
          </div>
          <p className="m3d-controls__note">
            Switch between read and write strategies to see which hops stay synchronous vs asynchronous.
          </p>
        </>
      }
    >
      <ReadWriteStrategiesScene strategy={strategy} />
    </Movie3D>
  );
}

/* ---------- 9. TTL, eviction, and which cache server to run ---------- */
const EVICT_ITEMS = [
  { label: 'sku:101', color: '#e2e8f0' },
  { label: 'sku:205', color: '#e2e8f0' },
  { label: 'sku:9042 ★', color: '#86efac' },
  { label: 'sku:308', color: '#dbeafe' },
  { label: 'sku:777', color: '#fde68a' },
  { label: 'sku:888', color: '#f9a8d4' },
];

function EvictionTtlScene() {
  const t = useSceneTime();
  const arrived = Math.min(6, Math.floor(seg(t, 0.4, 4.8) * 6 + 0.999));
  // Keep sku:9042 hot so older cold items (sku:101, sku:205) get evicted first
  const visible: { label: string; color: string }[] = [];
  if (arrived <= 4) {
    visible.push(...EVICT_ITEMS.slice(0, arrived));
  } else if (arrived === 5) {
    visible.push(EVICT_ITEMS[1], EVICT_ITEMS[2], EVICT_ITEMS[3], EVICT_ITEMS[4]);
  } else {
    visible.push(EVICT_ITEMS[2], EVICT_ITEMS[3], EVICT_ITEMS[4], EVICT_ITEMS[5]);
  }
  const evictedCount = Math.max(0, arrived - 4);
  const slotX = (k: number) => -2.7 + k * 1.8;

  return (
    <group>
      <Label position={[0, 1.85, 0]} size={0.21} color="#1e293b">
        LRU Memory Cache (4 slots) · hot key sku:9042 stays pinned
      </Label>

      {/* Tray base */}
      <mesh position={[0, 0.15, -0.25]}>
        <boxGeometry args={[7.4, 0.12, 1.0]} />
        <meshStandardMaterial color="#cbd5e1" />
      </mesh>

      {visible.map((it, k) => {
        const isHot = it.label.includes('9042');
        return (
          <Card
            key={it.label}
            position={[slotX(k), 0.72, 0]}
            w={1.62}
            h={0.92}
            color={it.color}
            border={isHot ? '#16a34a' : undefined}
            title={it.label}
            sub={isHot ? 'TTL refreshed' : 'TTL ticking'}
            titleSize={0.21}
            subSize={0.18}
            glow={isHot ? 0.25 : 0}
          />
        );
      })}

      {evictedCount > 0 && (
        <Card
          position={[-2.9, -0.35, 0.2]}
          w={2.35}
          h={0.54}
          color="#fee2e2"
          border="#ef4444"
          title={`Evicted: ${EVICT_ITEMS[evictedCount - 1].label}`}
          textColor="#991b1b"
          titleSize={0.19}
        />
      )}

      {/* Memcached vs Redis comparison */}
      <Card
        position={[-2.15, -1.42, 0]}
        w={3.9}
        h={0.96}
        color="#f1f5f9"
        border="#94a3b8"
        title="Memcached"
        sub="Simple multi-threaded key-value RAM"
        titleSize={0.22}
        subSize={0.18}
      />
      <Card
        position={[2.15, -1.42, 0]}
        w={3.9}
        h={0.96}
        color="#dcfce7"
        border="#16a34a"
        title="Redis"
        sub="Hashes, sorted sets, persistence & replicas"
        textColor="#14532d"
        titleSize={0.22}
        subSize={0.18}
      />
    </group>
  );
}

/* ---------- 10. Check the cache first, fill it on a miss (INTERACTIVE) ---------- */
function ProductionCacheScene({ redisUp }: { redisUp: boolean }) {
  const t = useSceneTime();
  const p1 = (t * 1.1) % 1;
  const p2 = ((t + 0.45) * 0.7) % 1;

  return (
    <group>
      <Label position={[0, 1.88, 0]} size={0.21} color={redisUp ? '#15803d' : '#b45309'}>
        {redisUp
          ? 'Production Cache-Aside: 99% hits on Redis (0.8 ms) · 1% misses to DB'
          : 'Redis Offline: App fleet falls back gracefully to Postgres DB (zero crash)'}
      </Label>

      <Card
        position={[-3.3, 0.0, 0]}
        w={1.9}
        h={1.15}
        color="#eff6ff"
        border="#3b82f6"
        title="Shoppers"
        sub="10,000 req/s"
        textColor="#1e3a8a"
        titleSize={0.22}
        subSize={0.18}
      />

      <Card
        position={[-0.45, 0.0, 0]}
        w={2.05}
        h={1.2}
        color="#e0e7ff"
        border="#6366f1"
        title="App Fleet"
        sub={redisUp ? 'Cache-aside' : 'Fallback -> DB'}
        textColor="#3730a3"
        titleSize={0.22}
        subSize={0.18}
      />

      <Card
        position={[2.85, 1.05, 0]}
        w={2.45}
        h={1.05}
        color={redisUp ? '#dcfce7' : '#fee2e2'}
        border={redisUp ? '#16a34a' : '#ef4444'}
        title="Redis Cluster"
        sub={redisUp ? '9,900/s (0.8ms)' : 'OFFLINE'}
        textColor={redisUp ? '#14532d' : '#991b1b'}
        titleSize={0.22}
        subSize={0.18}
        opacity={redisUp ? 1 : 0.6}
        glow={redisUp ? 0.25 : 0}
      />

      <DbDrum
        position={[2.85, -1.0, 0]}
        label="Postgres DB"
        sub={redisUp ? '100/s (18ms)' : '10,000/s fallback!'}
        color={redisUp ? '#bae6fd' : '#fde68a'}
        glow={redisUp ? 0 : 0.35}
      />

      <Line points={[[-2.32, 0.0, 0], [-1.5, 0.0, 0]]} color="#3b82f6" lineWidth={3} />
      <Line points={[[0.6, 0.3, 0], [1.6, 1.05, 0]]} color={redisUp ? '#16a34a' : '#ef4444'} lineWidth={2.5} dashed={!redisUp} dashScale={6} />
      <Line points={[[0.6, -0.3, 0], [2.1, -1.0, 0]]} color={redisUp ? '#0284c7' : '#d97706'} lineWidth={redisUp ? 2 : 3.5} />

      <Packet position={lerp3([-2.3, 0.0, 0.3], [-0.5, 0.0, 0.3], p1)} color="#3b82f6" radius={0.13} />
      {redisUp ? (
        <>
          <Packet position={lerp3([0.6, 0.3, 0.3], [1.7, 1.05, 0.3], p1)} color="#16a34a" radius={0.13} glow={0.7} />
          <Packet position={lerp3([0.6, -0.3, 0.3], [2.1, -1.0, 0.3], p2)} color="#0284c7" radius={0.11} />
        </>
      ) : (
        <>
          <CrossMark position={[1.15, 0.72, 0.3]} scale={0.6} />
          <Packet position={lerp3([0.6, -0.3, 0.3], [2.1, -1.0, 0.3], p1)} color="#d97706" radius={0.15} glow={0.6} />
        </>
      )}
    </group>
  );
}

export function ProductionCacheMovie() {
  const [redisUp, setRedisUp] = useState(true);
  return (
    <Movie3D
      duration={5}
      camera={[0, 0.7, 10.2]}
      caption={() =>
        redisUp
          ? 'Normal: Redis handles 9,900/s in < 1 ms while Postgres handles 100 misses/s calmly'
          : 'Redis outage: App fleet routes reads straight to Postgres DB instead of crashing'
      }
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Simulate Redis availability">
            <button type="button" aria-pressed={redisUp} onClick={() => setRedisUp(true)}>
              Redis Healthy (99% hit)
            </button>
            <button type="button" aria-pressed={!redisUp} onClick={() => setRedisUp(false)}>
              Redis Down (Fallback)
            </button>
          </div>
          <p className="m3d-controls__note">
            Toggle Redis availability to see how cache-aside degrades gracefully to the database.
          </p>
        </>
      }
    >
      <ProductionCacheScene redisUp={redisUp} />
    </Movie3D>
  );
}

/* ---------- exported static-timeline movies ---------- */
export const HotKeysPowerLawMovie = () => (
  <Movie3D
    duration={5.6}
    camera={[0, 0.7, 10.2]}
    caption={() => 'Top 200 SKUs draw 10,000 reads/sec, overwhelming a 2,000 QPS database'}
  >
    <HotKeysPowerLawScene />
  </Movie3D>
);

export const RamVsDiskMovie = () => (
  <Movie3D
    duration={5}
    camera={[0, 0.7, 10.2]}
    caption={() => 'RAM cache answers in < 0.8 ms without SQL parsing, B-tree traversal, or SSD seeks'}
  >
    <RamVsDiskScene />
  </Movie3D>
);

export const CacheMissMovie = () => (
  <Movie3D
    duration={5.6}
    camera={[0, 0.7, 10.2]}
    caption={(t) =>
      t < 2.5
        ? 'Shopper A requests sku:9042; App checks Redis first'
        : 'Redis returns nil (cache miss), forcing a fallback read from Postgres'
    }
  >
    <CacheMissScene />
  </Movie3D>
);

export const FillCacheMovie = () => (
  <Movie3D
    duration={5.8}
    camera={[0, 0.7, 10.2]}
    caption={(t) =>
      t < 2.3
        ? 'App reads Runner M9 ($89) from Postgres in 18 ms'
        : 'App populates Redis with product:9042 (TTL 300s) and returns $89 to Shopper A'
    }
  >
    <FillCacheScene />
  </Movie3D>
);

export const CacheHitMovie = () => (
  <Movie3D
    duration={5}
    camera={[0, 0.7, 10.2]}
    caption={() => 'Next shoppers hit warm Redis RAM in 0.8 ms while Postgres stays idle'}
  >
    <CacheHitScene />
  </Movie3D>
);

export const EvictionTtlMovie = () => (
  <Movie3D
    duration={5.6}
    camera={[0, 0.7, 10.2]}
    caption={() => 'LRU drops the coldest untouched items while keeping hot sku:9042 pinned in RAM'}
  >
    <EvictionTtlScene />
  </Movie3D>
);
