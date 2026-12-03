/**
 * Reusable 3D symbols for lessons. Each fits roughly a 1 x 1 x 1 box centred on the origin.
 * Use <Symbol3D kind="database" /> or let `symbolFor(label)` pick one from a label.
 */
import { RoundedBox, Text } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef, type ReactElement } from 'react';
import type { Group } from 'three';
import { FONT } from './Movie3D';

export type SymbolKind =
  | 'database' | 'cache' | 'api' | 'server' | 'user' | 'users' | 'browser' | 'phone' | 'cloud'
  | 'queue' | 'llm' | 'agent' | 'tool' | 'knowledge' | 'document' | 'lock' | 'key' | 'shield'
  | 'gateway' | 'container' | 'gpu' | 'function' | 'router' | 'chart' | 'clock' | 'mail' | 'storage' | 'search' | 'code';

type P = { color: string; glow?: number };
const M = ({ color, glow = 0, metal = 0.1, rough = 0.35 }: { color: string; glow?: number; metal?: number; rough?: number }) => (
  <meshPhysicalMaterial color={color} emissive={color} emissiveIntensity={glow * 0.6} metalness={metal} roughness={rough} clearcoat={0.6} clearcoatRoughness={0.25} />
);
const DARK = '#1e293b';
const LIGHT = '#f8fafc';

