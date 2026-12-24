/**
 * Shared helpers for "worked by hand" movies: a card whose rows appear in order, an auto-advancing scene sequence and a
 * "worked example, then try it" lead-in for movies that have several pill groups. Used by the Mathematics for AI lessons.
 */
import { useState, type ComponentProps, type ReactNode } from 'react';
import Movie3D, { useSceneTime } from '../Movie3D';
import { DataCard } from '../iso';
import { Pills } from './ml1Plot';

/** pause (ms) between one scene ending and the next starting */
export const NEXT_GAP = 1800;

/** a row that is laid out (so the card never changes size) but invisible until `show` */
export const Hid = ({ show, children }: { show: boolean; children: ReactNode }) => (show ? <>{children}</> : <span style={{ visibility: 'hidden' }}>{children}</span>);
/** reveal helper for scenes that already read the scene time: rv(t, 1.2, <b>…</b>) */
export const rv = (t: number, at: number, node: ReactNode): ReactNode => <Hid show={t >= at}>{node}</Hid>;

/**
 * onEnd handler that moves to the next key in `order` after a short pause. A learner's own click wins: the update only
 * applies while the scene that scheduled it is still the one showing.
 */
export function nextOnEnd<K>(k: K, order: readonly K[], set: (f: (cur: K) => K) => void, gap = NEXT_GAP) {
  return () => {
    const i = order.indexOf(k);
    if (i >= 0 && i < order.length - 1) setTimeout(() => set((cur) => (cur === k ? order[i + 1] : cur)), gap);
  };
}

/** DataCard whose rows appear one after another (from `from`, every `gap` s, or at explicit `times`) */
export function StepCard({ from = 0.4, gap = 0.7, times, rows, ...p }: ComponentProps<typeof DataCard> & { from?: number; gap?: number; times?: number[] }) {
  const t = useSceneTime();
  return <DataCard {...p} rows={rows.map((r, i) => <Hid key={i} show={t >= (times ? times[i] : from + i * gap)}>{r}</Hid>)} />;
}

/** a movie made of an ordered list of scenes (first one usually "by hand"); each plays once and the next starts by itself */
export function CycleMovie<K extends string | number>({ keys, auto, start, dur, cap, name, label, render, camera, fit = 6.3 }: {
  keys: readonly K[]; auto?: readonly K[]; start?: K; dur: (k: K) => number; cap: (k: K) => string; name: (k: K) => string; label: string; render: (k: K) => ReactNode;
  camera: [number, number, number] | ((k: K) => [number, number, number]);
  /** half scene width that must stay visible (Movie3D fit). 6.3 keeps ~12.6-unit-wide scenes unclipped on short desktop stages (1280x800, canvas aspect ~1.7); only moves the camera back on narrow canvases */
  fit?: number;
}) {
  const [k, setK] = useState<K>(start ?? keys[0]);
  return (
    <Movie3D key={String(k)} duration={dur(k)} once fit={fit} camera={typeof camera === 'function' ? camera(k) : camera} onEnd={nextOnEnd(k, auto ?? keys, setK)} caption={() => cap(k)}
      controls={<Pills label={label} opts={keys} value={k} set={setK} name={name} />}>
      {render(k)}
    </Movie3D>
  );
}

/** for movies that keep their own pill groups: play a worked example first, then switch to the explorable scene */
export function useHandLead() {
  const [hand, setHand] = useState(true);
  const onEnd = () => { setTimeout(() => setHand((c) => (c ? false : c)), NEXT_GAP); };
  const pills = <Pills label="Scene" opts={['hand', 'try'] as const} value={hand ? 'hand' : 'try'} set={(v) => setHand(v === 'hand')} name={(v) => (v === 'hand' ? 'worked example' : 'try it yourself')} />;
  return { hand, onEnd, pills };
}

/** play order for a pill group whose default is not the first option: the default first, then the others in pill order */
export const startFirst = <K,>(keys: readonly K[], start: K): K[] => [start, ...keys.filter((k) => k !== start)];
