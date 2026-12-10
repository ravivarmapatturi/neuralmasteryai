/**
 * Distributed & Large-Scale Training on ONE persistent world:
 * Training a 7B Transformer (32 layers, d=4096, 112 GB static state) on 80 GB GPUs,
 * scaling up to 70B on a 64-GPU cluster. Every byte, communication volume, and
 * pipeline bubble fraction is computed live from real formulas.
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Arrow, Label } from '../mech';

export type ZeroStage = 'ddp' | 'zero1' | 'zero2' | 'zero3';

export const BASE_MODEL_B = 7;
export const GPU_VRAM_GB = 80;

export function staticMemoryGB(paramsB: number) {
  // Standard mixed-precision Adam: 2 B (bf16 weights) + 2 B (bf16 grads) + 4 B (fp32 master) + 8 B (Adam m, v) = 16 B/param
  const weights = 2 * paramsB;
  const grads = 2 * paramsB;
  const master = 4 * paramsB;
  const adam = 8 * paramsB;
  return { weights, grads, master, adam, optim: master + adam, total: 16 * paramsB };
}

export function activationGB(microBatch: number, checkpointing: boolean, mixedPrecision = true) {
  // Representative 7B layer activations at seq=2048: ~4.5 GB per seq in fp32, ~2.25 GB in bf16; checkpointing cuts ~6x
  const perSeq = mixedPrecision ? 2.25 : 4.5;
  const raw = microBatch * perSeq;
  return checkpointing ? raw * 0.16 : raw;
}

export function zeroPerGpu(paramsB: number, gpus: number, stage: ZeroStage) {
  const m = staticMemoryGB(paramsB);
  const w = stage === 'zero3' ? m.weights / gpus : m.weights;
  const g = stage === 'zero2' || stage === 'zero3' ? m.grads / gpus : m.grads;
  const o = stage === 'ddp' ? m.optim : m.optim / gpus;
  // Communication bytes per param per step relative to weights (2 bytes/param = Psi)
  const commFactor = stage === 'ddp' ? 2.0 : stage === 'zero1' ? 2.0 : stage === 'zero2' ? 2.0 : 3.0;
  return { w, g, o, total: w + g + o, commGB: commFactor * 2 * paramsB };
}

export function pipelineStats(stages: number, microBatches: number) {
  const totalSlots = stages * (stages - 1 + microBatches);
  const busySlots = stages * microBatches;
  const idleSlots = totalSlots - busySlots;
  const bubbleFrac = (stages - 1) / (stages - 1 + microBatches);
  return { totalSlots, busySlots, idleSlots, bubbleFrac, util: 1 - bubbleFrac, makespan: stages - 1 + microBatches };
}

export function tpCommMs(paramsPerLayerMB: number, tp: number, bwGBs: number) {
  // 2 all-reduces per layer (attn + mlp) on activations (~16 MB per microbatch): 2 * 2 * ((tp-1)/tp) * actSize
  if (tp <= 1) return 0;
  const bytesGB = (paramsPerLayerMB / 1000) * 2 * ((tp - 1) / tp);
  return (bytesGB / bwGBs) * 1000;
}

const f1 = (v: number) => v.toFixed(1);
const f2 = (v: number) => v.toFixed(2);
const pct = (v: number) => `${(v * 100).toFixed(1)}%`;

const C = {
  w: '#2563eb',
  g: '#7c3aed',
  o: '#d97706',
  act: '#0d9488',
  bad: '#dc2626',
  ok: '#16a34a',
};

/* ---------- 1. Single GPU OOM wall ---------- */
function SingleGpuOomScene({ paramsB }: { paramsB: number }) {
  const t = useSceneTime();
  const a = ease(seg(t, 0.2, 1.4));
  const m = staticMemoryGB(paramsB);
  const act = activationGB(4, false, true) * (paramsB / 7);
  const total = m.total + act;
  const maxShow = Math.max(160, total * 1.08);
  const scale = 7.4 / maxShow;
  const parts = [
    { name: 'Weights (bf16)', v: m.weights, col: C.w },
    { name: 'Gradients (bf16)', v: m.grads, col: C.g },
    { name: 'FP32 Master + Adam m,v', v: m.optim, col: C.o },
    { name: 'Activations', v: act, col: C.act },
  ];
  let acc = 0;
  const x0 = -3.7;
  const fits = total <= GPU_VRAM_GB;
  return (
    <group>
      <Label position={[0, 2.15, 0]} size={0.18} color="#0f172a">
        {`${paramsB}B model training memory on a single 80 GB GPU`}
      </Label>
      <group position={[x0, 0.72, 0]}>
        {parts.map((pt) => {
          const w = pt.v * scale * a;
          const cx = acc + w / 2;
          acc += w;
          return (
            <mesh key={pt.name} position={[cx, 0, 0]}>
              <boxGeometry args={[Math.max(0.02, w - 0.02), 0.68, 0.25]} />
              <meshStandardMaterial color={pt.col} />
            </mesh>
          );
        })}
        <Line points={[[GPU_VRAM_GB * scale, -0.58, 0.2], [GPU_VRAM_GB * scale, 0.58, 0.2]]} color={C.bad} lineWidth={3.2} />
        <Label position={[GPU_VRAM_GB * scale, 0.85, 0.2]} size={0.15} color={C.bad}>80 GB GPU limit</Label>
      </group>
      <group position={[-4.2, -0.35, 0]}>
        {parts.map((pt, i) => (
          <Label key={pt.name} position={[0, -i * 0.42, 0]} size={0.15} color={pt.col} anchorX="left">
            {`${pt.name}: ${f1(pt.v)} GB`}
          </Label>
        ))}
      </group>
      <group position={[0.9, -0.45, 0]}>
        <Label position={[0, 0, 0]} size={0.18} color={fits ? C.ok : C.bad} anchorX="left">
          {`Total needed: ${f1(total)} GB`}
        </Label>
        <Label position={[0, -0.48, 0]} size={0.16} color={fits ? C.ok : C.bad} anchorX="left">
          {fits ? 'Fits on 1 × 80 GB GPU!' : `OOM! Exceeds 80 GB by ${f1(total - GPU_VRAM_GB)} GB`}
        </Label>
        <Label position={[0, -0.96, 0]} size={0.14} color="#475569" anchorX="left">
          Static state alone = 16 bytes/param (112 GB at 7B)
        </Label>
      </group>
    </group>
  );
}

