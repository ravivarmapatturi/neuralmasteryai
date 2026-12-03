import { Line, RoundedBox, Text } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { FONT, ease, lerp, seg, useSceneTime } from './Movie3D';
import { ArrowHead, Card, CheckMark, CrossMark, INK, Label, MeterBar, Packet, ToolPod, type Vec3 } from './parts';

/* ---------- shared 3D building blocks for Stacks ---------- */
function StackWell({
  x,
  baseY,
  w = 2.4,
  slotH = 0.56,
  slots = 4,
  title,
  titleY,
  topIdx,
  showIndices = true,
  topLabel,
}: {
  x: number;
  baseY: number;
  w?: number;
  slotH?: number;
  slots?: number;
  title?: string;
  titleY?: number;
  topIdx: number;
  showIndices?: boolean;
  topLabel?: string;
}) {
  const totalH = slots * slotH + 0.16;
  const wallT = 0.09;
  const wellCenterY = baseY + totalH / 2 - 0.08;
  const slotCenterY = (k: number) => baseY + slotH / 2 + k * slotH;
  const arrowY = topIdx >= 0 ? slotCenterY(topIdx) : baseY - 0.12;

  return (
    <group>
      {title && (
        <Label position={[x, titleY ?? baseY + totalH + 0.26, 0.1]} size={0.21} color="#1e293b">
          {title}
        </Label>
      )}
      {/* Backplate */}
      <RoundedBox args={[w + 0.2, totalH + 0.08, 0.08]} radius={0.05} position={[x, wellCenterY, -0.28]}>
        <meshStandardMaterial color="#e2e8f0" roughness={0.6} />
      </RoundedBox>
      {/* Sealed bottom */}
      <RoundedBox args={[w + 0.26, wallT, 0.54]} radius={0.03} position={[x, baseY - wallT / 2 - 0.03, 0]}>
        <meshStandardMaterial color="#475569" roughness={0.5} />
      </RoundedBox>
      {/* Left and right side rails (open top) */}
      <RoundedBox args={[wallT, totalH, 0.52]} radius={0.03} position={[x - w / 2 - wallT / 2 - 0.04, wellCenterY, 0]}>
        <meshStandardMaterial color="#64748b" roughness={0.5} />
      </RoundedBox>
      <RoundedBox args={[wallT, totalH, 0.52]} radius={0.03} position={[x + w / 2 + wallT / 2 + 0.04, wellCenterY, 0]}>
        <meshStandardMaterial color="#64748b" roughness={0.5} />
      </RoundedBox>

      {/* Optional slot indices along left rail */}
      {showIndices &&
        Array.from({ length: slots }, (_, k) => (
          <Label key={k} position={[x - w / 2 - 0.34, slotCenterY(k), 0.1]} size={0.18} color="#64748b">
            {String(k)}
          </Label>
        ))}

      {/* Live top pointer on right side */}
      <group position={[x + w / 2 + 0.28, arrowY, 0.2]}>
        <ArrowHead position={[0, 0, 0]} angle={Math.PI} color={topIdx >= 0 ? '#2563eb' : '#94a3b8'} scale={0.72} />
        <Label position={[0.26, 0, 0]} size={0.18} anchorX="left" color={topIdx >= 0 ? '#1d4ed8' : '#64748b'}>
          {topLabel ?? (topIdx >= 0 ? `top=${topIdx}` : 'empty')}
        </Label>
      </group>
    </group>
  );
}

function StackBlock({
  x,
  y,
  z = 0,
  w = 2.15,
  h = 0.48,
  color,
  border,
  label,
  textColor = INK,
  opacity = 1,
  glow = 0,
  fontSize = 0.2,
}: {
  x: number;
  y: number;
  z?: number;
  w?: number;
  h?: number;
  color: string;
  border?: string;
  label: string;
  textColor?: string;
  opacity?: number;
  glow?: number;
  fontSize?: number;
}) {
  if (opacity <= 0.02) return null;
  return (
    <group position={[x, y, z]}>
      {border && (
        <RoundedBox args={[w + 0.06, h + 0.06, 0.36]} radius={0.06} position={[0, 0, -0.02]}>
          <meshStandardMaterial color={border} transparent opacity={opacity} />
        </RoundedBox>
      )}
      <RoundedBox args={[w, h, 0.4]} radius={0.06}>
        <meshStandardMaterial color={color} transparent opacity={opacity} emissive={color} emissiveIntensity={glow} roughness={0.4} />
      </RoundedBox>
      <Text
        font={FONT}
        position={[0, 0, 0.22]}
        fontSize={Math.max(0.18, fontSize)}
        color={textColor}
        anchorX="center"
        anchorY="middle"
        maxWidth={w - 0.14}
        textAlign="center"
        fillOpacity={opacity}
      >
        {label}
      </Text>
    </group>
  );
}

function ArrayToken({
  x,
  y,
  value,
  index,
  w = 0.86,
  h = 0.64,
  color,
  border,
  textColor = INK,
  opacity = 1,
  sub,
}: {
  x: number;
  y: number;
  value: string | number;
  index?: number | string;
  w?: number;
  h?: number;
  color: string;
  border?: string;
  textColor?: string;
  opacity?: number;
  sub?: string;
}) {
  return (
    <group position={[x, y, 0]}>
      {border && (
        <RoundedBox args={[w + 0.06, h + 0.06, 0.26]} radius={0.07} position={[0, 0, -0.02]}>
          <meshStandardMaterial color={border} transparent opacity={opacity} />
        </RoundedBox>
      )}
      <RoundedBox args={[w, h, 0.34]} radius={0.07}>
        <meshStandardMaterial color={color} transparent opacity={opacity} roughness={0.45} />
      </RoundedBox>
      <Text font={FONT} position={[0, 0, 0.19]} fontSize={Math.min(0.25, w * 0.34)} color={textColor} anchorX="center" anchorY="middle" fillOpacity={opacity}>
        {String(value)}
      </Text>
      {index !== undefined && (
        <Label position={[0, -h / 2 - 0.2, 0.08]} size={0.18} color="#64748b">
          {String(index)}
        </Label>
      )}
      {sub && (
        <Label position={[0, h / 2 + 0.22, 0.08]} size={0.18} color="#475569">
          {sub}
        </Label>
      )}
    </group>
  );
}

/* ---------- 1. Undo that replays the whole cart history ---------- */
const LOG_LABELS = ['#1', '#2', '...', '#47', '#48', '#49', '#50'];

