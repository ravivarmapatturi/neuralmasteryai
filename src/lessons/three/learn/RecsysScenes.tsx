/** Recommender systems companion: real SGD matrix factorization and dot-product retrieval in the learned embedding space. */
import { useState } from 'react';
import Movie3D, { useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { Frame, Pills, Poly, Seg, Title } from './ml2Plot';
import { BASE, MF, MOVIES, MU, OBS, rated, topK, USERS } from './recsysMath';

type V3 = [number, number, number];
const heat = (v: number) => `hsl(${Math.round(((v - 1) / 4) * 120)}, 70%, ${Math.round(80 - ((v - 1) / 4) * 25)}%)`;

function MfScene() {
  const t = useSceneTime();
  const k = Math.min(MF.length - 1, Math.floor(t / 0.45));
  const h = MF[k];
  const cell = 0.32, gx = -3.8, gy = 1.3;
  const x0 = 0.9, y0 = -1.6, W = 3.5, H = 3.0, mx = 1.3;
  const pt = (j: number, v: number): V3 => [x0 + (j / (MF.length - 1)) * W, y0 + (Math.min(v, mx) / mx) * H, 0];
  return (
    <group>
      {USERS.map((u, a) => (
        <group key={`u${a}`}>
          <Label position={[gx - 0.1, gy - a * cell, 0]} size={0.11} color="#475569" anchorX="right">{u}</Label>
          {MOVIES.map((_, i) => {
            const obs = OBS.find((x) => x[0] === a && x[1] === i);
            const v = obs ? obs[2] : Math.max(1, Math.min(5, MU + h.P[a].reduce((s, p, f) => s + p * h.Q[i][f], 0)));
            return (
              <mesh key={`c${a}-${i}`} position={[gx + 0.2 + i * cell, gy - a * cell, 0]}>
                <boxGeometry args={[cell * 0.9, cell * 0.9, obs ? 0.12 : 0.03]} />
                <meshStandardMaterial color={obs ? heat(obs[2]) : heat(v)} transparent opacity={obs ? 1 : 0.55} />
              </mesh>
            );
          })}
        </group>
      ))}
      <Label position={[gx + 1.3, gy + 0.35, 0]} size={0.12} color="#475569">solid = known rating, faded = prediction</Label>
      <Frame x0={x0} y0={y0} w={W} h={H} xl="SGD epoch 0 → 60" yl="RMSE" />
      <Poly pts={MF.slice(0, k + 1).map((m, j) => pt(j, m.train))} color="#2563eb" w={2.5} />
      <Poly pts={MF.slice(0, k + 1).map((m, j) => pt(j, m.test))} color="#ea580c" w={2.5} />
      <Seg a={pt(0, BASE.mean)} b={pt(MF.length - 1, BASE.mean)} color="#94a3b8" dashed />
      <Label position={[x0 + W, y0 + (BASE.mean / mx) * H + 0.15, 0]} size={0.11} color="#64748b" anchorX="right">{`predict the mean: ${BASE.mean.toFixed(2)}`}</Label>
      <Label position={[x0 + 0.1, y0 - 0.55, 0]} size={0.12} color="#1d4ed8" anchorX="left">{`train ${h.train.toFixed(2)}`}</Label>
      <Label position={[x0 + 1.9, y0 - 0.55, 0]} size={0.12} color="#c2410c" anchorX="left">{`held-out ${h.test.toFixed(2)}`}</Label>
      <Title y={2.2}>{`epoch ${h.epoch}: r̂ = μ + b_u + b_i + p_u · q_i with 2 latent factors`}</Title>
    </group>
  );
}
export function MfMovie() {
  return (
    <Movie3D duration={MF.length * 0.45 + 0.6} camera={[0, 0.2, 9.6]} caption={() => '40 users × 8 films, 60% of ratings known: learn user and film vectors that explain them'}>
      <MfScene />
    </Movie3D>
  );
}

function RetrievalScene({ u }: { u: number }) {
  const fin = MF.at(-1)!;
  const S = 1.25;
  const at = (v: number[]): V3 => [v[0] * S, -0.2 + v[1] * S, 0];
  const top = topK(u).map((x) => x.i);
  const uv = fin.P[u];
  return (
    <group>
      <Seg a={[-4.2, -0.2, 0]} b={[4.2, -0.2, 0]} color="#e2e8f0" />
      <Seg a={[0, -2.3, 0]} b={[0, 1.9, 0]} color="#e2e8f0" />
      {MOVIES.map((m, i) => (
        <group key={`m${i}`} position={at(fin.Q[i])}>
          <mesh><sphereGeometry args={[top.includes(i) ? 0.13 : 0.09, 14, 12]} /><meshStandardMaterial color={top.includes(i) ? '#16a34a' : '#94a3b8'} /></mesh>
          <Label position={[0, 0.22, 0]} size={0.12} color={top.includes(i) ? '#15803d' : '#475569'}>{`${m}${rated(u, i) ? ' (seen)' : ''}`}</Label>
        </group>
      ))}
      <Seg a={at([0, 0])} b={at(uv)} color="#2563eb" w={3} />
      <Label position={at(uv.map((x) => x * 1.15))} size={0.14} color="#1d4ed8">{USERS[u]}</Label>
      <Title y={2.2}>{`top 3 for ${USERS[u]} by dot product p_u · q_i: ${top.map((i) => MOVIES[i]).join(', ')}`}</Title>
    </group>
  );
}
export function RetrievalMovie() {
  const [u, setU] = useState(0);
  return (
    <Movie3D key={u} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Learned 2-D embeddings: films a user vector points towards score highest'}
      controls={<Pills value={u} options={[0, 2, 4, 5]} set={setU} label="User" fmt={(v) => USERS[v]} />}>
      <RetrievalScene u={u} />
    </Movie3D>
  );
}
