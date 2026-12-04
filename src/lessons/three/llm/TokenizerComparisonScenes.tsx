import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { useSceneTime } from '../Movie3D';
import { Label } from '../parts';

export type TokenizerKind = 'word' | 'character' | 'subword' | 'byte';
const KIND: TokenizerKind[] = ['word', 'character', 'subword', 'byte'];
const KIND_LABEL: Record<TokenizerKind, string> = { word: 'word', character: 'character', subword: 'subword', byte: 'UTF-8 byte' };
const EXAMPLES = [
  { name: 'English', text: 'A fox codes fast.' },
  { name: 'Telugu', text: 'నక్క వేగంగా కోడ్ చేస్తుంది.' },
  { name: 'Python', text: 'for i in range(3):\n    print(i*i)' },
] as const;
const SUBWORD_VOCAB = [
  'A fox', 'A', ' fox', ' codes', ' fast', '.', 'న', 'క్క', ' వేగం', 'గా', ' కోడ్', ' చేస్తు', 'ంది',
  'for', ' i', ' in', ' range', '(3)', ':', '\n', '    ', 'print', '(', ')', '*', 'i',
];

/** Small transparent tokenizers for comparing mechanics; these are not model vocabularies. */
export function tokenize(text: string, kind: TokenizerKind): string[] {
  if (kind === 'word') return text.match(/\p{L}[\p{L}\p{N}_]*|\p{N}+|[^\s]/gu) ?? [];
  if (kind === 'character') return Array.from(text);
  if (kind === 'byte') return Array.from(new TextEncoder().encode(text), (byte) => byte.toString(16).toUpperCase().padStart(2, '0'));
  const pieces: string[] = [];
  let rest = text;
  while (rest.length) {
    const match = SUBWORD_VOCAB.filter((piece) => rest.startsWith(piece)).sort((a, b) => b.length - a.length)[0];
    const piece = match ?? Array.from(rest)[0];
    pieces.push(piece);
    rest = rest.slice(piece.length);
  }
  return pieces;
}

export const COUNT_MATRIX = EXAMPLES.map(({ text }) => KIND.map((kind) => tokenize(text, kind).length));
const ALL_PIECES = KIND.map((kind) => [...new Set(EXAMPLES.flatMap(({ text }) => tokenize(text, kind)))].sort());
export function tokenIds(text: string, kind: TokenizerKind) {
  const vocab = ALL_PIECES[KIND.indexOf(kind)];
  return tokenize(text, kind).map((piece) => vocab.indexOf(piece) + 1);
}

/** Cosine similarity of piece-frequency vectors. It measures spelling overlap, not meaning. */
export function pieceCosine(kind: TokenizerKind, a: string, b: string) {
  const vocab = ALL_PIECES[KIND.indexOf(kind)];
  const count = (text: string) => {
    const v = vocab.map(() => 0);
    tokenize(text, kind).forEach((piece) => { const i = vocab.indexOf(piece); if (i >= 0) v[i] += 1; });
    return v;
  };
  const x = count(a), y = count(b);
  const dot = x.reduce((sum, n, i) => sum + n * y[i], 0);
  const nx = Math.sqrt(x.reduce((sum, n) => sum + n * n, 0));
  const ny = Math.sqrt(y.reduce((sum, n) => sum + n * n, 0));
  return nx && ny ? dot / (nx * ny) : 0;
}

const f2 = (n: number) => n.toFixed(2);
const COLORS = ['#2563eb', '#16a34a', '#d97706', '#9333ea'];
const CAM: [number, number, number] = [0, 1.7, 10.7];

