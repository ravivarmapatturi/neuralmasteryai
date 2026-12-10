/**
 * "What is RAG?" pictures, told as an exam: a model answering from memory (closed book) versus from the right
 * page (open book), then what Retrieval, Augmented and Generation each mean, where the knowledge comes from,
 * and the two halves of every RAG system. Plain SVG + HTML so text stays crisp.
 */
import { ANSWER_SENTENCE, QUESTION } from './ragWorld';
import './rag.css';

export type StoryScene = 'closed' | 'open' | 'rag' | 'sources' | 'compare' | 'map';

const ink = 'var(--rag-ink)', soft = 'var(--rag-soft)', edge = 'var(--rag-paper-edge)', paper = 'var(--rag-paper)', faint = 'var(--rag-faint)';
const C = { blue: 'var(--rag-c1)', orange: 'var(--rag-c2)', green: 'var(--rag-c3)', pink: 'var(--rag-c4)', amber: 'var(--rag-c5)', sky: 'var(--rag-c6)', good: 'var(--rag-good)', bad: 'var(--rag-bad)' };

/** A simple, friendly model figure: a rounded head with a "brain" of stored knowledge. */
function Model({ x, y, label, mood = 'calm' }: { x: number; y: number; label: string; mood?: 'calm' | 'unsure' }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <rect x={-46} y={-46} width={92} height={92} rx={26} fill={paper} stroke={ink} strokeWidth={2.2} />
      <path d="M-24,-14 q8,-16 24,-8 q14,-10 24,6 q10,10 -2,20 q-6,12 -22,6 q-14,8 -22,-4 q-12,-8 -2,-20z" fill={C.sky} opacity={0.35} stroke={C.blue} strokeWidth={1.5} />
      <circle cx={-14} cy={10} r={3.5} fill={ink} /><circle cx={14} cy={10} r={3.5} fill={ink} />
      {mood === 'calm' ? <path d="M-10,24 q10,8 20,0" stroke={ink} strokeWidth={2.2} fill="none" strokeLinecap="round" /> : <path d="M-10,26 q10,-6 20,0" stroke={ink} strokeWidth={2.2} fill="none" strokeLinecap="round" />}
      <text x={0} y={70} textAnchor="middle" fontSize={14} fill={ink} fontWeight={600}>{label}</text>
    </g>
  );
}

function Bubble({ x, y, w, h, children, color = edge, tail = 'left' }: { x: number; y: number; w: number; h: number; children: React.ReactNode; color?: string; tail?: 'left' | 'down' }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={14} fill={paper} stroke={color} strokeWidth={2} />
      {tail === 'left' ? <path d={`M${x},${y + h / 2 - 8} l-14,8 l14,8`} fill={paper} stroke={color} strokeWidth={2} strokeLinejoin="round" /> : null}
      <foreignObject x={x + 12} y={y + 8} width={w - 24} height={h - 16}><div style={{ fontSize: 14, lineHeight: 1.4, color: 'var(--rag-ink)', fontFamily: 'var(--font-sans)' }}>{children}</div></foreignObject>
    </g>
  );
}

function Book({ x, y, open }: { x: number; y: number; open: boolean }) {
  return open ? (
    <g transform={`translate(${x},${y})`}>
      <path d="M0,0 q60,-14 120,0 v120 q-60,-14 -120,0z" fill={paper} stroke={ink} strokeWidth={2} />
      <path d="M120,0 q60,-14 120,0 v120 q-60,-14 -120,0z" fill={paper} stroke={ink} strokeWidth={2} />
      <text x={14} y={22} fontSize={11} fill={soft}>Leave Policy</text>
      <text x={134} y={22} fontSize={11} fill={C.amber} fontWeight={700}>## Requests</text>
      {[40, 56, 72, 88].map((yy) => <line key={yy} x1={14} x2={106} y1={yy} y2={yy} stroke={edge} strokeWidth={3} strokeLinecap="round" />)}
      <rect x={130} y={36} width={102} height={26} rx={4} fill={C.amber} opacity={0.25} />
      <text x={134} y={47} fontSize={9.5} fill={ink}>A manager approves the</text><text x={134} y={58} fontSize={9.5} fill={ink}>request within 2 days.</text>
      {[76, 92].map((yy) => <line key={yy} x1={134} x2={226} y1={yy} y2={yy} stroke={edge} strokeWidth={3} strokeLinecap="round" />)}
    </g>
  ) : (
    <g transform={`translate(${x},${y})`} opacity={0.5}>
      <rect x={0} y={0} width={70} height={92} rx={6} fill={faint} stroke={soft} strokeWidth={2} />
      <text x={35} y={50} textAnchor="middle" fontSize={11} fill={soft}>closed</text>
    </g>
  );
}

