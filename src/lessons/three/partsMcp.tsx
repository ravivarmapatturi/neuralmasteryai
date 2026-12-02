import { Billboard, Line, RoundedBox, Text } from '@react-three/drei';
import { FONT, lerp, useSceneTime } from './Movie3D';

export const TCOL = ['#60a5fa', '#34d399', '#fbbf24', '#f472b6', '#a78bfa'];
export const INK = '#1f2937';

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
  return (
    <Billboard position={position}>
      <Text
        font={FONT}
        fontSize={size}
        color={color}
        anchorX={anchorX}
        anchorY="middle"
        maxWidth={maxWidth}
        outlineWidth={size * 0.06}
        outlineColor="#ffffff"
      >
        {children}
      </Text>
    </Billboard>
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

/* ---------- shared 3D lesson primitives ---------- */
export type Vec3 = [number, number, number];

/** Rounded 3D card with optional frame, title, and subtitle (all text >= 0.18). */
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
  if (scale <= 0.005 || opacity <= 0.005) return null;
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
          roughness={0.42}
        />
      </RoundedBox>
      <Text
        font={FONT}
        position={[0, sub ? h * 0.17 : 0, d / 2 + 0.015]}
        fontSize={Math.max(0.18, titleSize)}
        color={textColor}
        anchorX="center"
        anchorY="middle"
        maxWidth={w * 0.9}
        textAlign="center"
        fillOpacity={opacity}
      >
        {title}
      </Text>
      {sub && (
        <Text
          font={FONT}
          position={[0, -h * 0.23, d / 2 + 0.015]}
          fontSize={Math.max(0.18, subSize)}
          color={textColor}
          anchorX="center"
          anchorY="middle"
          maxWidth={w * 0.9}
          textAlign="center"
          fillOpacity={opacity * 0.88}
        >
          {sub}
        </Text>
      )}
    </group>
  );
}

/** 3D component unit with colored header bar, title, subtitle, and status light. */
export function NodeBox({
  position,
  w = 2.0,
  h = 1.35,
  d = 0.55,
  color = '#ffffff',
  accent = '#60a5fa',
  title,
  sub,
  textColor = INK,
  titleSize = 0.24,
  subSize = 0.18,
  glow = 0,
  opacity = 1,
  scale = 1,
  ledColor,
}: {
  position: Vec3;
  w?: number;
  h?: number;
  d?: number;
  color?: string;
  accent?: string;
  title: string;
  sub?: string;
  textColor?: string;
  titleSize?: number;
  subSize?: number;
  glow?: number;
  opacity?: number;
  scale?: number;
  ledColor?: string;
}) {
  if (scale <= 0.005 || opacity <= 0.005) return null;
  return (
    <group position={position} scale={scale}>
      <RoundedBox args={[w + 0.06, h + 0.06, d * 0.85]} radius={0.09} position={[0, 0, -0.02]}>
        <meshStandardMaterial color={accent} transparent opacity={opacity * 0.85} roughness={0.45} />
      </RoundedBox>
      <RoundedBox args={[w, h, d]} radius={0.08}>
        <meshStandardMaterial
          color={color}
          transparent
          opacity={opacity}
          emissive={accent}
          emissiveIntensity={glow * 0.4}
          roughness={0.42}
        />
      </RoundedBox>
      <RoundedBox args={[w * 0.9, 0.14, 0.05]} radius={0.03} position={[0, h / 2 - 0.14, d / 2 + 0.01]}>
        <meshStandardMaterial color={accent} transparent opacity={opacity} emissive={accent} emissiveIntensity={glow * 0.6} />
      </RoundedBox>
      {ledColor && (
        <mesh position={[w / 2 - 0.2, h / 2 - 0.14, d / 2 + 0.05]}>
          <sphereGeometry args={[0.065, 12, 12]} />
          <meshStandardMaterial color={ledColor} emissive={ledColor} emissiveIntensity={0.85} transparent opacity={opacity} />
        </mesh>
      )}
      <Text
        font={FONT}
        position={[0, sub ? 0.06 : -0.04, d / 2 + 0.02]}
        fontSize={Math.max(0.18, titleSize)}
        color={textColor}
        anchorX="center"
        anchorY="middle"
        maxWidth={w * 0.88}
        textAlign="center"
        fillOpacity={opacity}
      >
        {title}
      </Text>
      {sub && (
        <Text
          font={FONT}
          position={[0, -h * 0.25, d / 2 + 0.02]}
          fontSize={Math.max(0.18, subSize)}
          color="#475569"
          anchorX="center"
          anchorY="middle"
          maxWidth={w * 0.88}
          textAlign="center"
          fillOpacity={opacity}
        >
          {sub}
        </Text>
      )}
    </group>
  );
}