function Database({ color, glow }: P) {
  return (
    <group>
      {[-0.32, 0, 0.32].map((y, k) => (
        <group key={k} position={[0, y, 0]}>
          <mesh><cylinderGeometry args={[0.42, 0.42, 0.26, 40]} /><M color={color} glow={glow} /></mesh>
          <mesh position={[0, 0.131, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.42, 40]} /><meshStandardMaterial color={LIGHT} transparent opacity={0.35} /></mesh>
        </group>
      ))}
    </group>
  );
}
function Cache({ color, glow }: P) {
  return (
    <group>
      <RoundedBox args={[0.9, 0.55, 0.16]} radius={0.05}><M color={color} glow={glow} metal={0.3} /></RoundedBox>
      {[-0.3, -0.1, 0.1, 0.3].map((x) => <mesh key={x} position={[x, 0, 0.09]}><boxGeometry args={[0.13, 0.3, 0.03]} /><meshStandardMaterial color={DARK} /></mesh>)}
      {[-0.3, -0.15, 0, 0.15, 0.3].map((x) => <mesh key={'p' + x} position={[x, -0.33, 0]}><boxGeometry args={[0.05, 0.12, 0.05]} /><meshStandardMaterial color="#fbbf24" metalness={0.8} roughness={0.3} /></mesh>)}
      <mesh position={[0.36, 0.36, 0.1]} rotation={[0, 0, -0.5]}><coneGeometry args={[0.09, 0.28, 3]} /><meshStandardMaterial color="#facc15" emissive="#facc15" emissiveIntensity={0.6} /></mesh>
    </group>
  );
}
function Api({ color, glow }: P) {
  return (
    <group>
      <RoundedBox args={[0.85, 0.6, 0.3]} radius={0.1}><M color={color} glow={glow} /></RoundedBox>
      <Text font={FONT} position={[0, 0, 0.16]} fontSize={0.26} color={DARK} anchorX="center" anchorY="middle">{'{ }'}</Text>
      {[-0.25, 0, 0.25].map((y) => <mesh key={y} position={[0.52, y, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.045, 0.045, 0.2, 12]} /><meshStandardMaterial color="#94a3b8" metalness={0.7} /></mesh>)}
    </group>
  );
}
function Server({ color, glow }: P) {
  return (
    <group>
      <RoundedBox args={[0.7, 1, 0.6]} radius={0.05}><meshStandardMaterial color={DARK} roughness={0.5} /></RoundedBox>
      {[0.3, 0.1, -0.1, -0.3].map((y) => (
        <group key={y} position={[0, y, 0.31]}>
          <mesh><boxGeometry args={[0.58, 0.14, 0.02]} /><meshStandardMaterial color="#334155" /></mesh>
          <mesh position={[-0.2, 0, 0.02]}><sphereGeometry args={[0.03, 10, 10]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={1 + (glow ?? 0)} /></mesh>
        </group>
      ))}
    </group>
  );
}
function Person({ color, glow }: P) {
  return (
    <group position={[0, -0.05, 0]}>
      <mesh position={[0, 0.32, 0]}><sphereGeometry args={[0.18, 24, 24]} /><M color="#fcd9b6" /></mesh>
      <mesh position={[0, -0.12, 0]}><capsuleGeometry args={[0.24, 0.3, 8, 16]} /><M color={color} glow={glow} /></mesh>
    </group>
  );
}
function Users({ color, glow }: P) {
  return (
    <group>
      <group position={[-0.25, -0.05, -0.15]} scale={0.8}><Person color="#a5b4fc" /></group>
      <group position={[0.25, -0.05, -0.15]} scale={0.8}><Person color="#93c5fd" /></group>
      <group position={[0, 0, 0.1]}><Person color={color} glow={glow} /></group>
    </group>
  );
}
function Browser({ color, glow }: P) {
  return (
    <group>
      <RoundedBox args={[1, 0.72, 0.08]} radius={0.05}><meshStandardMaterial color="#334155" /></RoundedBox>
      <mesh position={[0, -0.05, 0.045]}><planeGeometry args={[0.92, 0.55]} /><meshBasicMaterial color={LIGHT} /></mesh>
      <mesh position={[0, 0.29, 0.045]}><planeGeometry args={[0.92, 0.1]} /><meshBasicMaterial color={color} /></mesh>
      {[0.05, -0.1, -0.22].map((y, k) => <mesh key={y} position={[-0.12 + k * 0.03, y, 0.05]}><planeGeometry args={[0.55 - k * 0.12, 0.05]} /><meshBasicMaterial color="#cbd5e1" /></mesh>)}
      <mesh position={[0, -0.5, 0]}><boxGeometry args={[0.35, 0.22, 0.06]} /><M color="#94a3b8" glow={glow} /></mesh>
    </group>
  );
}
function Phone({ color, glow }: P) {
  return (
    <group>
      <RoundedBox args={[0.48, 0.95, 0.07]} radius={0.07}><meshStandardMaterial color={DARK} /></RoundedBox>
      <mesh position={[0, 0, 0.04]}><planeGeometry args={[0.4, 0.8]} /><meshBasicMaterial color={color} /></mesh>
      <mesh position={[0, 0, 0.045]}><planeGeometry args={[0.3, 0.12]} /><meshBasicMaterial color={LIGHT} transparent opacity={0.8 + (glow ?? 0) * 0.2} /></mesh>
    </group>
  );
}
function Cloud({ color, glow }: P) {
  return (
    <group>
      {[[-0.3, -0.05, 0.26], [0, 0.12, 0.34], [0.3, -0.03, 0.27], [0.12, -0.12, 0.25], [-0.12, -0.12, 0.25]].map(([x, y, r], k) => (
        <mesh key={k} position={[x, y, 0]}><sphereGeometry args={[r, 24, 24]} /><M color={color} glow={glow} rough={0.6} /></mesh>
      ))}
    </group>
  );
}
function Queue({ color, glow }: P) {
  return (
    <group rotation={[0, 0, Math.PI / 2]}>
      <mesh><cylinderGeometry args={[0.3, 0.3, 1.1, 32, 1, true]} /><meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.35} roughness={0.1} transmission={0.4} side={2} /></mesh>
      {[-0.36, -0.12, 0.12, 0.36].map((y) => <mesh key={y} position={[0, y, 0]}><boxGeometry args={[0.32, 0.16, 0.22]} /><M color={color} glow={glow} /></mesh>)}
    </group>
  );
}
function Llm({ color, glow }: P) {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => { if (ref.current) ref.current.rotation.z = clock.getElapsedTime() * 0.4; });
  return (
    <group>
      <RoundedBox args={[0.8, 0.8, 0.2]} radius={0.06}><M color={DARK} /></RoundedBox>
      <RoundedBox args={[0.55, 0.55, 0.24]} radius={0.05}><M color={color} glow={0.35 + (glow ?? 0)} metal={0.4} /></RoundedBox>
      {[-0.28, -0.1, 0.1, 0.28].map((p) => (
        <group key={p}>
          <mesh position={[p, 0.47, 0]}><boxGeometry args={[0.06, 0.14, 0.06]} /><meshStandardMaterial color="#fbbf24" metalness={0.8} /></mesh>
          <mesh position={[p, -0.47, 0]}><boxGeometry args={[0.06, 0.14, 0.06]} /><meshStandardMaterial color="#fbbf24" metalness={0.8} /></mesh>
        </group>
      ))}
      <group ref={ref} position={[0, 0, 0.14]}><mesh><torusGeometry args={[0.18, 0.025, 8, 32]} /><meshStandardMaterial color={LIGHT} emissive={LIGHT} emissiveIntensity={0.6} /></mesh></group>
    </group>
  );
}
function Agent({ color, glow }: P) {
  return (
    <group>
      <RoundedBox args={[0.62, 0.48, 0.45]} radius={0.12} position={[0, 0.18, 0]}><M color={color} glow={glow} /></RoundedBox>
      {[-0.14, 0.14].map((x) => <mesh key={x} position={[x, 0.2, 0.23]}><sphereGeometry args={[0.07, 16, 16]} /><meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.2} /></mesh>)}
      <mesh position={[0, 0.5, 0]}><cylinderGeometry args={[0.02, 0.02, 0.18, 8]} /><meshStandardMaterial color="#94a3b8" /></mesh>
      <mesh position={[0, 0.61, 0]}><sphereGeometry args={[0.05, 12, 12]} /><meshStandardMaterial color="#f43f5e" emissive="#f43f5e" emissiveIntensity={1} /></mesh>
      <RoundedBox args={[0.5, 0.4, 0.36]} radius={0.08} position={[0, -0.28, 0]}><M color="#cbd5e1" /></RoundedBox>
    </group>
  );
}
function Tool({ color, glow }: P) {
  return (
    <group rotation={[0, 0, -0.7]}>
      <mesh><cylinderGeometry args={[0.06, 0.06, 0.8, 16]} /><M color="#94a3b8" metal={0.8} /></mesh>
      <mesh position={[0, 0.45, 0]}><torusGeometry args={[0.16, 0.07, 12, 24, Math.PI * 1.5]} /><M color={color} glow={glow} metal={0.6} /></mesh>
    </group>
  );
}
function Knowledge({ color, glow }: P) {
  const cols = [color, '#fda4af', '#86efac', '#fcd34d'];
  return (
    <group>
      {cols.map((c, k) => (
        <group key={k} position={[0, -0.3 + k * 0.2, 0]} rotation={[0, (k % 2 ? 0.12 : -0.1), 0]}>
          <RoundedBox args={[0.85, 0.17, 0.6]} radius={0.03}><M color={c} glow={k === 0 ? glow : 0} /></RoundedBox>
          <mesh position={[0, 0, 0.301]}><planeGeometry args={[0.78, 0.12]} /><meshBasicMaterial color={LIGHT} /></mesh>
        </group>
      ))}
    </group>
  );
}
function Document({ color, glow }: P) {
  return (
    <group>
      <RoundedBox args={[0.7, 0.9, 0.05]} radius={0.03}><M color={LIGHT} /></RoundedBox>
      <mesh position={[0, 0.32, 0.03]}><planeGeometry args={[0.5, 0.07]} /><meshBasicMaterial color={color} /></mesh>
      {[0.15, 0.02, -0.11, -0.24].map((y) => <mesh key={y} position={[0, y, 0.03]}><planeGeometry args={[0.5, 0.04]} /><meshBasicMaterial color="#cbd5e1" /></mesh>)}
      <mesh position={[0.25, -0.38, 0.03]}><circleGeometry args={[0.07, 16]} /><meshBasicMaterial color={color} transparent opacity={0.6 + (glow ?? 0) * 0.4} /></mesh>
    </group>
  );
}
function Lock({ color, glow }: P) {
  return (
    <group>
      <RoundedBox args={[0.66, 0.52, 0.3]} radius={0.06} position={[0, -0.15, 0]}><M color={color} glow={glow} metal={0.5} /></RoundedBox>
      <mesh position={[0, 0.17, 0]}><torusGeometry args={[0.2, 0.06, 12, 24, Math.PI]} /><M color="#94a3b8" metal={0.8} /></mesh>
      <mesh position={[0, -0.13, 0.16]}><cylinderGeometry args={[0.05, 0.05, 0.02, 12]} /><meshStandardMaterial color={DARK} /></mesh>
    </group>
  );
}
function Key({ color, glow }: P) {
  return (
    <group rotation={[0, 0, 0.6]}>
      <mesh position={[-0.25, 0, 0]}><torusGeometry args={[0.16, 0.06, 12, 24]} /><M color={color} glow={glow} metal={0.7} /></mesh>
      <mesh position={[0.15, 0, 0]}><boxGeometry args={[0.55, 0.08, 0.08]} /><M color={color} metal={0.7} /></mesh>
      {[0.25, 0.37].map((x) => <mesh key={x} position={[x, -0.08, 0]}><boxGeometry args={[0.06, 0.12, 0.08]} /><M color={color} metal={0.7} /></mesh>)}
    </group>
  );
}
function Shield({ color, glow }: P) {
  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.35, 1.2]}><cylinderGeometry args={[0.42, 0.05, 0.9, 32]} /><M color={color} glow={glow} metal={0.3} /></mesh>
      <Text font={FONT} position={[0, 0.05, 0.2]} fontSize={0.3} color={LIGHT} anchorX="center" anchorY="middle">✓</Text>
    </group>
  );
}
function Gateway({ color, glow }: P) {
  return (
    <group>
      {[-0.35, 0.35].map((x) => <mesh key={x} position={[x, 0, 0]}><boxGeometry args={[0.18, 1, 0.4]} /><M color={color} glow={glow} /></mesh>)}
      <mesh position={[0, 0.5, 0]}><boxGeometry args={[0.95, 0.16, 0.45]} /><M color={color} glow={glow} /></mesh>
      <mesh position={[0, -0.05, 0]}><planeGeometry args={[0.52, 0.85]} /><meshBasicMaterial color="#38bdf8" transparent opacity={0.25 + (glow ?? 0) * 0.3} /></mesh>
    </group>
  );
}
function Container({ color, glow }: P) {
  return (
    <group>
      <RoundedBox args={[1, 0.5, 0.45]} radius={0.03}><M color={color} glow={glow} metal={0.4} /></RoundedBox>
      {[-0.36, -0.18, 0, 0.18, 0.36].map((x) => <mesh key={x} position={[x, 0, 0.23]}><boxGeometry args={[0.04, 0.42, 0.02]} /><meshStandardMaterial color={DARK} transparent opacity={0.35} /></mesh>)}
    </group>
  );
}
function Gpu({ color, glow }: P) {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => { if (ref.current) ref.current.rotation.z = -clock.getElapsedTime() * 3; });
  return (
    <group>
      <RoundedBox args={[1, 0.5, 0.2]} radius={0.04}><M color={DARK} /></RoundedBox>
      <group ref={ref} position={[-0.22, 0, 0.11]}>{[0, 1, 2, 3, 4].map((k) => <mesh key={k} rotation={[0, 0, (k * Math.PI * 2) / 5]} position={[0, 0.08, 0]}><boxGeometry args={[0.05, 0.16, 0.01]} /><meshStandardMaterial color="#94a3b8" /></mesh>)}</group>
      <mesh position={[0.25, 0, 0.11]}><boxGeometry args={[0.32, 0.3, 0.02]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.5 + (glow ?? 0)} /></mesh>
      <mesh position={[0, -0.28, 0]}><boxGeometry args={[0.7, 0.06, 0.15]} /><meshStandardMaterial color="#fbbf24" metalness={0.8} /></mesh>
    </group>
  );
}
function Fn({ color, glow }: P) {
  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.45, 0.45, 0.2, 6]} /><M color={color} glow={glow} /></mesh>
      <Text font={FONT} position={[0, 0, 0.11]} fontSize={0.42} color={DARK} anchorX="center" anchorY="middle">λ</Text>
    </group>
  );
}
function Router({ color, glow }: P) {
  return (
    <group>
      <RoundedBox args={[0.95, 0.25, 0.55]} radius={0.06} position={[0, -0.2, 0]}><M color={color} glow={glow} /></RoundedBox>
      {[-0.3, 0.3].map((x) => <mesh key={x} position={[x, 0.15, -0.15]} rotation={[0, 0, x > 0 ? -0.2 : 0.2]}><cylinderGeometry args={[0.03, 0.03, 0.55, 8]} /><meshStandardMaterial color={DARK} /></mesh>)}
      {[-0.3, -0.1, 0.1, 0.3].map((x) => <mesh key={'l' + x} position={[x, -0.2, 0.28]}><sphereGeometry args={[0.03, 8, 8]} /><meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={1} /></mesh>)}
    </group>
  );
}
function Chart({ color, glow }: P) {
  return (
    <group position={[0, -0.4, 0]}>
      {[0.3, 0.55, 0.42, 0.8].map((h, k) => <mesh key={k} position={[-0.33 + k * 0.22, h / 2, 0]}><boxGeometry args={[0.16, h, 0.16]} /><M color={k === 3 ? color : '#a5b4fc'} glow={k === 3 ? glow : 0} /></mesh>)}
    </group>
  );
}
function Clock({ color, glow }: P) {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => { if (ref.current) ref.current.rotation.z = -clock.getElapsedTime(); });
  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.45, 0.45, 0.12, 40]} /><M color={color} glow={glow} /></mesh>
      <mesh position={[0, 0, 0.065]}><circleGeometry args={[0.38, 40]} /><meshBasicMaterial color={LIGHT} /></mesh>
      <group ref={ref} position={[0, 0, 0.08]}><mesh position={[0, 0.13, 0]}><boxGeometry args={[0.04, 0.27, 0.01]} /><meshBasicMaterial color={DARK} /></mesh></group>
      <mesh position={[0.08, 0, 0.08]} rotation={[0, 0, -Math.PI / 2]}><boxGeometry args={[0.05, 0.18, 0.01]} /><meshBasicMaterial color={DARK} /></mesh>
    </group>
  );
}
function Mail({ color, glow }: P) {
  return (
    <group>
      <RoundedBox args={[0.95, 0.62, 0.1]} radius={0.04}><M color={LIGHT} /></RoundedBox>
      <mesh position={[0, 0.12, 0.06]} rotation={[0, 0, Math.PI]}><coneGeometry args={[0.47, 0.38, 3]} /><M color={color} glow={glow} /></mesh>
    </group>
  );
}
function Storage({ color, glow }: P) {
  return (
    <group>
      <mesh><cylinderGeometry args={[0.42, 0.36, 0.8, 32]} /><M color={color} glow={glow} rough={0.5} /></mesh>
      <mesh position={[0, 0.41, 0]}><cylinderGeometry args={[0.45, 0.45, 0.06, 32]} /><M color="#64748b" /></mesh>
    </group>
  );
}
function Search({ color, glow }: P) {
  return (
    <group rotation={[0, 0, 0.6]}>
      <mesh position={[0, 0.15, 0]}><torusGeometry args={[0.25, 0.06, 12, 32]} /><M color={color} glow={glow} metal={0.4} /></mesh>
      <mesh position={[0, 0.15, 0]}><circleGeometry args={[0.22, 32]} /><meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.4} /></mesh>
      <mesh position={[0, -0.28, 0]}><cylinderGeometry args={[0.05, 0.06, 0.4, 12]} /><M color={DARK} /></mesh>
    </group>
  );
}
function Code({ color, glow }: P) {
  return (
    <group>
      <RoundedBox args={[1, 0.7, 0.08]} radius={0.05}><meshStandardMaterial color={DARK} /></RoundedBox>
      <Text font={FONT} position={[0, 0, 0.05]} fontSize={0.3} color={color} anchorX="center" anchorY="middle" fillOpacity={0.85 + (glow ?? 0) * 0.15}>{'</>'}</Text>
    </group>
  );
}