function BaseWorld({ focus = 0, kind = 'subword' }: { focus?: number; kind?: TokenizerKind }) {
  const pieces = tokenize(EXAMPLES[focus].text, kind);
  const n = pieces.length;
  const width = 8.8;
  const gap = width / n;
  return <group>
    <Label position={[-4.45, 2.15, 0]} size={0.17} anchorX="left">ONE MESSAGE: same three lines at every step</Label>
    {EXAMPLES.map((ex, i) => <group key={ex.name}>
      <Label position={[-4.45, 1.55 - i * 0.62, 0]} size={0.16} anchorX="left" color={i === focus ? '#b45309' : '#334155'}>{`${ex.name}: ${ex.text.replace('\n', '  ↵  ')}`}</Label>
      <Line points={[[-4.45, 1.25 - i * 0.62, -0.02], [4.45, 1.25 - i * 0.62, -0.02]]} color={i === focus ? '#f59e0b' : '#cbd5e1'} lineWidth={i === focus ? 2 : 1} />
    </group>)}
    <Label position={[0, -0.52, 0]} size={0.15} color="#475569">{`${KIND_LABEL[kind]} pieces for ${EXAMPLES[focus].name}: ${n} pieces → integer IDs`}</Label>
    {pieces.map((piece, i) => {
      const x = -width / 2 + (i + 0.5) * gap;
      const label = kind === 'character' && piece === ' ' ? '␠' : kind === 'subword' && piece === '\n' ? '↵' : kind === 'subword' && piece === '    ' ? '4 spaces' : piece;
      const size = Math.min(0.14, gap * 0.44);
      return <group key={`${i}-${piece}`}>
        <Line points={[[x - gap * 0.43, -1.0, 0], [x + gap * 0.43, -1.0, 0]]} color={COLORS[i % COLORS.length]} lineWidth={5} />
        <Label position={[x, -1.28, 0]} size={size} color="#1e293b" maxWidth={Math.max(0.12, gap * 0.92)}>{label}</Label>
        <Label position={[x, -1.64, 0]} size={0.12} color="#64748b">{String(tokenIds(EXAMPLES[focus].text, kind)[i])}</Label>
      </group>;
    })}
    <Label position={[0, -1.98, 0]} size={0.12} color="#64748b">piece boundaries are the coloured marks; IDs are assigned from this toy vocabulary</Label>
  </group>;
}

function TokenizerControls({ focus, setFocus, kind, setKind }: { focus: number; setFocus: (n: number) => void; kind: TokenizerKind; setKind: (k: TokenizerKind) => void }) {
  return <div className="lsn-calc">
    <div className="lsn-pills" role="group" aria-label="Choose running example">
      {EXAMPLES.map((e, i) => <button key={e.name} type="button" aria-pressed={focus === i} onClick={() => setFocus(i)}>{e.name}</button>)}
    </div>
    <div className="lsn-pills" role="group" aria-label="Choose tokenizer rule">
      {KIND.map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>{KIND_LABEL[k]}</button>)}
    </div>
    <p className="m3d-controls__note">Computed piece count: <b>{tokenize(EXAMPLES[focus].text, kind).length}</b>. Each piece is looked up as an integer ID.</p>
  </div>;
}

function InteractiveSplit({ initialKind = 'subword' }: { initialKind?: TokenizerKind }) {
  const [focus, setFocus] = useState(0);
  const [kind, setKind] = useState<TokenizerKind>(initialKind);
  return <Movie3D duration={6} loop camera={CAM} caption={() => 'The three lines stay fixed while the selected rule changes their boundaries'} controls={<TokenizerControls focus={focus} setFocus={setFocus} kind={kind} setKind={setKind} />}>
    <BaseWorld focus={focus} kind={kind} />
  </Movie3D>;
}

export function SplitMovie({ tokenizer = 'subword' }: { tokenizer?: TokenizerKind }) { return <InteractiveSplit initialKind={tokenizer} />; }
export function WordFailureMovie() { return <InteractiveSplit initialKind="word" />; }

export function ByteBoundaryMovie() { return <InteractiveSplit initialKind="byte" />; }

function CountMatrixScene({ kind = 'subword' }: { kind?: TokenizerKind }) {
  const x0 = 1.4, y0 = 1.15, cw = 0.92, rh = 0.59;
  return <group>
    <Label position={[-4.5, 2.15, 0]} size={0.17} anchorX="left">Same three messages → token counts → piece overlap</Label>
    {EXAMPLES.map((e, r) => <group key={e.name}>
      <Label position={[-4.5, 1.25 - r * rh, 0]} size={0.14} anchorX="left" color={COLORS[r]}>{e.name}</Label>
      <Label position={[-3.65, 1.25 - r * rh, 0]} size={0.12} anchorX="left" maxWidth={4.0}>{e.text.replace('\n', '  ↵  ')}</Label>
    </group>)}
    {KIND.map((k, c) => <Label key={k} position={[x0 + c * cw, 1.74, 0]} size={0.12} color={COLORS[c]}>{k}</Label>)}
    {COUNT_MATRIX.map((row, r) => row.map((value, c) => {
      const x = x0 + c * cw, y = y0 - (r + 1) * rh;
      return <group key={`${r}-${c}`}>
        <Line points={[[x - 0.35, y, 0], [x + 0.35, y, 0]]} color={COLORS[c]} lineWidth={Math.max(1, Math.min(5, value / 4))} />
        <Label position={[x, y - 0.2, 0]} size={0.18} color={COLORS[c]}>{String(value)}</Label>
      </group>;
    }))}
    <Label position={[0.5, -1.0, 0]} size={0.13} color="#334155">3 × 4 count matrix, computed from strings</Label>
    <Label position={[0.5, -1.36, 0]} size={0.12} color="#475569">{`${KIND_LABEL[kind]} piece-overlap cosine · spelling only`}</Label>
    {EXAMPLES.slice(1).map((e, i) => <Label key={e.name} position={[0.5, -1.69 - i * 0.28, 0]} size={0.12} color="#64748b">{`${EXAMPLES[0].name} ↔ ${e.name}: ${f2(pieceCosine(kind, EXAMPLES[0].text, e.text))}`}</Label>)}
  </group>;
}