function ExamScene({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 720 360" role="img" aria-label={open ? 'Open-book exam: the model reads the right page and answers correctly' : 'Closed-book exam: the model guesses from memory'} style={{ width: '100%', height: 'auto' }}>
      <rect x={0} y={0} width={720} height={360} rx={16} fill={faint} />
      <text x={24} y={34} fontSize={13} fill={soft} letterSpacing={1}>{open ? 'OPEN-BOOK EXAM  ·  RAG' : 'CLOSED-BOOK EXAM  ·  LLM ALONE'}</text>
      <Bubble x={40} y={54} w={300} h={58}><b>Question:</b> {QUESTION}</Bubble>
      <Model x={130} y={215} label="the LLM" mood={open ? 'calm' : 'unsure'} />
      {open ? <Book x={220} y={160} open /> : <Book x={230} y={175} open={false} />}
      {open ? (
        <Bubble x={480} y={150} w={220} h={128} color={C.good}>
          <b style={{ color: 'var(--rag-good)' }}>Grounded answer</b><br />Within <b>2 days</b>: "{ANSWER_SENTENCE}"<br /><span style={{ color: 'var(--rag-soft)', fontSize: 12 }}>Source: Leave Policy › Requests</span>
        </Bubble>
      ) : (
        <Bubble x={340} y={150} w={340} h={128} color={C.bad}>
          <b style={{ color: 'var(--rag-bad)' }}>Confident guess</b><br />"Usually <b>5 business days</b>." It sounds right, but this company's policy was never in its training data, so it fills the gap with what policies often say. No source to check.
        </Bubble>
      )}
      <text x={24} y={342} fontSize={13} fill={ink}>{open ? 'The model reads the right page and answers from it, with a source you can check.' : 'The model only knows what it saw in training, up to its cutoff date. Private or new facts are missing.'}</text>
    </svg>
  );
}

function RagLetters() {
  const box = (x: number, color: string, letter: string, word: string, what: string, detail: string) => (
    <g transform={`translate(${x},70)`}>
      <rect width={210} height={210} rx={16} fill={paper} stroke={color} strokeWidth={2.5} />
      <circle cx={36} cy={38} r={22} fill={color} /><text x={36} y={46} textAnchor="middle" fontSize={22} fontWeight={700} fill="#fff">{letter}</text>
      <text x={68} y={46} fontSize={18} fontWeight={700} fill={ink}>{word}</text>
      <foreignObject x={16} y={74} width={182} height={130}><div style={{ fontSize: 13.5, lineHeight: 1.45, color: 'var(--rag-ink)', fontFamily: 'var(--font-sans)' }}><b>{what}</b><br /><span style={{ color: 'var(--rag-soft)' }}>{detail}</span></div></foreignObject>
    </g>
  );
  return (
    <svg viewBox="0 0 720 330" role="img" aria-label="Retrieval, Augmented, Generation" style={{ width: '100%', height: 'auto' }}>
      <rect width={720} height={330} rx={16} fill={faint} />
      <text x={24} y={40} fontSize={15} fill={ink} fontWeight={700}>RAG = Retrieval-Augmented Generation</text>
      {box(24, C.blue, 'R', 'Retrieval', 'Find the relevant facts.', 'Search your documents, databases or APIs for the passages that match the question.')}
      {box(255, C.amber, 'A', 'Augmented', 'Add them to the prompt.', 'Paste the retrieved passages next to the question, with an instruction to answer only from them.')}
      {box(486, C.green, 'G', 'Generation', 'The LLM writes the answer.', 'The model generates the answer from the provided facts and cites which passage it used.')}
      <path d="M236,175 h14 m-6,-6 l6,6 l-6,6" stroke={soft} strokeWidth={2.5} fill="none" /><path d="M467,175 h14 m-6,-6 l6,6 l-6,6" stroke={soft} strokeWidth={2.5} fill="none" />
      <text x={24} y={304} fontSize={13} fill={soft}>The model's weights never change; only what it reads in the prompt does.</text>
      <text x={24} y={322} fontSize={13} fill={soft}>Updating its knowledge means updating the documents.</text>
    </svg>
  );
}

