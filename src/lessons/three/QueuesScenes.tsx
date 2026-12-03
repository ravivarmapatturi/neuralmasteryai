import { Line, QuadraticBezierLine, RoundedBox, Text } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { FONT, ease, lerp, seg, useSceneTime } from './Movie3D';
import { ArrowHead, Card, CheckMark, CrossMark, INK, Label, MeterBar, Packet, ShieldBadge, type Vec3 } from './parts';

/* ---------- shared 3D building blocks for Queues ---------- */
function QueueCell({
  x,
  y,
  z = 0,
  value,
  index,
  w = 1.0,
  h = 0.68,
  color,
  border,
  textColor = INK,
  opacity = 1,
  glow = 0,
  sub,
}: {
  x: number;
  y: number;
  z?: number;
  value: string | number;
  index?: number | string;
  w?: number;
  h?: number;
  color: string;
  border?: string;
  textColor?: string;
  opacity?: number;
  glow?: number;
  sub?: string;
}) {
  if (opacity <= 0.02) return null;
  return (
    <group position={[x, y, z]}>
      {border && (
        <RoundedBox args={[w + 0.06, h + 0.06, 0.28]} radius={0.07} position={[0, 0, -0.02]}>
          <meshStandardMaterial color={border} transparent opacity={opacity} />
        </RoundedBox>
      )}
      <RoundedBox args={[w, h, 0.36]} radius={0.07}>
        <meshStandardMaterial color={color} transparent opacity={opacity} emissive={color} emissiveIntensity={glow} roughness={0.42} />
      </RoundedBox>
      <Text
        font={FONT}
        position={[0, 0, 0.2]}
        fontSize={Math.max(0.18, Math.min(0.24, w * 0.28))}
        color={textColor}
        anchorX="center"
        anchorY="middle"
        maxWidth={w - 0.1}
        fillOpacity={opacity}
      >
        {String(value)}
      </Text>
      {index !== undefined && (
        <Label position={[0, -h / 2 - 0.2, 0.08]} size={0.18} color="#64748b">
          {String(index)}
        </Label>
      )}
      {sub && (
        <Label position={[0, h / 2 + 0.2, 0.08]} size={0.18} color="#475569">
          {sub}
        </Label>
      )}
    </group>
  );
}

function QueueLane({ x = 0, y = 0.3, w = 5.8, h = 0.96 }: { x?: number; y?: number; w?: number; h?: number }) {
  return (
    <group position={[x, y, 0]}>
      <RoundedBox args={[w, 0.07, 0.45]} radius={0.02} position={[0, h / 2 + 0.06, 0]}>
        <meshStandardMaterial color="#94a3b8" roughness={0.5} />
      </RoundedBox>
      <RoundedBox args={[w, 0.07, 0.45]} radius={0.02} position={[0, -h / 2 - 0.06, 0]}>
        <meshStandardMaterial color="#94a3b8" roughness={0.5} />
      </RoundedBox>
      <RoundedBox args={[w, h + 0.08, 0.06]} radius={0.04} position={[0, 0, -0.24]}>
        <meshStandardMaterial color="#f1f5f9" transparent opacity={0.75} />
      </RoundedBox>
    </group>
  );
}

