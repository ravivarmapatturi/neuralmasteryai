/**
 * Computer use animated on the lesson's real run (PIX = runAgent('pixels')): a screen shows the sign-up form;
 * the cursor moves to each click point the model chose from its screenshot, typed text appears, a cookie banner
 * loads mid-task and shifts the form so one click lands on the wrong element, the agent retries with fresh
 * coordinates, and asks the user before pressing Submit.
 */
import { RoundedBox } from '@react-three/drei';
import { useMemo } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../mech';
import { PulseRing } from '../fx';
import { BANNER_H, H, PIX, screen, W } from './ComputerUseScenes';

const STEP = 1.15;
const DURATION = PIX.steps.length * STEP + 1.5;
const SW = 5.0, SH = (SW * H) / W; // screen size in scene units
const SC: Vec3 = [-1.4, 0.15, 0];
const px = (x: number, y: number): Vec3 => [SC[0] - SW / 2 + (x / W) * SW, SC[1] + SH / 2 - (y / H) * SH, 0.06];

function Scene() {
  const t = useSceneTime();
  const n = Math.min(PIX.steps.length - 1, Math.floor(t / STEP));
  const local = t - n * STEP;
  const s = PIX.steps[n];
  const banner = s.banner;
  const bannerIn = banner ? ease(Math.min(1, local / 0.4 + (n > PIX.steps.findIndex((x) => x.banner) ? 1 : 0))) : 0;
  const els = screen(false).map((e) => ({ ...e, y: e.y + BANNER_H * bannerIn }));
  // typed text so far
  const typed: Record<string, string> = {};
  PIX.steps.slice(0, n + (local > 0.6 ? 1 : 0)).forEach((x) => { const m = /^type "(.*)"$/.exec(x.act); if (m) typed[x.landed] = m[1]; });
  const checked = PIX.steps.slice(0, n + (local > 0.6 ? 1 : 0)).some((x) => x.landed === 'terms' && x.ok);
  // cursor: glide from the previous click point to this one
  const prevPt = PIX.steps.slice(0, n).reverse().find((x) => x.point)?.point ?? [700, 450];
  const tgt = s.point ?? prevPt;
  const u = ease(Math.min(1, local / 0.6));
  const cursor = px(lerp(prevPt[0], tgt[0], u), lerp(prevPt[1], tgt[1], u));
  const clicked = s.point && local > 0.6;
  return (
    <group>
      {/* monitor */}
      <RoundedBox args={[SW + 0.3, SH + 0.3, 0.2]} radius={0.12} position={[SC[0], SC[1], -0.12]}><meshStandardMaterial color="#1e293b" /></RoundedBox>
      <mesh position={[SC[0], SC[1], 0]}><planeGeometry args={[SW, SH]} /><meshStandardMaterial color="#ffffff" /></mesh>
      {bannerIn > 0 && (
        <group position={px(W / 2, (BANNER_H / 2) * bannerIn)}>
          <mesh><planeGeometry args={[SW, (BANNER_H / H) * SH * bannerIn]} /><meshStandardMaterial color="#fef3c7" /></mesh>
          <Label position={[0, 0, 0.02]} size={0.11} color="#92400e">We use cookies</Label>
        </group>
      )}
      {els.map((e) => {
        const c = px(e.x + e.w / 2, e.y + e.h / 2);
        const isBtn = e.role === 'button';
        const label = e.role === 'textbox' ? (typed[e.id] ?? e.name) : e.role === 'checkbox' ? '' : e.name;
        return (
          <group key={e.id} position={c}>
            <mesh><planeGeometry args={[(e.w / W) * SW, (e.h / H) * SH]} /><meshStandardMaterial color={isBtn ? (e.id === 'submit' ? '#2563eb' : '#e2e8f0') : e.id === 'terms' && checked ? '#16a34a' : '#e2e8f0'} /></mesh>
            <Label position={[e.role === 'checkbox' ? 1.1 : 0, 0, 0.02]} size={0.1} color={isBtn && e.id === 'submit' ? '#ffffff' : typed[e.id] ? '#0f172a' : '#64748b'}>{e.role === 'checkbox' ? e.name : label}</Label>
          </group>
        );
      })}
      {/* cursor */}
      <group position={[cursor[0], cursor[1], 0.12]}>
        <mesh rotation={[0, 0, Math.PI / 4]}><coneGeometry args={[0.07, 0.22, 3]} /><meshStandardMaterial color="#0f172a" /></mesh>
        {clicked && <PulseRing position={[0, 0, 0]} color={s.ok ? '#16a34a' : '#dc2626'} radius={0.18} active />}
      </group>
      {s.landed === 'permission' && local > 0.2 && (
        <group position={[SC[0], SC[1], 0.2]} scale={ease(seg(local, 0.2, 0.5))}>
          <RoundedBox args={[3, 0.8, 0.06]} radius={0.12}><meshStandardMaterial color="#ffffff" /></RoundedBox>
          <Label position={[0, 0.14, 0.05]} size={0.12} color="#0f172a">Agent: "Submit this form?"</Label>
          <Label position={[0, -0.16, 0.05]} size={0.1} color="#15803d">user approves</Label>
        </group>
      )}

      {/* action log */}
      <group position={[2.4, 1.9, 0]}>
        <Label position={[1, 0.35, 0]} size={0.13} color="#0f172a">model's actions (from screenshots)</Label>
        {PIX.steps.slice(0, n + 1).slice(-8).map((x, k, arr) => (
          <group key={x.n} position={[0, -k * 0.42, 0]}>
            <Label position={[0, 0, 0]} size={0.1} color={x.ok ? '#0f172a' : '#b91c1c'} anchorX="left">{`${x.n}. ${x.act}`}</Label>
            {k === arr.length - 1 && <Label position={[0, -0.18, 0]} size={0.085} color={x.ok ? '#475569' : '#b91c1c'} anchorX="left">{x.note}</Label>}
          </group>
        ))}
      </group>
    </group>
  );
}

export default function ComputerUse3D() {
  const caption = useMemo(() => (t: number) => {
    const s = PIX.steps[Math.min(PIX.steps.length - 1, Math.floor(t / STEP))];
    if (!s.ok) return 'The page shifted after the screenshot: the click lands on the wrong element';
    if (s.landed === 'permission') return 'Before a side effect, the agent asks the user';
    if (s.banner && s.act.startsWith('click')) return 'A fresh screenshot gives fresh coordinates: the retry lands';
    return 'Screenshot → the model picks an action → the harness clicks or types → new screenshot';
  }, []);
  return (
    <Movie3D duration={DURATION} camera={[0, 0, 10]} caption={caption} fit={5.4}>
      <Scene />
    </Movie3D>
  );
}
