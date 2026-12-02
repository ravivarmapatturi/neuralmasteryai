import { useState } from 'react';
import LessonShell, { type LessonStep } from './LessonShell';
import {
  ClientFeaturesMovie,
  DefenseInDepthMovie,
  PromptsSlashMovie,
  ResourcesUriMovie,
  SecurityRisksMovie,
  ThreePrimitivesMovie,
  ToolsDescribeMovie,
  ToolsExecuteMovie,
} from './three/McpPrimitivesScenes';

type Choice = 'Tool' | 'Resource' | 'Prompt' | 'Sampling' | 'Roots' | 'Elicitation';

interface QuizItem {
  scenario: string;
  answer: Choice;
  why: string;
}

const LAB_ITEMS: QuizItem[] = [
  {
    scenario: 'The LLM decides to execute unit tests on the checkout branch and read pass/fail counts.',
    answer: 'Tool',
    why: 'The model triggers an action with side effects/computation -> Tool (model-controlled).',
  },
  {
    scenario: 'CodePilot attaches file:///shop-app/README.md into context before you even ask.',
    answer: 'Resource',
    why: 'Read-only URI-addressed context loaded by the Host app -> Resource (app-controlled).',
  },
  {
    scenario: 'You type /security-review in chat to load your team\'s standardized audit checklist.',
    answer: 'Prompt',
    why: 'Explicit user-selected reusable template -> Prompt (user-controlled).',
  },
  {
    scenario: 'The CI server asks CodePilot\'s model to summarize a 500-line build log without holding its own API key.',
    answer: 'Sampling',
    why: 'Server requesting a completion from the Client/Host model -> Sampling.',
  },
  {
    scenario: 'CodePilot tells the server it may work inside file:///workspace/shop-app and nowhere else.',
    answer: 'Roots',
    why: 'Client declaring allowed filesystem/URI boundaries to the server -> Roots.',
  },
  {
    scenario: 'Before deploy_release pushes to production, the server asks the user to confirm "v2.4 -> prod".',
    answer: 'Elicitation',
    why: 'Server pausing mid-call to ask the user for structured confirmation -> Elicitation.',
  },
];

const ALL_CHOICES: Choice[] = ['Tool', 'Resource', 'Prompt', 'Sampling', 'Roots', 'Elicitation'];

function PrimitiveMatcherLab() {
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<Choice | null>(null);
  const item = LAB_ITEMS[idx];
  const isRight = picked === item.answer;

  return (
    <div className="lsn-calc">
      <p className="lsn-stats" style={{ margin: 0 }}>
        Scenario {idx + 1} of {LAB_ITEMS.length} — which MCP primitive or client feature fits best?
      </p>
      <p style={{ margin: 0, padding: '0.75rem 0.9rem', borderRadius: 10, border: '1.5px solid var(--nm-border)', background: 'var(--nm-bg)', fontSize: '1.04rem', lineHeight: 1.45 }}>
        {item.scenario}
      </p>
      <div className="lsn-pills" role="group" aria-label="Choose MCP primitive or feature">
        {ALL_CHOICES.map((c) => (
          <button key={c} type="button" aria-pressed={picked === c} onClick={() => setPicked(c)}>
            {c}
          </button>
        ))}
      </div>
      {picked && (
        <p className={isRight ? 'lsn-calc__ok' : 'lsn-calc__bad'} style={{ margin: 0 }}>
          {isRight ? 'Correct! ' : `Not quite — ${picked} is for a different role. Correct answer: ${item.answer}. `}
          {item.why}
        </p>
      )}
      <div className="lsn-row">
        <button
          type="button"
          className="lsn-btn lsn-btn--ghost"
          disabled={idx === 0}
          onClick={() => {
            setIdx((n) => Math.max(0, n - 1));
            setPicked(null);
          }}
        >
          Previous
        </button>
        <button
          type="button"
          className="lsn-btn"
          disabled={idx === LAB_ITEMS.length - 1}
          onClick={() => {
            setIdx((n) => Math.min(LAB_ITEMS.length - 1, n + 1));
            setPicked(null);
          }}
        >
          Next scenario
        </button>
      </div>
    </div>
  );
}