function PointerMarker({
  x,
  y,
  label,
  color = '#2563eb',
  pointUp = true,
}: {
  x: number;
  y: number;
  label: string;
  color?: string;
  pointUp?: boolean;
}) {
  return (
    <group position={[x, y, 0.22]}>
      <mesh position={[0, pointUp ? 0.16 : -0.16, 0]} rotation={[0, 0, pointUp ? 0 : Math.PI]}>
        <coneGeometry args={[0.11, 0.24, 12]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <Label position={[0, pointUp ? -0.1 : 0.12, 0]} size={0.19} color={color}>
        {label}
      </Label>
    </group>
  );
}

/* ---------- 1. An order queue that shifts the whole backlog ---------- */
const SHIFT_ORDERS = ['#101', '#102', '#103', '#104', '#105'];

function ArrayShiftProblemScene() {
  const t = useSceneTime();
  const pop1 = ease(seg(t, 0.5, 1.4));
  const shift1 = ease(seg(t, 1.5, 3.0));
  const pop2 = ease(seg(t, 3.3, 4.1));
  const shift2 = ease(seg(t, 4.1, 5.2));
  const xAt = (k: number) => -2.4 + k * 1.2;

  const totalShifts = Math.round(shift1 * 4 + shift2 * 3);
  const shifting = (shift1 > 0.05 && shift1 < 0.95) || (shift2 > 0.05 && shift2 < 0.95);

  return (
    <group>
      <Label position={[0, 1.84, 0]} size={0.2} color="#991b1b">
        Plain array: list.pop(0) forces every waiting order to slide left
      </Label>

      {/* Fixed index frame */}
      {[0, 1, 2, 3, 4].map((slot) => (
        <group key={slot} position={[xAt(slot), 0.62, -0.22]}>
          <RoundedBox args={[1.04, 0.82, 0.08]} radius={0.06}>
            <meshStandardMaterial color="#f1f5f9" />
          </RoundedBox>
          <Label position={[0, -0.66, 0.2]} size={0.18} color="#64748b">
            {`idx ${slot}`}
          </Label>
        </group>
      ))}

      {SHIFT_ORDERS.map((ord, k) => {
        let x = xAt(k);
        let y = 0.62;
        let op = 1;
        if (k === 0) {
          x = lerp(xAt(0), -3.85, pop1);
          y = lerp(0.62, 1.15, pop1);
          op = 1 - pop1;
        } else if (k === 1) {
          const base = lerp(xAt(1), xAt(0), shift1);
          x = pop2 > 0 ? lerp(base, -3.85, pop2) : base;
          y = pop2 > 0 ? lerp(0.62, 1.15, pop2) : 0.62;
          op = 1 - pop2;
        } else {
          x = xAt(k) - shift1 * 1.2 - shift2 * 1.2;
        }
        return (
          <QueueCell
            key={ord}
            x={x}
            y={y}
            z={0.05}
            w={0.94}
            h={0.68}
            value={ord}
            color={k <= 1 && (k === 0 ? pop1 > 0 : pop2 > 0) ? '#fca5a5' : shifting ? '#fee2e2' : '#dbeafe'}
            border={shifting ? '#ef4444' : '#3b82f6'}
            textColor={shifting ? '#991b1b' : '#1e3a8a'}
            opacity={op}
          />
        );
      })}

      {shifting && (
        <group position={[0.45, -0.32, 0.2]}>
          <ArrowHead position={[-1.4, 0, 0]} angle={Math.PI} color="#dc2626" scale={0.7} />
          <ArrowHead position={[0, 0, 0]} angle={Math.PI} color="#dc2626" scale={0.7} />
          <ArrowHead position={[1.4, 0, 0]} angle={Math.PI} color="#dc2626" scale={0.7} />
          <Label position={[0, -0.28, 0]} size={0.18} color="#b91c1c">
            O(n) shifts per dequeue!
          </Label>
        </group>
      )}

      <MeterBar
        position={[0, -1.2, 0]}
        w={6.2}
        h={0.28}
        fill={seg(t, 0.5, 5.2)}
        color="#ef4444"
        label={`Shifts so far: ${totalShifts} · 100,000 orders -> O(n^2) backlog!`}
        labelColor="#991b1b"
        labelSize={0.19}
      />
    </group>
  );
}

/* ---------- 2. First in, first out (INTERACTIVE #1) ---------- */
type FifoOp = 'flow' | 'enqueue' | 'dequeue';

function FifoQueueScene({ mode }: { mode: FifoOp }) {
  const t = useSceneTime();
  const xAt = (k: number) => -2.2 + k * 1.1;

  const arrProg = mode === 'flow' ? ease(seg(t, 0.4, 2.2)) : mode === 'enqueue' ? ease(seg(t, 0.8, 3.2)) : 1;
  const depProg = mode === 'flow' ? ease(seg(t, 2.6, 4.6)) : mode === 'dequeue' ? ease(seg(t, 0.8, 3.4)) : 0;

  const headIdx = depProg > 0.55 ? 1 : 0;
  const tailIdx = mode === 'enqueue' ? (arrProg > 0.55 ? 4 : 3) : 3;

  return (
    <group>
      <Label position={[-2.15, 1.48, 0]} size={0.19} color="#15803d">
        {'<- Front (head) dequeue O(1)'}
      </Label>
      <Label position={[2.15, 1.48, 0]} size={0.19} color="#1d4ed8">
        {'Rear (tail) enqueue O(1) <-'}
      </Label>

      <QueueLane x={0} y={0.35} w={5.6} h={0.95} />

      {/* #101 at slot 0 */}
      <QueueCell
        x={lerp(xAt(0), -3.85, depProg)}
        y={0.35}
        w={0.94}
        h={0.68}
        value="#101"
        color={depProg > 0.2 ? '#86efac' : '#dbeafe'}
        border="#16a34a"
        opacity={1 - seg(depProg, 0.65, 1)}
      />

      {/* #102, #103 stay stationary in O(1) */}
      <QueueCell x={xAt(1)} y={0.35} w={0.94} h={0.68} value="#102" color={headIdx === 1 ? '#86efac' : '#dbeafe'} border={headIdx === 1 ? '#16a34a' : '#3b82f6'} />
      <QueueCell x={xAt(2)} y={0.35} w={0.94} h={0.68} value="#103" color="#dbeafe" border="#3b82f6" />

      {/* #104 in flow arrives into slot 3; otherwise sits at slot 3 */}
      <QueueCell
        x={mode === 'flow' ? lerp(3.75, xAt(3), arrProg) : xAt(3)}
        y={0.35}
        w={0.94}
        h={0.68}
        value="#104"
        color="#fde68a"
        border="#f59e0b"
        opacity={mode === 'flow' ? Math.max(0.1, arrProg) : 1}
      />

      {/* #105 in enqueue mode enters slot 4 */}
      {mode === 'enqueue' && arrProg > 0.05 && (
        <QueueCell
          x={lerp(3.85, xAt(4), arrProg)}
          y={0.35}
          w={0.94}
          h={0.68}
          value="#105"
          color="#bbf7d0"
          border="#16a34a"
          opacity={arrProg}
        />
      )}

      <PointerMarker x={xAt(headIdx)} y={-0.68} label={`head=${headIdx}`} color="#16a34a" pointUp />
      <PointerMarker x={xAt(tailIdx)} y={-1.18} label={`tail=${tailIdx}`} color="#2563eb" pointUp />

      <Label position={[0, -1.86, 0]} size={0.19} color="#334155">
        {depProg > 0.55
          ? 'head steps +1 to #102 in O(1); #102 and #103 never shifted'
          : 'Separate head and tail pointers keep both ends O(1)'}
      </Label>
    </group>
  );
}

export function FifoQueueMovie() {
  const [mode, setMode] = useState<FifoOp>('flow');
  return (
    <Movie3D
      duration={5.2}
      camera={[0, 0.7, 10.2]}
      caption={() =>
        mode === 'flow'
          ? 'First in, first out: #104 joins the rear while #101 leaves the front in O(1)'
          : mode === 'enqueue'
            ? 'enqueue(#105) writes at the rear and steps tail in O(1)'
            : 'dequeue() serves #101 from the front and steps head without shifting #102..#104'
      }
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Choose FIFO queue action">
            <button type="button" aria-pressed={mode === 'flow'} onClick={() => setMode('flow')}>
              Watch FIFO flow
            </button>
            <button type="button" aria-pressed={mode === 'enqueue'} onClick={() => setMode('enqueue')}>
              enqueue(#105)
            </button>
            <button type="button" aria-pressed={mode === 'dequeue'} onClick={() => setMode('dequeue')}>
              dequeue() front
            </button>
          </div>
          <p className="m3d-controls__note">
            Compare enqueueing at the rear vs dequeueing at the front — middle items never slide.
          </p>
        </>
      }
    >
      <FifoQueueScene mode={mode} />
    </Movie3D>
  );
}

/* ---------- 3. Step 1: enqueue at the rear, dequeue at the front ---------- */
function EnqueueDequeueScene() {
  const t = useSceneTime();
  const leave101 = ease(seg(t, 1.0, 2.8));
  const enter105 = ease(seg(t, 2.6, 4.4));
  const xAt = (k: number) => -2.2 + k * 1.1;

  return (
    <group>
      <Label position={[0, 1.78, 0]} size={0.2} color="#1e293b">
        {enter105 > 0.5
          ? 'FIFO order holds: [#102, #103, #104, #105]'
          : leave101 > 0.3
            ? '#101 exits front -> room opens without shifting #102..#104'
            : '4-slot order queue holding #101..#104'}
      </Label>

      <QueueLane x={0} y={0.42} w={5.85} h={1.02} />

      <QueueCell
        x={lerp(xAt(0), -3.85, leave101)}
        y={0.42}
        w={0.96}
        h={0.72}
        value="#101"
        color="#86efac"
        border="#16a34a"
        sub={leave101 > 0.2 ? 'ships!' : 'earliest'}
        opacity={1 - seg(leave101, 0.7, 1)}
      />

      <QueueCell x={xAt(1)} y={0.42} w={0.96} h={0.72} value="#102" color="#dbeafe" border="#3b82f6" />
      <QueueCell x={xAt(2)} y={0.42} w={0.96} h={0.72} value="#103" color="#dbeafe" border="#3b82f6" />
      <QueueCell x={xAt(3)} y={0.42} w={0.96} h={0.72} value="#104" color="#dbeafe" border="#3b82f6" />

      {enter105 > 0.05 && (
        <QueueCell
          x={lerp(3.85, xAt(4), enter105)}
          y={0.42}
          z={0.2}
          w={0.96}
          h={0.72}
          value="#105"
          color="#fde68a"
          border="#f59e0b"
          sub="new rear"
          opacity={enter105}
        />
      )}

      <Card
        position={[0, -1.25, 0]}
        w={5.8}
        h={0.92}
        color={enter105 > 0.8 ? '#dcfce7' : '#eff6ff'}
        border={enter105 > 0.8 ? '#16a34a' : '#3b82f6'}
        title={enter105 > 0.8 ? 'Queue: [#102, #103, #104, #105]' : 'Queue: [#101, #102, #103, #104]'}
        sub="0 memory shifts for #102, #103, or #104"
        textColor={enter105 > 0.8 ? '#14532d' : '#1e3a8a'}
        titleSize={0.2}
        subSize={0.18}
      />
    </group>
  );
}

/* ---------- 4. Step 2: a ring buffer fills toward the end ---------- */
function RingFillScene() {
  const t = useSceneTime();
  const put103 = ease(seg(t, 0.7, 2.2));
  const put104 = ease(seg(t, 2.6, 4.1));
  const wrapTail = ease(seg(t, 4.1, 5.1));
  const xAt = (k: number) => -2.1 + k * 1.4;

  const tailIdx = wrapTail > 0.5 ? 0 : put104 > 0.5 ? 3 : put103 > 0.5 ? 3 : 2;
  const tailX = wrapTail > 0 ? lerp(xAt(3), xAt(0), wrapTail) : put103 > 0.5 ? lerp(xAt(2), xAt(3), put103) : xAt(2);
  const size = 1 + (put103 > 0.7 ? 1 : 0) + (put104 > 0.7 ? 1 : 0);

  return (
    <group>
      <Label position={[0, 1.84, 0]} size={0.2} color="#1e293b">
        Fixed 4-slot array · #101 already dequeued from index 0
      </Label>

      {/* Slot 0 free behind head */}
      <QueueCell x={xAt(0)} y={0.35} w={1.18} h={0.82} index={0} value="_" color="#f1f5f9" border="#94a3b8" sub="free slot" opacity={0.75} />

      {/* Slot 1 holds #102 (head=1) */}
      <QueueCell x={xAt(1)} y={0.35} w={1.18} h={0.82} index={1} value="#102" color="#dbeafe" border="#2563eb" />

      {/* Slot 2 receives #103 */}
      <QueueCell
        x={xAt(2)}
        y={put103 > 0.1 && put103 < 0.9 ? lerp(1.45, 0.35, put103) : 0.35}
        w={1.18}
        h={0.82}
        index={2}
        value={put103 > 0.25 ? '#103' : '_'}
        color={put103 > 0.25 ? '#dcfce7' : '#f1f5f9'}
        border={put103 > 0.25 ? '#16a34a' : undefined}
      />

      {/* Slot 3 receives #104 */}
      <QueueCell
        x={xAt(3)}
        y={put104 > 0.1 && put104 < 0.9 ? lerp(1.45, 0.35, put104) : 0.35}
        w={1.18}
        h={0.82}
        index={3}
        value={put104 > 0.25 ? '#104' : '_'}
        color={put104 > 0.25 ? '#fde68a' : '#f1f5f9'}
        border={put104 > 0.25 ? '#f59e0b' : undefined}
      />

      {wrapTail > 0.2 && (
        <QuadraticBezierLine
          start={[xAt(3), 1.05, 0.2]}
          end={[xAt(0), 1.05, 0.2]}
          mid={[0, 1.65, 0.2]}
          color="#16a34a"
          lineWidth={2.5}
        />
      )}

      <PointerMarker x={xAt(1)} y={-0.68} label="head = 1" color="#2563eb" pointUp />
      <PointerMarker x={tailX} y={-1.14} label={`tail = ${tailIdx}`} color="#16a34a" pointUp />

      <Card
        position={[0, -1.88, 0]}
        w={6.4}
        h={0.54}
        color={wrapTail > 0.5 ? '#dcfce7' : '#eff6ff'}
        border={wrapTail > 0.5 ? '#16a34a' : '#3b82f6'}
        title={
          wrapTail > 0.5
            ? 'Slot 0 sits open behind head! tail wraps (3 + 1) % 4 = 0 · size = 3/4'
            : `Advancing head=1, tail=${tailIdx} keeps enqueue/dequeue O(1) · size=${size}/4`
        }
        textColor={wrapTail > 0.5 ? '#14532d' : '#1e3a8a'}
        titleSize={0.18}
      />
    </group>
  );
}

/* ---------- 5. Step 3: head and tail both wrap around (INTERACTIVE #2) ---------- */
type RingView = 'array' | 'circle';

const RING_POS: Vec3[] = [
  [-1.75, 1.05, 0], // slot 0 (top)
  [-0.55, -0.05, 0], // slot 1 (right)
  [-1.75, -1.15, 0], // slot 2 (bottom)
  [-2.95, -0.05, 0], // slot 3 (left)
];

function RingWrapScene({ view }: { view: RingView }) {
  const t = useSceneTime();
  const put105 = ease(seg(t, 0.6, 2.4));
  const pop102 = ease(seg(t, 2.9, 4.7));

  const enqueued = put105 > 0.55;
  const dequeued = pop102 > 0.55;
  const slot0Val = enqueued ? '#105' : '_';
  const slot1Val = dequeued ? '_' : '#102';
  const headIdx = dequeued ? 2 : 1;
  const tailIdx = enqueued ? 1 : 0;
  const size = 3 + (enqueued ? 1 : 0) - (dequeued ? 1 : 0);
  const fullNow = enqueued && !dequeued;

  if (view === 'circle') {
    const vals = [slot0Val, slot1Val, '#103', '#104'];
    return (
      <group>
        {/* Circular ring track */}
        <mesh position={[-1.75, -0.05, -0.15]}>
          <torusGeometry args={[1.1, 0.04, 10, 48]} />
          <meshStandardMaterial color="#94a3b8" />
        </mesh>

        {vals.map((val, k) => {
          const [rx, ry, rz] = RING_POS[k];
          const isHead = k === headIdx;
          const isTail = k === tailIdx;
          return (
            <QueueCell
              key={k}
              x={rx}
              y={ry}
              z={rz}
              w={1.04}
              h={0.72}
              value={val}
              color={val === '#105' ? '#86efac' : val === '_' ? '#f1f5f9' : '#dbeafe'}
              border={isHead && isTail ? '#dc2626' : isHead ? '#2563eb' : isTail ? '#16a34a' : undefined}
              sub={`slot ${k}${isHead ? ' · H' : ''}${isTail ? ' · T' : ''}`}
            />
          );
        })}

        <Label position={[2.05, 1.56, 0]} size={0.2} color="#1e293b">
          Modulo ring: next = (idx + 1) % 4
        </Label>

        <Card
          position={[2.05, 0.52, 0]}
          w={3.35}
          h={1.18}
          color={fullNow ? '#fef3c7' : '#dcfce7'}
          border={fullNow ? '#d97706' : '#16a34a'}
          title={fullNow ? 'head == tail == 1!' : dequeued ? 'Dequeued #102' : 'Both pointers wrap'}
          sub={fullNow ? 'size == 4 means FULL (not empty)' : `#105 at 0 · head=${headIdx}, tail=${tailIdx}`}
          textColor={fullNow ? '#92400e' : '#14532d'}
          titleSize={0.21}
          subSize={0.18}
        />

        <Card
          position={[2.05, -0.92, 0]}
          w={3.35}
          h={0.96}
          color="#eff6ff"
          border="#3b82f6"
          title={`size = ${size} / 4`}
          sub="(3 + 1) % 4 = 0 reuses slot 0"
          textColor="#1e3a8a"
          titleSize={0.21}
          subSize={0.18}
        />
      </group>
    );
  }

  const xAt = (k: number) => -2.1 + k * 1.4;
  const headX = lerp(xAt(1), xAt(2), pop102);
  const tailX = lerp(xAt(0), xAt(1), put105);

  return (
    <group>
      <Label position={[0, 1.88, 0]} size={0.2} color="#15803d">
        {'(3 + 1) % 4 = 0 wraps #105 into slot 0 · dequeue #102 moves head 1 -> 2'}
      </Label>

      <QuadraticBezierLine start={[xAt(3), 1.05, 0.15]} end={[xAt(0), 1.05, 0.15]} mid={[0, 1.56, 0.15]} color="#16a34a" lineWidth={2.5} />
      <ArrowHead position={[xAt(0) + 0.05, 1.05, 0.15]} angle={Math.PI} color="#16a34a" scale={0.6} />

      <QueueCell
        x={xAt(0)}
        y={put105 > 0.05 && put105 < 0.85 ? lerp(1.5, 0.35, put105) : 0.35}
        w={1.18}
        h={0.82}
        index={0}
        value={slot0Val}
        color={enqueued ? '#86efac' : '#f1f5f9'}
        border={enqueued ? '#16a34a' : undefined}
      />
      <QueueCell
        x={xAt(1)}
        y={0.35}
        w={1.18}
        h={0.82}
        index={1}
        value={slot1Val}
        color={dequeued ? '#f1f5f9' : '#dbeafe'}
        border={dequeued ? '#94a3b8' : '#2563eb'}
        opacity={dequeued ? 0.65 : 1}
      />
      <QueueCell x={xAt(2)} y={0.35} w={1.18} h={0.82} index={2} value="#103" color="#dbeafe" border="#3b82f6" />
      <QueueCell x={xAt(3)} y={0.35} w={1.18} h={0.82} index={3} value="#104" color="#dbeafe" border="#3b82f6" />

      <PointerMarker x={headX} y={-0.68} label={`head = ${headIdx}`} color="#2563eb" pointUp />
      <PointerMarker x={tailX} y={-1.14} label={`tail = ${tailIdx}`} color="#16a34a" pointUp />

      <Card
        position={[0, -1.88, 0]}
        w={6.4}
        h={0.54}
        color={fullNow ? '#fef3c7' : '#dcfce7'}
        border={fullNow ? '#f59e0b' : '#16a34a'}
        title={
          !enqueued
            ? 'tail wraps (3 + 1) % 4 = 0 to fill freed slot 0'
            : fullNow
              ? 'head == tail == 1 · size=4 distinguishes FULL from empty!'
              : `Dequeued #102: [#105, _, #103, #104] · size=${size}/4 · O(1)`
        }
        textColor={fullNow ? '#92400e' : '#14532d'}
        titleSize={0.18}
      />
    </group>
  );
}

export function RingWrapMovie() {
  const [view, setView] = useState<RingView>('array');
  return (
    <Movie3D
      duration={5.4}
      camera={[0, 0.7, 10.2]}
      caption={(t) =>
        t < 2.7
          ? '#105 writes at wrapped tail = 0, then tail advances to 1 == head (size = 4, FULL!)'
          : 'Dequeueing #102 advances head from 1 to 2 -> [#105, _, #103, #104] with zero shifts'
      }
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Switch ring buffer view">
            <button type="button" aria-pressed={view === 'array'} onClick={() => setView('array')}>
              Array view (wrap arrow)
            </button>
            <button type="button" aria-pressed={view === 'circle'} onClick={() => setView('circle')}>
              Circular ring view
            </button>
          </div>
          <p className="m3d-controls__note">
            Toggle between the backing array in RAM and the logical circular ring; or use the Try Ring Buffer tab.
          </p>
        </>
      }
    >
      <RingWrapScene view={view} />
    </Movie3D>
  );
}

