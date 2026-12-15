import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { ChainMovie, DeletionMovie, LicenceMovie } from '../three/learn/OpsGovScenes';
import { deletionCost, tampered, verifyChain } from '../three/learn/OpsGovSim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const k = (v: number) => `${(v / 1000).toLocaleString('en-US', { maximumFractionDigits: 1 })}k`;

const FLOW = ['Why care', 'Licence CI', 'Provenance', 'AI Act', 'Audit trail', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="legal licensing and governance flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Why engineers need to care',
    body: (
      <>
        <p className="lsn-definition"><b>AI governance</b> covers the rules around building and deploying AI: model and dataset licences, copyright and data-protection law (such as GDPR), AI regulation (such as the EU AI Act), documentation like model cards, and internal approval and audit processes.</p>
        <p><b>In plain words:</b> checking that you are allowed to use your data and models, and keeping a record that proves it.</p>
        <p>Whether a system may ship is decided by licences, copyright, privacy law and AI regulation, and most of the evidence lives in the pipeline: which model and data were used, who approved what, and whether a record can be removed. Engineers build that evidence or it does not exist.</p>
        <ul className="lsn-defs">
          <li style={def('#16a34a')}><b>Permissive</b>Apache 2.0, MIT, BSD: commercial use allowed; Apache adds a patent grant.</li>
          <li style={def('#d97706')}><b>Community licences</b>Llama, Gemma: broad use with conditions (Llama needs a separate licence above 700 M monthly users) and acceptable-use policies.</li>
          <li style={def('#dc2626')}><b>Non-commercial / research</b>CC BY-NC and research-only terms forbid commercial use.</li>
        </ul>
      </>
    ),
    stage: at(0, <LicenceMovie />),
    takeaway: 'Licence, data provenance and approvals are engineering artifacts.',
  },
  {
    title: 'Licence checks in CI, with lineage',
    body: (
      <>
        <p>Model hubs tag licences, so a CI gate can compare every model reference with an allow-list legal approved. Custom licences are not banned; they go to a person once, and the decision joins the list.</p>
        <p>Terms follow the weights: a fine-tune of a non-commercial base is non-commercial. On the stage, checking only uploader tags approves 4 of 6 models; following lineage approves only 2. The Llama fine-tune inherits the Llama licence, and the merge inherits CC BY-NC from its research parent, even though both are tagged Apache 2.0.</p>
      </>
    ),
    stage: at(1, <LicenceMovie />),
    takeaway: 'Gate on the most restrictive licence in a model’s ancestry, not the tag.',
  },
  {
    title: 'Data provenance, copyright, and the deletion problem',
    body: (
      <>
        <p>Record each dataset’s source and licence, how it was collected, which personal data it holds and on what legal basis, and which opt-outs were honoured. Copyright on training and outputs is still being decided by courts in 2026, so provenance is your defence.</p>
        <p>{`GDPR gives a right to erasure. Deleting a database row is easy; removing its influence from weights is not. Retrain without it, or design for removal: SISA trains one model per shard. With 1,000,000 records, one request retrains ${k(deletionCost(1).perRequest)} records with 1 shard and ${k(deletionCost(64).perRequest)} with 64. Batch 30 requests a month and they touch ${deletionCost(64).touched} of 64 shards (${k(deletionCost(64).retrained)} records); with 4 shards they touch all ${deletionCost(4).touched} and retrain everything.`}</p>
        <p>Retrieval is far easier: delete the document from the index. Keep personal and changing facts in retrieval rather than in fine-tuned weights.</p>
      </>
    ),
    stage: at(2, <DeletionMovie />),
    takeaway: 'Shard to make erasure cheap; keep personal data in retrieval, not weights.',
  },
  {
    title: 'The EU AI Act and governance gates',
    body: (
      <>
        <p>The AI Act sorts systems by risk: prohibited practices; <b>high-risk</b> (hiring, education, credit, essential services, law enforcement) with risk management, data governance, documentation, logging, human oversight and accuracy duties; transparency duties for chatbots and generated content; obligations for general-purpose models; and minimal risk. The 2026 Digital Omnibus pushed high-risk dates to December 2027 and August 2028: check the current consolidated text.</p>
        <ol className="lsn-steps">
          <li>An inventory of every production model with owner, purpose, risk class.</li>
          <li>Risk-tiered gates: high-risk needs human approval, a model card and a fairness review.</li>
          <li>Automated policy checks, separation of duties, periodic review.</li>
        </ol>
      </>
    ),
    stage: at(3, <LicenceMovie />),
    takeaway: 'High-risk obligations read like good MLOps: provenance, docs, logs, oversight.',
  },
  {
    title: 'Model cards and tamper-evident audit trails',
    body: (
      <>
        <p>A model card states intended use, data, evaluation with per-group results, limitations and ethical considerations; a data card does the same for a dataset.</p>
        <p>{`An audit trail must show which version decided, who approved it and what changed. A hash chain makes history tamper-evident: each entry stores the previous entry’s hash. Rewrite who approved entry 1 and verification fails at entry ${verifyChain(tampered(false))}; recompute that entry’s hash to hide it and the next entry’s stored “prev” no longer matches, so it fails at entry ${verifyChain(tampered(true))}. Hiding an edit means rewriting every later entry, which an externally anchored copy exposes.`}</p>
      </>
    ),
    stage: at(4, <ChainMovie />),
    takeaway: 'Hash chains make edits detectable; anchor the head hash somewhere you do not control.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Can you ship a fine-tune of a CC BY-NC model commercially?</dt><dd>No; derivatives inherit the base licence. Gate on lineage, not tags.</dd></dl>
        <dl className="lsn-qa"><dt>A user asks to be erased; their data trained a model. What do you do?</dt><dd>Delete it everywhere (datasets, features, indexes, logs), exclude it from future training, and with legal decide on retraining; SISA sharding makes that cheap.</dd></dl>
        <dl className="lsn-qa"><dt>What makes a credit model high-risk under the AI Act?</dt><dd>Credit scoring is listed; it needs risk management, data governance, documentation, logging, human oversight and accuracy controls.</dd></dl>
        <dl className="lsn-qa"><dt>How do you make an audit log tamper-evident?</dt><dd>Chain entries by hash and anchor the latest hash externally; any edit breaks verification.</dd></dl>
        <dl className="lsn-qa"><dt>What goes in a model card?</dt><dd>Intended use, training data, evaluation including subgroups, limitations, owner and version.</dd></dl>
      </>
    ),
    stage: at(5, <ChainMovie />),
    takeaway: 'Lineage-aware licence gates, erasure design, risk tiers, cards, hash chains.',
  },
];

export default function LegalGovernance({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