const MAP: Record<SymbolKind, (p: P) => ReactElement> = {
  database: Database, cache: Cache, api: Api, server: Server, user: Person, users: Users, browser: Browser, phone: Phone,
  cloud: Cloud, queue: Queue, llm: Llm, agent: Agent, tool: Tool, knowledge: Knowledge, document: Document, lock: Lock,
  key: Key, shield: Shield, gateway: Gateway, container: Container, gpu: Gpu, function: Fn, router: Router, chart: Chart,
  clock: Clock, mail: Mail, storage: Storage, search: Search, code: Code,
};

export function Symbol3D({ kind, color = '#6366f1', glow = 0, scale = 1 }: { kind: SymbolKind; color?: string; glow?: number; scale?: number }) {
  const C = MAP[kind];
  return <group scale={scale}><C color={color} glow={glow} /></group>;
}

/** Ordered rules: first match wins. Words are matched against the lowercased label (+ sub-label). */
const RULES: [RegExp, SymbolKind][] = [
  [/\b(redis|cache|cached|memcache|cdn edge)\b/, 'cache'],
  [/\b(db|database|sql|postgres|mysql|cosmos|mongo|dynamo|table|tables|replica|primary|shard|index store|vector db|vector store|vector index)\b/, 'database'],
  [/\b(knowledge|kb|docs index|wiki|corpus|library|catalog)\b/, 'knowledge'],
  [/\b(llm|model|gpt|claude|transformer|foundry|openai|embedding model|reranker|ranker|classifier)\b/, 'llm'],
  [/\b(agent|orchestrator|planner|worker agent|bot|assistant|copilot|specialist)\b/, 'agent'],
  [/\b(tool|tools|mcp server|runbook|plugin|function call|tool call)\b/, 'tool'],
  [/\b(gateway|api gateway|front door|ingress|load balancer|apim|proxy|waf)\b/, 'gateway'],
  [/\b(api|rest api|restful|grpc|endpoint|webhook|service|microservice|backend)\b/, 'api'],
  [/\b(queue|service bus|kafka|topic|event hub|event hubs|stream|broker|rabbitmq|sqs|outbox|inbox)\b/, 'queue'],
  [/\b(user|customer|shopper|employee|human|reviewer|engineer|on-call|client)\b/, 'user'],
  [/\b(users|customers|team|teams|clients)\b/, 'users'],
  [/\b(browser|web app|website|frontend|ui|page|chat page|portal)\b/, 'browser'],
  [/\b(phone|mobile|ios|android|app|tap|click|button)\b/, 'phone'],
  [/\b(gpu|gpus|cuda|accelerator|vram)\b/, 'gpu'],
  [/\b(server|vm|vms|host|node|nodes|instance|replica set|machine)\b/, 'server'],
  [/\b(container|docker|image|pod|pods|kubernetes|aks|k8s|cluster)\b/, 'container'],
  [/\b(function|functions|lambda|serverless)\b/, 'function'],
  [/\b(blob|bucket|s3|storage|disk|disks|data lake|lake|files|object)\b/, 'storage'],
  [/\b(secret|secrets|vault|key vault|token|tokens|key|keys|credential|password)\b/, 'key'],
  [/\b(lock|encrypt|encrypted|tls|https|private|auth|authn|authz|identity|entra|oauth|login)\b/, 'lock'],
  [/\b(firewall|guard|guardrail|shield|policy|security|defender|safety|filter)\b/, 'shield'],
  [/\b(slow network|network|vnet|vpc|subnet|router|dns|nat|peering|vpn|internet)\b/, 'router'],
  [/\b(cloud|azure|aws|gcp|region)\b/, 'cloud'],
  [/\b(search|retrieval|retriever|lookup|query|find)\b/, 'search'],
  [/\b(doc|document|documents|pdf|file|page|policy doc|chunk|chunks|prompt|order|orders|purchase|payment|charge)\b/, 'document'],
  [/\b(metric|metrics|dashboard|monitor|monitoring|chart|alert|alerts|telemetry|trace|traces|logs)\b/, 'chart'],
  [/\b(cron|schedule|timer|timeout|ttl|clock|time)\b/, 'clock'],
  [/\b(email|mail|notification|sms|chat|slack|message)\b/, 'mail'],
  [/\b(code|script|commit|repo|git|pipeline|ci|build|test|tests|config|deploy|release|rollback)\b/, 'code'],
];

export function symbolFor(label: string, sub = ''): SymbolKind | undefined {
  const t = `${label} ${sub}`.toLowerCase();
  for (const [re, kind] of RULES) if (re.test(t)) return kind;
  return undefined;
}