/* ---------- 6. A sliding-log rate limiter on a deque (INTERACTIVE #3) ---------- */
type RateMode = 'accept' | 'reject';

function RateLimiterDequeScene({ mode }: { mode: RateMode }) {
  const t = useSceneTime();
  const popLeft = mode === 'accept' ? ease(seg(t, 0.8, 2.5)) : 0;
  const arrive = ease(seg(t, 2.3, 4.2));
  const xAt = (k: number) => -0.75 + k * 1.16;
  const nowS = mode === 'accept' ? 12 : 10;
  const cutoff = nowS - 10;

  return (
    <group>
      <Label position={[0, 1.84, 0]} size={0.2} color="#1e293b">
        {`Window: 10s · cutoff = ${nowS}s - 10s = ${cutoff}s · max 3 requests`}
      </Label>

      <Card
        position={[-3.15, 0.25, 0]}
        w={1.85}
        h={1.15}
        color="#eff6ff"
        border="#3b82f6"
        title="API Gateway"
        sub={`New req t=${nowS}s`}
        textColor="#1e3a8a"
        titleSize={0.21}
        subSize={0.18}
      />

      <QueueLane x={0.95} y={0.25} w={4.9} h={1.0} />
      <Label position={[-0.7, 1.08, 0]} size={0.18} color="#b91c1c">
        {'<- popleft()'}
      </Label>
      <Label position={[2.6, 1.08, 0]} size={0.18} color="#15803d">
        {'append() <-'}
      </Label>

      {/* t=1s */}
      <QueueCell
        x={lerp(xAt(0), -1.65, popLeft)}
        y={lerp(0.25, -0.72, popLeft)}
        w={1.02}
        h={0.72}
        value="t=1s"
        color={mode === 'accept' && popLeft > 0.1 ? '#fca5a5' : '#dbeafe'}
        border={mode === 'accept' && popLeft > 0.1 ? '#dc2626' : '#3b82f6'}
        sub={mode === 'accept' && popLeft > 0.1 ? '1 <= 2 expired' : '1 > 0 active'}
        opacity={1 - seg(popLeft, 0.65, 1)}
      />

      {/* t=4s & t=8s */}
      <QueueCell x={xAt(1)} y={0.25} w={1.02} h={0.72} value="t=4s" color="#dbeafe" border="#3b82f6" />
      <QueueCell x={xAt(2)} y={0.25} w={1.02} h={0.72} value="t=8s" color="#dbeafe" border="#3b82f6" />

      {/* Incoming request */}
      {mode === 'accept' ? (
        arrive > 0.05 && (
          <QueueCell
            x={lerp(4.0, xAt(3), arrive)}
            y={0.25}
            z={0.22}
            w={1.02}
            h={0.72}
            value="t=12s"
            color="#86efac"
            border="#16a34a"
            opacity={arrive}
          />
        )
      ) : (
        <>
          <ShieldBadge position={[2.85, 0.25, 0.15]} title="429" sub="3/3 full" color="#fee2e2" border="#dc2626" textColor="#991b1b" w={1.08} h={1.04} />
          {arrive > 0.05 && (
            <QueueCell
              x={lerp(4.0, 3.35, Math.sin(arrive * Math.PI))}
              y={-0.78}
              z={0.25}
              w={1.02}
              h={0.58}
              value="t=10s"
              color="#fca5a5"
              border="#dc2626"
            />
          )}
        </>
      )}

      {mode === 'accept' && arrive > 0.85 && <CheckMark position={[3.65, 0.95, 0.3]} scale={0.68} />}
      {mode === 'reject' && arrive > 0.65 && <CrossMark position={[3.65, 1.05, 0.3]} scale={0.62} />}

      <Card
        position={[0.65, -1.45, 0]}
        w={5.5}
        h={0.82}
        color={mode === 'accept' ? '#dcfce7' : '#fee2e2'}
        border={mode === 'accept' ? '#16a34a' : '#ef4444'}
        title={
          mode === 'accept'
            ? '200 OK: popleft(1s) drops size to 2 < 3 -> append(12s)'
            : '429 Rejected: t=1s > 0s (not expired), deque stays 3/3 full!'
        }
        textColor={mode === 'accept' ? '#14532d' : '#991b1b'}
        titleSize={0.18}
      />
    </group>
  );
}