export function SingleGpuOomMovie() {
  const [paramsB, setParamsB] = useState(7);
  return (
    <Movie3D
      key={paramsB}
      duration={1.8}
      camera={[0, 0.2, 9.8]}
      caption={() =>
        paramsB <= 3
          ? `${paramsB}B model (${f1(staticMemoryGB(paramsB).total)} GB state) fits on one 80 GB GPU`
          : `At ${paramsB}B parameters, Adam state + weights + gradients need ${f1(staticMemoryGB(paramsB).total)} GB before activations — guaranteed OOM on 80 GB`
      }
      controls={
        <div className="lsn-pills" role="group" aria-label="Model size">
          {[1, 3, 7, 13, 70].map((v) => (
            <button key={v} type="button" aria-pressed={paramsB === v} onClick={() => setParamsB(v)}>
              {`${v}B params`}
            </button>
          ))}
        </div>
      }
    >
      <SingleGpuOomScene paramsB={paramsB} />
    </Movie3D>
  );
}

/* ---------- 2. Mixed precision: FP32 vs FP16 vs BF16 ---------- */
type PrecMode = 'fp32' | 'fp16' | 'bf16';
function MixedPrecisionScene({ mode }: { mode: PrecMode }) {
  const expBits = mode === 'fp32' ? 8 : mode === 'fp16' ? 5 : 8;
  const manBits = mode === 'fp32' ? 23 : mode === 'fp16' ? 10 : 7;
  const totalBits = 1 + expBits + manBits;
  const sampleGrad = 0.00003; // 3e-5: smaller than FP16 normal minimum (6.1e-5)!
  const storedGrad = mode === 'fp16' ? '0.00000 (underflows!)' : '0.00003 (preserved)';
  const speed = mode === 'fp32' ? '1.0x (CUDA cores)' : '2.5x+ (Tensor cores)';
  const actMem = mode === 'fp32' ? '18.0 GB' : '9.0 GB (halved)';
  return (
    <group>
      <Label position={[0, 2.0, 0]} size={0.18} color="#0f172a">
        {`${mode.toUpperCase()} bit layout (${totalBits} bits): 1 sign + ${expBits} exponent + ${manBits} mantissa`}
      </Label>
      {/* Visual bit blocks */}
      <group position={[-4.0, 0.95, 0]}>
        <mesh position={[0.2, 0, 0]}>
          <boxGeometry args={[0.35, 0.55, 0.2]} /><meshStandardMaterial color="#475569" />
        </mesh>
        <Label position={[0.2, -0.45, 0]} size={0.14} color="#475569">sign 1b</Label>
        <mesh position={[0.45 + (expBits * 0.2) / 2, 0, 0]}>
          <boxGeometry args={[expBits * 0.2, 0.55, 0.2]} /><meshStandardMaterial color="#dc2626" />
        </mesh>
        <Label position={[0.45 + (expBits * 0.2) / 2, 0, 0.14]} size={0.15} color="#ffffff">{`exp ${expBits}b`}</Label>
        <mesh position={[0.55 + expBits * 0.2 + (manBits * 0.2) / 2, 0, 0]}>
          <boxGeometry args={[manBits * 0.2, 0.55, 0.2]} /><meshStandardMaterial color="#2563eb" />
        </mesh>
        <Label position={[0.55 + expBits * 0.2 + (manBits * 0.2) / 2, 0, 0.14]} size={0.15} color="#ffffff">{`mantissa ${manBits}b`}</Label>
      </group>
      {/* Readout */}
      <group position={[-4.2, -0.35, 0]}>
        <Label position={[0, 0, 0]} size={0.16} color={mode === 'fp16' ? C.bad : C.ok} anchorX="left">
          {`Tiny gradient 3e-5 -> ${storedGrad}`}
        </Label>
        <Label position={[0, -0.45, 0]} size={0.15} color="#0f172a" anchorX="left">
          {`Compute speed: ${speed}   |   7B activations (mb=4): ${actMem}`}
        </Label>
        <Label position={[0, -0.9, 0]} size={0.15} color="#334155" anchorX="left">
          {mode === 'fp16'
            ? 'Needs GradScaler (multiply loss by 1024+ before backward) to avoid underflow'
            : mode === 'bf16'
            ? 'Same 8-bit range as FP32 (up to 1e38) -> no GradScaler needed; standard for LLMs'
            : 'Full precision master weights stay FP32 for optimizer updates even in BF16'}
        </Label>
      </group>
      <Label position={[0, -2.15, 0]} size={0.14} color="#475569">
        {`Mixed precision: forward & backward in BF16/FP16; FP32 master weights keep tiny updates (${sampleGrad}) exact`}
      </Label>
    </group>
  );
}