function ReplayVsStackScene() {
  const t = useSceneTime();
  const replay = seg(t, 0.4, 4.8);
  const replayedCount = Math.min(49, Math.max(1, Math.round(replay * 49)));
  const activeLog = Math.min(5, Math.floor(replay * 5.99));
  const pop = ease(seg(t, 0.6, 2.1));

  return (
    <group>
      {/* Left panel: Replay log O(n) */}
      <RoundedBox args={[3.95, 3.1, 0.08]} radius={0.12} position={[-2.2, 0.02, -0.2]}>
        <meshStandardMaterial color="#fef2f2" />
      </RoundedBox>
      <Label position={[-2.2, 1.78, 0.1]} size={0.21} color="#991b1b">
        V1: Replay Log — O(n)
      </Label>
      <Label position={[-2.2, 1.24, 0.1]} size={0.18} color="#7f1d1d">
        Wipe cart, then replay edits 1..49
      </Label>

      {LOG_LABELS.map((lab, k) => {
        const x = -3.72 + k * 0.505;
        const done = k <= activeLog && k < 6;
        const isLast = k === 6;
        return (
          <ArrayToken
            key={lab}
            x={x}
            y={0.55}
            w={0.44}
            h={0.52}
            value={lab}
            color={isLast ? '#e2e8f0' : done ? '#fca5a5' : '#fee2e2'}
            border={k === activeLog && replay < 0.99 ? '#dc2626' : undefined}
            textColor={isLast ? '#64748b' : '#991b1b'}
            opacity={isLast ? 0.35 : 1}
          />
        );
      })}

      {replay > 0.02 && replay < 0.99 && (
        <Packet position={[lerp(-3.72, -1.2, replay), 0.98, 0.25]} color="#dc2626" radius={0.11} glow={0.6} />
      )}

      <MeterBar
        position={[-2.2, -0.58, 0.1]}
        w={3.3}
        h={0.26}
        fill={replay}
        color="#ef4444"
        label={`Replaying ${replayedCount} / 49 edits`}
        labelColor="#991b1b"
        labelSize={0.19}
      />

      {/* Right panel: Undo stack O(1) */}
      <RoundedBox args={[3.95, 3.1, 0.08]} radius={0.12} position={[2.2, 0.02, -0.2]}>
        <meshStandardMaterial color="#f0fdf4" />
      </RoundedBox>
      <Label position={[2.2, 1.78, 0.1]} size={0.21} color="#15803d">
        V2: Undo Stack — O(1)
      </Label>
      <Label position={[2.2, 1.24, 0.1]} size={0.18} color="#166534">
        Pop & reverse only top edit #50
      </Label>

      {['#47', '#48', '#49'].map((lab, k) => (
        <StackBlock
          key={lab}
          x={1.72}
          y={-0.02 + k * 0.42}
          w={1.32}
          h={0.36}
          color={k === 2 && pop > 0.6 ? '#86efac' : '#dbeafe'}
          border={k === 2 && pop > 0.6 ? '#16a34a' : undefined}
          label={lab}
        />
      ))}
      <StackBlock
        x={lerp(1.72, 3.25, pop)}
        y={lerp(1.24, 0.72, pop) + Math.sin(pop * Math.PI) * 0.35}
        z={0.15}
        w={1.15}
        h={0.38}
        color="#fde68a"
        border="#16a34a"
        label="#50 pop!"
        opacity={1 - pop * 0.15}
      />
      {pop > 0.8 && <CheckMark position={[3.25, 0.15, 0.25]} scale={0.65 * pop} />}

      <MeterBar
        position={[2.2, -0.58, 0.1]}
        w={3.3}
        h={0.26}
        fill={0.04}
        color="#22c55e"
        label="Stack pop: 1 step (O(1))"
        labelColor="#15803d"
        labelSize={0.19}
      />

      <Label position={[0, -1.88, 0]} size={0.19} color="#334155">
        Replaying 49 prior actions wastes O(n) work; popping the stack top takes O(1)
      </Label>
    </group>
  );
}

/* ---------- 2. Last in, first out (INTERACTIVE #1) ---------- */
type LifoOp = 'push' | 'peek' | 'pop' | 'empty';

const LIFO_ITEMS = [
  { label: '1. Add Mug', color: '#bfdbfe', border: '#3b82f6' },
  { label: '2. Qty +1', color: '#fde68a', border: '#f59e0b' },
  { label: '3. Coupon10', color: '#86efac', border: '#16a34a' },
];

function LifoOperationsScene({ op }: { op: LifoOp }) {
  const t = useSceneTime();
  const baseY = -1.45;
  const slotH = 0.54;
  const wellX = -2.2;
  const slotY = (k: number) => baseY + slotH / 2 + k * slotH;

  let topIdx = 2;
  let badgeTitle = 'push(x) — O(1)';
  let badgeSub = 'New plates stack on top';
  let statusText = 'size = 3 · bottom stays locked';

  if (op === 'push') {
    const p0 = ease(seg(t, 0.4, 1.5));
    const p1 = ease(seg(t, 1.8, 2.9));
    const p2 = ease(seg(t, 3.2, 4.4));
    topIdx = p2 > 0.4 ? 2 : p1 > 0.4 ? 1 : p0 > 0.4 ? 0 : -1;
    badgeTitle = p2 > 0.5 ? 'push(Coupon10)' : p1 > 0.5 ? 'push(Qty +1)' : 'push(Add Mug)';
    badgeSub = 'Last in sits on top';
    statusText = `size = ${topIdx + 1} · top = ${topIdx}`;
  } else if (op === 'peek') {
    const scan = ease(seg(t, 1.0, 2.8));
    topIdx = 2;
    badgeTitle = 'peek() -> Coupon10';
    badgeSub = scan > 0.5 ? 'Reads top without removing' : 'Inspecting top slot';
    statusText = 'size stays 3 · O(1) read';
  } else if (op === 'pop') {
    const out = ease(seg(t, 1.2, 3.2));
    topIdx = out > 0.5 ? 1 : 2;
    badgeTitle = out > 0.5 ? 'pop() -> Coupon10' : 'Top = Coupon10';
    badgeSub = 'Last In leaves First Out';
    statusText = out > 0.5 ? 'size = 2 · Qty +1 exposed' : 'size = 3 · ready to pop';
  } else {
    const out = ease(seg(t, 1.4, 3.4));
    topIdx = out > 0.5 ? -1 : 0;
    badgeTitle = out > 0.5 ? 'is_empty() -> True' : 'is_empty() -> False';
    badgeSub = out > 0.5 ? 'size == 0 (safe check)' : 'size = 1 before pop';
    statusText = out > 0.5 ? 'Guard before pop/peek!' : '1 item on stack';
  }

  const pushProgress = [ease(seg(t, 0.4, 1.5)), ease(seg(t, 1.8, 2.9)), ease(seg(t, 3.2, 4.4))];
  const popOut = op === 'pop' ? ease(seg(t, 1.2, 3.2)) : 0;
  const emptyOut = op === 'empty' ? ease(seg(t, 1.4, 3.4)) : 0;
  const peekGlow = op === 'peek' ? ease(seg(t, 1.0, 2.6)) : 0;

  return (
    <group>
      <StackWell x={wellX} baseY={baseY} w={2.25} slotH={slotH} slots={4} title="Cart Undo Stack (LIFO)" titleY={1.68} topIdx={topIdx} />

      {op === 'push' &&
        LIFO_ITEMS.map((it, k) => {
          const p = pushProgress[k];
          if (p <= 0.02) return null;
          return (
            <StackBlock
              key={it.label}
              x={wellX}
              y={lerp(1.18, slotY(k), p)}
              w={1.98}
              h={0.44}
              color={it.color}
              border={it.border}
              label={it.label}
              opacity={p}
            />
          );
        })}

      {(op === 'peek' || op === 'pop') &&
        LIFO_ITEMS.map((it, k) => {
          const isTop = k === 2;
          const x = isTop && op === 'pop' ? lerp(wellX, -0.35, popOut) : wellX;
          const y = isTop && op === 'pop' ? lerp(slotY(2), 1.32, popOut) : slotY(k);
          const opVal = isTop && op === 'pop' ? 1 - seg(popOut, 0.55, 0.98) : 1;
          return (
            <StackBlock
              key={it.label}
              x={x}
              y={y}
              z={isTop && popOut > 0 ? 0.2 : 0}
              w={1.98}
              h={0.44}
              color={it.color}
              border={isTop && (peekGlow > 0.3 || popOut > 0.2) ? '#2563eb' : it.border}
              label={it.label}
              opacity={opVal}
              glow={isTop && peekGlow > 0.3 ? 0.35 : 0}
            />
          );
        })}

      {op === 'empty' && (
        <StackBlock
          x={lerp(wellX, -0.35, emptyOut)}
          y={lerp(slotY(0), 1.32, emptyOut)}
          z={emptyOut > 0 ? 0.2 : 0}
          w={1.98}
          h={0.44}
          color={LIFO_ITEMS[0].color}
          border={LIFO_ITEMS[0].border}
          label={LIFO_ITEMS[0].label}
          opacity={1 - seg(emptyOut, 0.55, 0.98)}
        />
      )}

      {op === 'peek' && peekGlow > 0.1 && (
        <Packet position={[lerp(0.65, -0.95, peekGlow), slotY(2), 0.3]} color="#16a34a" radius={0.13} glow={0.7} />
      )}

      <Card
        position={[2.4, 0.38, 0]}
        w={3.1}
        h={1.22}
        color={op === 'empty' && emptyOut > 0.5 ? '#fef3c7' : '#eff6ff'}
        border={op === 'empty' && emptyOut > 0.5 ? '#f59e0b' : '#3b82f6'}
        title={badgeTitle}
        sub={badgeSub}
        textColor={op === 'empty' && emptyOut > 0.5 ? '#92400e' : '#1e3a8a'}
        titleSize={0.21}
        subSize={0.18}
      />

      <Card
        position={[2.4, -0.98, 0]}
        w={3.1}
        h={0.88}
        color="#f8fafc"
        border="#94a3b8"
        title={statusText}
        sub="push · pop · peek · is_empty"
        textColor="#334155"
        titleSize={0.19}
        subSize={0.18}
      />

      <Label position={[0, -1.94, 0]} size={0.19} color="#475569">
        Every operation runs at the open top in O(1) without touching items underneath
      </Label>
    </group>
  );
}

