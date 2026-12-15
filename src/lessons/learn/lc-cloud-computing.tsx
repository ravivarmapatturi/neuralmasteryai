import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CostMovie, IamMovie, SpotMovie } from '../three/learn/OpsCloudScenes';
import { breakEvenPerDay, instanceMonthly, spotAvg } from '../three/learn/OpsCloudSim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const A30 = spotAvg(30), A120 = spotAvg(120), ANone = spotAvg(600);

const FLOW = ['Building blocks', 'IAM', 'Serverless', 'Spot', 'Pattern', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="cloud computing flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'The building blocks',
    body: (
      <>
        <p className="lsn-definition"><b>Cloud computing</b> provides compute, storage, networking and managed services on demand over the internet, billed by use, at different levels: <b>IaaS</b> (virtual machines), <b>PaaS</b> (managed platforms) and <b>SaaS</b> (finished applications).</p>
        <p><b>In plain words:</b> renting computers, storage and permissions from someone else instead of owning the machines.</p>
        <p>Every cloud offers the same few primitives under different names. On AWS:</p>
        <ul className="lsn-defs">
          <li style={def('#0891b2')}><b>Compute</b>EC2 virtual machines (p/g families for GPUs), ECS or EKS for containers, Lambda for short stateless functions.</li>
          <li style={def('#7c3aed')}><b>Storage</b>S3 object storage for datasets, artifacts and logs; EBS disks for one VM; RDS and DynamoDB for databases.</li>
          <li style={def('#16a34a')}><b>Network & security</b>VPC, load balancers, API Gateway, IAM, Secrets Manager / KMS, ECR.</li>
        </ul>
        <p>S3 is HTTP per whole object: huge scale and 11 nines of durability, but no random-access writes and higher per-request latency.</p>
      </>
    ),
    stage: at(0, <IamMovie />),
    takeaway: 'Compute, object storage, network and identity are the four primitives.',
  },
  {
    title: 'IAM: least privilege, evaluated per call',
    body: (
      <>
        <p>Every API call is checked against the caller’s policies. The default is deny; a call is allowed only if some Allow statement matches both the action and the resource, and an explicit Deny always wins.</p>
        <p>The training role here gets <code>s3:GetObject</code> and <code>s3:ListBucket</code> on <code>datasets/fraud/*</code>. Reading fraud data is allowed; reading churn data, overwriting a model and deleting training data are all denied. With <code>s3:*</code> on <code>*</code> all five calls pass, including the two that could destroy data.</p>
      </>
    ),
    stage: at(1, <IamMovie />),
    takeaway: 'Grant exact actions on exact prefixes; over-permissioned roles cause real incidents.',
  },
  {
    title: 'Serverless or always-on?',
    body: (
      <>
        <p>Lambda bills per request and per GB-second; an instance bills per hour whether it is busy or not:</p>
        <Tex block>{String.raw`\text{Lambda} = N\,(c_{\text{req}} + c_{\text{GB·s}}\cdot \text{GB}\cdot t), \qquad \text{instance} = c_h \cdot 720`}</Tex>
        <p>{`With illustrative prices (1 GB, 200 ms per call, a $${instanceMonthly().toFixed(0)}/month instance) the lines cross near ${(breakEvenPerDay() / 1e6).toFixed(2)} million requests a day. Below that, spiky light work is cheaper serverless; steady heavy traffic, and anything on a GPU or sensitive to cold starts, belongs on instances or containers.`}</p>
      </>
    ),
    stage: at(2, <CostMovie />),
    takeaway: 'Pay per call for spiky light work; pay per hour for steady or GPU work.',
  },
  {
    title: 'Spot capacity needs checkpoints',
    body: (
      <>
        <p>Spot instances are much cheaper (here 70%) but can be reclaimed at any time. A job survives only if it checkpoints to S3 and resumes.</p>
        <p>{`Averaged over 200 simulated 10-hour runs: checkpointing every 30 min finishes in ${A30.wall.toFixed(1)} h for $${A30.cost.toFixed(2)}; every 2 h, ${A120.wall.toFixed(1)} h for $${A120.cost.toFixed(2)}; with no checkpoints it restarts from zero each time, ${ANone.wall.toFixed(1)} h for $${ANone.cost.toFixed(2)}, more than the $10 on-demand run.`}</p>
      </>
    ),
    stage: at(3, <SpotMovie />),
    takeaway: 'Spot + frequent checkpoints is the cheapest way to train; spot without them is a trap.',
  },
  {
    title: 'The pattern, on any cloud',
    body: (
      <>
        <ol className="lsn-steps">
          <li>Training reads a versioned dataset from object storage and writes the artifact to a separate prefix.</li>
          <li>Its role can touch only those paths.</li>
          <li>Serving reads the published artifact behind a load balancer inside a VPC; secrets come from a secrets manager.</li>
        </ol>
        <p>GCP (GCS, GKE, Vertex AI) and Azure (Blob, AKS, Azure ML) map one-to-one. Keep the design cloud-neutral with containers, Kubernetes, Terraform and S3-compatible storage; use a managed platform like SageMaker when speed matters more than control.</p>
      </>
    ),
    stage: at(4, <IamMovie />),
    takeaway: 'Storage → compute → registry → serving, with narrow roles; the names change per cloud.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>How is an IAM request decided?</dt><dd>Default deny; allowed if an Allow matches action and resource; any matching explicit Deny overrides.</dd></dl>
        <dl className="lsn-qa"><dt>S3 or EBS for a training dataset?</dt><dd>S3: shared, durable, read by many jobs; EBS is one VM’s disk.</dd></dl>
        <dl className="lsn-qa"><dt>When is Lambda a bad fit?</dt><dd>GPU inference, long or latency-critical work with cold starts, and steady high traffic where per-call billing passes an always-on instance.</dd></dl>
        <dl className="lsn-qa"><dt>How do you train cheaply on spot?</dt><dd>Checkpoint frequently to object storage, resume automatically, and pick an interval much shorter than the typical interruption gap.</dd></dl>
        <dl className="lsn-qa"><dt>How do you stay cloud-neutral?</dt><dd>Containers, Kubernetes, Terraform and S3-compatible APIs; isolate provider-specific services behind your own interfaces.</dd></dl>
      </>
    ),
    stage: at(5, <SpotMovie />),
    takeaway: 'IAM, storage choice, serverless trade-off, spot + checkpoints, portability.',
  },
];

export default function CloudComputing({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