export function MixedPrecisionMovie() {
  const [mode, setMode] = useState<PrecMode>('bf16');
  return (
    <Movie3D
      key={mode}
      duration={1}
      camera={[0, 0.2, 9.8]}
      caption={() =>
        mode === 'fp32'
          ? 'FP32 everywhere is stable but misses Tensor Core speedups and doubles activation memory'
          : mode === 'fp16'
          ? 'FP16 has only 5 exponent bits (min normal ~6.1e-5): small gradients underflow to 0 without loss scaling'
          : 'BF16 keeps all 8 exponent bits of FP32 with 16-bit speed — drop-in stability with no GradScaler'
      }
      controls={
        <div className="lsn-pills" role="group" aria-label="Precision format">
          <button type="button" aria-pressed={mode === 'fp32'} onClick={() => setMode('fp32')}>FP32 (32-bit)</button>
          <button type="button" aria-pressed={mode === 'fp16'} onClick={() => setMode('fp16')}>FP16 (needs scaler)</button>
          <button type="button" aria-pressed={mode === 'bf16'} onClick={() => setMode('bf16')}>BF16 (8-bit exp)</button>
        </div>
      }
    >
      <MixedPrecisionScene mode={mode} />
    </Movie3D>
  );
}

/* ---------- 3. Activation checkpointing & gradient accumulation ---------- */
function ActivationTrickScene({ ckpt, mb }: { ckpt: boolean; mb: number }) {
  const effectiveBatch = 8;
  const accumSteps = effectiveBatch / mb;
  const act = activationGB(mb, ckpt, true);
  const wAndOpt = 14.0; // Illustrative LoRA/sharded weights+opt on 1 GPU to highlight activation scaling
  const total = wAndOpt + act;
  const scale = 6.5 / 36;
  return (
    <group>
      <Label position={[0, 2.0, 0]} size={0.17} color="#0f172a">
        {`Keep effective batch = ${effectiveBatch} using micro-batch ${mb} × ${accumSteps} accumulation steps`}
      </Label>
      <group position={[-3.5, 0.85, 0]}>
        <mesh position={[(wAndOpt * scale) / 2, 0, 0]}>
          <boxGeometry args={[wAndOpt * scale, 0.6, 0.2]} /><meshStandardMaterial color={C.w} />
        </mesh>
        <mesh position={[wAndOpt * scale + (act * scale) / 2, 0, 0]}>
          <boxGeometry args={[Math.max(0.05, act * scale), 0.6, 0.2]} /><meshStandardMaterial color={C.act} />
        </mesh>
        <Label position={[(wAndOpt * scale) / 2, 0.55, 0]} size={0.14} color={C.w}>base weights</Label>
        <Label position={[wAndOpt * scale + (act * scale) / 2, -0.55, 0]} size={0.14} color={C.act}>
          {`activations ${f1(act)} GB`}
        </Label>
      </group>
      <group position={[-4.2, -0.55, 0]}>
        <Label position={[0, 0, 0]} size={0.16} color="#0f172a" anchorX="left">
          {`Peak activations: ${f1(act)} GB   |   Weights + Act = ${f1(total)} GB`}
        </Label>
        <Label position={[0, -0.45, 0]} size={0.15} color={ckpt ? C.o : C.ok} anchorX="left">
          {`Activation checkpointing: ${ckpt ? 'ON (+33% recompute, ~6x less act VRAM)' : 'OFF (stores every layer activation)'}`}
        </Label>
        <Label position={[0, -0.9, 0]} size={0.15} color="#475569" anchorX="left">
          {`Gradient accumulation: sum ${accumSteps} forward/backward passes before 1 optimizer step`}
        </Label>
      </group>
    </group>
  );
}

export function ActivationTrickMovie() {
  const [ckpt, setCkpt] = useState(true);
  const [mb, setMb] = useState(2);
  return (
    <Movie3D
      key={`${ckpt}-${mb}`}
      duration={1}
      camera={[0, 0.2, 9.8]}
      caption={() =>
        `Micro-batch ${mb} × ${8 / mb} accum steps + checkpointing ${ckpt ? 'ON' : 'OFF'}: activation VRAM drops to ${f1(activationGB(mb, ckpt, true))} GB with identical batch gradients`
      }
      controls={
        <div className="lsn-calc">
          <div className="lsn-pills" role="group" aria-label="Micro-batch size">
            {[1, 2, 4, 8].map((v) => (
              <button key={v} type="button" aria-pressed={mb === v} onClick={() => setMb(v)}>
                {`micro-batch ${v}`}
              </button>
            ))}
          </div>
          <div className="lsn-pills" role="group" aria-label="Activation checkpointing">
            <button type="button" aria-pressed={!ckpt} onClick={() => setCkpt(false)}>Checkpointing OFF</button>
            <button type="button" aria-pressed={ckpt} onClick={() => setCkpt(true)}>Checkpointing ON (-84% act)</button>
          </div>
        </div>
      }
    >
      <ActivationTrickScene ckpt={ckpt} mb={mb} />
    </Movie3D>
  );
}