function Sources() {
  const item = (x: number, y: number, color: string, title: string, eg: string, icon: React.ReactNode) => (
    <g transform={`translate(${x},${y})`}>
      <rect width={300} height={74} rx={14} fill={paper} stroke={edge} strokeWidth={1.5} />
      <g transform="translate(18,17)" stroke={color} strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round">{icon}</g>
      <text x={70} y={32} fontSize={15} fontWeight={700} fill={ink}>{title}</text>
      <text x={70} y={54} fontSize={12.5} fill={soft}>{eg}</text>
    </g>
  );
  return (
    <svg viewBox="0 0 720 330" role="img" aria-label="Where retrieved knowledge comes from" style={{ width: '100%', height: 'auto' }}>
      <rect width={720} height={330} rx={16} fill={faint} />
      <text x={24} y={40} fontSize={15} fill={ink} fontWeight={700}>Where the "open book" comes from</text>
      {item(24, 64, C.blue, 'Documents', 'PDFs, wikis, policies, manuals, tickets', <><path d="M4,0 h22 l10,10 v30 h-32z" /><path d="M26,0 v10 h10" /><path d="M10,20 h18 M10,28 h18" /></>)}
      {item(370, 64, C.orange, 'Databases', 'SQL tables, product catalogues, CRM', <><ellipse cx={18} cy={6} rx={16} ry={6} /><path d="M2,6 v28 a16,6 0 0 0 32,0 v-28" /><path d="M2,20 a16,6 0 0 0 32,0" /></>)}
      {item(24, 160, C.green, 'APIs (live data)', 'order status, weather, stock levels', <><path d="M6,8 l-6,12 l6,12 M30,8 l6,12 l-6,12 M22,4 l-8,32" /></>)}
      {item(370, 160, C.pink, 'The web', 'search results, news, documentation', <><circle cx={18} cy={20} r={17} /><path d="M1,20 h34 M18,3 c-8,9 -8,25 0,34 c8,-9 8,-25 0,-34" /></>)}
      <text x={24} y={276} fontSize={13.5} fill={ink}>Text sources are usually chunked, embedded and searched by meaning (vector search).</text>
      <text x={24} y={298} fontSize={13.5} fill={ink}>Structured sources are queried directly (SQL, API calls); the results are pasted into the prompt the same way.</text>
    </svg>
  );
}

