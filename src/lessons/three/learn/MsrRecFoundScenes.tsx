/**
 * Collaborative filtering, computed on the Learn page's 4x4 matrix: ratings as 3-D columns (missing = flat ghost tiles), the
 * similarity matrix that drives the method, and Alice's predicted rating for Graph RAG rising into place.
 */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { MSR_ALICE4, MSR_ISIM, MSR_ITEMS, MSR_R, MSR_USERS, MSR_USIM } from './MsrRecFoundMath';

type Mode = 'user' | 'item';
const CS = 0.82, GX = -4.2, GY = 1.5;
const simCol = (s: number) => (s >= 0 ? `hsl(142, 60%, ${92 - s * 45}%)` : `hsl(0, 70%, ${92 + s * 35}%)`);
function CfScene({ mode }: { mode: Mode }) {
  const t = useSceneTime();
  const rise = seg(t, 2.5, 4.5);
  const pred = mode === 'user' ? MSR_ALICE4.user.pred : MSR_ALICE4.item;
  const S = mode === 'user' ? MSR_USIM : MSR_ISIM, names = mode === 'user' ? MSR_USERS : ['Matrix', 'Vector', '2-Tower', 'Graph'];
  const hl = (i: number, j: number) => (mode === 'user' ? i === 0 && j !== 0 : i === 3 && j !== 3);
  return (
    <group>
      <group rotation={[-0.22, 0, 0]}>
        {MSR_R.map((row, u) => row.map((r, i) => {
          const x = GX + i * CS + CS / 2, y = GY - u * CS - CS / 2, isT = u === 0 && i === 3;
          const h = r !== null ? r * 0.12 : isT ? Math.max(0.02, pred * 0.12 * rise) : 0.02;
          return (
            <group key={`r${u}-${i}`}>
              <mesh position={[x, y, h / 2]}><boxGeometry args={[CS * 0.8, CS * 0.8, h]} /><meshStandardMaterial color={r !== null ? '#93c5fd' : isT ? '#f97316' : '#e2e8f0'} /></mesh>
              <Label position={[x, y + 0.02, h + 0.06]} size={0.12} color="#0f172a">{r !== null ? String(r) : isT && rise > 0.05 ? (pred * Math.min(1, rise)).toFixed(2) : '?'}</Label>
            </group>
          );
        }))}
        {MSR_USERS.map((n, u) => <Label key={`un${u}`} position={[GX - 0.1, GY - u * CS - CS / 2, 0]} size={0.12} color="#334155" anchorX="right">{n}</Label>)}
        {MSR_ITEMS.map((_, i) => <Label key={`in${i}`} position={[GX + i * CS + CS / 2, GY + 0.15 + (i % 2) * 0.22, 0.4]} size={0.11} color="#334155">{['Matrix', 'Vector', '2-Tower', 'Graph'][i]}</Label>)}
      </group>
      <Label position={[2.12, 2.0, 0]} size={0.14} color="#0f172a">{mode === 'user' ? 'user-user Pearson similarity' : 'item-item adjusted cosine'}</Label>
      {S.map((row, i) => row.map((s, j) => (
        <group key={`s${i}-${j}`} position={[0.95 + j * 0.78, 1.45 - i * 0.48, 0]}>
          <mesh><boxGeometry args={[0.74, 0.44, hl(i, j) ? 0.2 : 0.05]} /><meshStandardMaterial color={simCol(s)} /></mesh>
          <Label position={[0, 0, 0.12]} size={0.12} color="#0f172a">{s.toFixed(2)}</Label>
        </group>
      )))}
      {mode === 'user' && names.map((n, i) => <Label key={`sn${i}`} position={[0.95 + i * 0.78, -0.55, 0]} size={0.11} color="#334155">{n}</Label>)}
      {names.map((n, i) => <Label key={`sr${i}`} position={[0.5, 1.45 - i * 0.48, 0]} size={0.11} color="#334155" anchorX="right">{n}</Label>)}
      <Label position={[2.1, -1.1, 0]} size={0.13} color="#ea580c">{`Alice → Graph RAG: ${pred.toFixed(2)} stars`}</Label>
      <Label position={[2.1, -1.5, 0]} size={0.12} color="#475569">{mode === 'user' ? 'Bob (+0.59) rated it below his mean;' : 'only positive neighbour: Two-Tower (+0.76),'}</Label>
      <Label position={[2.1, -1.8, 0]} size={0.12} color="#475569">{mode === 'user' ? 'Charlie, Diana (negative) rated it above' : 'which Alice rated 1 star'}</Label>
    </group>
  );
}
export function MsrCfMovie({ start = 'user' as Mode }) {
  const [m, setM] = useState<Mode>(start);
  return (
    <Movie3D key={m} duration={5} camera={[0, 0, 10.4]} caption={() => 'Fill the blank from similar users or items'}
      controls={<div className="lsn-pills" role="group" aria-label="Method">{(['user', 'item'] as Mode[]).map((x) => <button key={x} type="button" aria-pressed={m === x} onClick={() => setM(x)}>{x === 'user' ? 'user-user' : 'item-item'}</button>)}</div>}>
      <CfScene mode={m} />
    </Movie3D>
  );
}