/* ---------- 4. Data Parallelism (DDP) & Gradient All-Reduce ---------- */
const LOCAL_GRADS = [0.8, -0.2, 0.4, 0.6];
const AVG_GRAD = LOCAL_GRADS.reduce((a, b) => a + b, 0) / 4; // 0.40

function DataParallelScene({ sync }: { sync: boolean }) {
  const t = useSceneTime();
  const phase = t < 1.5 ? 0 : t < 3.4 ? 1 : 2;
  const pSync = ease(seg(t, 1.5, 3.3));
  return (
    <group>
      <Label position={[0, 2.05, 0]} size={0.17} color="#0f172a">
        {phase === 0
          ? '1. Each GPU gets a different batch shard and computes its local gradient'
          : phase === 1
          ? '2. Ring All-Reduce averages gradients across all 4 GPUs (28 GB/step for 7B)'
          : sync
          ? `3. All 4 GPUs hold identical g_avg = ${f2(AVG_GRAD)} and stay in lockstep`
          : '3. Without All-Reduce, every GPU updates differently and replicas diverge!'}
      </Label>
      {LOCAL_GRADS.map((g, i) => {
        const x = -3.15 + i * 2.1;
        const shownG = sync && phase >= 1 ? lerp(g, AVG_GRAD, pSync) : g;
        const col = phase === 2 && sync ? '#16a34a' : '#2563eb';
        return (
          <group key={i} position={[x, 0.25, 0]}>
            <RoundedBox args={[1.65, 1.45, 0.25]} radius={0.1}>
              <meshStandardMaterial color="#f8fafc" />
            </RoundedBox>
            <Label position={[0, 0.45, 0.16]} size={0.15} color="#0f172a">{`GPU ${i}`}</Label>
            <Label position={[0, 0.1, 0.16]} size={0.14} color="#64748b">{`shard ${i + 1}/4`}</Label>
            <Label position={[0, -0.32, 0.16]} size={0.16} color={col}>
              {`g = ${f2(shownG)}`}
            </Label>
            {i < 3 && phase === 1 && sync && (
              <Arrow from={[0.88, 0, 0.1]} to={[1.22, 0, 0.1]} color="#d97706" head={0.14} />
            )}
          </group>
        );
      })}
      <Label position={[0, -1.35, 0]} size={0.15} color={sync ? '#15803d' : '#b91c1c'}>
        {sync
          ? `Averaged gradient: (${LOCAL_GRADS.map(f2).join(' + ')}) / 4 = ${f2(AVG_GRAD)}`
          : 'No sync: GPU 0 steps by +0.80 while GPU 1 steps by -0.20 (broken weights)'}
      </Label>
      <Label position={[0, -1.85, 0]} size={0.14} color="#475569">
        {`DDP limit: every GPU still holds full 112 GB state (weights + grads + Adam) for 7B`}
      </Label>
    </group>
  );
}

export function DataParallelMovie() {
  const [sync, setSync] = useState(true);
  return (
    <Movie3D
      key={String(sync)}
      duration={4.5}
      camera={[0, 0.2, 9.8]}
      caption={() =>
        sync
          ? 'DDP scales batch throughput by averaging local gradients with Ring All-Reduce (overlapped with backward buckets)'
          : 'Without gradient synchronization, each GPU drifts onto different weights'
      }
      controls={
        <div className="lsn-pills" role="group" aria-label="Gradient synchronization">
          <button type="button" aria-pressed={sync} onClick={() => setSync(true)}>With All-Reduce (DDP)</button>
          <button type="button" aria-pressed={!sync} onClick={() => setSync(false)}>No sync (broken)</button>
        </div>
      }
    >
      <DataParallelScene sync={sync} />
    </Movie3D>
  );
}

/* ---------- 5. FSDP / ZeRO sharding for 7B ---------- */
const STAGES: { id: ZeroStage; label: string }[] = [
  { id: 'ddp', label: 'Plain DDP' },
  { id: 'zero1', label: 'ZeRO-1 (Opt)' },
  { id: 'zero2', label: 'ZeRO-2 (+Grads)' },
  { id: 'zero3', label: 'ZeRO-3 / FSDP' },
];