export function RateLimiterDequeMovie() {
  const [mode, setMode] = useState<RateMode>('accept');
  return (
    <Movie3D
      duration={5.2}
      camera={[0, 0.7, 10.2]}
      caption={() =>
        mode === 'accept'
          ? 'At t=12s, t=1s is older than 10s so popleft() expires it and t=12s appends'
          : 'At t=10s, all 3 timestamps are still within 10s -> burst is rejected (429)'
      }
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Test rate limiter request time">
            <button type="button" aria-pressed={mode === 'accept'} onClick={() => setMode('accept')}>
              Req at t=12s (Accept)
            </button>
            <button type="button" aria-pressed={mode === 'reject'} onClick={() => setMode('reject')}>
              Burst at t=10s (Reject 429)
            </button>
          </div>
          <p className="m3d-controls__note">
            Switch between an allowed request after expiry and a burst within the 10s window; or open Try Rate Limiter.
          </p>
        </>
      }
    >
      <RateLimiterDequeScene mode={mode} />
    </Movie3D>
  );
}

/* ---------- 7. Deques and the sliding-window maximum ---------- */
const TRAFFIC = [12, 8, 15, 9, 11, 7];

interface WinFrame {
  l: number;
  r: number;
  deque: number[]; // indices
  poppedBack: number[];
  poppedFront: number[];
  windowsDone: number[];
  note: string;
}

