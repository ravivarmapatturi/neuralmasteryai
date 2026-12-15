import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { RaceMovie, RevocationMovie, refillRace } from '../three/learn/Sd1DesignApproachScenes';
import { ZoneMovie } from '../three/learn/Sd1Kit';
import { firstViolation, minInstances, perSecond } from '../three/learn/Sd1Sim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;

const FLOW = ['One action', 'Trace state', 'Invalidation', 'Estimates', 'Reversible', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="design approach flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Begin with one user action',
    body: (
      <>
        <p className="lsn-definition">A <b>system design approach</b> is a repeatable method for designing a system: clarify requirements, estimate scale, define APIs and data, sketch the high-level architecture, then deepen the critical components and discuss the trade-offs.</p>
        <p><b>In plain words:</b> start from one thing a user does, follow where its data lives, and only then pick the boxes to draw.</p>
        <p>Pick a concrete action and write its promise: an owner revokes a public short link, and public redirects stop within 60 seconds of a successful revocation response. That one sentence constrains every copy of the link: database, edge cache and browser.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Write path</b>Authenticate the owner, check permission, commit the revocation, arrange invalidation, respond.</li>
          <li style={def('#16a34a')}><b>Read path</b>Receive a code, consult the cache, fetch on a miss, check status, redirect only if active.</li>
          <li style={def('#c2410c')}><b>Boundary</b>We control origin and edge; we cannot recall a redirect a browser cached forever, so browser cache policy is part of the contract.</li>
        </ul>
      </>
    ),
    stage: at(0, <RevocationMovie />),
    takeaway: 'Write the action, its observable promise, and both paths that share the invariant.',
  },
  {
    title: 'Trace state before drawing infrastructure',
    body: (
      <>
        <p>The durable link record is the <b>source of truth</b>; the edge cache holds a derived copy. The question is how long that copy may still influence answers after the truth changes.</p>
        <p>{`If the cache entry was filled just before revocation and lives 300 s, the first forbidden response is at second ${firstViolation(300)}: the origin is correct, the edge is not. With a 60 s lifetime the model finds ${firstViolation(60) === null ? 'no violation' : 'a violation'}. We treat the deadline as inclusive, so second 60 must already be clean.`}</p>
        <Tex block>{String.raw`\text{violation at } s \iff s \ge \text{deadline} \;\land\; s < \text{lifetime}`}</Tex>
      </>
    ),
    stage: at(1, <RevocationMovie />),
    takeaway: 'A cache lifetime longer than the promise is a guaranteed breach if a purge is lost.',
  },
  {
    title: '"Invalidate the cache" is not a design',
    body: (
      <>
        <p>Say who emits the purge, how a lost purge is retried, and what bounds stale serving if it never arrives. There is also a race: a slow read that fetched the old record can refill the edge after the purge.</p>
        <p>{`In the stage, without versions the late fill is ${refillRace('no version').accepted ? 'accepted and the edge serves a revoked link' : 'rejected'}. With a version check the fill carries v1, the origin is at v${refillRace('version check').origin.v}, and the fill is ${refillRace('version check').accepted ? 'accepted' : 'rejected'}.`}</p>
      </>
    ),
    stage: at(2, <RaceMovie />),
    takeaway: 'Purge plus a version (or revocation marker) closes the refill race.',
  },
  {
    title: 'Use estimates to eliminate designs',
    body: (
      <>
        <p>{`100 M redirects/day ≈ ${perSecond(1e8).toFixed(0)}/s; 1 M creates/day ≈ ${perSecond(1e6).toFixed(2)}/s. A 100:1 asymmetry argues for separating read capacity from write correctness; it does not prove you need a distributed database.`}</p>
        <p>{`At an assumed 6,000 req/s peak and 1,000 req/s per instance, surviving the loss of the largest of three zones at ≤70% needs ${minInstances()} instances. The 1,000 req/s figure is a placeholder until a load test with the real cache-miss mix replaces it.`}</p>
      </>
    ),
    stage: at(3, <ZoneMovie />),
    takeaway: 'An estimate is useful only when it changes a decision.',
  },
  {
    title: 'Remove a dependency, and keep decisions reversible',
    body: (
      <>
        <ol className="lsn-steps">
          <li>Database down during revoke: never acknowledge an uncommitted write; a lost response after commit is ambiguous, so retries must name the same operation.</li>
          <li>Invalidation service down: wait, return "pending", or rely on a cache lifetime shorter than the promise.</li>
          <li>Zone lost at peak: the load balancer moves traffic but cannot create database connections; check pools and quotas too.</li>
        </ol>
        <p>Record each choice in a <b>decision record</b>: requirement, mechanism, alternative, and the evidence that would make you change it. Keep public contracts (the short-code format) separate from internal placement so shards can change without clients noticing.</p>
      </>
    ),
    stage: at(4, <RaceMovie />),
    takeaway: 'Safety (never redirect after revoke) and progress (valid writes eventually commit) are both required.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Where do you start a design?</dt><dd>One concrete user action with an observable promise, then both the write and read paths that share it.</dd></dl>
        <dl className="lsn-qa"><dt>Revocation must take effect in 60 s; the edge caches 300 s. What breaks?</dt><dd>{`If the purge is lost, the edge keeps redirecting; the first forbidden response is at second ${firstViolation(300)}.`}</dd></dl>
        <dl className="lsn-qa"><dt>You purge on revoke. Is that enough?</dt><dd>No: a slow read can refill the old record after the purge. Fill with a version and reject older versions.</dd></dl>
        <dl className="lsn-qa"><dt>Safety vs progress property?</dt><dd>Safety forbids a bad outcome (redirect after deadline); progress requires good work to finish. Rejecting everything is safe but fails progress.</dd></dl>
        <dl className="lsn-qa"><dt>What goes in a decision record?</dt><dd>Requirement, chosen mechanism, rejected alternative, and the measurement that would reverse the choice.</dd></dl>
      </>
    ),
    stage: at(5, <RevocationMovie />),
    takeaway: 'Action → state trace → estimates → failure review → reversible decisions.',
  },
];

export default function LcDesignApproach({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
