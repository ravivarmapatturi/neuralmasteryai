import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { Sd2DedupeMovie, Sd2ReplayMovie, Sd2SlowMovie } from '../three/learn/Sd2StreamScenes';
import { applyEvents, REPLAYED, replay, slowConsumer } from '../three/learn/Sd2StreamModel';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const r40 = replay(41, 45, 40), r44 = replay(41, 45, 44);
const blind = applyEvents(REPLAYED, false), safe = applyEvents(REPLAYED, true);
const q = slowConsumer('queue');

const FLOW = ['Direction', 'Cursor', 'Snapshot', 'Dedupe', 'Slow readers', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="websockets and sse flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Match direction and message semantics',
    body: (
      <>
        <p className="lsn-definition"><b>WebSockets</b> open a persistent two-way connection between browser and server; <b>Server-Sent Events (SSE)</b> stream one-way updates from server to client over HTTP. Both need a reconnect and resume strategy, because connections drop.</p>
        <p><b>In plain words:</b> keep a connection open so the server can push updates the moment they happen, and catch up after a drop.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>WebSocket</b>Bidirectional messages after an HTTP upgrade handshake; suits collaboration, game input, two-way control.</li>
          <li style={def('#7c3aed')}><b>SSE</b>Server-to-client events over plain HTTP (<code>text/event-stream</code>) with <code>id</code>, <code>event</code> and <code>data</code> fields; the browser's EventSource reconnects and sends <code>Last-Event-ID</code>.</li>
        </ul>
        <p>A chat can send commands with ordinary HTTP POSTs and receive updates over SSE. Neither transport creates durable history: what was published while you were disconnected is gone unless the server kept it.</p>
      </>
    ),
    stage: at(0, <Sd2ReplayMovie />),
    takeaway: 'Pick by direction and environment; neither transport stores what you missed.',
  },
  {
    title: 'A cursor connects live delivery to durable history',
    body: (
      <>
        <p>{`The client last applied event 41 and disconnected while 42–45 were published. On reconnect it sends its cursor. If the server retains history from 40, it replays ${r40.replayable.join(', ')}: gap-free. If it retains only from 44, it can send ${r44.replayable.join(', ')}, but ${r44.missing.join(' and ')} are gone.`}</p>
        <p>Sending only 44 and 45 would silently corrupt the client's state (a patch may depend on an earlier create). The server must answer with an explicit <b>resync</b> and a snapshot taken at a known log position, then live events after it.</p>
      </>
    ),
    stage: at(1, <Sd2ReplayMovie />),
    takeaway: 'Replay from the cursor if retained; otherwise say so and resync from a snapshot.',
  },
  {
    title: 'Snapshot and live events need one boundary',
    body: (
      <>
        <p>Reading a snapshot at version 100 and then subscribing to “new” events from 104 loses 101–103. Either take the snapshot at a known log position and replay from there, or subscribe first, buffer, read the snapshot, and drop buffered events it already contains.</p>
        <p>Cursors must also be bound to the stream and its history epoch: if IDs reset after a restart, cursor 41 may point into a different history. And they must be authorized: a cursor must not open another tenant's stream.</p>
      </>
    ),
    stage: at(2, <Sd2ReplayMovie />),
    takeaway: 'Snapshot at a log position, then replay after it; bind cursors to stream + epoch.',
  },
  {
    title: 'Replay overlaps: apply idempotently',
    body: (
      <>
        <p>{`Replays and retries overlap what the client already has. Delivered [${REPLAYED.join(', ')}] with event 41 already applied, a blind client produces ${blind.effects.length} effects (42 twice); a client that skips applied IDs produces ${safe.effects.length} and ends at cursor ${safe.cursor}.`}</p>
        <p>Define what the cursor means (received, displayed, or durably applied) and only advance it after the effect commits. Server-side effects need durable deduplication, not browser memory.</p>
      </>
    ),
    stage: at(3, <Sd2DedupeMovie />),
    takeaway: 'Advance the cursor after applying; skip IDs already applied.',
  },
  {
    title: 'Bound slow consumers without hiding loss',
    body: (
      <>
        <p>{`A room publishes 50 updates/s; one client drains 30/s. Queuing every delta grows the buffer by 20/s and passes a 100-message limit after ${q.firstOver} s. For a latest-value view, coalescing keeps one pending state per key (at most 5 here) and loses nothing that matters.`}</p>
        <p>For deltas you cannot coalesce, disconnect the slow client with a resumable cursor instead of buffering without limit. Behind proxies, disable SSE buffering (<code>proxy_buffering off</code>) and send heartbeats inside every idle timeout.</p>
      </>
    ),
    stage: at(4, <Sd2SlowMovie />),
    takeaway: 'Cap per-connection buffers; coalesce state, or disconnect with a cursor.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>WebSocket or SSE for live order updates?</dt><dd>SSE if updates are server-to-client only (simple HTTP, auto-reconnect with Last-Event-ID); WebSocket if the client also streams messages.</dd></dl>
        <dl className="lsn-qa"><dt>Does automatic reconnect mean no events are lost?</dt><dd>No. Recovery needs a cursor, retained history covering it, and an explicit resync when history has expired.</dd></dl>
        <dl className="lsn-qa"><dt>Cursor 41, history retained from 44. What do you do?</dt><dd>Return a resync signal and a snapshot at a known position; do not send 44–45 as if nothing was missing.</dd></dl>
        <dl className="lsn-qa"><dt>How do you handle duplicates after replay?</dt><dd>Events carry IDs; the client applies each ID once and advances the cursor only after applying.</dd></dl>
        <dl className="lsn-qa"><dt>A client cannot keep up. Options?</dt><dd>Bounded buffers, coalescing latest state, or disconnecting it with a resumable cursor; never unbounded memory.</dd></dl>
      </>
    ),
    stage: at(5, <Sd2DedupeMovie />),
    takeaway: 'Transport is not history: cursor, retention, resync, idempotent apply, bounded buffers.',
  },
];

export default function LcWebsocketsAndSse({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