export function LifoOperationsMovie() {
  const [op, setOp] = useState<LifoOp>('push');
  return (
    <Movie3D
      duration={5.6}
      camera={[0, 0.7, 10.2]}
      caption={() =>
        op === 'push'
          ? 'push(x) drops items onto the top; Coupon10 lands last on top'
          : op === 'peek'
            ? 'peek() reads top item Coupon10 in O(1) while leaving the stack intact'
            : op === 'pop'
              ? 'pop() removes the last-in Coupon10 first and exposes Qty +1'
              : 'is_empty() checks size == 0 so pop() and peek() never underflow'
      }
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Try a core stack operation">
            <button type="button" aria-pressed={op === 'push'} onClick={() => setOp('push')}>
              push() 3 items
            </button>
            <button type="button" aria-pressed={op === 'peek'} onClick={() => setOp('peek')}>
              peek() top
            </button>
            <button type="button" aria-pressed={op === 'pop'} onClick={() => setOp('pop')}>
              pop() top
            </button>
            <button type="button" aria-pressed={op === 'empty'} onClick={() => setOp('empty')}>
              is_empty()
            </button>
          </div>
          <p className="m3d-controls__note">
            Switch between push, peek, pop, and is_empty to see why only the top ever moves.
          </p>
        </>
      }
    >
      <LifoOperationsScene op={op} />
    </Movie3D>
  );
}

/* ---------- 3. Step 1: push the newest action on top ---------- */
function PushActionScene() {
  const t = useSceneTime();
  const fly = ease(seg(t, 0.7, 2.5));
  const drop = ease(seg(t, 2.5, 3.9));
  const baseY = -1.52;
  const slotH = 0.5;
  const slotY = (k: number) => baseY + slotH / 2 + k * slotH;

  const gx = fly < 1 ? lerp(-2.65, 1.15, fly) : 1.15;
  const gy = fly < 1 ? lerp(0.55, 1.12, fly) + Math.sin(fly * Math.PI) * 0.35 : lerp(1.12, slotY(3), drop);
  const topIdx = drop > 0.55 ? 3 : 2;

  return (
    <group>
      <Card
        position={[-2.65, 0.55, 0]}
        w={2.25}
        h={1.15}
        color="#eff6ff"
        border="#3b82f6"
        title="4th Cart Click"
        sub="Add Gift Wrap"
        textColor="#1e3a8a"
        titleSize={0.22}
        subSize={0.19}
      />

      <Card
        position={[-2.65, -0.95, 0]}
        w={2.25}
        h={0.95}
        color="#f0fdf4"
        border="#16a34a"
        title="0 Shifts Below"
        sub="Slots 0..2 stay fixed"
        textColor="#15803d"
        titleSize={0.2}
        subSize={0.18}
      />

      <StackWell x={1.15} baseY={baseY} w={2.4} slotH={slotH} slots={4} title="undo_stack.push(GiftWrap)" titleY={1.74} topIdx={topIdx} />

      {LIFO_ITEMS.map((it, k) => (
        <StackBlock key={it.label} x={1.15} y={slotY(k)} w={2.1} h={0.42} color={it.color} border={it.border} label={it.label.slice(3)} />
      ))}

      {(fly > 0.05 || drop > 0) && (
        <StackBlock
          x={gx}
          y={gy}
          z={drop < 0.9 ? 0.25 : 0}
          w={2.1}
          h={0.42}
          color="#f9a8d4"
          border={drop > 0.8 ? '#16a34a' : '#db2777'}
          label="GiftWrap"
          glow={drop > 0.8 ? 0.25 : 0}
        />
      )}

      {drop > 0.85 && <CheckMark position={[3.35, slotY(3) + 0.38, 0.3]} scale={0.65 * seg(drop, 0.85, 1)} />}

      <Label position={[0, -1.94, 0]} size={0.19} color="#1e3a8a">
        {drop > 0.8 ? 'peek() now sees GiftWrap as the active top in O(1)' : 'GiftWrap writes straight into free slot 3 at the top'}
      </Label>
    </group>
  );
}

/* ---------- 4. Step 2: undo pops the top and reverses it ---------- */
function PopUndoScene() {
  const t = useSceneTime();
  const lift = ease(seg(t, 0.5, 1.8));
  const arc = ease(seg(t, 1.8, 3.4));
  const spin = seg(t, 3.0, 4.6);
  const done = ease(seg(t, 4.1, 5.2));
  const baseY = -1.52;
  const slotH = 0.5;
  const slotY = (k: number) => baseY + slotH / 2 + k * slotH;

  const gx = arc > 0 ? lerp(-2.1, 1.8, arc) : -2.1;
  const gy = arc > 0 ? lerp(1.12, 0.62, arc) + Math.sin(arc * Math.PI) * 0.3 : lerp(slotY(3), 1.12, lift);
  const topIdx = lift > 0.5 ? 2 : 3;

  return (
    <group>
      <StackWell x={-2.1} baseY={baseY} w={2.3} slotH={slotH} slots={4} title="undo_stack.pop()" titleY={1.74} topIdx={topIdx} />

      {['Add Mug', 'Qty +1', 'Coupon10'].map((lab, k) => (
        <StackBlock
          key={lab}
          x={-2.1}
          y={slotY(k)}
          w={2.0}
          h={0.42}
          color={k === 2 && lift > 0.6 ? '#4ade80' : LIFO_ITEMS[k].color}
          border={k === 2 && lift > 0.6 ? '#15803d' : LIFO_ITEMS[k].border}
          label={lab}
          glow={k === 2 && lift > 0.6 ? 0.3 : 0}
        />
      ))}

      {arc < 0.98 && (
        <StackBlock
          x={gx}
          y={gy}
          z={0.25}
          w={2.0}
          h={0.42}
          color="#f9a8d4"
          border="#db2777"
          label="GiftWrap"
          opacity={1 - seg(arc, 0.75, 1)}
        />
      )}

      <ToolPod
        position={[2.05, 0.62, 0]}
        label="Reverse Edit"
        sub={spin > 0.3 ? 'Remove wrap' : 'Wait for pop()'}
        color="#fef3c7"
        border="#f59e0b"
        textColor="#92400e"
        w={2.6}
        h={1.0}
        spin={spin * 9}
        glow={spin > 0 && spin < 1 ? 0.5 : 0}
      />

      <Card
        position={[2.05, -0.88, 0]}
        w={2.6}
        h={1.05}
        color={done > 0.4 ? '#dcfce7' : '#f1f5f9'}
        border={done > 0.4 ? '#16a34a' : '#94a3b8'}
        title={done > 0.4 ? 'Wrap Removed' : 'Cart: Wrap ON'}
        sub={done > 0.4 ? 'New top: Coupon10' : 'Total: $35'}
        textColor={done > 0.4 ? '#14532d' : '#475569'}
        titleSize={0.21}
        subSize={0.18}
      />
      {done > 0.6 && <CheckMark position={[3.65, -0.88, 0.3]} scale={0.65 * done} />}

      <Label position={[0, -1.94, 0]} size={0.19} color="#15803d">
        {done > 0.5 ? 'Coupon10 is immediately exposed for a second Undo in O(1)' : 'GiftWrap pops off the top and runs only its inverse'}
      </Label>
    </group>
  );
}

