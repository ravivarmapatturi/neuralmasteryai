import { Html, RoundedBox, Text } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useRef } from 'react';
import { Vector3 } from 'three';
import katex from 'katex';
import { FONT, lerp, useSceneTime } from './Movie3D';

export const TCOL = ['#60a5fa', '#34d399', '#fbbf24', '#f472b6', '#a78bfa'];
export const INK = '#1f2937';

export type Vec3 = [number, number, number];

export function lerp3(a: Vec3, b: Vec3, v: number): Vec3 {
  return [lerp(a[0], b[0], v), lerp(a[1], b[1], v), lerp(a[2], b[2], v)];
}

export function samplePath(points: Vec3[], progress: number, closed = false): Vec3 {
  if (points.length === 0) return [0, 0, 0];
  if (points.length === 1) return points[0];
  const n = closed ? points.length : points.length - 1;
  const clamped = closed ? ((progress % 1) + 1) % 1 : Math.min(1, Math.max(0, progress));
  const scaled = clamped * n;
  const idx = Math.min(n - 1, Math.floor(scaled));
  const nextIdx = closed ? (idx + 1) % points.length : idx + 1;
  return lerp3(points[idx], points[nextIdx], scaled - idx);
}

/** world-units of text height per unit of `size` (labels used to be sized for a fixed canvas; now they scale with the camera) */
const LABEL_WORLD = 1.45;
/** Make any label colour readable on the white stage: darken it until it reaches 4.5:1 contrast (WCAG AA). White stays white (it sits on coloured blocks). */
const lum = (h: string) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const READABLE = new Map<string, string>();
function readable(color: string) {
  const h = color.toLowerCase();
  if (!/^#[0-9a-f]{6}$/.test(h) || h === '#ffffff') return color;
  const hit = READABLE.get(h); if (hit) return hit;
  let rgb = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const hex = () => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
  for (let k = 0; k < 20 && 1.05 / (lum(hex()) + 0.05) < 4.5; k++) rgb = rgb.map((v) => v * 0.88);
  READABLE.set(h, hex());
  return hex();
}

/** Render "$...$" parts of a label with KaTeX (paper-quality maths: W_Q, \frac{QK^T}{\sqrt{d_k}}). */
function mathHtml(text: string) {
  if (!text.includes('$')) return null;
  // "$540 and $48" is money, not maths: a closing $ followed by a digit is the start of the next price
  if (!/\$[^$]+\$(?!\d)/.test(text)) return null;
  return text.split(/(\$[^$]+\$(?!\d))/g).map((part) => (part.startsWith('$') && part.endsWith('$') && part.length > 2 && !/^\$\d[\d,.]*\s/.test(part)
    ? katex.renderToString(part.slice(1, -1), { throwOnError: false })
    : part.replace(/&/g, '&amp;').replace(/</g, '&lt;'))).join('');
}

/**
 * A label anchored in 3D but drawn as real HTML text: always upright, always crisp, readable from any angle.
 * `size` is the text height in scene units (same scale as before).
 */
export function Label({
  children,
  position,
  size = 0.28,
  color = INK,
  anchorX = 'center' as const,
  maxWidth,
}: {
  children: string;
  position: [number, number, number];
  size?: number;
  color?: string;
  anchorX?: 'center' | 'left' | 'right';
  maxWidth?: number;
}) {
  const vp = useThree((st) => st.size);
  const camera = useThree((st) => st.camera);
  /** on-screen pixels per world unit at this label's depth, including the camera zoom (the +/− buttons) */
  const pxPerUnit = (dist: number) => {
    const cam = camera as import('three').PerspectiveCamera;
    return (vp.height / (2 * Math.tan(((cam.fov ?? 42) * Math.PI) / 360) * Math.max(0.5, dist))) * (cam.zoom ?? 1);
  };
  /** text height in px: proportional to the scene (so it zooms with the picture), never below a readable 12px */
  const fontPx = (dist: number) => Math.max(12, size * LABEL_WORLD * pxPerUnit(dist));
  const px = fontPx(10);
  const col = readable(color);
  const html = mathHtml(children);
  const tx = anchorX === 'left' ? '0%' : anchorX === 'right' ? '-100%' : '-50%';
  const light = col.toLowerCase() === '#ffffff';
  // HTML does not shrink with its 3D group: hide the label while its group is scaled (almost) to zero
  const anchor = useRef<import('three').Group>(null);
  const box = useRef<HTMLDivElement>(null);
  const ws = useRef(new Vector3());
  const wp = useRef(new Vector3());
  useFrame(() => {
    if (!anchor.current || !box.current) return;
    anchor.current.getWorldPosition(wp.current);
    const f = `${fontPx(camera.position.distanceTo(wp.current)).toFixed(1)}px`;
    if (box.current.style.fontSize !== f) box.current.style.fontSize = f;
    if (maxWidth) box.current.style.width = `${(maxWidth * pxPerUnit(camera.position.distanceTo(wp.current))).toFixed(0)}px`;
    anchor.current.getWorldScale(ws.current);
    const hide = Math.min(Math.abs(ws.current.x), Math.abs(ws.current.y)) < 0.15;
    const v = hide ? 'hidden' : 'visible';
    if (box.current.style.visibility !== v) box.current.style.visibility = v;
  });
  return (
    <group ref={anchor} position={position}>
    <Html zIndexRange={[30, 10]} style={{ pointerEvents: 'none' }}>
      <div
        ref={box}
        className="m3d-label"
        style={{
          transform: `translate(${tx}, -50%)`,
          fontSize: `${px}px`,
          color: col,
          whiteSpace: maxWidth ? 'pre-line' : 'nowrap',
          width: maxWidth ? `${(maxWidth * pxPerUnit(10)).toFixed(0)}px` : undefined,
          textShadow: light ? '0 1px 2px rgba(15,23,42,.65), 0 0 1px rgba(15,23,42,.6)' : '0 0 3px #fff, 0 0 3px #fff, 0 0 2px #fff',
          fontWeight: 600,
        }}
        {...(html ? { dangerouslySetInnerHTML: { __html: html } } : { children })}
      />
    </Html>
    </group>
  );
}

export function Cube({
  position,
  color,
  front,
  back,
  size = 1,
  rotY = 0,
  opacity = 1,
  scale = 1,
  glow = 0,
}: {
  position: [number, number, number];
  color: string;
  front: string;
  back?: string;
  size?: number;
  rotY?: number;
  opacity?: number;
  scale?: number;
  glow?: number;
}) {
  if (scale <= 0.001 || opacity <= 0.001) return null;
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={scale}>
      <RoundedBox args={[size * 1.25, size, size]} radius={0.09} smoothness={3}>
        <meshStandardMaterial color={color} transparent opacity={opacity} emissive={color} emissiveIntensity={glow} roughness={0.45} />
      </RoundedBox>
      <Text font={FONT} position={[0, 0, size / 2 + 0.01]} fontSize={size * 0.32} color={INK} anchorX="center" anchorY="middle" fillOpacity={opacity}>
        {front.trim()}
      </Text>
      {back && (
        <Text font={FONT} position={[0, 0, -size / 2 - 0.01]} rotation={[0, Math.PI, 0]} fontSize={size * 0.32} color={INK} anchorX="center" anchorY="middle" fillOpacity={opacity}>
          {back}
        </Text>
      )}
    </group>
  );
}

