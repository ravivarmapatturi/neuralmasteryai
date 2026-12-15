import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { Sd2BalanceMovie, Sd2DeadlineMovie, Sd2StreamMovie } from '../three/learn/Sd2GrpcScenes';
import { balance, deadlineChain, streamQueue } from '../three/learn/Sd2GrpcModel';
import { sd2Pct } from '../three/learn/Sd2Util';

const fresh = deadlineChain(250, false), prop = deadlineChain(250, true);
const bounded = streamQueue(120), unbounded = streamQueue(Infinity);
const conn = balance(false);

const FLOW = ['Contract', 'Deadlines', 'Cancellation', 'Streams', 'Balancing', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="grpc flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'A service definition is a compatibility boundary',
    body: (
      <>
        <p className="lsn-definition"><b>gRPC</b> is a high-performance remote procedure call framework that defines service contracts in Protocol Buffers, sends binary messages over HTTP/2, and supports streaming, deadlines (timeouts carried across calls) and flow control.</p>
        <p><b>In plain words:</b> one program calls another over the network as if it were a normal function, with a shared contract and a time limit.</p>
        <p>gRPC names each operation with typed request and response messages in a <code>.proto</code> file and generates client and server stubs:</p>
        <pre><code>{`service Catalogue {
  rpc GetProduct(GetProductRequest) returns (GetProductResponse);
}
message GetProductResponse {
  string product_id = 1;
  int64 price_minor_units = 2;
  string currency = 3;
}`}</code></pre>
        <p>Field <b>numbers</b> identify fields on the wire. Never reuse a retired number for a new meaning (<code>reserved 4;</code>), and test old clients against new servers in both directions. Stubs do not authorize the caller or validate business meaning.</p>
      </>
    ),
    stage: at(0, <Sd2DeadlineMovie />),
    takeaway: 'Field numbers are the contract; reserve removed ones.',
  },
  {
    title: 'Deadlines travel across the call graph',
    body: (
      <>
        <p>The client has 200 ms. The gateway spends 30 ms and preparation 50 ms, so the downstream call has at most</p>
        <Tex block>{String.raw`200 - 30 - 50 = 120\ \text{ms}`}</Tex>
        <p>{`Now the downstream needs 250 ms. With a fresh 200 ms timeout it runs until ${fresh.stopsAt} ms: ${fresh.wastedMs} ms of work after the client already gave up. Propagating the deadline gives it ${prop.allowance} ms and cancels it at ${prop.stopsAt} ms: ${prop.wastedMs} ms wasted. A fresh timeout at every hop can let the whole chain run to 280 ms on a 200 ms promise.`}</p>
      </>
    ),
    stage: at(1, <Sd2DeadlineMovie />),
    takeaway: 'Pass the remaining deadline downstream; never restart the clock at each hop.',
  },
  {
    title: 'Cancellation is resource control, not rollback',
    body: (
      <>
        <p>A cancelled or expired call asks work to stop; the handler must actually notice and release DB queries, buffers and background tasks. If a mutation committed just before cancellation arrived, the client sees <code>DEADLINE_EXCEEDED</code> while the state changed.</p>
        <p>So: give retryable mutations an operation ID (idempotency key), and use precise status codes (<code>INVALID_ARGUMENT</code>, <code>NOT_FOUND</code>, <code>PERMISSION_DENIED</code>, <code>RESOURCE_EXHAUSTED</code>, <code>UNAVAILABLE</code>) instead of one opaque <code>INTERNAL</code>.</p>
      </>
    ),
    stage: at(2, <Sd2DeadlineMovie />),
    takeaway: 'DEADLINE_EXCEEDED means “unknown outcome”; retry only with an idempotency key.',
  },
  {
    title: 'Streams need bounded producers and consumers',
    body: (
      <>
        <p>{`A producer makes 100 messages/s and the consumer handles 60/s. Unbounded, ${unbounded.at(-1)!.queued} messages sit in memory after 10 s and the number keeps rising. With a 120-message cap, the queue stops at ${bounded.at(-1)!.queued} and ${bounded.at(-1)!.rejected} messages are refused, which the producer can see and react to.`}</p>
        <p>HTTP/2 flow control limits bytes in flight, but your application queue in front of it can still grow. A stream is a transport conversation, not durable history: reconnects need a cursor.</p>
      </>
    ),
    stage: at(3, <Sd2StreamMovie />),
    takeaway: 'Bound queued messages and bytes; make overload visible to the producer.',
  },
  {
    title: 'Connection reuse changes load balancing',
    body: (
      <>
        <p>{`gRPC multiplexes many calls over one long-lived HTTP/2 connection. An L4 balancer chooses a backend once per connection, so a client sending 70% of traffic pins one backend at ${sd2Pct(conn[0])} of all RPCs. Balancing per call (client-side round robin or an L7 proxy such as Envoy) brings each backend to 33.3%.`}</p>
        <p>During deploys, removed backends keep existing streams: set a maximum connection age so clients reconnect and rebalance.</p>
      </>
    ),
    stage: at(4, <Sd2BalanceMovie />),
    takeaway: 'Balance per RPC, not per connection; cap connection age.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>200 ms budget, 80 ms already spent. What deadline does the downstream call get?</dt><dd>At most the remaining 120 ms (minus return overhead), propagated, not a fresh 200 ms.</dd></dl>
        <dl className="lsn-qa"><dt>Does cancellation roll back the server's work?</dt><dd>No. It stops further work if the handler checks; committed effects stay. Use idempotency keys for safe retries.</dd></dl>
        <dl className="lsn-qa"><dt>How do you evolve a protobuf message safely?</dt><dd>Add new fields with new numbers, never reuse or renumber, reserve removed numbers and names, and test old/new clients against new/old servers.</dd></dl>
        <dl className="lsn-qa"><dt>Why is gRPC load uneven behind an L4 load balancer?</dt><dd>Long-lived HTTP/2 connections are balanced once; all multiplexed calls follow them. Use per-RPC balancing and max connection age.</dd></dl>
        <dl className="lsn-qa"><dt>Producer faster than consumer on a stream: what happens?</dt><dd>Backlog grows by the rate difference (40 msg/s here) unless you bound the queue and push back or shed.</dd></dl>
      </>
    ),
    stage: at(5, <Sd2StreamMovie />),
    takeaway: 'Contracts, propagated deadlines, cancellation, bounded streams, per-RPC balancing.',
  },
];

export default function LcGrpc({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