/* ---------- 5. Undo and redo in the Contoso cart (INTERACTIVE #2) ---------- */
type UndoRedoMode = 'undo' | 'redo' | 'fork';

function UndoRedoScene({ mode }: { mode: UndoRedoMode }) {
  const t = useSceneTime();
  const p1 = ease(seg(t, 0.6, 2.5));
  const p2 = ease(seg(t, 2.8, 4.7));
  const baseY = -1.5;
  const slotH = 0.48;
  const slotY = (k: number) => baseY + slotH / 2 + k * slotH;

  let undoStatic: string[] = [];
  let redoStatic: string[] = [];
  let flying: { label: string; from: Vec3; to: Vec3; prog: number; color: string } | null = null;
  let flying2: { label: string; from: Vec3; to: Vec3; prog: number; color: string } | null = null;
  let cartTitle = 'Cart: Mug + Qty + Coupon + Wrap';
  let clearWipe = 0;

  if (mode === 'undo') {
    undoStatic = ['Add Mug', 'Qty +1'];
    if (p1 < 0.95) {
      flying = { label: 'GiftWrap', from: [-2.55, slotY(3), 0.25], to: [2.55, slotY(0), 0.25], prog: p1, color: '#f9a8d4' };
    } else {
      redoStatic.push('GiftWrap');
    }
    if (p2 < 0.05) {
      undoStatic.push('Coupon10');
    } else if (p2 < 0.95) {
      flying2 = { label: 'Coupon10', from: [-2.55, slotY(2), 0.25], to: [2.55, slotY(1), 0.25], prog: p2, color: '#86efac' };
    } else {
      redoStatic.push('Coupon10');
    }
    cartTitle = p2 > 0.6 ? 'Cart: Mug + Qty +1' : p1 > 0.6 ? 'Cart: Mug + Qty + Coupon' : 'Cart: Mug + Qty + Coupon + Wrap';
  } else if (mode === 'redo') {
    undoStatic = ['Add Mug', 'Qty +1'];
    redoStatic = ['GiftWrap'];
    const rProg = ease(seg(t, 0.9, 3.6));
    if (rProg < 0.95) {
      flying = { label: 'Coupon10', from: [2.55, slotY(1), 0.25], to: [-2.55, slotY(2), 0.25], prog: rProg, color: '#86efac' };
    } else {
      undoStatic.push('Coupon10');
    }
    cartTitle = rProg > 0.6 ? 'Redo restored: + Coupon10' : 'Cart: Mug + Qty +1';
  } else {
    undoStatic = ['Add Mug', 'Qty +1'];
    const addHat = ease(seg(t, 0.7, 2.4));
    clearWipe = ease(seg(t, 2.1, 4.4));
    if (addHat < 0.95) {
      flying = { label: 'Add Hat', from: [0, 1.35, 0.25], to: [-2.55, slotY(2), 0.25], prog: addHat, color: '#c4b5fd' };
    } else {
      undoStatic.push('Add Hat');
    }
    redoStatic = ['GiftWrap', 'Coupon10'];
    cartTitle = addHat > 0.6 ? 'New edit forks -> Redo cleared!' : 'Cart: Mug + Qty +1';
  }

  const undoTop = undoStatic.length - 1;
  const redoCleared = clearWipe > 0.55;
  const redoTop = redoCleared ? -1 : redoStatic.length - 1;
  const redoFade = mode === 'fork' ? Math.max(0, 1 - seg(clearWipe, 0, 0.52)) : 1;
  const showClearedBadge = mode === 'fork' ? seg(clearWipe, 0.56, 1) : 0;

  return (
    <group>
      <Card
        position={[0, 1.56, 0]}
        w={3.65}
        h={0.68}
        color={mode === 'fork' && redoCleared ? '#fee2e2' : '#eff6ff'}
        border={mode === 'fork' && redoCleared ? '#ef4444' : '#3b82f6'}
        title={cartTitle}
        textColor={mode === 'fork' && redoCleared ? '#991b1b' : '#1e3a8a'}
        titleSize={0.19}
      />

      <StackWell x={-2.55} baseY={baseY} w={2.0} slotH={slotH} slots={4} title="undo_stack" titleY={0.86} topIdx={undoTop} showIndices={false} />
      <StackWell x={2.55} baseY={baseY} w={2.0} slotH={slotH} slots={4} title="redo_stack" titleY={0.86} topIdx={redoTop} showIndices={false} />

      {undoStatic.map((lab, k) => (
        <StackBlock key={`u-${lab}`} x={-2.55} y={slotY(k)} w={1.75} h={0.4} color="#dbeafe" border="#3b82f6" label={lab} />
      ))}

      {redoStatic.map((lab, k) => (
        <StackBlock
          key={`r-${lab}`}
          x={2.55}
          y={slotY(k) - clearWipe * 0.16}
          w={1.75}
          h={0.4}
          color={mode === 'fork' && clearWipe > 0.15 ? '#fca5a5' : '#fef3c7'}
          border={mode === 'fork' && clearWipe > 0.15 ? '#ef4444' : '#f59e0b'}
          label={lab}
          opacity={redoFade}
        />
      ))}

      {flying && (
        <StackBlock
          x={lerp(flying.from[0], flying.to[0], flying.prog)}
          y={lerp(flying.from[1], flying.to[1], flying.prog) + Math.sin(flying.prog * Math.PI) * 0.72}
          z={0.3}
          w={1.75}
          h={0.4}
          color={flying.color}
          border="#2563eb"
          label={flying.label}
        />
      )}
      {flying2 && (
        <StackBlock
          x={lerp(flying2.from[0], flying2.to[0], flying2.prog)}
          y={lerp(flying2.from[1], flying2.to[1], flying2.prog) + Math.sin(flying2.prog * Math.PI) * 0.72}
          z={0.3}
          w={1.75}
          h={0.4}
          color={flying2.color}
          border="#16a34a"
          label={flying2.label}
        />
      )}

      {showClearedBadge > 0.25 && (
        <group position={[2.55, -0.55, 0.35]}>
          <CrossMark position={[0, 0.3, 0]} scale={0.7 * showClearedBadge} />
          <Label position={[0, -0.3, 0]} size={0.19} color="#b91c1c">
            redo_stack.clear()
          </Label>
        </group>
      )}

      <Label position={[0, -1.94, 0]} size={0.19} color="#475569">
        Undo moves top to redo_stack · Redo restores it · New edit clears redo
      </Label>
    </group>
  );
}

