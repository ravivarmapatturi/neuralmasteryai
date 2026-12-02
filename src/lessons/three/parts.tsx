import { Billboard, RoundedBox, Text } from '@react-three/drei';
import { FONT, useSceneTime } from './Movie3D';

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
