import { useState } from 'react';
import { Line } from '@react-three/drei';
import Movie3D from '../Movie3D';
import { Label } from '../parts';

const corpus = ['low', 'lower', 'newest', 'widest', 'low'];
const vocab0 = [...new Set(corpus.join('').split(''))].sort();
function pieces(round: number) {
  let words = corpus.map(w => w.split(''));
  const merges: [string,string][] = [['l','o'],['lo','w'],['e','s'],['est','']];
  for (const [a,b] of merges.slice(0, round)) words = words.map(parts => { const out:string[]=[]; for(let i=0;i<parts.length;i++){ if(parts[i]===a && parts[i+1]===b){out.push(a+b);i++;}else out.push(parts[i]); } return out; });
  return words;
}
function counts(round:number) { const c=new Map<string,number>(); for(const w of pieces(round)) for(let i=0;i<w.length-1;i++){const p=`${w[i]} ${w[i+1]}`;c.set(p,(c.get(p)||0)+1);} return [...c.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])); }
function Scene({step,round}:{step:number;round:number}) {
 const rows=pieces(Math.min(round,3)), pairs=counts(Math.min(round,3));
 return <group>
   <Label position={[-3.7,2.0,0]} size={.24} color="#1d4ed8">five training words</Label>
   {rows.map((w,i)=><group key={i}>
     <Label position={[-3.5,1.35-i*.58,0]} size={.23} color="#334155">{corpus[i]}</Label>
     {w.map((p,j)=><group key={j} position={[-1.3+j*.8,1.35-i*.58,0]}>
       <mesh><boxGeometry args={[.68,.42,.18]}/><meshStandardMaterial color={j%2?'#c4b5fd':'#bfdbfe'}/></mesh>
       <Label position={[0,0,.13]} size={.19} color="#172554">{p}</Label>
     </group>)}
   </group>)}
   <Label position={[2.25,2.0,0]} size={.24} color="#7c3aed">pair counts</Label>
   {pairs.slice(0,4).map(([p,n],i)=><Label key={p} position={[2.4,1.35-i*.48,0]} size={.19} color={i===0?'#b91c1c':'#475569'}>{`${p}  × ${n}`}</Label>)}
   {step===3&&<group><Line points={[[-4,-1.65,0],[-.8,-1.65,0]]} color="#0f766e" lineWidth={2}/><Label position={[-2.4,-2.0,0]} size={.2} color="#0f766e">merge best pair → one new vocabulary piece</Label></group>}
   {step===6&&<group><Label position={[1.6,-1.1,0]} size={.22} color="#b45309">new: lower</Label><Label position={[1.6,-1.55,0]} size={.2} color="#334155">{pieces(2)[1].join(' | ')}</Label><Label position={[1.6,-2.0,0]} size={.19} color="#334155">unknown spelling uses known pieces</Label></group>}
   {step===7&&<group><Label position={[-2.6,-1.55,0]} size={.18} color="#166534">piece → ID</Label>{pieces(2)[1].map((p,i)=><group key={i}><mesh position={[-2.3+i*1.5,-2.05,0]}><boxGeometry args={[1.15,.38,.2]}/><meshStandardMaterial color="#bbf7d0"/></mesh><Label position={[-2.3+i*1.5,-2.05,.15]} size={.16} color="#14532d">{`${p} → ${vocab0.length+i}`}</Label></group>)}</group>}
   {step===8&&<Label position={[0,-1.65,0]} size={.20} color="#b91c1c">Text preparation rules can change the starting pieces.</Label>}
   {step===9&&<group><Label position={[0,-1.35,0]} size={.20} color="#b91c1c">Small vocabulary: many pieces. Large vocabulary: larger table.</Label><Label position={[0,-1.85,0]} size={.18} color="#334155">Frequency merges do not measure meaning.</Label></group>}
   <Label position={[0,2.35,0]} size={.2} color="#64748b">{`vocabulary now ${vocab0.length+Math.min(round,3)} pieces • merge round ${round}`}</Label>
 </group>;
}
const captions=['Characters are the starting pieces.','Count adjacent pairs across all five words.','The most frequent pair earns the next merge.','Apply that one merge everywhere in the corpus.','Recount pairs after the pieces change.','Repeat: each merge adds a vocabulary entry.','A new word is segmented using learned pieces.','Each piece maps to an integer row ID.','Text preparation rules affect the starting stream.','Greedy frequency merges trade sequence length for vocabulary size.','Replay: corpus → pair counts → merges → pieces → IDs.'];
export function TokenizationMovie({step=0}:{step?:number}) { const [round,setRound]=useState(1); return <Movie3D duration={5} camera={[0,.2,10]} caption={()=>captions[step]||captions[10]} controls={<label style={{display:'flex',gap:10,alignItems:'center',justifyContent:'center'}}>Merge rounds <input type="range" min="0" max="3" value={round} onChange={e=>setRound(Number(e.target.value))}/><b>{round}</b></label>}><Scene step={step} round={round}/></Movie3D>; }