export function Server({
  position,
  glow = 0,
  label = 'LLM on GPUs',
}: {
  position: [number, number, number];
  glow?: number;
  label?: string;
}) {
  const t = useSceneTime();
  return (
    <group position={position}>
      <RoundedBox args={[1.6, 2.8, 1.3]} radius={0.08}>
        <meshStandardMaterial color="#1e293b" roughness={0.6} />
      </RoundedBox>
      {[0, 1, 2, 3, 4].map((k) => (
        <group key={k} position={[0, 1.05 - k * 0.52, 0.66]}>
          <mesh>
            <boxGeometry args={[1.3, 0.36, 0.02]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
          {[0, 1, 2].map((j) => {
            const on = Math.sin(t * 9 + k * 1.7 + j * 2.3) > 0.2 - glow;
            return (
              <mesh key={j} position={[-0.45 + j * 0.16, 0, 0.02]}>
                <sphereGeometry args={[0.045, 12, 12]} />
                <meshStandardMaterial color={on ? '#22c55e' : '#14532d'} emissive={on ? '#22c55e' : '#000'} emissiveIntensity={on ? 1.2 : 0} />
              </mesh>
            );
          })}
        </group>
      ))}
      <mesh position={[0, 0, 0]} scale={1 + glow * 0.04}>
        <boxGeometry args={[1.75, 2.95, 1.45]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={glow * 0.18} />
      </mesh>
      <Label position={[0, -1.85, 0]} size={0.26}>{label}</Label>
    </group>
  );
}

/** Rounded 3D card with optional border, title, and subtitle. */
export function Card({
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
  subSize = 0.18,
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
  const safeTitleSize = Math.max(0.18, titleSize);
  const safeSubSize = Math.max(0.18, subSize);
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
        position={[0, sub ? h * 0.18 : 0, d / 2 + 0.015]}
        fontSize={safeTitleSize}
        color={textColor}
        anchorX="center"
        anchorY="middle"
        textAlign="center"
        maxWidth={w * 0.88}
        fillOpacity={opacity}
      >
        {title}
      </Text>
      {sub && (
        <Text
          font={FONT}
          position={[0, -h * 0.22, d / 2 + 0.015]}
          fontSize={safeSubSize}
          color={textColor}
          anchorX="center"
          anchorY="middle"
          textAlign="center"
          maxWidth={w * 0.88}
          fillOpacity={opacity * 0.85}
        >
          {sub}
        </Text>
      )}
    </group>
  );
}

/** Distinct 3D LLM / agent core block with glowing status bar. */
export function ModelCore({
  position,
  label = 'LLM',
  sub,
  color = '#e0e7ff',
  accent = '#6366f1',
  textColor = '#3730a3',
  w = 1.85,
  h = 1.25,
  d = 1.0,
  glow = 0,
  scale = 1,
  opacity = 1,
}: {
  position: Vec3;
  label?: string;
  sub?: string;
  color?: string;
  accent?: string;
  textColor?: string;
  w?: number;
  h?: number;
  d?: number;
  glow?: number;
  scale?: number;
  opacity?: number;
}) {
  if (scale <= 0.001 || opacity <= 0.001) return null;
  return (
    <group position={position} scale={scale}>
      <RoundedBox args={[w, h, d]} radius={0.12}>
        <meshStandardMaterial
          color={color}
          transparent
          opacity={opacity}
          emissive={accent}
          emissiveIntensity={glow * 0.48}
          roughness={0.35}
        />
      </RoundedBox>
      <RoundedBox args={[w * 0.72, 0.09, 0.06]} radius={0.03} position={[0, h * 0.34, d / 2 + 0.01]}>
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.25 + glow * 0.6} transparent opacity={opacity} />
      </RoundedBox>
      <Text
        font={FONT}
        position={[0, sub ? 0.06 : -0.04, d / 2 + 0.02]}
        fontSize={Math.min(0.34, h * 0.3)}
        color={textColor}
        anchorX="center"
        anchorY="middle"
        maxWidth={w * 0.88}
        fillOpacity={opacity}
      >
        {label}
      </Text>
      {sub && (
        <Text
          font={FONT}
          position={[0, -h * 0.25, d / 2 + 0.02]}
          fontSize={0.18}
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

/** 3D tool unit with a spinning gear badge when active. */
export function ToolPod({
  position,
  label,
  sub,
  color = '#fef3c7',
  border = '#f59e0b',
  textColor = '#92400e',
  w = 1.85,
  h = 0.86,
  spin = 0,
  glow = 0,
  opacity = 1,
  scale = 1,
}: {
  position: Vec3;
  label: string;
  sub?: string;
  color?: string;
  border?: string;
  textColor?: string;
  w?: number;
  h?: number;
  spin?: number;
  glow?: number;
  opacity?: number;
  scale?: number;
}) {
  if (scale <= 0.001 || opacity <= 0.001) return null;
  const gx = -w / 2 + 0.24;
  return (
    <group position={position} scale={scale}>
      <RoundedBox args={[w + 0.06, h + 0.06, 0.22]} radius={0.08} position={[0, 0, -0.02]}>
        <meshStandardMaterial color={border} transparent opacity={opacity} roughness={0.5} />
      </RoundedBox>
      <RoundedBox args={[w, h, 0.26]} radius={0.08}>
        <meshStandardMaterial
          color={color}
          transparent
          opacity={opacity}
          emissive={border}
          emissiveIntensity={glow * 0.4}
          roughness={0.4}
        />
      </RoundedBox>
      <group position={[gx, 0, 0.16]} rotation={[0, 0, spin]}>
        <mesh>
          <cylinderGeometry args={[0.14, 0.14, 0.06, 12]} />
          <meshStandardMaterial color={border} transparent opacity={opacity} />
        </mesh>
        {[0, 1, 2, 3].map((k) => (
          <mesh key={k} rotation={[0, 0, (k * Math.PI) / 4]}>
            <boxGeometry args={[0.34, 0.06, 0.05]} />
            <meshStandardMaterial color={border} transparent opacity={opacity} />
          </mesh>
        ))}
        <mesh position={[0, 0, 0.02]}>
          <cylinderGeometry args={[0.055, 0.055, 0.07, 10]} />
          <meshStandardMaterial color="#ffffff" transparent opacity={opacity} />
        </mesh>
      </group>
      <Text
        font={FONT}
        position={[0.16, sub ? h * 0.16 : 0, 0.15]}
        fontSize={0.2}
        color={textColor}
        anchorX="center"
        anchorY="middle"
        maxWidth={w - 0.5}
        fillOpacity={opacity}
      >
        {label}
      </Text>
      {sub && (
        <Text
          font={FONT}
          position={[0.16, -h * 0.22, 0.15]}
          fontSize={0.18}
          color={textColor}
          anchorX="center"
          anchorY="middle"
          maxWidth={w - 0.5}
          fillOpacity={opacity * 0.85}
        >
          {sub}
        </Text>
      )}
    </group>
  );
}

/** Glowing sphere packet that travels along paths. */
export function Packet({
  position,
  color = '#3b82f6',
  radius = 0.14,
  glow = 0.5,
  scale = 1,
}: {
  position: Vec3;
  color?: string;
  radius?: number;
  glow?: number;
  scale?: number;
}) {
  if (scale <= 0.001) return null;
  return (
    <mesh position={position} scale={scale}>
      <sphereGeometry args={[radius, 18, 18]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} roughness={0.25} />
    </mesh>
  );
}

/** Pure 3D green checkmark built from rounded bars. */
export function CheckMark({ position, color = '#16a34a', scale = 1 }: { position: Vec3; color?: string; scale?: number }) {
  if (scale <= 0.001) return null;
  return (
    <group position={position} scale={scale}>
      <RoundedBox args={[0.26, 0.1, 0.1]} radius={0.03} position={[-0.1, -0.05, 0]} rotation={[0, 0, -Math.PI / 4]}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.25} />
      </RoundedBox>
      <RoundedBox args={[0.48, 0.1, 0.1]} radius={0.03} position={[0.1, 0.04, 0]} rotation={[0, 0, Math.PI / 4]}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.25} />
      </RoundedBox>
    </group>
  );
}

/** Pure 3D red cross mark built from rounded bars. */
export function CrossMark({ position, color = '#ef4444', scale = 1 }: { position: Vec3; color?: string; scale?: number }) {
  if (scale <= 0.001) return null;
  return (
    <group position={position} scale={scale}>
      <RoundedBox args={[0.52, 0.11, 0.11]} radius={0.03} rotation={[0, 0, Math.PI / 4]}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.25} />
      </RoundedBox>
      <RoundedBox args={[0.52, 0.11, 0.11]} radius={0.03} rotation={[0, 0, -Math.PI / 4]}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.25} />
      </RoundedBox>
    </group>
  );
}

/** 3D cone arrowhead oriented in the XY plane (angle 0 = +X). */
export function ArrowHead({
  position,
  angle = 0,
  color = '#6366f1',
  scale = 1,
}: {
  position: Vec3;
  angle?: number;
  color?: string;
  scale?: number;
}) {
  if (scale <= 0.001) return null;
  return (
    <mesh position={position} rotation={[0, 0, angle - Math.PI / 2]} scale={scale}>
      <coneGeometry args={[0.14, 0.34, 14]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.2} />
    </mesh>
  );
}

/** 3D horizontal progress / budget / timer meter bar. */
export function MeterBar({
  position,
  w = 5.4,
  h = 0.26,
  fill,
  color = '#22c55e',
  trackColor = '#e2e8f0',
  label,
  labelColor = '#334155',
  labelSize = 0.2,
}: {
  position: Vec3;
  w?: number;
  h?: number;
  fill: number;
  color?: string;
  trackColor?: string;
  label?: string;
  labelColor?: string;
  labelSize?: number;
}) {
  const clamped = Math.min(1, Math.max(0, fill));
  const fillW = Math.max(0.08, w * clamped);
  return (
    <group position={position}>
      <RoundedBox args={[w, h, 0.16]} radius={0.05}>
        <meshStandardMaterial color={trackColor} />
      </RoundedBox>
      {clamped > 0.01 && (
        <RoundedBox args={[fillW, h * 1.08, 0.2]} radius={0.05} position={[-w / 2 + fillW / 2, 0, 0.02]}>
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.18} />
        </RoundedBox>
      )}
      {label && (
        <Label position={[0, -h - 0.18, 0.1]} size={Math.max(0.18, labelSize)} color={labelColor}>
          {label}
        </Label>
      )}
    </group>
  );
}