function FsdpZeroScene({ gpus, stage }: { gpus: number; stage: ZeroStage }) {
  const s = zeroPerGpu(BASE_MODEL_B, gpus, stage);
  const fits = s.total <= GPU_VRAM_GB;
  const maxGB = 120;
  const scale = 7.4 / maxGB;
  const bars = [
    { name: 'Weights (bf16)', v: s.w, col: C.w, sharded: stage === 'zero3' },
    { name: 'Gradients (bf16)', v: s.g, col: C.g, sharded: stage === 'zero2' || stage === 'zero3' },
    { name: 'Optimizer (fp32+Adam)', v: s.o, col: C.o, sharded: stage !== 'ddp' },
  ];
  let acc = 0;
  return (
    <group>
      <Label position={[0, 2.05, 0]} size={0.17} color="#0f172a">
        {`7B model on ${gpus} GPUs — ${STAGES.find((x) => x.id === stage)?.label}`}
      </Label>
      <group position={[-3.7, 0.95, 0]}>
        {bars.map((b) => {
          const w = b.v * scale;
          const cx = acc + w / 2;
          acc += w;
          return (
            <mesh key={b.name} position={[cx, 0, 0]}>
              <boxGeometry args={[Math.max(0.03, w - 0.02), 0.7, 0.24]} />
              <meshStandardMaterial color={b.col} />
            </mesh>
          );
        })}
        <Line points={[[GPU_VRAM_GB * scale, -0.55, 0.2], [GPU_VRAM_GB * scale, 0.55, 0.2]]} color={C.bad} lineWidth={3} />
        <Label position={[GPU_VRAM_GB * scale, 0.8, 0.2]} size={0.14} color={C.bad}>80 GB GPU</Label>
      </group>
      <group position={[-4.2, -0.25, 0]}>
        {bars.map((b, i) => (
          <Label key={b.name} position={[0, -i * 0.42, 0]} size={0.15} color={b.col} anchorX="left">
            {`${b.name}: ${f2(b.v)} GB/GPU (${b.sharded ? `sharded 1/${gpus}` : 'replicated'})`}
          </Label>
        ))}
      </group>
      <group position={[1.1, -0.45, 0]}>
        <Label position={[0, 0, 0]} size={0.18} color={fits ? C.ok : C.bad} anchorX="left">
          {`Total/GPU: ${f2(s.total)} GB`}
        </Label>
        <Label position={[0, -0.46, 0]} size={0.15} color="#334155" anchorX="left">
          {`Step comm: ${f1(s.commGB)} GB (${stage === 'zero3' ? '1.5x DDP' : '1.0x DDP'})`}
        </Label>
        <Label position={[0, -0.92, 0]} size={0.15} color={fits ? C.ok : C.bad} anchorX="left">
          {fits ? `Fits with ${f1(GPU_VRAM_GB - s.total)} GB left for acts!` : 'Still OOM on 80 GB!'}
        </Label>
      </group>
    </group>
  );
}

export function FsdpZeroMovie() {
  const [gpus, setGpus] = useState(8);
  const [stage, setStage] = useState<ZeroStage>('zero3');
  const s = zeroPerGpu(BASE_MODEL_B, gpus, stage);
  return (
    <Movie3D
      key={`${gpus}-${stage}`}
      duration={1}
      camera={[0, 0.2, 9.8]}
      caption={() =>
        `${STAGES.find((x) => x.id === stage)?.label} on ${gpus} GPUs: ${f2(s.total)} GB/GPU (${f2(s.w)} w + ${f2(s.g)} g + ${f2(s.o)} opt)`
      }
      controls={
        <div className="lsn-calc">
          <div className="lsn-pills" role="group" aria-label="ZeRO / FSDP stage">
            {STAGES.map((st) => (
              <button key={st.id} type="button" aria-pressed={stage === st.id} onClick={() => setStage(st.id)}>
                {st.label}
              </button>
            ))}
          </div>
          <div className="lsn-pills" role="group" aria-label="GPU count">
            {[2, 4, 8, 16].map((k) => (
              <button key={k} type="button" aria-pressed={gpus === k} onClick={() => setGpus(k)}>
                {`${k} GPUs`}
              </button>
            ))}
          </div>
        </div>
      }
    >
      <FsdpZeroScene gpus={gpus} stage={stage} />
    </Movie3D>
  );
}

/* ---------- 6. Tensor Parallelism: split individual weight matrices ---------- */
function TensorParallelScene({ tp, nvlink }: { tp: number; nvlink: boolean }) {
  const bw = nvlink ? 900 : 50; // GB/s NVLink vs PCIe/Ethernet
  const commMs = tpCommMs(16, tp, bw); // 16 MB activation tensor per layer
  const perLayerTotalMs = commMs * 32; // across 32 layers
  const memShare = 14 / tp;
  return (
    <group>
      <Label position={[0, 2.05, 0]} size={0.17} color="#0f172a">
        {`Tensor Parallelism (TP = ${tp}): split MLP & Attention matrices across GPUs`}
      </Label>
      {Array.from({ length: tp }, (_, i) => {
        const w = Math.min(1.6, 6.2 / tp - 0.15);
        const x = -((tp - 1) * (w + 0.18)) / 2 + i * (w + 0.18);
        return (
          <group key={i} position={[x, 0.55, 0]}>
            <RoundedBox args={[w, 1.35, 0.2]} radius={0.07}>
              <meshStandardMaterial color="#dbeafe" />
            </RoundedBox>
            <Label position={[0, 0.35, 0.14]} size={0.14} color="#1d4ed8">{`GPU ${i}`}</Label>
            <Label position={[0, 0.02, 0.14]} size={0.14} color="#0f172a">{`W_${i + 1} (1/${tp})`}</Label>
            <Label position={[0, -0.32, 0.14]} size={0.14} color="#475569">{`${f1(memShare)} GB`}</Label>
          </group>
        );
      })}
      <Label position={[0, -0.65, 0]} size={0.16} color={tp > 1 ? C.o : C.ok}>
        {tp > 1
          ? 'Column-parallel -> GeLU -> Row-parallel -> 1 All-Reduce per block (2 per layer)'
          : 'TP = 1: single GPU executes full matrix with zero sync overhead'}
      </Label>
      <Label position={[0, -1.25, 0]} size={0.16} color={perLayerTotalMs > 5 ? C.bad : C.ok}>
        {`32-layer activation All-Reduce comm time (${nvlink ? 'NVLink 900 GB/s' : 'Ethernet 50 GB/s'}): ${f2(perLayerTotalMs)} ms/step`}
      </Label>
      <Label position={[0, -1.78, 0]} size={0.14} color="#475569">
        {nvlink
          ? 'NVLink keeps TP fast inside a single 8-GPU node'
          : 'Over slow Ethernet, per-layer All-Reduce stalls every forward/backward pass!'}
      </Label>
    </group>
  );
}