const WIN_FRAMES: WinFrame[] = [
  { l: 0, r: 0, deque: [0], poppedBack: [], poppedFront: [], windowsDone: [], note: 'R=0 (12): push 0:12 -> deque [12]' },
  { l: 0, r: 1, deque: [0, 1], poppedBack: [], poppedFront: [], windowsDone: [], note: 'R=1 (8 < 12): push 1:8 -> deque [12, 8]' },
  { l: 0, r: 2, deque: [2], poppedBack: [1, 0], poppedFront: [], windowsDone: [15], note: 'R=2 (15): pops 8 & 12 from back! max=15' },
  { l: 1, r: 3, deque: [2, 3], poppedBack: [], poppedFront: [], windowsDone: [15, 15], note: 'R=3 (9 < 15): push 3:9 · window [1..3] max=15' },
  { l: 2, r: 4, deque: [2, 4], poppedBack: [3], poppedFront: [], windowsDone: [15, 15, 15], note: 'R=4 (11 > 9): pops 9 from back -> [15, 11]' },
  { l: 3, r: 5, deque: [4, 5], poppedBack: [], poppedFront: [2], windowsDone: [15, 15, 15, 11], note: 'R=5 (L=3): front 2:15 exits left! new max=11' },
];

function SlidingWindowMaxScene() {
  const t = useSceneTime();
  const phase = seg(t, 0.4, 5.9) * WIN_FRAMES.length;
  const idx = Math.min(WIN_FRAMES.length - 1, Math.floor(phase));
  const started = t >= 0.4;
  const frame = started
    ? WIN_FRAMES[idx]
    : { l: 0, r: 0, deque: [], poppedBack: [], poppedFront: [], windowsDone: [], note: 'Slide 3-hour window across [12, 8, 15, 9, 11, 7]' };

  const xAt = (k: number) => -2.5 + k * 1.0;
  const winStart = xAt(frame.l) - 0.46;
  const winEnd = xAt(frame.r) + 0.46;

  return (
    <group>
      <Label position={[0, 1.88, 0]} size={0.2} color="#1e293b">
        Hourly Traffic [12, 8, 15, 9, 11, 7] · width 3 monotonic deque
      </Label>

      {TRAFFIC.map((val, k) => {
        const inWin = started && k >= frame.l && k <= frame.r;
        const isFront = started && frame.deque[0] === k;
        return (
          <QueueCell
            key={k}
            x={xAt(k)}
            y={1.12}
            w={0.86}
            h={0.6}
            value={val}
            index={k}
            color={isFront ? '#86efac' : k === frame.r && started ? '#fde68a' : inWin ? '#dbeafe' : '#f1f5f9'}
            border={isFront ? '#16a34a' : k === frame.r && started ? '#f59e0b' : undefined}
            opacity={started && !inWin ? 0.42 : 1}
          />
        );
      })}

      {/* Active window bracket */}
      {started && (
        <RoundedBox
          args={[Math.max(0.95, winEnd - winStart), 0.1, 0.1]}
          radius={0.03}
          position={[(winStart + winEnd) / 2, 1.56, 0.15]}
        >
          <meshStandardMaterial color="#2563eb" emissive="#2563eb" emissiveIntensity={0.25} />
        </RoundedBox>
      )}

      {/* Left: Monotonic Deque */}
      <Label position={[-1.9, 0.1, 0]} size={0.19} color="#1e3a8a">
        Monotonic Decreasing Deque (front = max)
      </Label>
      <QueueLane x={-1.9} y={-0.62} w={4.05} h={0.9} />

      {[0, 1, 2].map((slot) => {
        const dIdx = frame.deque[slot];
        if (dIdx === undefined) return null;
        const isMax = slot === 0;
        return (
          <QueueCell
            key={`${slot}-${dIdx}`}
            x={-3.15 + slot * 1.25}
            y={-0.62}
            w={1.12}
            h={0.64}
            value={`${dIdx}:${TRAFFIC[dIdx]}`}
            color={isMax ? '#86efac' : '#dbeafe'}
            border={isMax ? '#16a34a' : '#3b82f6'}
            sub={isMax ? 'front max' : undefined}
          />
        );
      })}

      {/* Right: Window Max Output */}
      <Label position={[2.3, 0.1, 0]} size={0.19} color="#15803d">
        3-hr Window Peaks
      </Label>
      {[0, 1, 2, 3].map((wk) => {
        const val = frame.windowsDone[wk];
        return (
          <QueueCell
            key={wk}
            x={1.0 + wk * 0.88}
            y={-0.62}
            w={0.78}
            h={0.64}
            value={val !== undefined ? val : '—'}
            index={`w${wk + 1}`}
            color={val !== undefined ? '#dcfce7' : '#f1f5f9'}
            border={val !== undefined ? '#16a34a' : undefined}
          />
        );
      })}

      <Card
        position={[0, -1.76, 0]}
        w={7.6}
        h={0.56}
        color={frame.poppedFront.length || frame.poppedBack.length ? '#fef3c7' : '#eff6ff'}
        border={frame.poppedFront.length || frame.poppedBack.length ? '#f59e0b' : '#3b82f6'}
        title={frame.note}
        textColor={frame.poppedFront.length || frame.poppedBack.length ? '#92400e' : '#1e3a8a'}
        titleSize={0.18}
      />
    </group>
  );
}

