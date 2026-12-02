import LessonShell, { type LessonStep } from './LessonShell';
import { BudgetCalculator, BudgetMovie, CacheMovie, CompressMovie, FillMovie, ForgetMovie, GrowMovie, MiddleMovie, OverflowMovie } from './three/ContextScenes';

const STEPS: LessonStep[] = [
  {
    title: 'The model forgets you instantly',
    body: (
      <p>
        A model has no memory between requests. Each call is a fresh start: it sees only the text sent with that call.
        Tell it your name in one request, ask for it in the next, and it has no idea. Any "memory" a chat app seems to
        have is the app sending your earlier messages again.
      </p>
    ),
    stage: <ForgetMovie />,
    takeaway: 'If it is not in the request, the model does not know it.',
  },
  {
    title: 'What fills the window',
    body: (
      <p>
        The context window is the most text the model can read in one call, counted in tokens. Several things share
        it: the system prompt, the list of tools, any documents you looked up, the chat so far and your new message.
        The answer has to fit in what is left.
      </p>
    ),
    stage: <FillMovie />,
    takeaway: 'Everything the model knows about this conversation must fit inside one window.',
  },
  {
    title: 'Every turn, the prompt gets longer',
    body: (
      <p>
        To keep a conversation going, the app sends the whole history again with every new message. Request 4 carries
        turns 1, 2 and 3 as well. So each request is longer, slower and more expensive than the one before.
      </p>
    ),
    stage: <GrowMovie />,
    takeaway: 'Long chats cost more per message, because the model rereads everything each time.',
  },
  {
    title: 'The window overflows',
    body: (
      <p>
        Sooner or later the history no longer fits. Something has to go, and the simplest rule drops the oldest turns
        first. That is how a long chat "forgets" what you said at the start, like your name. Try the calculator tab to
        see when your own setup would overflow.
      </p>
    ),
    stage: <OverflowMovie />,
    extra: { label: '✎ Try the calculator', node: <BudgetCalculator /> },
    takeaway: 'When the window is full, something is cut. Decide what, before the app decides for you.',
  },
  {
    title: 'Even when it fits: lost in the middle',
    body: (
      <p>
        A big window is not the same as good attention. Tests on long prompts show models use information at the start
        and the end most reliably, and miss facts buried in the middle more often. So where you put a fact matters, not
        just whether it is there.
      </p>
    ),
    stage: <MiddleMovie />,
    takeaway: 'Put the most important facts near the start or the end of the prompt.',
  },
  {
    title: 'Compress: summary plus recent turns',
    body: (
      <p>
        A common fix is to keep the last few turns word for word and replace older turns with a short summary. The
        summary keeps the important facts (her name is Asha, she ordered a laptop) in far fewer tokens, which frees space
        for new messages.
      </p>
    ),
    stage: <CompressMovie />,
    takeaway: 'Summaries trade exact wording for space. Keep recent turns exact, compress the rest.',
  },
  {
    title: 'Prompt caching: pay once for the start',
    body: (
      <p>
        Many requests begin with the same long text: the same instructions and the same documents. Providers can cache
        the work done on that shared start. The next request only processes what changed at the end, which makes it
        faster and cheaper. It only works if the start is exactly the same, so put fixed text first and changing text
        last.
      </p>
    ),
    stage: <CacheMovie />,
    takeaway: 'Stable text first, changing text last, so the cache can be reused.',
  },
  {
    title: 'Context engineering in one picture',
    body: (
      <p>
        Packing the window well is a skill of its own, called context engineering: short clear instructions, only the
        tools needed, the best retrieved facts, a summarised history, the question at the end and room for the answer.
        The next lesson shows how to find those facts: embeddings and retrieval.
      </p>
    ),
    stage: <BudgetMovie />,
    takeaway: 'A good answer starts with a well-packed window.',
  },
];

export default function ContextWindow({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