export function TensorParallelMovie() {
  const [tp, setTp] = useState(4);
  const [nvlink, setNvlink] = useState(true);
  return (
    <Movie3D
      key={`${tp}-${nvlink}`}
      duration={1}
      camera={[0, 0.2, 9.8]}
      caption={() =>
        `TP=${tp} splits every layer matrix across ${tp} GPUs (${f1(14 / tp)} GB weights/GPU) and needs 2 All-Reduces per layer`
      }
      controls={
        <div className="lsn-calc">
          <div className="lsn-pills" role="group" aria-label="TP degree">
            {[1, 2, 4, 8].map((v) => (
              <button key={v} type="button" aria-pressed={tp === v} onClick={() => setTp(v)}>
                {`TP = ${v}`}
              </button>
            ))}
          </div>
          <div className="lsn-pills" role="group" aria-label="Interconnect">
            <button type="button" aria-pressed={nvlink} onClick={() => setNvlink(true)}>NVLink (900 GB/s)</button>
            <button type="button" aria-pressed={!nvlink} onClick={() => setNvlink(false)}>Ethernet (50 GB/s)</button>
          </div>
        </div>
      }
    >
      <TensorParallelScene tp={tp} nvlink={nvlink} />
    </Movie3D>
  );
}

/* ---------- 7. Pipeline Parallelism & the Pipeline Bubble ---------- */
function PipelineParallelScene({ stages, micro }: { stages: number; micro: number }) {
  const st = pipelineStats(stages, micro);
  const cols = st.makespan;
  const gridW = 6.8;
  const cellW = gridW / cols;
  const gridH = 2.4;
  const cellH = gridH / stages;
  const xStart = -2.4;
  const yTop = 1.45;
  return (
    <group>
      <Label position={[0, 2.05, 0]} size={0.17} color="#0f172a">
        {`Pipeline: ${stages} stages (${Math.round(32 / stages)} layers/GPU) × ${micro} micro-batches`}
      </Label>
      {Array.from({ length: stages }, (_, s) => {
        const y = yTop - (s + 0.5) * cellH;
        return (
          <group key={s}>
            <Label position={[xStart - 0.2, y, 0]} size={0.14} color="#334155" anchorX="right">
              {`Stage ${s + 1}`}
            </Label>
            {Array.from({ length: cols }, (_, tick) => {
              const busy = tick >= s && tick < s + micro;
              const x = xStart + (tick + 0.5) * cellW;
              return (
                <group key={tick} position={[x, y, 0]}>
                  <mesh>
                    <boxGeometry args={[cellW * 0.9, cellH * 0.84, 0.1]} />
                    <meshStandardMaterial color={busy ? '#2563eb' : '#fecaca'} />
                  </mesh>
                  {busy && cellW >= 0.36 && (
                    <Label position={[0, 0, 0.08]} size={0.14} color="#ffffff">
                      {`M${tick - s + 1}`}
                    </Label>
                  )}
                </group>
              );
            })}
          </group>
        );
      })}
      <Label position={[0, -1.45, 0]} size={0.17} color={st.bubbleFrac > 0.3 ? C.bad : C.ok}>
        {`Idle bubble = (P - 1) / (P - 1 + M) = ${stages - 1} / ${st.makespan} = ${pct(st.bubbleFrac)}`}
      </Label>
      <Label position={[0, -1.95, 0]} size={0.15} color="#475569">
        {`${st.busySlots} busy slots vs ${st.idleSlots} red bubble slots (utilization ${pct(st.util)})`}
      </Label>
    </group>
  );
}

export function PipelineParallelMovie() {
  const [stages, setStages] = useState(4);
  const [micro, setMicro] = useState(4);
  const st = pipelineStats(stages, micro);
  return (
    <Movie3D
      key={`${stages}-${micro}`}
      duration={1}
      camera={[0, 0.2, 9.8]}
      caption={() =>
        `${stages} stages × ${micro} micro-batches -> ${pct(st.bubbleFrac)} idle bubble; increase micro-batches or use 1F1B/interleaved schedules to shrink it`
      }
      controls={
        <div className="lsn-calc">
          <div className="lsn-pills" role="group" aria-label="Pipeline stages">
            {[2, 4, 8].map((p) => (
              <button key={p} type="button" aria-pressed={stages === p} onClick={() => setStages(p)}>
                {`${p} stages`}
              </button>
            ))}
          </div>
          <div className="lsn-pills" role="group" aria-label="Micro-batches">
            {[1, 4, 8, 16].map((m) => (
              <button key={m} type="button" aria-pressed={micro === m} onClick={() => setMicro(m)}>
                {`${m} micro-batches`}
              </button>
            ))}
          </div>
        </div>
      }
    >
      <PipelineParallelScene stages={stages} micro={micro} />
    </Movie3D>
  );
}

