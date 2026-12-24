import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, OrbitControls } from '@react-three/drei';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { usePrefersReducedMotion } from '../../viz/primitives';
import { NotesContext } from '../notesContext';
import { StudioEnvironment } from './fx';

/** the subset of three-stdlib OrbitControls we use */
type OrbitCtl = { target: { set: (x: number, y: number, z: number) => void }; update: () => void; saveState: () => void; reset: () => void; enableDamping: boolean };

/* ---------- time helpers ---------- */
export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** progress of t inside [a, b], 0..1 */
export const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
export const ease = (v: number) => (v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2);
export const lerp = (a: number, b: number, v: number) => a + (b - a) * v;
export const FONT = '/fonts/Itim-Regular.ttf';

const TimeCtx = createContext(0);
/** Current scene time in seconds. */
export const useSceneTime = () => useContext(TimeCtx);

function Ticker({ playing, duration, onTick }: { playing: boolean; duration: number; onTick: (dt: number) => void }) {
  useFrame((_, dt) => {
    if (playing) onTick(Math.min(dt, 0.05));
  });
  void duration;
  return null;
}

/** Exposes the scene for the automated layout checker (scripts/_audit-lessons.cjs). */
function AuditHook() {
  const { scene, camera, size } = useThree();
  useEffect(() => {
    (window as unknown as { __m3d?: unknown }).__m3d = { scene, camera, size };
  }, [scene, camera, size]);
  return null;
}

/**
 * Keeps pale surfaces (paper panels, light cards) paper-white under the balanced lighting: any standard/physical
 * material whose colour is near-white gets a matching emissive lift once. Saturated colours are left untouched.
 */
function PaleLift() {
  const { scene } = useThree();
  const tick = useRef(0);
  useFrame(() => {
    if (tick.current++ % 20 !== 0) return;
    scene.traverse((o) => {
      const mats = (o as unknown as { material?: unknown }).material;
      for (const m of (Array.isArray(mats) ? mats : [mats]) as ({ isMeshStandardMaterial?: boolean; color?: import('three').Color; emissive?: import('three').Color; userData: Record<string, unknown> } | undefined)[]) {
        if (!m || !m.isMeshStandardMaterial || !m.color || !m.emissive || m.userData.paleLift) continue;
        m.userData.paleLift = true;
        const hsl = { h: 0, s: 0, l: 0 };
        m.color.getHSL(hsl);
        if (hsl.l > 0.82 && m.emissive.r + m.emissive.g + m.emissive.b < 0.05) m.emissive.copy(m.color).multiplyScalar(0.32);
      }
    });
  });
  return null;
}

/** A slow, small sway so every scene feels alive (disabled for reduced motion). */
function IdleDrift({ children }: { children: ReactNode }) {
  const ref = useRef<import('three').Group>(null);
  const reduced = usePrefersReducedMotion();
  useFrame(({ clock }) => {
    if (!ref.current || reduced) return;
    const k = clock.getElapsedTime();
    ref.current.rotation.y = Math.sin(k * 0.25) * 0.045;
    ref.current.rotation.x = Math.sin(k * 0.18) * 0.015;
  });
  return <group ref={ref}>{children}</group>;
}