/** 3D shield gate badge for guardrails, filters, and policy checkpoints. */
export function ShieldBadge({
  position,
  title,
  sub,
  color = '#dbeafe',
  border = '#2563eb',
  textColor = '#1e3a8a',
  w = 1.85,
  h = 1.45,
  glow = 0,
  scale = 1,
  opacity = 1,
}: {
  position: Vec3;
  title: string;
  sub?: string;
  color?: string;
  border?: string;
  textColor?: string;
  w?: number;
  h?: number;
  glow?: number;
  scale?: number;
  opacity?: number;
}) {
  if (scale <= 0.001 || opacity <= 0.001) return null;
  return (
    <group position={position} scale={scale}>
      <RoundedBox args={[w + 0.1, h + 0.1, 0.2]} radius={0.14} position={[0, 0, -0.02]}>
        <meshStandardMaterial color={border} transparent opacity={opacity} roughness={0.45} />
      </RoundedBox>
      <RoundedBox args={[w, h, 0.24]} radius={0.12}>
        <meshStandardMaterial
          color={color}
          transparent
          opacity={opacity}
          emissive={border}
          emissiveIntensity={glow * 0.4}
          roughness={0.35}
        />
      </RoundedBox>
      {/* Top shield emblem */}
      <mesh position={[0, h * 0.34, 0.14]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.28, 0.28, 0.06]} />
        <meshStandardMaterial color={border} emissive={border} emissiveIntensity={0.25 + glow * 0.5} transparent opacity={opacity} />
      </mesh>
      <Text
        font={FONT}
        position={[0, sub ? -0.02 : -0.1, 0.15]}
        fontSize={0.21}
        color={textColor}
        anchorX="center"
        anchorY="middle"
        textAlign="center"
        maxWidth={w * 0.88}
        fillOpacity={opacity}
      >
        {title}
      </Text>
      {sub && (
        <Text
          font={FONT}
          position={[0, -h * 0.3, 0.15]}
          fontSize={0.18}
          color={textColor}
          anchorX="center"
          anchorY="middle"
          textAlign="center"
          maxWidth={w * 0.88}
          fillOpacity={opacity * 0.88}
        >
          {sub}
        </Text>
      )}
    </group>
  );
}