/* ---------- 8. 3D Parallelism on 64 GPUs (70B model) ---------- */
const CONFIGS = [
  { id: 'ddp', label: 'Pure DDP (1×1×64)', tp: 1, pp: 1, dp: 64, fsdp: false, note: 'Every GPU holds 1,120 GB -> OOM!' },
  { id: 'fsdp', label: 'Full FSDP (1×1×64)', tp: 1, pp: 1, dp: 64, fsdp: true, note: 'Fits (17.5 GB/GPU), heavy cross-node all-gather' },
  { id: '3d', label: '3D (TP=8 × PP=2 × DP=4)', tp: 8, pp: 2, dp: 4, fsdp: true, note: 'TP inside 8-GPU NVLink node, PP & FSDP across nodes' },
] as const;

function ThreeDParallelScene({ cfgId }: { cfgId: (typeof CONFIGS)[number]['id'] }) {
  const cfg = CONFIGS.find((c) => c.id === cfgId)!;
  const total70B = 70 * 16; // 1,120 GB static training state
  const perGpu = cfg.fsdp ? total70B / (cfg.tp * cfg.pp * cfg.dp) : total70B / (cfg.tp * cfg.pp);
  const bubble = pipelineStats(cfg.pp, 16).bubbleFrac;
  const fits = perGpu <= 65; // leave headroom for activations on 80 GB
  return (
    <group>
      <Label position={[0, 2.05, 0]} size={0.17} color="#0f172a">
        {`70B model (1,120 GB static state) across 64 × 80 GB GPUs (8 nodes × 8 GPUs)`}
      </Label>
      {['TP (intra-node)', 'PP (inter-node)', 'DP / FSDP (cluster)'].map((dim, i) => {
        const val = i === 0 ? cfg.tp : i === 1 ? cfg.pp : cfg.dp;
        const col = i === 0 ? C.w : i === 1 ? C.g : C.ok;
        const x = -3.0 + i * 3.0;
        return (
          <group key={dim} position={[x, 0.75, 0]}>
            <RoundedBox args={[2.5, 1.15, 0.2]} radius={0.08}>
              <meshStandardMaterial color="#f8fafc" />
            </RoundedBox>
            <Label position={[0, 0.25, 0.14]} size={0.15} color={col}>{dim}</Label>
            <Label position={[0, -0.22, 0.14]} size={0.22} color="#0f172a">{`${val}x`}</Label>
          </group>
        );
      })}
      <group position={[-4.1, -0.45, 0]}>
        <Label position={[0, 0, 0]} size={0.17} color={fits ? C.ok : C.bad} anchorX="left">
          {`Model state per GPU: ${perGpu.toFixed(1)} GB (${fits ? 'fits 80 GB easily' : 'OOM on 80 GB!'})`}
        </Label>
        <Label position={[0, -0.48, 0]} size={0.15} color="#334155" anchorX="left">
          {`Pipeline bubble (M=16): ${pct(bubble)}   |   TP×PP×DP = ${cfg.tp * cfg.pp * cfg.dp} GPUs`}
        </Label>
        <Label position={[0, -0.96, 0]} size={0.15} color="#475569" anchorX="left">
          {cfg.note}
        </Label>
      </group>
    </group>
  );
}

export function ThreeDParallelMovie() {
  const [cfg, setCfg] = useState<(typeof CONFIGS)[number]['id']>('3d');
  return (
    <Movie3D
      key={cfg}
      duration={1}
      camera={[0, 0.2, 9.8]}
      caption={() => '3D parallelism matches each strategy to its hardware link: TP on NVLink, PP across slow links, DP/FSDP for batch scale'}
      controls={
        <div className="lsn-pills" role="group" aria-label="3D configuration">
          {CONFIGS.map((c) => (
            <button key={c.id} type="button" aria-pressed={cfg === c.id} onClick={() => setCfg(c.id)}>
              {c.label}
            </button>
          ))}
        </div>
      }
    >
      <ThreeDParallelScene cfgId={cfg} />
    </Movie3D>
  );
}

/* ---------- 9. Interview check ---------- */
const DIST_VIEWS = [
  { id: 'mem', label: '7B Memory' },
  { id: 'fsdp', label: 'FSDP vs DDP' },
  { id: 'tp', label: 'TP vs PP' },
  { id: 'prec', label: 'BF16 vs FP16' },
] as const;