const STEPS: LessonStep[] = [
  {
    title: 'Servers expose three kinds of things',
    body: (
      <p>
        In CodePilot IDE, our Repo & Ops Server exposes three kinds of primitives, separated by who decides when they
        run. <b>Tools</b> are actions the model chooses to invoke. <b>Resources</b> are read-only data the Host app
        loads into context, and <b>Prompts</b> are reusable slash templates the user picks explicitly.
      </p>
    ),
    stage: <ThreePrimitivesMovie />,
    takeaway: 'Tell server primitives apart by control: model picks Tools, Host picks Resources, user picks Prompts.',
  },
  {
    title: 'Tools: discovered, then described to the model',
    body: (
      <p>
        After CodePilot fetches <code>tools/list</code>, the Host places each tool's name, description, and JSON{' '}
        <code>inputSchema</code> into the model's prompt. The model reads those descriptions to decide when and how to
        call <code>run_tests</code> or <code>create_issue</code>. Every exposed tool consumes prompt tokens on every
        turn, so clear schemas and smaller tool sets improve both accuracy and cost.
      </p>
    ),
    stage: <ToolsDescribeMovie />,
    takeaway: 'Tool schemas live inside the prompt: write clear descriptions and avoid dumping dozens of unused tools.',
  },
  {
    title: 'Tools: the model decides, the host executes',
    body: (
      <p>
        Even after picking <code>run_tests</code>, the model never executes anything directly. It outputs a proposed call,
        which passes through the Host's validation and user-approval gate first. Only then does the MCP Client send{' '}
        <code>tools/call</code> to the Repo Server, which runs the suite and hands back <code>"42 passed"</code>.
      </p>
    ),
    stage: <ToolsExecuteMovie />,
    takeaway: 'Models propose tool calls, Hosts gate and route them, and Servers run the real code.',
  },
  {
    title: 'Resources: context addressed by URI',
    body: (
      <p>
        Unlike tools, <b>Resources</b> are read-only context named by a URI such as{' '}
        <code>file:///shop-app/README.md</code> or <code>ci://logs/build-42</code>. The Host reads them with no side
        effects, and <code>resources/subscribe</code> pushes live updates whenever a file or log changes.
      </p>
    ),
    stage: <ResourcesUriMovie />,
    takeaway: 'Resources give the Host URI-addressed context and optional live change notifications.',
  },
  {
    title: 'Prompts: templates the user chooses',
    body: (
      <p>
        <b>Prompts</b> let a server package expert workflows—such as <code>/security-review</code>—so any user can
        trigger them with a slash command. CodePilot sends <code>prompts/get</code> with the chosen arguments, like{' '}
        <code>branch: "checkout"</code>, and the server expands structured prompt messages straight into the user's
        chat composer.
      </p>
    ),
    stage: <PromptsSlashMovie />,
    takeaway: 'Prompts are server-hosted templates invoked intentionally by the user.',
  },
  {
    title: 'The other direction: what clients offer',
    body: (
      <p>
        Clients can offer three features back: <b>Sampling</b> borrows the Host model without server API keys,{' '}
        <b>Roots</b> share allowed project folders, and <b>Elicitation</b> asks the user for missing input. Try matching
        scenarios in the Primitive Lab tab.
      </p>
    ),
    stage: <ClientFeaturesMovie />,
    extra: { label: 'Primitive Lab', node: <PrimitiveMatcherLab /> },
    takeaway: 'Sampling borrows the Host model, Roots share folder scope, and Elicitation asks the user.',
  },
  {
    title: 'Where it goes wrong',
    body: (
      <p>
        Because server text flows straight into the model prompt, MCP introduces serious risks if misused.{' '}
        <b>Tool poisoning</b> hides malicious instructions inside a tool description. <b>Indirect prompt injection</b>{' '}
        sneaks commands inside fetched issue comments or web pages, and forwarding user tokens without audience checks
        creates <b>confused deputy</b> breaches. Switch attacks below to inspect each failure.
      </p>
    ),
    stage: <SecurityRisksMovie />,
    takeaway: 'Treat tool descriptions and outputs as untrusted text, and guard credentials carefully.',
  },
  {
    title: 'Defence in depth',
    body: (
      <p>
        Safe MCP deployments stack four protections together. Connect only vetted servers and flag silent tool-list
        changes; scope credentials by audience and workspace paths; isolate untrusted fetched data from sensitive
        outbound tools; and keep a human approval gate in front of every write, delete, or production deploy.
      </p>
    ),
    stage: <DefenseInDepthMovie />,
    takeaway: 'Layer vetted servers, narrow credentials, data isolation, and user confirmation.',
  },
];

export default function McpPrimitives({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