/** Travelling 3D message packet along an arc from `from` to `to` at progress `p` in (0, 1). */
export function TravelPacket({
  from,
  to,
  p,
  label,
  color = '#60a5fa',
  textColor = '#ffffff',
  arc = 0.45,
  w = 1.45,
  h = 0.48,
}: {
  from: Vec3;
  to: Vec3;
  p: number;
  label: string;
  color?: string;
  textColor?: string;
  arc?: number;
  w?: number;
  h?: number;
}) {
  if (p <= 0.01 || p >= 0.99) return null;
  const x = lerp(from[0], to[0], p);
  const y = lerp(from[1], to[1], p) + Math.sin(p * Math.PI) * arc;
  const z = lerp(from[2], to[2], p) + 0.28;
  return (
    <Card
      position={[x, y, z]}
      w={w}
      h={h}
      d={0.18}
      color={color}
      title={label}
      textColor={textColor}
      titleSize={0.18}
      glow={0.22}
    />
  );
}

/** 3D green checkmark built from solid rounded bars (no Unicode glyphs needed). */
export function CheckMark3D({ position, scale = 1, color = '#16a34a' }: { position: Vec3; scale?: number; color?: string }) {
  if (scale <= 0.01) return null;
  return (
    <group position={position} scale={scale}>
      <RoundedBox args={[0.28, 0.1, 0.1]} radius={0.03} position={[-0.1, -0.05, 0]} rotation={[0, 0, -Math.PI / 4]}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.3} />
      </RoundedBox>
      <RoundedBox args={[0.52, 0.1, 0.1]} radius={0.03} position={[0.13, 0.03, 0]} rotation={[0, 0, Math.PI / 4]}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.3} />
      </RoundedBox>
    </group>
  );
}

/** 3D red cross mark built from solid rounded bars. */
export function CrossMark3D({ position, scale = 1, color = '#ef4444' }: { position: Vec3; scale?: number; color?: string }) {
  if (scale <= 0.01) return null;
  return (
    <group position={position} scale={scale}>
      <RoundedBox args={[0.56, 0.11, 0.11]} radius={0.03} rotation={[0, 0, Math.PI / 4]}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.3} />
      </RoundedBox>
      <RoundedBox args={[0.56, 0.11, 0.11]} radius={0.03} rotation={[0, 0, -Math.PI / 4]}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.3} />
      </RoundedBox>
    </group>
  );
}

/** 3D padlock: shackle lifts when `open` > 0.5. */
export function Lock3D({ position, open = false, scale = 1, color }: { position: Vec3; open?: boolean; scale?: number; color?: string }) {
  if (scale <= 0.01) return null;
  const bodyColor = color ?? (open ? '#22c55e' : '#f59e0b');
  return (
    <group position={position} scale={scale}>
      <mesh position={[open ? -0.05 : 0, open ? 0.25 : 0.16, 0]} rotation={[0, 0, open ? 0.25 : 0]}>
        <torusGeometry args={[0.15, 0.04, 10, 24, Math.PI]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.35} roughness={0.4} />
      </mesh>
      <RoundedBox args={[0.42, 0.34, 0.18]} radius={0.05} position={[0, -0.02, 0]}>
        <meshStandardMaterial color={bodyColor} emissive={bodyColor} emissiveIntensity={0.2} roughness={0.4} />
      </RoundedBox>
    </group>
  );
}

/** 3D glowing plug pair that slides together horizontally as `connect` goes 0 -> 1. */
export function PlugPair({
  position,
  connect = 1,
  color = '#60a5fa',
  scale = 1,
}: {
  position: Vec3;
  connect?: number;
  color?: string;
  scale?: number;
}) {
  if (scale <= 0.01) return null;
  const sep = lerp(0.55, 0.12, connect);
  return (
    <group position={position} scale={scale}>
      {/* Left plug */}
      <group position={[-sep, 0, 0]}>
        <RoundedBox args={[0.38, 0.34, 0.28]} radius={0.05}>
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={connect > 0.8 ? 0.35 : 0.08} />
        </RoundedBox>
        <mesh position={[0.26, 0.08, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <cylinderGeometry args={[0.03, 0.03, 0.18, 10]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.5} roughness={0.3} />
        </mesh>
        <mesh position={[0.26, -0.08, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <cylinderGeometry args={[0.03, 0.03, 0.18, 10]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.5} roughness={0.3} />
        </mesh>
      </group>
      {/* Right socket */}
      <group position={[sep, 0, 0]}>
        <RoundedBox args={[0.38, 0.4, 0.32]} radius={0.05}>
          <meshStandardMaterial color={connect > 0.8 ? '#34d399' : '#cbd5e1'} emissive="#22c55e" emissiveIntensity={connect > 0.8 ? 0.3 : 0} />
        </RoundedBox>
      </group>
      {connect > 0.85 && (
        <Line points={[[-0.75, 0, 0], [0.75, 0, 0]]} color="#22c55e" lineWidth={3} transparent opacity={0.75} />
      )}
    </group>
  );
}