/** Moves the camera back on narrow or tall canvases so the full scene width (about 10.6 units) always fits. */
function FitWidth({ base, controls, half = 4.95 }: { base: [number, number, number]; controls?: { current: OrbitCtl | null }; half?: number }) {
  const { camera, size } = useThree();
  useEffect(() => {
    const cam = camera as import('three').PerspectiveCamera;
    const aspect = size.width / Math.max(1, size.height);
    const vfov = (cam.fov * Math.PI) / 180;
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * aspect);
    const needed = Math.max(half / Math.tan(hfov / 2), 2.75 / Math.tan(vfov / 2));
    const len = Math.hypot(base[0], base[1], base[2]);
    cam.position.set(base[0], base[1], base[2]).setLength(Math.max(len, needed));
    cam.updateProjectionMatrix();
    const c = controls?.current;
    if (c) {
      // drop any leftover drag momentum, then put the target back at the centre
      c.enableDamping = false;
      c.target.set(0, 0, 0);
      c.update();
      cam.position.set(base[0], base[1], base[2]).setLength(Math.max(len, needed));
      c.update();
      requestAnimationFrame(() => { c.enableDamping = true; });
    }
  }, [camera, size.width, size.height, base[0], base[1], base[2], half]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/** Applies the +/− zoom buttons as a camera zoom factor (keeps the drag/scroll controls independent). */
function ZoomApply({ zoom }: { zoom: number }) {
  const { camera } = useThree();
  const prev = useRef(1);
  useEffect(() => {
    camera.position.multiplyScalar(prev.current / zoom);
    prev.current = zoom;
    camera.updateProjectionMatrix();
  }, [camera, zoom]);
  return null;
}

/** Moves the picture right so the notes panel on the left does not cover it. */
function ViewShift({ shift }: { shift: number }) {
  const { camera, size } = useThree();
  useEffect(() => {
    const cam = camera as import('three').PerspectiveCamera;
    if (shift > 0 && size.width > 700) cam.setViewOffset(size.width, size.height, -size.width * shift, 0, size.width, size.height);
    else cam.clearViewOffset();
    cam.updateProjectionMatrix();
  }, [camera, size.width, size.height, shift]);
  return null;
}

export interface MovieProps {
  /** Length of the animation in seconds. */
  duration: number;
  children: ReactNode;
  camera?: [number, number, number];
  /** Extra HTML controls under the picture (sliders, buttons). */
  controls?: ReactNode;
  /** Short line describing what is on screen right now. */
  caption?: (t: number) => string;
  height?: number;
  loop?: boolean;
  /** play forward once and hold the last frame (for step-to-step stories where the next step continues from here) */
  once?: boolean;
  /** half of the scene width (scene units) that must stay visible; smaller = closer camera */
  fit?: number;
  /** called once when a `once` movie reaches its end (e.g. to auto-advance to the next pill) */
  onEnd?: () => void;
}

export default function Movie3D({ duration, children, camera = [0, 2.2, 9], controls, caption, height, loop = false, once = false, fit = 4.95, onEnd }: MovieProps) {
  const reduced = usePrefersReducedMotion();
  const [t, setT] = useState(reduced ? duration : 0);
  const [playing, setPlaying] = useState(!reduced);
  const tRef = useRef(t);
  tRef.current = t;

  useEffect(() => {
    if (reduced) { setPlaying(false); setT(duration); }
  }, [reduced, duration]);

  /* Back-and-forth playback: play forward, hold 3 s on the end state, play backwards, hold 3 s, repeat,
     so the learner sees the change happen again and again without pressing replay. */
  const HOLD = 3;
  const phase = useRef<{ dir: 1 | -1; hold: number }>({ dir: 1, hold: 0 });
  const onTick = (dt: number) => {
    const ph = phase.current;
    if (ph.hold > 0) { ph.hold = Math.max(0, ph.hold - dt); return; }
    const next = tRef.current + ph.dir * dt;
    if (ph.dir === 1 && next >= duration) {
      setT(duration);
      if (loop) { setT(0); return; }
      if (once) { setPlaying(false); onEnd?.(); return; }
      ph.dir = -1; ph.hold = HOLD;
    } else if (ph.dir === -1 && next <= 0) {
      setT(0); ph.dir = 1; ph.hold = HOLD;
    } else setT(next);
  };

  const [zoom, setZoom] = useState(1);
  const controlsRef = useRef<OrbitCtl | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(() => typeof document !== 'undefined' && !!document.fullscreenElement);
  useEffect(() => {
    const on = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);
  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    // full screen takes the whole lesson (steps, stage and Back/Next), so the learner can keep moving between steps
    else void ((rootRef.current?.closest('.lsn-shell') as HTMLElement | null) ?? (rootRef.current?.closest('.lsn') as HTMLElement | null) ?? rootRef.current)?.requestFullscreen?.();
  };
  const resetView = () => { setZoom(1); setResetKey((k) => k + 1); };
  const notes = useContext(NotesContext);
  const shift = 0;
  const done = false;
  return (
    <div className="m3d" ref={rootRef}>
      <div className="m3d-frame" style={height ? { height } : undefined}>
        {notes && (
          <aside className="m3d-notes" aria-label="Step notes">
            <p className="lsn-count">{notes.count}</p>
            <h2>{notes.title}</h2>
            <div className="lsn-body">{notes.body}</div>
            {notes.takeaway && <p className="lsn-takeaway">{notes.takeaway}</p>}
          </aside>
        )}
        <div className="m3d-canvas">
        <Canvas camera={{ position: camera, fov: 42 }} dpr={[1, 1.75]} gl={{ antialias: true, alpha: true }} flat>
          {/* balanced key/fill so materials keep their real, saturated colour instead of washing to pastel */}
          <hemisphereLight args={['#ffffff', '#e2e8f0', 0.8]} />
          <ambientLight intensity={0.5} />
          <directionalLight position={[4, 8, 6]} intensity={1.15} />
          <pointLight position={[-5, 4, 6]} intensity={3.5} color="#ffffff" distance={22} />
          <directionalLight position={[-6, 3, -4]} intensity={0.25} />
          <StudioEnvironment />
          <PaleLift />
          <ViewShift shift={shift} />
          <FitWidth key={`fit-${resetKey}`} base={camera} controls={controlsRef} half={fit} />
          <AuditHook />
          <Ticker playing={playing} duration={duration} onTick={onTick} />
          <TimeCtx.Provider value={t}>
            <IdleDrift>{children}</IdleDrift>
          </TimeCtx.Provider>
          <ContactShadows position={[0, -2.55, 0]} opacity={0.32} scale={14} blur={2.6} far={6} resolution={512} color="#475569" />
          <OrbitControls ref={controlsRef as never} enablePan zoomToCursor enableZoom minDistance={3} maxDistance={18} minPolarAngle={0.15} maxPolarAngle={Math.PI - 0.15} />
          <ZoomApply key={`zoom-${resetKey}`} zoom={zoom} />
        </Canvas>
          {caption && <p className="m3d-caption">{caption(t)}</p>}
          <div className="m3d-zoom" role="group" aria-label="Zoom">
            <button type="button" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(3, z * 1.25))}>+</button>
            <button type="button" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.5, z / 1.25))}>−</button>
            <button type="button" aria-label="Reset view" title="Reset view" onClick={resetView}>⟲</button>
            <button type="button" aria-label={full ? 'Exit full screen' : 'Full screen'} title={full ? 'Exit full screen (Esc)' : 'Full screen'} onClick={toggleFull}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">{full ? <path d="M6 2v4H2M10 2v4h4M6 14v-4H2M10 14v-4h4" /> : <path d="M2 6V2h4M14 6V2h-4M2 10v4h4M14 10v4h-4" />}</svg>
            </button>
          </div>
          <span className="m3d-hint">drag to turn · scroll or pinch to zoom · right-drag to move</span>
        </div>
      </div>
      <div className="m3d-bar">
        <button
          type="button"
          className="m3d-play"
          aria-label={playing ? 'Pause' : done ? 'Replay' : 'Play'}
          onClick={() => {
            if (done) { setT(0); setPlaying(true); } else setPlaying((p) => !p);
          }}
        >
          {playing ? '❚❚' : done ? '↻' : '▶'}
        </button>
        <input
          type="range"
          aria-label="Scrub the animation"
          min={0}
          max={duration}
          step={0.01}
          value={t}
          onChange={(e) => { setPlaying(false); phase.current = { dir: 1, hold: 0 }; setT(Number(e.target.value)); }}
        />
        <span className="m3d-time">{t.toFixed(1)}s / {+duration.toFixed(1)}s</span>
      </div>
      {controls && <div className="m3d-controls">{controls}</div>}
    </div>
  );
}