function Compare() {
  const rows: [string, string, string, string][] = [
    ['New or changed facts', 'Update the documents; live immediately', 'Retrain; days and GPU cost', 'Not possible'],
    ['Private company data', 'Yes, with access control per user', 'Baked into weights; hard to control who sees it', 'Only what fits in one prompt'],
    ['Shows its source', 'Yes, it can cite the passage', 'No', 'No'],
    ['Teaches a new style or format', 'Weak', 'Strong', 'Moderate'],
    ['Cost to start', 'Low: an index plus prompts', 'High: data, training, evaluation', 'Lowest'],
  ];
  return (
    <div className="rag-stage">
      <div className="rag-head"><h3>Why retrieve instead of retraining?</h3><p>Three ways to give a model knowledge it was not trained on.</p></div>
      <div className="rag-card" style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '.88rem' }}>
          <thead><tr style={{ textAlign: 'left', fontSize: '.74rem', textTransform: 'uppercase', letterSpacing: '.05em', color: 'var(--rag-soft)' }}><th style={{ padding: '6px 8px' }}></th><th style={{ color: 'var(--rag-c1)' }}>RAG</th><th>Fine-tuning</th><th>Long prompt only</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r[0]} style={{ borderTop: '1px solid var(--rag-paper-edge)' }}>{r.map((c, i) => <td key={i} style={{ padding: '9px 8px', fontWeight: i === 0 ? 600 : 400, color: i === 1 ? 'var(--rag-ink)' : i === 0 ? 'var(--rag-ink)' : 'var(--rag-soft)' }}>{c}</td>)}</tr>)}</tbody>
        </table>
      </div>
      <p style={{ margin: 0, fontSize: '.9rem', color: 'var(--rag-soft)' }}>In practice they combine: fine-tune for behaviour and format, retrieve for facts.</p>
    </div>
  );
}

/** The two halves of every RAG system; the pipeline lesson walks through each box. */
export function RagMap({ active }: { active?: string }) {
  const off = ['Documents', 'Chunk', 'Embed', 'Store in vector index'];
  const on = ['Question', 'Embed question', 'Search top-k', 'Build prompt', 'LLM answers'];
  const lane = (y: number, title: string, color: string, items: string[]) => (
    <g>
      <text x={24} y={y - 14} fontSize={13} fontWeight={700} fill={color} letterSpacing={0.5}>{title}</text>
      {items.map((t, i) => {
        const w = 640 / items.length - 14, x = 24 + i * (w + 14), on2 = active === t;
        return (
          <g key={t}>
            <rect x={x} y={y} width={w} height={54} rx={12} fill={on2 ? color : paper} stroke={color} strokeWidth={2} opacity={active && !on2 ? 0.55 : 1} />
            <foreignObject x={x + 6} y={y + 6} width={w - 12} height={42}><div style={{ height: '100%', display: 'grid', placeItems: 'center', textAlign: 'center', fontSize: 13, lineHeight: 1.2, fontWeight: 600, color: on2 ? '#fff' : 'var(--rag-ink)', fontFamily: 'var(--font-sans)' }}>{t}</div></foreignObject>
            {i < items.length - 1 && <path d={`M${x + w + 2},${y + 27} h10 m-5,-5 l5,5 l-5,5`} stroke={soft} strokeWidth={2} fill="none" />}
          </g>
        );
      })}
    </g>
  );
  return (
    <svg viewBox="0 0 690 290" role="img" aria-label="RAG has two halves: indexing ahead of time, and answering at question time" style={{ width: '100%', height: 'auto' }}>
      <rect width={690} height={290} rx={16} fill={faint} />
      {lane(56, '1 · INDEXING  (ahead of time, once per document)', C.blue, off)}
      {lane(180, '2 · QUERYING  (every time a user asks)', C.green, on)}
      <path d="M560,112 C560,150 470,150 470,178" stroke={C.blue} strokeWidth={2} strokeDasharray="5 4" fill="none" />
      <text x={572} y={150} fontSize={11.5} fill={soft}>search reads this index</text>
      <text x={24} y={272} fontSize={12.5} fill={soft}>Indexing happens once (and again when documents change). Querying happens on every question, in about a second.</text>
    </svg>
  );
}

export default function RagStory({ scene }: { scene: StoryScene }) {
  return (
    <div className="rag-stage">
      {scene === 'closed' && <ExamScene open={false} />}
      {scene === 'open' && <ExamScene open />}
      {scene === 'rag' && <RagLetters />}
      {scene === 'sources' && <Sources />}
      {scene === 'compare' && <Compare />}
      {scene === 'map' && <RagMap />}
    </div>
  );
}
