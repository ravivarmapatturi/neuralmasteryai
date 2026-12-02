import LessonShell, { type LessonStep } from './LessonShell';
import { ConsolidateMovieB, ExtractMovieB, ForgetMovieB, PrivacyMovieB, RetrieveMovieB, StoreMovieB, SummaryMovieB, TurnMovieB } from './three/MemoryScenes';

const STEPS: LessonStep[] = [
  { title: 'A normal conversation turn', stage: <TurnMovieB />, takeaway: 'Memory work happens around the turn, not inside the model.',
    body: <p>Riya asks the travel agent to move her to an aisle seat because her knee hurts, and it does. That is one ordinary turn. A memory system adds two paths around it: a write path that saves what is worth keeping, and a read path that brings it back later.</p> },
  { title: 'Write path 1: extract candidate memories', stage: <ExtractMovieB />, takeaway: 'Extract only what will be useful again.',
    body: <p>After the turn, a small model call reads the conversation and lists facts worth keeping: she prefers an aisle seat, she has a knee problem. Small talk like "thanks" is ignored. Saving everything would fill the store with noise.</p> },
  { title: 'Write path 2: embed and store with tags', stage: <StoreMovieB />, takeaway: 'Text, vector and tags travel together.',
    body: <p>Each memory is turned into a vector so it can be found by meaning later, the same way documents are in RAG. It is saved together with tags: which user it belongs to, what kind of memory it is, when it was said and where it came from.</p> },
  { title: 'Write path 3: consolidate, do not pile up', stage: <ConsolidateMovieB />, takeaway: 'Update or merge memories instead of storing contradictions.',
    body: <p>On Monday she wanted a window seat; today she wants an aisle. If both are stored, the agent will be confused. Consolidation compares a new memory with similar old ones and updates, merges or replaces them, keeping a note of what changed.</p> },
  { title: 'Read path: retrieve before every call', stage: <RetrieveMovieB />, takeaway: 'Search memories first, then answer.',
    body: <p>When Riya later says "book my return flight", the app first searches her memories for anything relevant. Seat preference and knee problem come back; her favourite music does not. The matches are added to the prompt as plain text before the model answers.</p> },
  { title: 'Summaries keep the thread short', stage: <SummaryMovieB />, takeaway: 'Summaries are memory too: compact and cheap.',
    body: <p>Long threads are squeezed into short summaries. The summary keeps what matters (seat changed, flight booked) in a few sentences. It keeps the current chat inside the window and can be saved as an episodic memory for the future.</p> },
  { title: 'Forgetting is a feature', stage: <ForgetMovieB />, takeaway: 'A good memory system decides what to forget.',
    body: <p>Not everything should live forever. A one-off question about the weather is not worth keeping a year later. Many systems give each memory a score from how important it is and how recently it was used, and drop memories that fall too low. Move the sliders to see which ones survive.</p> },
  { title: 'Privacy and governance', stage: <PrivacyMovieB />, takeaway: 'Memory is user data: mask, scope, and let people delete it.',
    body: <p>Memories are personal data. Mask secrets like card numbers before saving, keep each user's memories separate, encrypt the store, and let people see and delete what is remembered about them. Health details and other sensitive facts need extra care.</p> },
];

export default function MemoryPipeline({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