export function UndoRedoMovie() {
  const [mode, setMode] = useState<UndoRedoMode>('undo');
  return (
    <Movie3D
      duration={5.4}
      camera={[0, 0.7, 10.2]}
      caption={() =>
        mode === 'undo'
          ? 'Undo pops from undo_stack and pushes straight onto redo_stack'
          : mode === 'redo'
            ? 'Redo pops from redo_stack and pushes back onto undo_stack'
            : 'A brand-new edit pushes to undo_stack and clears redo_stack immediately'
      }
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Choose cart history action">
            <button type="button" aria-pressed={mode === 'undo'} onClick={() => setMode('undo')}>
              Undo (undo → redo)
            </button>
            <button type="button" aria-pressed={mode === 'redo'} onClick={() => setMode('redo')}>
              Redo (redo → undo)
            </button>
            <button type="button" aria-pressed={mode === 'fork'} onClick={() => setMode('fork')}>
              New edit clears redo
            </button>
          </div>
          <p className="m3d-controls__note">
            Also open the Try Undo / Redo tab above to drive both stacks with your own cart clicks.
          </p>
        </>
      }
    >
      <UndoRedoScene mode={mode} />
    </Movie3D>
  );
}

/* ---------- 6. Balanced brackets and the call stack (INTERACTIVE #3) ---------- */
type BracketCaseKey = 'valid' | 'mismatch' | 'unclosed';

const BRACKET_CASES: Record<BracketCaseKey, { chars: string[]; label: string }> = {
  valid: { chars: ['(', '[', '{', '}', ']', ')'], label: '"([{}])"' },
  mismatch: { chars: ['(', '[', ')', ']'], label: '"([)]"' },
  unclosed: { chars: ['(', '(', ')'], label: '"(()"' },
};

const MATCH_OPEN: Record<string, string> = { ')': '(', ']': '[', '}': '{' };

interface BracketStepState {
  stack: string[];
  action: string;
  failed: boolean;
  valid: boolean;
  failAt?: number;
}

function evalBracketsUpTo(chars: string[], limit: number): BracketStepState {
  const stack: string[] = [];
  let action = 'Scan starts with empty stack';
  for (let i = 0; i <= limit && i < chars.length; i++) {
    const ch = chars[i];
    if (ch === '(' || ch === '[' || ch === '{') {
      stack.push(ch);
      action = `i=${i} '${ch}': opener -> push('${ch}')`;
    } else {
      const need = MATCH_OPEN[ch];
      const top = stack[stack.length - 1];
      if (!top || top !== need) {
        return {
          stack: [...stack],
          action: `i=${i} '${ch}': top is '${top ?? 'empty'}' != '${need}'`,
          failed: true,
          valid: false,
          failAt: i,
        };
      }
      stack.pop();
      action = `i=${i} '${ch}': matches top '${top}' -> pop()`;
    }
  }
  const atEnd = limit >= chars.length - 1;
  if (atEnd && stack.length > 0) {
    return {
      stack,
      action: `EOF: '${stack.join('')}' still on stack!`,
      failed: true,
      valid: false,
    };
  }
  return { stack, action, failed: false, valid: atEnd && stack.length === 0 };
}

function BracketsScene({ caseKey }: { caseKey: BracketCaseKey }) {
  const t = useSceneTime();
  const { chars, label } = BRACKET_CASES[caseKey];
  const n = chars.length;
  const raw = seg(t, 0.5, 5.1) * n;
  const stepIdx = Math.min(n - 1, Math.floor(raw));
  const started = t >= 0.5;
  const state = started ? evalBracketsUpTo(chars, stepIdx) : { stack: [], action: `Ready to scan ${label}`, failed: false, valid: false };
  const finished = t >= 5.1;

  const xStart = -((n - 1) * 0.96) / 2;
  const xAt = (k: number) => xStart + k * 0.96;
  const baseY = -1.65;
  const slotH = 0.5;
  const slotY = (k: number) => baseY + slotH / 2 + k * slotH;

  return (
    <group>
      <Label position={[0, 1.88, 0]} size={0.21} color="#1e293b">
        {`Scanning ${label}  ·  push openers, match closers on top`}
      </Label>

      {chars.map((ch, k) => {
        const visited = started && k <= stepIdx;
        const active = started && k === stepIdx;
        const isErr = state.failAt === k;
        return (
          <ArrayToken
            key={k}
            x={xAt(k)}
            y={1.12}
            w={0.82}
            h={0.62}
            value={ch}
            index={k}
            color={isErr ? '#fca5a5' : active ? '#fde68a' : visited ? '#dbeafe' : '#f1f5f9'}
            border={isErr ? '#dc2626' : active ? '#d97706' : undefined}
            textColor={isErr ? '#991b1b' : INK}
          />
        );
      })}

      {started && (
        <group position={[xAt(state.failAt ?? stepIdx), 1.56, 0.25]}>
          <mesh rotation={[0, 0, Math.PI]}>
            <coneGeometry args={[0.11, 0.22, 12]} />
            <meshStandardMaterial color={state.failed ? '#dc2626' : '#2563eb'} />
          </mesh>
        </group>
      )}

      <StackWell x={-1.9} baseY={baseY} w={1.8} slotH={slotH} slots={3} title="Bracket Stack" topIdx={state.stack.length - 1} />

      {state.stack.map((ch, k) => (
        <StackBlock
          key={`${k}-${ch}`}
          x={-1.9}
          y={slotY(k)}
          w={1.55}
          h={0.42}
          color={state.failed ? '#fca5a5' : '#bfdbfe'}
          border={state.failed ? '#dc2626' : '#2563eb'}
          label={ch}
          textColor={state.failed ? '#991b1b' : '#1e3a8a'}
        />
      ))}

      <Card
        position={[2.0, -0.68, 0]}
        w={3.75}
        h={1.25}
        color={state.failed ? '#fee2e2' : state.valid && finished ? '#dcfce7' : '#eff6ff'}
        border={state.failed ? '#ef4444' : state.valid && finished ? '#16a34a' : '#3b82f6'}
        title={state.failed ? 'Invalid Nesting' : state.valid && finished ? 'Balanced -> Valid!' : 'Checking Pairs...'}
        sub={state.action}
        textColor={state.failed ? '#991b1b' : state.valid && finished ? '#14532d' : '#1e3a8a'}
        titleSize={0.22}
        subSize={0.18}
      />

      {state.valid && finished && <CheckMark position={[3.45, 0.22, 0.3]} scale={0.75} />}
      {state.failed && <CrossMark position={[3.45, 0.22, 0.3]} scale={0.75} />}
    </group>
  );
}