/* ---------- 8. Queues drive breadth-first search (INTERACTIVE #4) ---------- */
const TREE_NODES: Record<string, { label: string; pos: Vec3; parent?: string }> = {
  home: { label: 'Home', pos: [-1.85, 1.28, 0] },
  mens: { label: 'Mens', pos: [-2.85, 0.14, 0], parent: 'home' },
  sale: { label: 'Sale', pos: [-0.85, 0.14, 0], parent: 'home' },
  shoe: { label: 'Shoe', pos: [-3.4, -1.04, 0], parent: 'mens' },
  hat: { label: 'Hat', pos: [-2.3, -1.04, 0], parent: 'mens' },
  bag: { label: 'Bag', pos: [-1.25, -1.04, 0], parent: 'sale' },
  coat: { label: 'Coat', pos: [-0.15, -1.04, 0], parent: 'sale' },
};

const BFS_TRACE = [
  { cur: 'home', frontier: ['Mens', 'Sale'], visited: ['Home'] },
  { cur: 'mens', frontier: ['Sale', 'Shoe', 'Hat'], visited: ['Home', 'Mens'] },
  { cur: 'sale', frontier: ['Shoe', 'Hat', 'Bag', 'Coat'], visited: ['Home', 'Mens', 'Sale'] },
  { cur: 'shoe', frontier: ['Hat', 'Bag', 'Coat'], visited: ['Home', 'Mens', 'Sale', 'Shoe'] },
  { cur: 'hat', frontier: ['Bag', 'Coat'], visited: ['Home', 'Mens', 'Sale', 'Shoe', 'Hat'] },
  { cur: 'bag', frontier: ['Coat'], visited: ['Home', 'Mens', 'Sale', 'Shoe', 'Hat', 'Bag'] },
  { cur: 'coat', frontier: [], visited: ['Home', 'Mens', 'Sale', 'Shoe', 'Hat', 'Bag', 'Coat'] },
];

const DFS_TRACE = [
  { cur: 'home', frontier: ['Sale', 'Mens'], visited: ['Home'] },
  { cur: 'mens', frontier: ['Sale', 'Hat', 'Shoe'], visited: ['Home', 'Mens'] },
  { cur: 'shoe', frontier: ['Sale', 'Hat'], visited: ['Home', 'Mens', 'Shoe'] },
  { cur: 'hat', frontier: ['Sale'], visited: ['Home', 'Mens', 'Shoe', 'Hat'] },
  { cur: 'sale', frontier: ['Coat', 'Bag'], visited: ['Home', 'Mens', 'Shoe', 'Hat', 'Sale'] },
  { cur: 'bag', frontier: ['Coat'], visited: ['Home', 'Mens', 'Shoe', 'Hat', 'Sale', 'Bag'] },
  { cur: 'coat', frontier: [], visited: ['Home', 'Mens', 'Shoe', 'Hat', 'Sale', 'Bag', 'Coat'] },
];

