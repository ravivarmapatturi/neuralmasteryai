/**
 * Agent evaluation animated on the lesson's 10 recorded runs: each run is a lane of tool-call beads coloured by
 * the trajectory check (match / wrong args / extra / invalid), then an outcome grader sweeps down the lanes and
 * stamps pass or fail, and the scoreboard fills: task success, the agent claiming success, trajectory match, cost.
 */
import { RoundedBox } from '@react-three/drei';
import { useMemo } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label } from '../mech';
import { AGG, RUNS, SCORES } from './AgentEvalScenes';

const COL = { match: '#16a34a', args: '#f59e0b', extra: '#94a3b8', invalid: '#dc2626' } as const;
const DURATION = 12;
const laneY = (i: number) => 2.05 - i * 0.44;

function Scene() {
  const t = useSceneTime();
  const sweep = seg(t, 5.2, 8.6); // grader moving down the lanes
  const board = ease(seg(t, 8.8, 9.6));
  return (
    <group>
      <Label position={[-4.35, 2.55, 0]} size={0.13} color="#0f172a" anchorX="left">run</Label>
      <Label position={[-2.1, 2.55, 0]} size={0.13} color="#0f172a">trajectory (tool calls)</Label>
      <Label position={[1.35, 2.55, 0]} size={0.13} color="#0f172a">outcome</Label>
      {RUNS.map((r, i) => {
        const sc = SCORES[i];
        const y = laneY(i);
        const graded = sweep * RUNS.length > i + 0.5;
        return (
          <group key={i}>
            <Label position={[-4.35, y, 0]} size={0.11} color="#334155" anchorX="left">{`#${r.task.id} ${r.task.from}→${r.task.to}`}</Label>
            {sc.perCall.map((kind, k) => {
              const show = ease(seg(t, 0.3 + i * 0.25 + k * 0.18, 0.6 + i * 0.25 + k * 0.18));
              return show > 0 ? (
                <mesh key={k} position={[-3.0 + k * 0.42, y, 0]} scale={show}>
                  <sphereGeometry args={[0.13, 20, 20]} />
                  <meshStandardMaterial color={COL[kind]} emissive={COL[kind]} emissiveIntensity={0.25} />
                </mesh>
              ) : null;
            })}
            {graded && (
              <group position={[1.35, y, 0]}>
                <RoundedBox args={[0.9, 0.3, 0.05]} radius={0.08}><meshStandardMaterial color={sc.success ? '#dcfce7' : '#fee2e2'} /></RoundedBox>
                <Label position={[0, 0, 0.05]} size={0.1} color={sc.success ? '#166534' : '#991b1b'}>{sc.success ? 'pass' : sc.claims ? 'fail · claimed ✓' : 'fail'}</Label>
              </group>
            )}
          </group>
        );
      })}
      {sweep > 0 && sweep < 1 && <mesh position={[1.35, laneY(sweep * (RUNS.length - 1)), 0.12]}><boxGeometry args={[1.2, 0.04, 0.02]} /><meshStandardMaterial color="#6366f1" emissive="#6366f1" emissiveIntensity={0.8} /></mesh>}

      {/* legend */}
      <group position={[-2.1, -2.45, 0]}>
        {(Object.keys(COL) as (keyof typeof COL)[]).map((k, i) => (
          <group key={k} position={[-1.6 + i * 1.15, 0, 0]}>
            <mesh position={[-0.32, 0, 0]}><sphereGeometry args={[0.08, 16, 16]} /><meshStandardMaterial color={COL[k]} /></mesh>
            <Label position={[0.05, 0, 0]} size={0.1} color="#475569">{k === 'args' ? 'wrong args' : k}</Label>
          </group>
        ))}
      </group>

      {/* scoreboard */}
      {board > 0 && (
        <group position={[3.75, 0.2, 0]} scale={board}>
          <RoundedBox args={[2.3, 3.2, 0.06]} radius={0.12}><meshStandardMaterial color="#f8fafc" /></RoundedBox>
          <Label position={[0, 1.3, 0.05]} size={0.14} color="#0f172a">scorecard</Label>
          {[
            ['task success', `${AGG.success} / ${RUNS.length}`],
            ['claimed success', `${AGG.claims} / ${RUNS.length}`],
            ['false claims', `${AGG.falseClaims}`],
            ['exact trajectory', `${AGG.exact} / ${RUNS.length}`],
            ['tool-name recall', `${Math.round(AGG.nameAcc * 100)}%`],
            ['total cost', `$${AGG.totalUsd.toFixed(3)}`],
          ].map(([k, v], i) => (
            <group key={k} position={[0, 0.78 - i * 0.48, 0.05]}>
              <Label position={[-0.95, 0, 0]} size={0.105} color="#475569" anchorX="left">{k}</Label>
              <Label position={[0.95, 0, 0]} size={0.13} color="#0f172a" anchorX="right">{v}</Label>
            </group>
          ))}
        </group>
      )}
    </group>
  );
}

export default function AgentEval3D() {
  const caption = useMemo(() => (t: number) => (t < 5.2 ? 'Ten recorded runs: each bead is one tool call, coloured by the trajectory check' : t < 8.8 ? 'The outcome grader checks the real end state, not what the agent says' : 'The scorecard: success vs claimed success, trajectory and cost'), []);
  return (
    <Movie3D duration={DURATION} camera={[0, 0.1, 10]} caption={caption} fit={5.5}>
      <Scene />
    </Movie3D>
  );
}