export function BracketsMovie() {
  const [caseKey, setCaseKey] = useState<BracketCaseKey>('valid');
  return (
    <Movie3D
      duration={5.8}
      camera={[0, 0.7, 10.2]}
      caption={() =>
        caseKey === 'valid'
          ? '"([{}])" pushes 3 openers, pops each matching closer, and finishes with an empty stack'
          : caseKey === 'mismatch'
            ? '"([)]" hits ) while [ sits on top -> immediate mismatch'
            : '"(()" finishes the loop with unclosed ( left on the stack -> must check empty!'
      }
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Choose bracket formula">
            <button type="button" aria-pressed={caseKey === 'valid'} onClick={() => setCaseKey('valid')}>
              "([{}])" valid
            </button>
            <button type="button" aria-pressed={caseKey === 'mismatch'} onClick={() => setCaseKey('mismatch')}>
              "([)]" mismatch
            </button>
            <button type="button" aria-pressed={caseKey === 'unclosed'} onClick={() => setCaseKey('unclosed')}>
              "(()" unclosed
            </button>
          </div>
          <p className="m3d-controls__note">
            Test valid nesting, mismatched pairs, and leftover openers; or try any string in the Bracket Checker tab.
          </p>
        </>
      }
    >
      <BracketsScene caseKey={caseKey} />
    </Movie3D>
  );
}

/* ---------- 7. Infix to postfix, then evaluate with a stack (INTERACTIVE #4) ---------- */
type ExprMode = 'eval' | 'shunt';

const POSTFIX_TOKENS = ['3', '4', '2', '*', '+'];
const INFIX_TOKENS = ['3', '+', '4', '*', '2'];

function PostfixEvalScene({ mode }: { mode: ExprMode }) {
  const t = useSceneTime();
  const baseY = -1.6;
  const slotH = 0.54;
  const slotY = (k: number) => baseY + slotH / 2 + k * slotH;

  if (mode === 'eval') {
    const phase = seg(t, 0.5, 5.6) * 5;
    const step = Math.min(4, Math.floor(phase));
    const local = phase - step;
    const started = t >= 0.5;

    let stackVals: string[] = [];
    let aluTitle = 'Wait for operator';
    let aluSub = 'Push numbers onto stack';
    let aluSpin = 0;

    if (started) {
      if (step === 0) {
        stackVals = ['3'];
        aluTitle = "Read '3' -> push(3)";
        aluSub = 'Stack: [3]';
      } else if (step === 1) {
        stackVals = ['3', '4'];
        aluTitle = "Read '4' -> push(4)";
        aluSub = 'Stack: [3, 4]';
      } else if (step === 2) {
        stackVals = ['3', '4', '2'];
        aluTitle = "Read '2' -> push(2)";
        aluSub = 'Stack: [3, 4, 2]';
      } else if (step === 3) {
        stackVals = local > 0.65 ? ['3', '8'] : ['3'];
        aluTitle = 'Pop 2 & 4 -> 4 * 2 = 8';
        aluSub = local > 0.65 ? 'Push 8 -> [3, 8]' : 'Evaluating *';
        aluSpin = local * 10;
      } else {
        stackVals = local > 0.65 ? ['11'] : [];
        aluTitle = 'Pop 8 & 3 -> 3 + 8 = 11';
        aluSub = local > 0.65 ? 'Final answer: 11' : 'Evaluating +';
        aluSpin = local * 10;
      }
    }

    return (
      <group>
        <Label position={[0, 1.88, 0]} size={0.2} color="#1e293b">
          {'Infix: 3 + 4 * 2   ->   Postfix: 3 4 2 * +'}
        </Label>

        {POSTFIX_TOKENS.map((tok, k) => {
          const active = started && k === step;
          const seen = started && k < step;
          return (
            <ArrayToken
              key={k}
              x={-2.0 + k * 1.0}
              y={1.15}
              w={0.82}
              h={0.58}
              value={tok}
              color={active ? '#fde68a' : seen ? '#dcfce7' : '#f1f5f9'}
              border={active ? '#f59e0b' : undefined}
            />
          );
        })}

        {started && (
          <group position={[-2.0 + step * 1.0, 1.56, 0.25]}>
            <mesh rotation={[0, 0, Math.PI]}>
              <coneGeometry args={[0.1, 0.2, 10]} />
              <meshStandardMaterial color="#d97706" />
            </mesh>
          </group>
        )}

        <StackWell x={-2.15} baseY={baseY} w={1.95} slotH={slotH} slots={3} title="Value Stack" topIdx={stackVals.length - 1} />
        {stackVals.map((v, k) => (
          <StackBlock
            key={`${k}-${v}`}
            x={-2.15}
            y={slotY(k)}
            w={1.7}
            h={0.44}
            color={v === '11' ? '#4ade80' : v === '8' ? '#fde68a' : '#bfdbfe'}
            border={v === '11' ? '#16a34a' : '#3b82f6'}
            label={v}
          />
        ))}

        <ToolPod
          position={[2.0, -0.58, 0]}
          label={aluTitle}
          sub={aluSub}
          color={step === 4 && local > 0.65 ? '#dcfce7' : '#fef3c7'}
          border={step === 4 && local > 0.65 ? '#16a34a' : '#f59e0b'}
          textColor={step === 4 && local > 0.65 ? '#14532d' : '#92400e'}
          w={3.45}
          h={1.2}
          spin={aluSpin}
          glow={aluSpin > 0 ? 0.35 : 0}
        />

        {step === 4 && local > 0.7 && <CheckMark position={[3.35, 0.25, 0.3]} scale={0.75} />}
      </group>
    );
  }

  // Shunting-yard operator stack mode: 3 + 4 * 2 -> 3 4 2 * +
  const phase = seg(t, 0.5, 5.6) * 6;
  const step = Math.min(5, Math.floor(phase));
  const started = t >= 0.5;
  let opStack: string[] = [];
  let output: string[] = [];
  let note = 'Precedence: * binds tighter than +';

  if (started) {
    if (step === 0) {
      output = ['3'];
      note = "'3' is a number -> send to output";
    } else if (step === 1) {
      opStack = ['+'];
      output = ['3'];
      note = "'+' pushes to operator stack";
    } else if (step === 2) {
      opStack = ['+'];
      output = ['3', '4'];
      note = "'4' goes to output";
    } else if (step === 3) {
      opStack = ['+', '*'];
      output = ['3', '4'];
      note = "'*' beats '+' -> '*' stacks above '+'";
    } else if (step === 4) {
      opStack = ['+', '*'];
      output = ['3', '4', '2'];
      note = "'2' goes to output";
    } else {
      opStack = [];
      output = ['3', '4', '2', '*', '+'];
      note = "EOF: pop '*' then '+' -> 3 4 2 * +";
    }
  }

  return (
    <group>
      <Label position={[0, 1.88, 0]} size={0.2} color="#1e293b">
        {'Shunting-yard: operator stack converts 3 + 4 * 2'}
      </Label>

      {INFIX_TOKENS.map((tok, k) => {
        const active = started && k === Math.min(4, step);
        const seen = started && k < step;
        return (
          <ArrayToken
            key={k}
            x={-2.0 + k * 1.0}
            y={1.15}
            w={0.82}
            h={0.58}
            value={tok}
            color={active ? '#fde68a' : seen ? '#dbeafe' : '#f1f5f9'}
            border={active ? '#f59e0b' : undefined}
          />
        );
      })}

      <StackWell x={-2.25} baseY={baseY} w={1.85} slotH={slotH} slots={3} title="Operator Stack" topIdx={opStack.length - 1} />
      {opStack.map((op, k) => (
        <StackBlock key={`${k}-${op}`} x={-2.25} y={slotY(k)} w={1.6} h={0.44} color="#fde68a" border="#f59e0b" label={op} />
      ))}

      <Label position={[2.0, 0.2, 0]} size={0.2} color="#15803d">
        Postfix Output
      </Label>
      {POSTFIX_TOKENS.map((_, k) => {
        const v = output[k];
        return (
          <ArrayToken
            key={k}
            x={0.3 + k * 0.84}
            y={-0.38}
            w={0.74}
            h={0.58}
            value={v ?? '_'}
            color={v ? '#dcfce7' : '#f1f5f9'}
            border={v ? '#16a34a' : undefined}
            opacity={v ? 1 : 0.45}
          />
        );
      })}

      <Card
        position={[2.0, -1.42, 0]}
        w={3.8}
        h={0.72}
        color={step === 5 ? '#dcfce7' : '#eff6ff'}
        border={step === 5 ? '#16a34a' : '#3b82f6'}
        title={note}
        textColor={step === 5 ? '#14532d' : '#1e3a8a'}
        titleSize={0.18}
      />
    </group>
  );
}

