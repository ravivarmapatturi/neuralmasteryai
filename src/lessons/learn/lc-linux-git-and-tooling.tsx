import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BisectMovie, GitObjectsMovie, HistoryMovie, PipeMovie } from '../three/learn/CsxToolScenes';
import { bisect, history, permBits, pipeline, twoCommits } from '../three/learn/CsxToolSim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const pipe = pipeline();
const { c1, c2, reused } = twoCommits();
const merged = history('merge'), rebased = history('rebase');
const b37 = bisect(37), b12 = bisect(12);
const rwx = (mode: string) => permBits(mode).map((g) => `${g[0] ? 'r' : '-'}${g[1] ? 'w' : '-'}${g[2] ? 'x' : '-'}`).join('');

const FLOW = ['Shell & pipes', 'Permissions', 'Git objects', 'Merge vs rebase', 'Bisect', 'Essentials', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="linux git and tooling flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'The shell: small tools joined by pipes',
    body: (
      <>
        <p className="lsn-definition"><b>Pipes</b> connect the output of one Linux command to the input of the next; <b>Git</b> stores a project's history as snapshots identified by content hashes; <b>git bisect</b> binary-searches that history to find the commit that introduced a bug.</p>
        <p><b>In plain words:</b> the shell chains small tools so each does one job, and Git saves full snapshots of your files, which lets you compare, combine and search the project's whole history.</p>
        <p>A pipe feeds one command's output into the next command's input. Each tool does one job: grep filters lines, awk picks columns, sort orders, head keeps the first few. Redirection sends output to a file instead (&gt; overwrites, &gt;&gt; appends, 2&gt; captures errors).</p>
        <p>{`The movie runs a real pipeline over a ${pipe[0].out.length}-line training log. grep keeps ${pipe[1].out.length} loss lines, awk pulls column 4, grep -v drops the nan, sort -n orders the ${pipe[3].out.length} numbers, and head -3 leaves the three best losses: ${pipe[5].out.join(', ')}.`}</p>
        <p>When a run is stuck, the same habit applies: tail -f the log through grep, ps aux to find the PID, nvidia-smi to see whether the GPU is actually busy, kill as the last resort.</p>
      </>
    ),
    stage: at(0, <PipeMovie />),
    takeaway: 'Compose small filters; every stage narrows the data.',
  },
  {
    title: 'Filesystem and permissions',
    body: (
      <>
        <p>/home holds user files, /tmp is scratch that may vanish on reboot, /var/log holds service logs, /etc holds configuration. Every file has read, write and execute bits for owner, group and others.</p>
        <p>{`Each octal digit is the sum r = 4, w = 2, x = 1. So 755 is ${rwx('755')}, 644 is ${rwx('644')} and 600 is ${rwx('600')}. A script that "won't run" is often 644; chmod +x fixes it. A shared checkpoint directory that says "permission denied" usually needs chown to the team group.`}</p>
        <Tex block>{String.raw`7 = 4 + 2 + 1 \;(\texttt{rwx}),\quad 5 = 4 + 1 \;(\texttt{r-x}),\quad 4 \;(\texttt{r--})`}</Tex>
      </>
    ),
    stage: at(1, <PipeMovie />),
    takeaway: 'Read permissions as three octal digits of r=4, w=2, x=1.',
  },
  {
    title: 'Git stores snapshots of content-addressed objects',
    body: (
      <>
        <p>A blob is file content named by its SHA-1. A tree is a directory listing of names pointing at blobs and subtrees. A commit points at one tree, its parent commits, an author and a message. A branch is just a movable pointer to a commit.</p>
        <p>{`The ids in the movie are computed in your browser with real SHA-1. The blob for "lr = 3e-4" is ${c1.blobs[0].id}, the same id git hash-object prints. Commit 2 changes only train.py, so it gets a new blob ${c2.blobs[0].id} and a new tree ${c2.tree}, while ${reused.join(', ')} keeps blob ${c1.blobs[1].id}: stored once, referenced twice.`}</p>
        <Tex block>{String.raw`\text{id} = \mathrm{SHA1}(\texttt{"blob "} \,\|\, \text{size} \,\|\, \texttt{\textbackslash 0} \,\|\, \text{content})`}</Tex>
      </>
    ),
    stage: at(2, <GitObjectsMovie />),
    takeaway: 'Commits are full snapshots; identical content is deduplicated by hash.',
  },
  {
    title: 'Merge preserves history, rebase rewrites it',
    body: (
      <>
        <p>{`A merge adds one commit (${merged.extra[0]}) with two parents and leaves the feature commits as ${merged.feature.join(', ')}. A rebase replays each feature commit onto main's tip. Because a commit id hashes its parent, the replayed commits get new ids: ${rebased.oldFeature.join(', ')} become ${rebased.feature.join(', ')}.`}</p>
        <ul className="lsn-defs">
          <li style={def('#16a34a')}><b>Merge</b>Safe on shared branches; history shows what really happened.</li>
          <li style={def('#ea580c')}><b>Rebase</b>Linear history, but anyone who pulled the old ids now diverges. Push with --force-with-lease.</li>
        </ul>
      </>
    ),
    stage: at(3, <HistoryMovie />),
    takeaway: 'Rebase only commits nobody else has built on.',
  },
  {
    title: 'Bisect is binary search over history',
    body: (
      <>
        <p>{`Mark HEAD bad and an old tag good; git checks out the middle commit, you test it, and the suspect range halves. With 50 commits and the regression at #37, it takes ${b37.probes.length} tests (#${b37.probes.map((p) => p.at).join(', #')}). At #12 it takes ${b12.probes.length}.`}</p>
        <Tex block>{String.raw`\text{tests} \le \lceil \log_2 n \rceil = 6 \quad (n = 50)`}</Tex>
        <p>Worktrees fit the same workflow: git worktree add gives a second checkout of the same repository, so a hotfix does not need a stash.</p>
      </>
    ),
    stage: at(4, <BisectMovie />),
    takeaway: 'Bisect turns "which of 50 commits?" into about six tests.',
  },
  {
    title: 'Essentials: SSH, systemd, cron, env vars, hooks',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>SSH keys</b>The server holds your public key; no secret crosses the network. ssh -L tunnels a remote Jupyter to localhost.</li>
          <li style={def('#16a34a')}><b>systemd</b>A unit file with Restart=on-failure keeps an inference server alive across crashes and reboots; journalctl -u follows its logs.</li>
          <li style={def('#f97316')}><b>cron</b>minute hour day month weekday command: 0 2 * * * runs nightly retraining at 2:00.</li>
          <li style={def('#a855f7')}><b>Env vars and hooks</b>Secrets live in the environment or a gitignored .env; pre-commit runs linters before a commit is allowed.</li>
        </ul>
        <p>Python is compiled to bytecode and interpreted; PyTorch is fast because the heavy work runs in compiled C++/CUDA kernels.</p>
      </>
    ),
    stage: at(5, <HistoryMovie />),
    takeaway: 'Keys for access, systemd for uptime, cron for schedules, hooks for hygiene.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What is a Git branch?</dt><dd>A movable pointer to a commit; creating one writes one small ref.</dd></dl>
        <dl className="lsn-qa"><dt>Why does rebase need a force push?</dt><dd>{`Replayed commits get new ids (${rebased.oldFeature[0]} → ${rebased.feature[0]}), so the remote branch is no longer an ancestor.`}</dd></dl>
        <dl className="lsn-qa"><dt>Does Git store diffs?</dt><dd>No, snapshots; unchanged files reuse the same blob, and packfiles compress on top.</dd></dl>
        <dl className="lsn-qa"><dt>How many bisect steps for 1,000 commits?</dt><dd>About ten, since 2^10 = 1,024.</dd></dl>
        <dl className="lsn-qa"><dt>What does chmod 755 mean?</dt><dd>{`${rwx('755')}: owner reads, writes and executes; group and others read and execute.`}</dd></dl>
      </>
    ),
    stage: at(6, <BisectMovie />),
    takeaway: 'Pipes, permission bits, content hashing, history rewriting, binary search.',
  },
];

export default function LcLinuxGitAndTooling({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