function BfsQueueScene({ mode }: { mode: 'bfs' | 'dfs' }) {
  const t = useSceneTime();
  const trace = mode === 'bfs' ? BFS_TRACE : DFS_TRACE;
  const raw = seg(t, 0.4, 5.8) * trace.length;
  const step = Math.min(trace.length - 1, Math.floor(raw));
  const frame = t >= 0.4 ? trace[step] : { cur: '', frontier: ['Home'], visited: [] };

  const visitedSet = new Set(frame.visited.map((v) => v.toLowerCase()));

  return (
    <group>
      <Label position={[-1.85, 1.88, 0]} size={0.2} color={mode === 'bfs' ? '#15803d' : '#7c3aed'}>
        {mode === 'bfs' ? 'BFS: layer-by-layer (FIFO Queue)' : 'DFS: deep branch first (LIFO Stack)'}
      </Label>

      {/* Level markers on left */}
      <Label position={[-4.08, 1.28, 0]} size={0.18} color="#64748b">
        L0
      </Label>
      <Label position={[-4.08, 0.14, 0]} size={0.18} color="#64748b">
        L1
      </Label>
      <Label position={[-4.08, -1.04, 0]} size={0.18} color="#64748b">
        L2
      </Label>

      {/* Edges */}
      {Object.entries(TREE_NODES).map(([id, nd]) => {
        if (!nd.parent) return null;
        const p = TREE_NODES[nd.parent];
        const lit = visitedSet.has(id);
        return (
          <Line
            key={id}
            points={[p.pos, nd.pos]}
            color={lit ? (mode === 'bfs' ? '#16a34a' : '#7c3aed') : '#cbd5e1'}
            lineWidth={lit ? 3 : 2}
          />
        );
      })}

      {/* Nodes */}
      {Object.entries(TREE_NODES).map(([id, nd]) => {
        const isCur = frame.cur === id;
        const isVis = visitedSet.has(id);
        return (
          <QueueCell
            key={id}
            x={nd.pos[0]}
            y={nd.pos[1]}
            z={0.06}
            w={0.86}
            h={0.56}
            value={nd.label}
            color={isCur ? '#fde68a' : isVis ? '#86efac' : '#f1f5f9'}
            border={isCur ? '#d97706' : isVis ? '#16a34a' : '#94a3b8'}
            glow={isCur ? 0.3 : 0}
          />
        );
      })}

      {/* Right panel: Live Frontier + Visit Order */}
      <Card
        position={[2.35, 0.85, 0]}
        w={3.5}
        h={1.25}
        color={mode === 'bfs' ? '#eff6ff' : '#f5f3ff'}
        border={mode === 'bfs' ? '#3b82f6' : '#7c3aed'}
        title={mode === 'bfs' ? 'FIFO Queue (front -> rear)' : 'LIFO Stack (bottom -> top)'}
        sub={frame.frontier.length ? `[ ${frame.frontier.join(', ')} ]` : '[ empty ]'}
        textColor={mode === 'bfs' ? '#1e3a8a' : '#5b21b6'}
        titleSize={0.2}
        subSize={0.18}
      />

      <Card
        position={[2.35, -0.78, 0]}
        w={3.5}
        h={1.4}
        color="#f8fafc"
        border="#94a3b8"
        title="Visited Order"
        sub={frame.visited.length ? frame.visited.join(' -> ') : 'Starting at Home...'}
        textColor="#1e293b"
        titleSize={0.2}
        subSize={0.18}
      />

      <Label position={[0, -1.88, 0]} size={0.18} color="#475569">
        {mode === 'bfs'
          ? 'Shoe and Hat enqueue behind Sale -> Sale always runs before layer 2'
          : 'Stack pushes Shoe & Hat on top of Sale -> explores Mens branch deeply first'}
      </Label>
    </group>
  );
}

export function BfsQueueMovie() {
  const [mode, setMode] = useState<'bfs' | 'dfs'>('bfs');
  return (
    <Movie3D
      duration={6.0}
      camera={[0, 0.7, 10.2]}
      caption={() =>
        mode === 'bfs'
          ? 'BFS queue puts Shoe & Hat behind Sale, guaranteeing every level-1 node finishes before level 2'
          : 'Compare with DFS stack: Shoe & Hat stack on top of Sale, diving deep before checking Sale'
      }
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Compare BFS queue vs DFS stack">
            <button type="button" aria-pressed={mode === 'bfs'} onClick={() => setMode('bfs')}>
              BFS (FIFO Queue)
            </button>
            <button type="button" aria-pressed={mode === 'dfs'} onClick={() => setMode('dfs')}>
              Compare: DFS (LIFO Stack)
            </button>
          </div>
          <p className="m3d-controls__note">
            Notice why switching a queue to a stack flips level-by-level breadth search into depth-first search.
          </p>
        </>
      }
    >
      <BfsQueueScene mode={mode} />
    </Movie3D>
  );
}

/* ---------- 9. pop(0), full buffers and unbounded backlogs ---------- */
function QueuePitfallsScene() {
  const t = useSceneTime();
  const shift = (t * 0.65) % 1;
  const fullState = Math.floor(t * 0.7) % 2 === 1;
  const overflow = seg(t, 0.4, 4.8);

  return (
    <group>
      {/* Left: Never list.pop(0) */}
      <group position={[-2.95, 0, 0]}>
        <RoundedBox args={[2.75, 3.3, 0.08]} radius={0.12} position={[0, 0, -0.22]}>
          <meshStandardMaterial color="#fef2f2" />
        </RoundedBox>
        <Label position={[0, 1.38, 0.1]} size={0.2} color="#991b1b">
          1. Never list.pop(0)
        </Label>
        <Label position={[0, 0.92, 0.1]} size={0.18} color="#b91c1c">
          Shifts every item left!
        </Label>
        {['A', 'B', 'C'].map((ch, k) => (
          <QueueCell
            key={ch}
            x={-0.38 + k * 0.58 - shift * 0.34}
            y={0.15}
            w={0.48}
            h={0.5}
            value={ch}
            color="#fca5a5"
            border="#ef4444"
          />
        ))}
        <ArrowHead position={[-0.85, -0.4, 0.2]} angle={Math.PI} color="#dc2626" scale={0.65} />
        <Label position={[0, -1.35, 0.1]} size={0.18} color="#15803d">
          Use deque.popleft() O(1)
        </Label>
      </group>

      {/* Center: Full vs Empty ring */}
      <group position={[0, 0, 0]}>
        <RoundedBox args={[2.75, 3.3, 0.08]} radius={0.12} position={[0, 0, -0.22]}>
          <meshStandardMaterial color="#fffbeb" />
        </RoundedBox>
        <Label position={[0, 1.38, 0.1]} size={0.2} color="#92400e">
          2. Full vs Empty ring
        </Label>
        <Label position={[0, 0.92, 0.1]} size={0.18} color="#78350f">
          head == tail == 0 in both!
        </Label>
        {[0, 1, 2, 3].map((k) => (
          <QueueCell
            key={k}
            x={-0.84 + k * 0.56}
            y={0.15}
            w={0.48}
            h={0.52}
            value={fullState ? `x${k + 1}` : '_'}
            color={fullState ? '#fde68a' : '#f1f5f9'}
            border={k === 0 ? '#dc2626' : '#f59e0b'}
          />
        ))}
        <Label position={[0, -0.45, 0.1]} size={0.19} color={fullState ? '#b45309' : '#475569'}>
          {fullState ? 'count = 4 (FULL)' : 'count = 0 (EMPTY)'}
        </Label>
        <Label position={[0, -1.35, 0.1]} size={0.18} color="#92400e">
          Track explicit size/count
        </Label>
      </group>

      {/* Right: Bound queue capacity */}
      <group position={[2.95, 0, 0]}>
        <RoundedBox args={[2.75, 3.3, 0.08]} radius={0.12} position={[0, 0, -0.22]}>
          <meshStandardMaterial color="#fef2f2" />
        </RoundedBox>
        <Label position={[0, 1.38, 0.1]} size={0.2} color="#991b1b">
          3. Bound capacity
        </Label>
        <MeterBar
          position={[0, 0.35, 0.1]}
          w={2.15}
          h={0.26}
          fill={overflow}
          color={overflow > 0.75 ? '#dc2626' : '#f59e0b'}
          label={overflow > 0.75 ? 'Unbounded -> OOM!' : 'Backlog growing...'}
          labelColor="#991b1b"
          labelSize={0.18}
        />
        <CrossMark position={[0, -0.58, 0.2]} scale={0.55 * overflow} />
        <Label position={[0, -1.35, 0.1]} size={0.18} color="#15803d">
          Cap size + shed load fast
        </Label>
      </group>
    </group>
  );
}

