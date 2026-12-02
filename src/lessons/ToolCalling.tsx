import { useMemo, useState } from 'react';
import LessonShell, { type LessonStep } from './LessonShell';
import {
  DescribeToolsMovie,
  HandshakeMovie,
  ParallelCallsMovie,
  ReadVsActMovie,
  ResultBackMovie,
  RuntimeRunsToolMovie,
  ToolCallOutputMovie,
  ToolErrorsMovie,
} from './three/ToolCallingScenes';

/* ---------- step 1 extra: interactive JSON schema builder ---------- */
interface SchemaPreset {
  name: string;
  description: string;
  paramName: string;
  paramType: 'string' | 'number' | 'boolean';
  paramDesc: string;
  required: boolean;
}

const SCHEMA_PRESETS: Record<string, SchemaPreset> = {
  get_weather: {
    name: 'get_weather',
    description: 'Get the rain forecast and temperature for a city and date.',
    paramName: 'city',
    paramType: 'string',
    paramDesc: 'City name, e.g. Seattle',
    required: true,
  },
  find_trains: {
    name: 'find_trains',
    description: 'Search scheduled trains between two stations on a given day.',
    paramName: 'destination',
    paramType: 'string',
    paramDesc: 'Arrival city or station',
    required: true,
  },
  book_ticket: {
    name: 'book_ticket',
    description: 'Reserve and pay for a selected train seat. Requires user approval.',
    paramName: 'max_price_usd',
    paramType: 'number',
    paramDesc: 'Maximum allowed fare in US dollars',
    required: true,
  },
};

function SchemaBuilderStage() {
  const [name, setName] = useState(SCHEMA_PRESETS.get_weather.name);
  const [description, setDescription] = useState(SCHEMA_PRESETS.get_weather.description);
  const [paramName, setParamName] = useState(SCHEMA_PRESETS.get_weather.paramName);
  const [paramType, setParamType] = useState<'string' | 'number' | 'boolean'>(SCHEMA_PRESETS.get_weather.paramType);
  const [paramDesc, setParamDesc] = useState(SCHEMA_PRESETS.get_weather.paramDesc);
  const [required, setRequired] = useState(SCHEMA_PRESETS.get_weather.required);

  const schemaJson = useMemo(() => {
    const cleanName = name.trim() || 'my_tool';
    const cleanParam = paramName.trim() || 'input';
    return JSON.stringify(
      {
        type: 'function',
        function: {
          name: cleanName,
          description: description.trim() || '(missing description)',
          parameters: {
            type: 'object',
            properties: {
              [cleanParam]: {
                type: paramType,
                description: paramDesc.trim() || '(missing param hint)',
              },
            },
            required: required ? [cleanParam] : [],
          },
        },
      },
      null,
      2,
    );
  }, [name, description, paramName, paramType, paramDesc, required]);

  const descClear = description.trim().length >= 20;
  const paramClear = paramDesc.trim().length >= 8;

  return (
    <div className="lsn-tok">
      <div className="lsn-pills" role="group" aria-label="Load a preset tool schema">
        {Object.values(SCHEMA_PRESETS).map((p) => (
          <button
            key={p.name}
            type="button"
            aria-pressed={name === p.name}
            onClick={() => {
              setName(p.name);
              setDescription(p.description);
              setParamName(p.paramName);
              setParamType(p.paramType);
              setParamDesc(p.paramDesc);
              setRequired(p.required);
            }}
          >
            {p.name}
          </button>
        ))}
      </div>

      <label className="lsn-field" style={{ marginTop: '0.6rem' }}>
        <span>Tool name</span>
        <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
      </label>

      <label className="lsn-field">
        <span>Description (teaches the model when to use this tool)</span>
        <input value={description} maxLength={120} onChange={(e) => setDescription(e.target.value)} />
      </label>

      <div className="lsn-row">
        <label className="lsn-field" style={{ flex: '1 1 9rem' }}>
          <span>Parameter name</span>
          <input value={paramName} maxLength={32} onChange={(e) => setParamName(e.target.value)} />
        </label>
        <label className="lsn-field" style={{ flex: '0 1 8rem' }}>
          <span>Type</span>
          <select
            value={paramType}
            onChange={(e) => setParamType(e.target.value as 'string' | 'number' | 'boolean')}
            style={{ minHeight: 46, padding: '0.4rem 0.6rem', font: 'inherit', borderRadius: 10, border: '1.5px solid var(--nm-border)', background: 'var(--nm-bg)', color: 'var(--nm-text-primary)' }}
          >
            <option value="string">string</option>
            <option value="number">number</option>
            <option value="boolean">boolean</option>
          </select>
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', paddingTop: '1.2rem' }}>
          <input type="checkbox" checked={required} onChange={(e) => setRequired(e.target.checked)} />
          Required
        </label>
      </div>

      <label className="lsn-field">
        <span>Parameter hint</span>
        <input value={paramDesc} maxLength={80} onChange={(e) => setParamDesc(e.target.value)} />
      </label>

      <pre
        style={{
          margin: '0.7rem 0 0.4rem',
          padding: '0.65rem 0.85rem',
          borderRadius: 10,
          background: '#0f172a',
          color: '#e2e8f0',
          fontSize: '0.84rem',
          lineHeight: 1.4,
          overflowX: 'auto',
        }}
      >
        {schemaJson}
      </pre>

      <p className={descClear && paramClear ? 'lsn-calc__ok' : 'lsn-calc__bad'}>
        {descClear && paramClear
          ? 'Clear schema: the model knows when to pick this tool and what value to pass.'
          : 'Tip: short or empty descriptions confuse the model about when and how to call this tool.'}
      </p>
    </div>
  );
}