export function CountMatrixMovie() {
  const [kind, setKind] = useState<TokenizerKind>('subword');
  const control = <div className="lsn-calc"><div className="lsn-pills" role="group" aria-label="Choose piece vocabulary for overlap scores">{KIND.map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>{KIND_LABEL[k]}</button>)}</div><p className="m3d-controls__note">Overlap cosine uses token-frequency vectors: dot(x,y) / (length(x) × length(y)). It measures shared pieces, not semantic similarity.</p></div>;
  return <Movie3D duration={5} loop camera={[0, 1.3, 10.8]} controls={control} caption={() => 'Rows are the three fixed text lines; columns are tokenization rules. Cosine is spelling overlap, not meaning.'}><CountMatrixScene kind={kind} /></Movie3D>;
}

export function SpecialTokensMovie() {
  const special = ['<|user|>', '<|assistant|>', '<|end|>'];
  return <Movie3D duration={5} loop camera={[0, 1.2, 10.8]} caption={() => 'The template inserts typed protocol IDs around the same text body'}>
    <Label position={[-4.4, 2.1, 0]} size={0.16} anchorX="left">Same message world · serialized chat view</Label>
    {EXAMPLES.map((e, i) => <Label key={e.name} position={[-4.35, 1.6 - i * 0.58, 0]} size={0.15} anchorX="left">{`${e.name}: ${e.text.replace('\n', '  ↵  ')}`}</Label>)}
    {special.map((s, i) => <group key={s}>
      <mesh position={[-3.0 + i * 3.0, -0.45, 0]}><sphereGeometry args={[0.17, 24, 24]} /><meshStandardMaterial color={COLORS[i]} emissive={COLORS[i]} emissiveIntensity={0.2} /></mesh>
      <Label position={[-3.0 + i * 3.0, -0.12, 0]} size={0.14} color={COLORS[i]}>{s}</Label>
      <Label position={[-3.0 + i * 3.0, -0.78, 0]} size={0.12} color="#475569">{`ID ${ALL_PIECES[2].length + i + 1} · template field`}</Label>
    </group>)}
    <Label position={[0, -1.28, 0]} size={0.14}>user marker → body text → assistant marker → end-of-turn marker</Label>
    <Label position={[0, -1.72, 0]} size={0.13} color="#64748b">Each colored sphere represents one dedicated protocol ID.</Label>
  </Movie3D>;
}

function ContextScene({ focus, kind, windowTokens, outputReserve }: { focus: number; kind: TokenizerKind; windowTokens: number; outputReserve: number }) {
  const input = tokenize(EXAMPLES[focus].text, kind).length + 3;
  const remaining = windowTokens - input - outputReserve;
  const usable = Math.max(0, Math.min(1, input / windowTokens));
  const reserveRatio = Math.max(0, Math.min(1, outputReserve / windowTokens));
  return <group>
    <BaseWorld focus={focus} kind={kind} />
    <Line points={[[-4.2, -0.15, 0], [4.2, -0.15, 0]]} color="#cbd5e1" lineWidth={8} />
    <Line points={[[-4.2, -0.15, 0], [-4.2 + usable * 8.4, -0.15, 0]]} color={remaining < 0 ? '#dc2626' : '#2563eb'} lineWidth={8} />
    <Line points={[[4.2 - reserveRatio * 8.4, -0.38, 0], [4.2, -0.38, 0]]} color="#16a34a" lineWidth={5} />
    <Label position={[0, 0.2, 0]} size={0.15} color={remaining < 0 ? '#b91c1c' : '#1d4ed8'}>{`input = ${input} tokens (body + 3 template markers)`}</Label>
    <Label position={[0, -0.76, 0]} size={0.15} color={remaining < 0 ? '#b91c1c' : '#15803d'}>{remaining < 0 ? `OVER by ${Math.abs(remaining)} tokens` : `${remaining} tokens remain after output reserve`}</Label>
  </group>;
}