/* ---------- 10. Serve in order, wrap around, use both ends ---------- */
const QUEUE_RECAP = [
  { x: -2.95, title: '1. FIFO Queue', sub: 'BFS & order pipelines', color: '#dbeafe', border: '#3b82f6' },
  { x: 0, title: '2. Ring Buffer', sub: '(idx + 1) % cap in RAM', color: '#dcfce7', border: '#16a34a' },
  { x: 2.95, title: '3. Deque', sub: 'O(1) pops at both ends', color: '#fef3c7', border: '#f59e0b' },
];

function QueueRecapScene() {
  const t = useSceneTime();
  const p = (t * 0.55) % 1;
  const ang = p * Math.PI * 2;

  return (
    <group>
      <MeterBar
        position={[-2.1, 1.48, 0]}
        w={3.5}
        h={0.24}
        fill={1.0}
        color="#ef4444"
        label="Array pop(0): O(n^2) shifts"
        labelColor="#991b1b"
        labelSize={0.18}
      />
      <MeterBar
        position={[2.1, 1.48, 0]}
        w={3.5}
        h={0.24}
        fill={0.05}
        color="#22c55e"
        label="Queue / Ring / Deque: O(1)"
        labelColor="#15803d"
        labelSize={0.18}
      />

      {QUEUE_RECAP.map((c) => (
        <Card
          key={c.title}
          position={[c.x, -0.15, 0]}
          w={2.65}
          h={1.2}
          color={c.color}
          border={c.border}
          title={c.title}
          sub={c.sub}
          titleSize={0.21}
          subSize={0.18}
        />
      ))}

      {/* Live mini mechanism under each card */}
      {/* 1. FIFO flow packet */}
      <Line points={[[-3.85, -1.35, 0], [-2.05, -1.35, 0]]} color="#3b82f6" lineWidth={3} />
      <Packet position={[lerp(-2.05, -3.85, p), -1.35, 0.2]} color="#2563eb" radius={0.12} />

      {/* 2. Ring orbit packet */}
      <mesh position={[0, -1.35, 0]}>
        <torusGeometry args={[0.42, 0.04, 10, 32]} />
        <meshStandardMaterial color="#16a34a" />
      </mesh>
      <Packet position={[Math.cos(-ang) * 0.42, -1.35 + Math.sin(-ang) * 0.42, 0.2]} color="#16a34a" radius={0.11} />

      {/* 3. Deque two-ended packets */}
      <Line points={[[2.05, -1.35, 0], [3.85, -1.35, 0]]} color="#f59e0b" lineWidth={3} />
      <Packet position={[lerp(2.6, 1.95, p), -1.35, 0.2]} color="#ef4444" radius={0.11} />
      <Packet position={[lerp(3.95, 3.3, p), -1.35, 0.2]} color="#16a34a" radius={0.11} />
    </group>
  );
}

/* ---------- exported static-timeline movies ---------- */
export const ArrayShiftProblemMovie = () => (
  <Movie3D
    duration={5.6}
    camera={[0, 0.7, 10.2]}
    caption={(t) =>
      t < 2.2
        ? '#101 leaves index 0 via pop(0), forcing #102 through #105 to slide left'
        : 'Across 100,000 flash-sale orders, index-0 pops cost O(n^2) total shifts'
    }
  >
    <ArrayShiftProblemScene />
  </Movie3D>
);

export const EnqueueDequeueMovie = () => (
  <Movie3D
    duration={5.2}
    camera={[0, 0.7, 10.2]}
    caption={(t) =>
      t < 2.5
        ? 'Oldest #101 leaves cleanly from the front while #102..#104 stay put'
        : 'New #105 enters at the rear, preserving fair FIFO order'
    }
  >
    <EnqueueDequeueScene />
  </Movie3D>
);

export const RingFillMovie = () => (
  <Movie3D
    duration={5.6}
    camera={[0, 0.7, 10.2]}
    caption={(t) =>
      t < 2.6
        ? '#101 left slot 0 free behind head=1 while #103 and #104 fill slots 2 and 3'
        : 'tail wraps (3 + 1) % 4 = 0 to reuse freed slot 0 next'
    }
  >
    <RingFillScene />
  </Movie3D>
);

export const SlidingWindowMaxMovie = () => (
  <Movie3D
    duration={6.4}
    camera={[0, 0.7, 10.2]}
    caption={(t) =>
      t < 2.8
        ? 'When 15 arrives, smaller values 8 and 12 pop from the deque rear'
        : 'When window slides to [3..5], stale 2:15 pops from the front and 11 becomes max'
    }
  >
    <SlidingWindowMaxScene />
  </Movie3D>
);

export const QueuePitfallsMovie = () => (
  <Movie3D
    duration={5.2}
    camera={[0, 0.7, 10.2]}
    caption={() => 'Never pop(0), keep an explicit count in ring buffers, and bound queue backlogs'}
  >
    <QueuePitfallsScene />
  </Movie3D>
);

export const QueueRecapMovie = () => (
  <Movie3D
    duration={5.0}
    camera={[0, 0.7, 10.2]}
    caption={() => 'Replace O(n) front shifts with FIFO queues, modulo ring buffers, and double-ended deques'}
  >
    <QueueRecapScene />
  </Movie3D>
);