function DistributedInterviewScene({ focus }: { focus: (typeof DIST_VIEWS)[number]['id'] }) {
  const z3 = zeroPerGpu(7, 8, 'zero3');
  const z1 = zeroPerGpu(7, 8, 'zero1');
  const pb = pipelineStats(4, 8);
  const lines: [string, string][] =
    focus === 'mem'
      ? [
          ['7B mixed-precision Adam = 16 B/param = 112 GB', C.bad],
          ['Weights (bf16): 14 GB  +  Grads (bf16): 14 GB', C.w],
          ['FP32 master copy: 28 GB  +  Adam m,v: 56 GB', C.o],
          ['Activations add extra GB (cut ~6x by checkpointing)', C.act],
        ]
      : focus === 'fsdp'
      ? [
          ['DDP: 112 GB/GPU (replicates all 3 state pieces)', C.bad],
          [`ZeRO-1 (8 GPUs): ${f1(z1.total)} GB/GPU (shards Adam+master)`, C.o],
          [`FSDP/ZeRO-3 (8 GPUs): ${f1(z3.total)} GB/GPU (shards all 3)`, C.ok],
          ['Trade-off: FSDP does 1.5x comm (all-gather layers)', '#475569'],
        ]
      : focus === 'tp'
      ? [
          ['TP splits each layer width -> 2 All-Reduces/layer', C.w],
          ['Keep TP inside fast NVLink node (8 GPUs max)', '#0f172a'],
          [`PP splits layers -> bubble (P-1)/(P-1+M) = ${pct(pb.bubbleFrac)}`, C.g],
          ['PP sends tiny boundary tensors -> works across nodes', '#475569'],
        ]
      : [
          ['BF16: 8 exponent bits (same range as FP32 -> no scaler)', C.ok],
          ['FP16: 5 exponent bits (small grads underflow to 0)', C.bad],
          ['Both halve activation VRAM & double Tensor Core speed', '#0f172a'],
          ['Optimizer updates still run on FP32 master weights', '#475569'],
        ];
  return (
    <group>
      <group position={[-4.2, 1.4, 0]}>
        {lines.map(([txt, col], i) => (
          <Label key={txt} position={[0, -i * 0.65, 0]} size={i === 0 ? 0.19 : 0.16} color={col} anchorX="left">
            {txt}
          </Label>
        ))}
      </group>
    </group>
  );
}

export function DistributedInterviewMovie() {
  const [focus, setFocus] = useState<(typeof DIST_VIEWS)[number]['id']>('mem');
  return (
    <Movie3D
      key={focus}
      duration={1}
      camera={[0, 0.2, 9.8]}
      caption={() => 'Interview check: memory arithmetic, FSDP vs DDP, TP vs PP placement and BF16 precision'}
      controls={
        <div className="lsn-pills" role="group" aria-label="Interview topic">
          {DIST_VIEWS.map((v) => (
            <button key={v.id} type="button" aria-pressed={focus === v.id} onClick={() => setFocus(v.id)}>
              {v.label}
            </button>
          ))}
        </div>
      }
    >
      <DistributedInterviewScene focus={focus} />
    </Movie3D>
  );
}

/* ---------- 10. Recap: scaling ladder ---------- */
const LADDER = [
  { name: '1 GPU: BF16 + Ckpt', sub: '2x speed, ~6x less act VRAM' },
  { name: 'DDP (Data Parallel)', sub: 'Scale batch via All-Reduce' },
  { name: 'FSDP / ZeRO-1,2,3', sub: 'Shard 112 GB -> 14 GB/GPU (8x)' },
  { name: 'TP + PP (3D Cluster)', sub: 'TP on NVLink, PP across nodes' },
];

function DistributedRecapScene() {
  const t = useSceneTime();
  const active = Math.min(3, Math.floor(seg(t, 0.1, 7.2) * 4));
  const mems = [130, 112, 14, 17.5];
  return (
    <group>
      {LADDER.map((step, i) => {
        const y = 1.35 - i * 0.9;
        const on = i === active;
        return (
          <group key={step.name} position={[-2.1, y, 0]}>
            <RoundedBox args={[4.4, 0.72, 0.14]} radius={0.07}>
              <meshStandardMaterial color={on ? '#dbeafe' : '#f8fafc'} />
            </RoundedBox>
            <Label position={[-2.0, 0.14, 0.1]} size={0.16} color={on ? C.w : '#334155'} anchorX="left">{step.name}</Label>
            <Label position={[-2.0, -0.14, 0.1]} size={0.14} color="#475569" anchorX="left">{step.sub}</Label>
          </group>
        );
      })}
      <group position={[1.0, 0.35, 0]}>
        <Label position={[0, 0.7, 0]} size={0.18} color="#0f172a" anchorX="left">
          {`Active stage ${active + 1}/4`}
        </Label>
        <Label position={[0, 0.2, 0]} size={0.16} color={mems[active] > 80 ? C.bad : C.ok} anchorX="left">
          {`Model state/GPU: ${mems[active]} GB`}
        </Label>
        <Label position={[0, -0.35, 0]} size={0.14} color="#475569" anchorX="left">
          {active === 3 ? '70B scales across 64 GPUs!' : '7B model across 80 GB GPUs'}
        </Label>
      </group>
    </group>
  );
}

export function DistributedRecapMovie() {
  return (
    <Movie3D
      duration={8}
      camera={[0, 0.2, 9.8]}
      caption={(t) => {
        const i = Math.min(3, Math.floor(seg(t, 0.1, 7.2) * 4));
        return `Recap (${LADDER[i].name}): match the parallelism dimension to memory and network limits`;
      }}
    >
      <DistributedRecapScene />
    </Movie3D>
  );
}
