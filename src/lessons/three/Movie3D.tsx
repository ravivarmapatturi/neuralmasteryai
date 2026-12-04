import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, OrbitControls } from '@react-three/drei';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { usePrefersReducedMotion } from '../../viz/primitives';
import { NotesContext } from '../notesContext';
import { StudioEnvironment } from './fx';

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
function FitWidth({ base }: { base: [number, number, number] }) {
  const { camera, size } = useThree();
  useEffect(() => {
    const cam = camera as import('three').PerspectiveCamera;
    const aspect = size.width / Math.max(1, size.height);
    const vfov = (cam.fov * Math.PI) / 180;
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * aspect);
    const needed = 4.95 / Math.tan(hfov / 2);
    const len = Math.hypot(base[0], base[1], base[2]);
    cam.position.set(base[0], base[1], base[2]).setLength(Math.max(len, needed));
    cam.updateProjectionMatrix();
  }, [camera, size.width, size.height, base[0], base[1], base[2]]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/** Applies the +/− zoom buttons as a camera zoom factor (keeps the drag/scroll controls independent). */
function ZoomApply({ zoom }: { zoom: number }) {
  const { camera } = useThree();
  useEffect(() => {
    const cam = camera as import('three').PerspectiveCamera;
    cam.zoom = zoom;
    cam.updateProjectionMatrix();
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
}

export default function Movie3D({ duration, children, camera = [0, 2.2, 9], controls, caption, height, loop = false }: MovieProps) {
  const reduced = usePrefersReducedMotion();
  const [t, setT] = useState(reduced ? duration : 0);
  const [playing, setPlaying] = useState(!reduced);
  const tRef = useRef(t);
  tRef.current = t;

  useEffect(() => {
    if (reduced) { setPlaying(false); setT(duration); }
  }, [reduced, duration]);

  const onTick = (dt: number) => {
    const next = tRef.current + dt;
    if (next >= duration) {
      if (loop) setT(0);
      else { setT(duration); setPlaying(false); }
    } else setT(next);
  };

  const [zoom, setZoom] = useState(1);
  const notes = useContext(NotesContext);
  const shift = 0;
  const done = t >= duration;
  return (
    <div className="m3d">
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
          <hemisphereLight args={['#ffffff', '#c7d2fe', 0.9]} />
          <ambientLight intensity={0.55} />
          <directionalLight position={[4, 8, 6]} intensity={1.6} />
          <pointLight position={[-5, 4, 6]} intensity={18} color="#a5b4fc" distance={22} />
          <directionalLight position={[-6, 3, -4]} intensity={0.35} />
          <StudioEnvironment />
          <ViewShift shift={shift} />
          <FitWidth base={camera} />
          <AuditHook />
          <Ticker playing={playing} duration={duration} onTick={onTick} />
          <TimeCtx.Provider value={t}>
            <IdleDrift>{children}</IdleDrift>
          </TimeCtx.Provider>
          <ContactShadows position={[0, -2.55, 0]} opacity={0.32} scale={14} blur={2.6} far={6} resolution={512} color="#312e81" />
          <OrbitControls enablePan zoomToCursor enableZoom minDistance={3} maxDistance={18} minPolarAngle={0.6} maxPolarAngle={1.75} minAzimuthAngle={-0.9} maxAzimuthAngle={0.9} />
          <ZoomApply zoom={zoom} />
        </Canvas>
          {caption && <p className="m3d-caption">{caption(t)}</p>}
          <div className="m3d-zoom" role="group" aria-label="Zoom">
            <button type="button" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(3, z * 1.25))}>+</button>
            <button type="button" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.5, z / 1.25))}>−</button>
            <button type="button" aria-label="Reset zoom" onClick={() => setZoom(1)}>⟲</button>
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
          onChange={(e) => { setPlaying(false); setT(Number(e.target.value)); }}
        />
        <span className="m3d-time">{t.toFixed(1)}s / {duration}s</span>
      </div>
      {controls && <div className="m3d-controls">{controls}</div>}
    </div>
  );
}