export function ContextBudgetMovie() {
  const [focus, setFocus] = useState(0);
  const [kind, setKind] = useState<TokenizerKind>('subword');
  const [windowTokens, setWindowTokens] = useState(48);
  const [outputReserve, setOutputReserve] = useState(16);
  const input = tokenize(EXAMPLES[focus].text, kind).length + 3;
  const controls = <div className="lsn-calc">
    <div className="lsn-pills" role="group" aria-label="Choose context example">{EXAMPLES.map((e, i) => <button key={e.name} type="button" aria-pressed={focus === i} onClick={() => setFocus(i)}>{e.name}</button>)}</div>
    <div className="lsn-pills" role="group" aria-label="Choose tokenizer">{KIND.map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>{KIND_LABEL[k]}</button>)}</div>
    <label className="m3d-range">context limit <b>{windowTokens}</b><input type="range" min={24} max={128} step={1} value={windowTokens} onChange={(e) => setWindowTokens(Number(e.target.value))} /></label>
    <label className="m3d-range">output reserve <b>{outputReserve}</b><input type="range" min={0} max={64} step={1} value={outputReserve} onChange={(e) => setOutputReserve(Number(e.target.value))} /></label>
    <p className="m3d-controls__note">{`Computed budget: ${windowTokens} − ${input} input − ${outputReserve} reserved = ${windowTokens - input - outputReserve} tokens.`}</p>
  </div>;
  return <Movie3D duration={5} loop camera={CAM} controls={controls} caption={() => 'Input, template markers, output reservation, and remaining context are calculated from the controls'}><ContextScene focus={focus} kind={kind} windowTokens={windowTokens} outputReserve={outputReserve} /></Movie3D>;
}

export function TokenCostMovie() {
  const [focus, setFocus] = useState(0);
  const [kind, setKind] = useState<TokenizerKind>('subword');
  const [price, setPrice] = useState(2);
  const total = tokenize(EXAMPLES[focus].text, kind).length + 3;
  const controls = <div className="lsn-calc"><div className="lsn-pills" role="group" aria-label="Choose example">{EXAMPLES.map((e, i) => <button key={e.name} type="button" aria-pressed={focus === i} onClick={() => setFocus(i)}>{e.name}</button>)}</div><div className="lsn-pills" role="group" aria-label="Choose tokenizer">{KIND.map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>{KIND_LABEL[k]}</button>)}</div><label className="m3d-range">illustrative price per million tokens: <b>${price.toFixed(2)}</b><input type="range" min={0.25} max={10} step={0.25} value={price} onChange={(e) => setPrice(Number(e.target.value))} /></label><p className="m3d-controls__note">{`${total} serialized tokens × $${price.toFixed(2)} / 1,000,000 = $${(total * price / 1_000_000).toFixed(8)} estimated input cost.`}</p></div>;
  return <Movie3D duration={5} loop camera={CAM} controls={controls} caption={() => `Token count, not character count, is the billing unit in this illustrative calculation: ${total} tokens`}><BaseWorld focus={focus} kind={kind} /></Movie3D>;
}

export function InterviewMovie() { return <CountMatrixMovie />; }
function RecapScene() {
  const t = useSceneTime();
  const phase = Math.floor(t / 3) % 5;
  const kinds: TokenizerKind[] = ['word', 'character', 'subword', 'byte'];
  if (phase < 4) return <BaseWorld focus={phase % 3} kind={kinds[phase]} />;
  return <group><CountMatrixScene kind="subword" /><Label position={[0, -2.25, 0]} size={0.12} color="#15803d">Add marker IDs and output reserve; compare total with the context limit.</Label></group>;
}
export function RecapMovie() {
  return <Movie3D duration={15} loop camera={CAM} caption={(t) => t < 12 ? `${KIND_LABEL[['word', 'character', 'subword', 'byte'][Math.floor(t / 3)] as TokenizerKind]} pieces: same three lines, new boundaries` : 'Add template IDs, then check serialized token count against cost and context budget'}><RecapScene /></Movie3D>;
}