/** 3D human reviewer badge for approval gates and HITL checkpoints. */
export function HumanBadge({
  position,
  title,
  sub,
  color = '#fef3c7',
  border = '#d97706',
  textColor = '#92400e',
  w = 2.0,
  h = 1.5,
  glow = 0,
  scale = 1,
  opacity = 1,
}: {
  position: Vec3;
  title: string;
  sub?: string;
  color?: string;
  border?: string;
  textColor?: string;
  w?: number;
  h?: number;
  glow?: number;
  scale?: number;
  opacity?: number;
}) {
  if (scale <= 0.001 || opacity <= 0.001) return null;
  return (
    <group position={position} scale={scale}>
      <RoundedBox args={[w + 0.08, h + 0.08, 0.18]} radius={0.1} position={[0, 0, -0.02]}>
        <meshStandardMaterial color={border} transparent opacity={opacity} roughness={0.5} />
      </RoundedBox>
      <RoundedBox args={[w, h, 0.22]} radius={0.1}>
        <meshStandardMaterial
          color={color}
          transparent
          opacity={opacity}
          emissive={border}
          emissiveIntensity={glow * 0.4}
          roughness={0.4}
        />
      </RoundedBox>
      {/* Person silhouette */}
      <mesh position={[0, h * 0.29, 0.15]}>
        <sphereGeometry args={[0.14, 16, 16]} />
        <meshStandardMaterial color={border} transparent opacity={opacity} />
      </mesh>
      <RoundedBox args={[0.42, 0.2, 0.1]} radius={0.07} position={[0, h * 0.08, 0.15]}>
        <meshStandardMaterial color={border} transparent opacity={opacity} />
      </RoundedBox>
      <Text
        font={FONT}
        position={[0, -h * 0.14, 0.14]}
        fontSize={0.2}
        color={textColor}
        anchorX="center"
        anchorY="middle"
        textAlign="center"
        maxWidth={w * 0.88}
        fillOpacity={opacity}
      >
        {title}
      </Text>
      {sub && (
        <Text
          font={FONT}
          position={[0, -h * 0.34, 0.14]}
          fontSize={0.18}
          color={textColor}
          anchorX="center"
          anchorY="middle"
          textAlign="center"
          maxWidth={w * 0.88}
          fillOpacity={opacity * 0.88}
        >
          {sub}
        </Text>
      )}
    </group>
  );
}