const STEPS: LessonStep[] = [
  {
    title: 'Tools are described, not coded into the model',
    body: (
      <p>
        Suppose Leo builds TripMate to plan a trip to Seattle. An LLM has frozen weights, so it does not contain his
        weather function or train API. Instead, his app attaches a list of tool definitions called <b>JSON schemas</b>{' '}
        inside each request, explaining each tool's name, purpose, and parameters. Try editing a schema on the second tab.
      </p>
    ),
    stage: <DescribeToolsMovie />,
    extra: { label: '✎ Build a tool schema', node: <SchemaBuilderStage /> },
    takeaway: 'Models learn what tools exist from JSON schemas in the prompt, not from training weights.',
  },
  {
    title: 'The model replies with a tool call',
    body: (
      <p>
        Leo asks, "Will it rain in Seattle tomorrow?" Instead of guessing an answer in prose, the model stops and returns
        a structured <b>tool call</b>. That object holds a unique call ID, the chosen tool name, and JSON arguments such
        as <code>{"{city: \"Seattle\"}"}</code>.
      </p>
    ),
    stage: <ToolCallOutputMovie />,
    takeaway: 'A tool call is structured JSON data from the model asking your code to run a function.',
  },
  {
    title: 'Your code runs the tool',
    body: (
      <p>
        The model never runs your functions directly. Your application reads the tool name, validates the JSON arguments,
        and calls your own Python or TypeScript handler. That handler queries the real Weather API and captures the live
        response: 12 mm of rain and 11 degrees Celsius.
      </p>
    ),
    stage: <RuntimeRunsToolMovie />,
    takeaway: 'Your application sits between the model and every external system, running all real code.',
  },
  {
    title: 'Send the result back; the model answers',
    body: (
      <p>
        Next, your app appends a <b>tool result</b> message tagged with the exact same ID, <code>call_1</code>, right
        after the tool call. You send that updated message list back to the model. Reading the live 12 mm forecast inside
        its prompt, the model replies clearly: "Pack a raincoat."
      </p>
    ),
    stage: <ResultBackMovie />,
    takeaway: 'Every tool result carries its matching call ID back to the model so it can finish the answer.',
  },
  {
    title: 'Parallel tool calls',
    body: (
      <p>
        Now Leo asks, "Check rain in Seattle and Portland, plus my 9am calendar." Rather than wasting three separate
        model round-trips, modern models can emit multiple tool calls in a single turn. Your app executes all three at
        once and sends back all three results together. Compare both modes below.
      </p>
    ),
    stage: <ParallelCallsMovie />,
    takeaway: 'When subtasks do not depend on each other, parallel tool calls cut wait time down to one round.',
  },
  {
    title: 'When a tool call goes wrong',
    body: (
      <p>
        Tool calls can fail in two ways: the model might pass invalid arguments, or an external service might time out.
        Do not swallow the error or crash the app. Send a short, clear error string back as the tool result so the model
        can fix bad inputs or tell Leo honestly that the service is down.
      </p>
    ),
    stage: <ToolErrorsMovie />,
    takeaway: 'Return clear error messages inside the tool result so the model can self-correct or fail honestly.',
  },
  {
    title: 'Read tools vs. act tools',
    body: (
      <p>
        Not all tools carry the same risk. <b>Read tools</b> like checking weather or train times only inspect data and
        are safe to run automatically. <b>Act tools</b> like charging a credit card or emailing a customer change the
        world, so put a human confirmation gate in front of them. Test different tools below.
      </p>
    ),
    stage: <ReadVsActMovie />,
    takeaway: 'Auto-run safe read tools, and require human confirmation before running side-effect act tools.',
  },
  {
    title: 'The tool-calling handshake',
    body: (
      <p>
        Every tool call follows one clean four-party handshake between the user, your app, the LLM, and the external
        API. Schemas go in, a tagged call comes out, your code runs it safely, and the tagged result flows back for the
        final answer. Next, we see what happens when one agent is no longer enough.
      </p>
    ),
    stage: <HandshakeMovie />,
    takeaway: 'Schema in -> tagged call out -> app executes -> tagged result back -> final answer.',
  },
];

export default function ToolCalling({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
