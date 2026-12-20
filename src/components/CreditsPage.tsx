/** Credits: open-source material that some interview questions are adapted from, with licences. */
import Navbar from './layout/Navbar';
import practice from '../data/interviewPractice.json';
import { useDocumentMeta } from '../lib/useDocumentMeta';

type Src = { repo?: string; url?: string; licence?: string; use?: string };

const VIZ: [string, string, string][] = [
  ['alexlenail/NN-SVG', 'MIT', 'tensor blocks sized by their dimensions, kernel-to-output pyramids'],
  ['pmndrs/drei', 'MIT', 'line and curve helpers for arrows and flow paths'],
];

export default function CreditsPage() {
  useDocumentMeta('Credits — Neural Mastery', 'Open-source sources that Neural Mastery interview questions are adapted from.');
  const repos = new Map<string, { licence: string; count: number; url: string }>();
  for (const t of practice.topics) for (const q of t.questions as { source?: Src }[]) {
    const s = q.source;
    if (!s?.repo || s.use !== 'adapted') continue;
    const r = repos.get(s.repo) ?? { licence: s.licence ?? 'see repository', count: 0, url: `https://github.com/${s.repo}` };
    r.count++;
    repos.set(s.repo, r);
  }
  const rows = [...repos.entries()].sort((a, b) => b[1].count - a[1].count);
  return (
    <div style={{ minHeight: '100vh', background: 'var(--nm-bg)' }}>
      <Navbar />
      <main style={{ maxWidth: 820, margin: '0 auto', padding: '2.5rem 1.25rem' }}>
        <h1 style={{ marginTop: 0 }}>Credits</h1>
        <p>Some interview questions and model answers are adapted from these open-source collections. Thank you to their authors.</p>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15 }}>
          <thead>
            <tr><th style={{ textAlign: 'left', padding: '8px 6px' }}>Repository</th><th style={{ textAlign: 'left', padding: '8px 6px' }}>Licence</th><th style={{ textAlign: 'right', padding: '8px 6px' }}>Questions adapted</th></tr>
          </thead>
          <tbody>
            {rows.map(([repo, r]) => (
              <tr key={repo} style={{ borderTop: '1px solid var(--nm-border, #e2e8f0)' }}>
                <td style={{ padding: '8px 6px' }}><a href={r.url} target="_blank" rel="noreferrer">{repo}</a></td>
                <td style={{ padding: '8px 6px' }}>{r.licence}</td>
                <td style={{ padding: '8px 6px', textAlign: 'right' }}>{r.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <h2>Visualization techniques</h2>
        <p>Our 3D lessons use our own code, built with ideas from these open-source projects.</p>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15 }}>
          <thead>
            <tr><th style={{ textAlign: 'left', padding: '8px 6px' }}>Project</th><th style={{ textAlign: 'left', padding: '8px 6px' }}>Licence</th><th style={{ textAlign: 'left', padding: '8px 6px' }}>What we learned from it</th></tr>
          </thead>
          <tbody>
            {VIZ.map(([repo, lic, what]) => (
              <tr key={repo} style={{ borderTop: '1px solid var(--nm-border, #e2e8f0)' }}>
                <td style={{ padding: '8px 6px' }}><a href={`https://github.com/${repo}`} target="_blank" rel="noreferrer">{repo}</a></td>
                <td style={{ padding: '8px 6px' }}>{lic}</td>
                <td style={{ padding: '8px 6px' }}>{what}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </main>
    </div>
  );
}