export function PostfixEvalMovie() {
  const [mode, setMode] = useState<ExprMode>('eval');
  return (
    <Movie3D
      duration={6.0}
      camera={[0, 0.7, 10.2]}
      caption={() =>
        mode === 'eval'
          ? 'Postfix evaluation: push numbers, pop two operands at * (4*2=8) and + (3+8=11)'
          : 'Shunting-yard: * stacks above + because * has higher precedence -> 3 4 2 * +'
      }
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Choose expression phase">
            <button type="button" aria-pressed={mode === 'eval'} onClick={() => setMode('eval')}>
              Evaluate postfix: 3 4 2 * +
            </button>
            <button type="button" aria-pressed={mode === 'shunt'} onClick={() => setMode('shunt')}>
              Convert infix: 3 + 4 * 2
            </button>
          </div>
          <p className="m3d-controls__note">
            Compare converting infix to postfix with an operator stack vs evaluating postfix with a number stack.
          </p>
        </>
      }
    >
      <PostfixEvalScene mode={mode} />
    </Movie3D>
  );
}

/* ---------- 8. A monotonic stack finds the next cheaper day ---------- */
const PRICES = [80, 65, 70, 50, 60];

interface MonoFrame {
  day: number;
  stack: number[];
  ans: (number | null)[];
  note: string;
  popped: number[];
}

const MONO_FRAMES: MonoFrame[] = [
  { day: 0, stack: [0], ans: [null, null, null, null, null], note: 'Day 0 ($80): push d0 -> wait', popped: [] },
  { day: 1, stack: [1], ans: [65, null, null, null, null], note: 'Day 1 ($65 < 80): pop d0 (ans=65), push d1', popped: [0] },
  { day: 2, stack: [1, 2], ans: [65, null, null, null, null], note: 'Day 2 ($70 > 65): push d2 -> increasing', popped: [] },
  { day: 3, stack: [3], ans: [65, 50, 50, null, null], note: 'Day 3 ($50): pops d2 AND d1 -> ans=50!', popped: [2, 1] },
  { day: 4, stack: [3, 4], ans: [65, 50, 50, null, null], note: 'Day 4 ($60 > 50): push d4 -> O(n) done', popped: [] },
];

function MonotonicStackScene() {
  const t = useSceneTime();
  const raw = seg(t, 0.4, 5.8) * MONO_FRAMES.length;
  const idx = Math.min(MONO_FRAMES.length - 1, Math.floor(raw));
  const started = t >= 0.4;
  const frame = started
    ? MONO_FRAMES[idx]
    : { day: -1, stack: [], ans: [null, null, null, null, null], note: 'Scan days 0..4 once in O(n)', popped: [] };

  const xAt = (k: number) => -3.65 + k * 0.94;
  const baseY = -1.55;
  const slotH = 0.56;
  const slotY = (k: number) => baseY + slotH / 2 + k * slotH;

  return (
    <group>
      <Label position={[-1.75, 1.88, 0]} size={0.2} color="#1e293b">
        Daily Prices [80, 65, 70, 50, 60]
      </Label>

      {PRICES.map((p, k) => {
        const isCur = k === frame.day;
        const onStack = frame.stack.includes(k);
        const solved = frame.ans[k] !== null;
        return (
          <ArrayToken
            key={k}
            x={xAt(k)}
            y={1.12}
            w={0.82}
            h={0.62}
            value={`$${p}`}
            index={`d${k}`}
            color={isCur ? '#fde68a' : solved ? '#dcfce7' : onStack ? '#dbeafe' : '#f1f5f9'}
            border={isCur ? '#db2777' : solved ? '#16a34a' : undefined}
          />
        );
      })}

      {started && (
        <group position={[xAt(frame.day), 1.56, 0.25]}>
          <mesh rotation={[0, 0, Math.PI]}>
            <coneGeometry args={[0.11, 0.22, 12]} />
            <meshStandardMaterial color="#db2777" />
          </mesh>
        </group>
      )}

      <Label position={[-1.75, 0.14, 0]} size={0.19} color="#15803d">
        next_smaller[day] output
      </Label>
      {frame.ans.map((a, k) => {
        const justPopped = frame.popped.includes(k);
        return (
          <ArrayToken
            key={k}
            x={xAt(k)}
            y={-0.42}
            w={0.82}
            h={0.58}
            value={a !== null ? `$${a}` : '—'}
            index={`ans[${k}]`}
            color={justPopped ? '#86efac' : a !== null ? '#dcfce7' : '#f1f5f9'}
            border={justPopped ? '#16a34a' : undefined}
          />
        );
      })}

      <Card
        position={[-1.75, -1.55, 0]}
        w={4.55}
        h={0.76}
        color={frame.popped.length > 0 ? '#dcfce7' : '#eff6ff'}
        border={frame.popped.length > 0 ? '#16a34a' : '#3b82f6'}
        title={frame.note}
        textColor={frame.popped.length > 0 ? '#14532d' : '#1e3a8a'}
        titleSize={0.18}
      />

      <StackWell x={2.4} baseY={baseY} w={2.15} slotH={slotH} slots={3} title="Monotonic Stack" topIdx={frame.stack.length - 1} showIndices={false} />
      {frame.stack.map((dayIdx, k) => (
        <StackBlock
          key={dayIdx}
          x={2.4}
          y={slotY(k)}
          w={1.9}
          h={0.46}
          color={dayIdx === frame.day ? '#fde68a' : '#dbeafe'}
          border={dayIdx === frame.day ? '#f59e0b' : '#2563eb'}
          label={`d${dayIdx}: $${PRICES[dayIdx]}`}
        />
      ))}

      <Label position={[2.4, -1.94, 0]} size={0.18} color="#475569">
        {`Each day pushes <=1x, pops <=1x -> O(n)`}
      </Label>
    </group>
  );
}

