import LessonShell, { type LessonStep } from './LessonShell';
import { EpisodicMovieA, FillMovieA, ForgetMovieA, MemorySortGame, OnePromptMovieA, OutsideMovieA, ProceduralMovieA, ScratchMovieA, SemanticMovieA, ThreadMovieA } from './three/MemoryScenes';

const STEPS: LessonStep[] = [
  { title: 'The model forgets everything', stage: <ForgetMovieA />, takeaway: 'A model is stateless. Memory is something we build around it.',
    body: <p>Imagine a travel agent bot. On Monday Riya says she always wants a window seat. On Tuesday she opens a new chat and asks for a flight, and the bot asks "aisle or window?" again. The model itself keeps nothing between calls, so anything it should remember has to be stored and sent back by the app.</p> },
  { title: 'Short-term memory: the thread', stage: <ThreadMovieA />, takeaway: 'Short-term memory = the messages of the current chat, resent each time.',
    body: <p>Inside one chat, the app keeps the list of messages, called the thread. Every new call sends the whole thread, so the agent can see "window seat" and "vegetarian" said a few minutes ago. This is short-term memory: it lasts as long as the chat.</p> },
  { title: 'Working memory: the scratchpad', stage: <ScratchMovieA />, takeaway: 'Working memory holds the plan and progress of the task in hand.',
    body: <p>While doing a job with several steps, an agent writes notes to itself: the goal, which steps are done, what to check next. This scratchpad is working memory. It helps the agent stay on track during the task and is thrown away when the task is finished.</p> },
  { title: 'The context window fills up', stage: <FillMovieA />, takeaway: 'Keeping everything in the thread does not scale.',
    body: <p>A thread cannot grow forever. Once it no longer fits in the context window, the oldest messages are cut, and with them the preference Riya gave at the start. Long chats also get slower and more expensive. Some facts need to live somewhere more permanent.</p> },
  { title: 'Long-term memory lives outside the model', stage: <OutsideMovieA />, takeaway: 'Long-term memory is a database the agent writes to and reads from.',
    body: <p>Long-term memory is stored outside the model, usually in a database. The agent writes a fact once ("Riya prefers a window seat") and reads it back days later in a completely new chat. There are three useful kinds of long-term memory, shown in the next steps.</p> },
  { title: 'Episodic memory: what happened', stage: <EpisodicMovieA />, takeaway: 'Episodic = events with a time and place.',
    body: <p>Episodic memory records events: in January Riya booked a Goa trip, in March her flight was two hours late. Like a diary, each memory has a time. It lets the agent say "last time your flight was delayed, so I picked an earlier one".</p> },
  { title: 'Semantic memory: what is true', stage: <SemanticMovieA />, takeaway: 'Semantic = facts that stay true until they change.',
    body: <p>Semantic memory holds facts that stay true over time: her seat preference, that she is vegetarian, her home city. They are not tied to one moment. When a fact changes, the old memory should be updated, not kept beside the new one.</p> },
  { title: 'Procedural memory: how to act', stage: <ProceduralMovieA />, takeaway: 'Procedural = rules and skills for doing the job.',
    body: <p>Procedural memory is know-how: always confirm the price before paying, offer the next flight if one is full. It is often written into the system prompt or learned from feedback, and it shapes how the agent works for every user.</p> },
  { title: 'It all lands in one prompt', stage: <OnePromptMovieA />, extra: { label: '✎ Sort the memories', node: <MemorySortGame /> }, takeaway: 'Every kind of memory reaches the model the same way: as text in the prompt.',
    body: <p>However it is stored, memory reaches the model in one way: as text placed in the prompt. For each call the app picks the relevant rules, facts, past events and recent messages, and packs them in with the new message. Try sorting a few memories by kind in the second tab.</p> },
];

export default function MemoryTypes({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