/* ---------- 9. Empty pops, leftovers and the wrong end ---------- */
function StackPitfallsScene() {
  const t = useSceneTime();
  const pulse = ease(seg(t, 0.5, 4.5));
  const shift = (t * 0.7) % 1;

  return (
    <group>
      {/* Left: Empty pop / peek */}
      <group position={[-2.95, 0, 0]}>
        <RoundedBox args={[2.75, 3.3, 0.08]} radius={0.12} position={[0, 0, -0.22]}>
          <meshStandardMaterial color="#fef2f2" />
        </RoundedBox>
        <Label position={[0, 1.38, 0.1]} size={0.2} color="#991b1b">
          1. Empty pop / peek
        </Label>
        <StackWell x={-0.15} baseY={-0.92} w={1.45} slotH={0.48} slots={3} topIdx={-1} showIndices={false} topLabel="size=0" />
        <Packet position={[-0.15, lerp(0.85, -0.7, Math.sin(shift * Math.PI)), 0.25]} color="#ef4444" radius={0.12} />
        <CrossMark position={[-0.15, -0.35, 0.3]} scale={0.62 * Math.max(0.3, pulse)} />
        <Label position={[0, -1.38, 0.1]} size={0.18} color="#b91c1c">
          Guard len(stack) &gt; 0 first
        </Label>
      </group>

      {/* Center: Leftover openers */}
      <group position={[0, 0, 0]}>
        <RoundedBox args={[2.75, 3.3, 0.08]} radius={0.12} position={[0, 0, -0.22]}>
          <meshStandardMaterial color="#fffbeb" />
        </RoundedBox>
        <Label position={[0, 1.38, 0.1]} size={0.2} color="#92400e">
          2. Leftover openers
        </Label>
        <Label position={[0, 0.94, 0.1]} size={0.19} color="#78350f">
          {'Input: "( ( )" at EOF'}
        </Label>
        <StackWell x={-0.15} baseY={-0.92} w={1.45} slotH={0.48} slots={3} topIdx={0} showIndices={false} topLabel="len=1" />
        <StackBlock x={-0.15} y={-0.68} w={1.25} h={0.38} color="#fde68a" border="#d97706" label="'(' left!" />
        <CrossMark position={[0.75, 0.15, 0.3]} scale={0.58 * Math.max(0.3, pulse)} />
        <Label position={[0, -1.38, 0.1]} size={0.18} color="#92400e">
          Must check len == 0 at end
        </Label>
      </group>

      {/* Right: Wrong array end */}
      <group position={[2.95, 0, 0]}>
        <RoundedBox args={[2.75, 3.3, 0.08]} radius={0.12} position={[0, 0, -0.22]}>
          <meshStandardMaterial color="#fef2f2" />
        </RoundedBox>
        <Label position={[0, 1.38, 0.1]} size={0.2} color="#991b1b">
          3. Wrong array end
        </Label>
        <Label position={[0, 0.94, 0.1]} size={0.18} color="#b91c1c">
          insert(0) shifts O(n)!
        </Label>
        {['A', 'B', 'C'].map((ch, k) => (
          <ArrayToken
            key={ch}
            x={-0.7 + k * 0.62 + shift * 0.34}
            y={0.12}
            w={0.5}
            h={0.52}
            value={ch}
            color="#fca5a5"
            border="#ef4444"
          />
        ))}
        <ArrowHead position={[0.92, -0.35, 0.2]} angle={0} color="#dc2626" scale={0.65} />
        <Label position={[0, -1.38, 0.1]} size={0.18} color="#15803d">
          Use tail append() / pop()
        </Label>
      </group>
    </group>
  );
}

/* ---------- 10. Touch only the top ---------- */
const STACK_RECAP = [
  { x: -2.95, title: '1. O(1) LIFO Top', sub: 'Undo/redo & DFS', color: '#dbeafe', border: '#3b82f6' },
  { x: 0, title: '2. Nesting & Math', sub: 'Brackets & postfix', color: '#fef3c7', border: '#f59e0b' },
  { x: 2.95, title: '3. Monotonic Stack', sub: 'O(n) next-smaller', color: '#dcfce7', border: '#16a34a' },
];

function StackRecapScene() {
  const t = useSceneTime();
  const cyc = (t * 0.45) % 1;
  const topActive = cyc < 0.5 ? ease(cyc * 2) : 1 - ease((cyc - 0.5) * 2);
  const fly = (t * 0.35) % 1;
  const baseY = -1.55;
  const slotH = 0.48;
  const slotY = (k: number) => baseY + slotH / 2 + k * slotH;

  return (
    <group>
      {STACK_RECAP.map((c, k) => (
        <group key={c.title}>
          <Card
            position={[c.x, 1.12, 0]}
            w={2.65}
            h={1.12}
            color={c.color}
            border={c.border}
            title={c.title}
            sub={c.sub}
            titleSize={0.21}
            subSize={0.18}
            glow={Math.floor(fly * 3) === k ? 0.25 : 0}
          />
          <Line points={[[c.x, 0.52, 0], [lerp(c.x, 0, 0.65), -0.05, 0]]} color="#94a3b8" lineWidth={2} />
        </group>
      ))}

      <StackWell x={-0.15} baseY={baseY} w={2.1} slotH={slotH} slots={3} title="Touch only the top -> O(1)" titleY={-1.92} topIdx={topActive > 0.4 ? 2 : 1} showIndices={false} />
      <StackBlock x={-0.15} y={slotY(0)} w={1.85} h={0.4} color="#dbeafe" border="#3b82f6" label="Undo / Frame 0" />
      <StackBlock x={-0.15} y={slotY(1)} w={1.85} h={0.4} color="#fef3c7" border="#f59e0b" label="Bracket / 4*2" />
      <StackBlock
        x={-0.15}
        y={lerp(0.06, slotY(2), topActive)}
        w={1.85}
        h={0.4}
        color="#86efac"
        border="#16a34a"
        label="Top O(1)"
        opacity={Math.max(0.15, topActive)}
      />

      <Packet position={[lerp(STACK_RECAP[Math.floor(fly * 3)].x, -0.15, (fly * 3) % 1), lerp(0.52, -0.35, (fly * 3) % 1), 0.25]} color="#3b82f6" radius={0.12} />
    </group>
  );
}

/* ---------- exported static-timeline movies ---------- */
export const ReplayVsStackMovie = () => (
  <Movie3D
    duration={5.6}
    camera={[0, 0.7, 10.2]}
    caption={(t) =>
      t < 2.2
        ? 'Version 1 wipes the cart and replays 49 edits for one Undo (O(n))'
        : 'A stack touches only the top edit (#50) and reverses it in O(1)'
    }
  >
    <ReplayVsStackScene />
  </Movie3D>
);

export const PushActionMovie = () => (
  <Movie3D
    duration={5.2}
    camera={[0, 0.7, 10.2]}
    caption={(t) =>
      t < 2.4
        ? 'push(GiftWrap) sends the 4th edit straight to the top of the stack'
        : 'Earlier edits stay untouched below while GiftWrap becomes top in O(1)'
    }
  >
    <PushActionScene />
  </Movie3D>
);

export const PopUndoMovie = () => (
  <Movie3D
    duration={5.6}
    camera={[0, 0.7, 10.2]}
    caption={(t) =>
      t < 2.5
        ? 'undo_stack.pop() lifts GiftWrap off the top'
        : 'Cart runs the inverse (remove wrap) and exposes Coupon10 in O(1)'
    }
  >
    <PopUndoScene />
  </Movie3D>
);

export const MonotonicStackMovie = () => (
  <Movie3D
    duration={6.2}
    camera={[0, 0.7, 10.2]}
    caption={(t) =>
      t < 2.6
        ? 'Day 1 ($65 < 80) pops waiting day 0 and fills ans[0] = $65'
        : 'Day 3 ($50) pops both $70 and $65 at once — every item enters and leaves at most once'
    }
  >
    <MonotonicStackScene />
  </Movie3D>
);

export const StackPitfallsMovie = () => (
  <Movie3D
    duration={5.2}
    camera={[0, 0.7, 10.2]}
    caption={() => 'Guard empty stacks, verify len == 0 at EOF, and push/pop at the array tail'}
  >
    <StackPitfallsScene />
  </Movie3D>
);

export const StackRecapMovie = () => (
  <Movie3D
    duration={5.0}
    camera={[0, 0.7, 10.2]}
    caption={() => 'Stacks power undo/redo, bracket matching, expression math, and O(n) monotonic scans'}
  >
    <StackRecapScene />
  </Movie3D>
);
