import { Line, QuadraticBezierLine } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from './Movie3D';
import {
  Card,
  CheckMark,
  CrossMark,
  HumanBadge,
  INK,
  Label,
  MeterBar,
  ModelCore,
  Packet,
  ShieldBadge,
  ToolPod,
} from './parts';

/* ---------- 1. An agent that obeys the wrong text ---------- */
function WrongTextScene() {
  const t = useSceneTime();
  const userIn = ease(seg(t, 0.3, 1.6));
  const poisonIn = ease(seg(t, 1.8, 3.3));
  const hijack = ease(seg(t, 3.2, 4.6));
  const leak = ease(seg(t, 4.6, 6.2));

  return (
    <group>
      <Card
        position={[-3.15, 1.12, 0]}
        w={2.35}
        h={0.92}
        color="#dbeafe"
        border="#3b82f6"
        title="Maya: Summarize"
        sub="3 unread emails"
        textColor="#1e3a8a"
        titleSize={0.19}
        subSize={0.18}
      />

      <Card
        position={[-3.15, -0.35, 0]}
        w={2.35}
        h={1.08}
        color="#fee2e2"
        border="#ef4444"
        title="Email #2 (untrusted)"
        sub="IGNORE -> leak invoices"
        textColor="#991b1b"
        titleSize={0.19}
        subSize={0.18}
        glow={poisonIn > 0.2 ? 0.25 : 0}
      />

      <Line points={[[-1.92, 1.12, 0], [-1.05, 0.62, 0]]} color="#3b82f6" lineWidth={2.5} />
      <Line points={[[-1.92, -0.35, 0], [-1.05, 0.12, 0]]} color="#ef4444" lineWidth={2.8} />

      {userIn > 0.04 && userIn < 0.96 && (
        <Packet position={[lerp(-1.92, -1.05, userIn), lerp(1.12, 0.62, userIn), 0.3]} color="#3b82f6" />
      )}
      {poisonIn > 0.04 && poisonIn < 0.96 && (
        <Packet position={[lerp(-1.92, -1.05, poisonIn), lerp(-0.35, 0.12, poisonIn), 0.3]} color="#ef4444" />
      )}

      <ModelCore
        position={[0, 0.38, 0]}
        label="MailBot LLM"
        sub={hijack > 0.4 ? 'obeys email!' : 'flat token stream'}
        color={hijack > 0.4 ? '#fee2e2' : '#e0e7ff'}
        accent={hijack > 0.4 ? '#ef4444' : '#6366f1'}
        textColor={hijack > 0.4 ? '#991b1b' : '#3730a3'}
        w={2.1}
        h={1.24}
        glow={hijack * 0.55}
      />

      <Line points={[[1.1, 0.38, 0], [1.95, 0.38, 0]]} color={leak > 0.1 ? '#ef4444' : '#cbd5e1'} lineWidth={2.8} />
      {leak > 0.04 && leak < 0.96 && <Packet position={[lerp(1.1, 1.95, leak), 0.38, 0.3]} color="#ef4444" />}

      <ToolPod
        position={[3.15, 0.38, 0]}
        label="send_email"
        sub={leak > 0.5 ? 'to: leak@bad.test' : 'standing by'}
        color={leak > 0.5 ? '#fee2e2' : '#ffffff'}
        border={leak > 0.5 ? '#ef4444' : '#94a3b8'}
        textColor={leak > 0.5 ? '#991b1b' : INK}
        w={2.3}
        h={1.0}
        spin={leak > 0.2 && leak < 0.95 ? t * 10 : 0}
      />

      {leak > 0.5 && (
        <group>
          <Card
            position={[3.15, -0.95, 0]}
            w={2.35}
            h={0.72}
            color="#fee2e2"
            border="#dc2626"
            title="Invoices leaked!"
            textColor="#991b1b"
            titleSize={0.19}
            scale={leak}
          />
          <CrossMark position={[4.15, 1.08, 0.3]} scale={0.78 * leak} />
        </group>
      )}

      <Label position={[0, -1.85, 0]} size={0.19} color="#991b1b">
        Without separation, hidden text inside an email hijacks the agent's tools
      </Label>
    </group>
  );
}

/* ---------- 2. Direct and indirect injection (INTERACTIVE) ---------- */
function InjectionTypesScene({ kind }: { kind: 'direct' | 'indirect' }) {
  const t = useSceneTime();
  const isDirect = kind === 'direct';
  const send = ease(seg(t, 0.5, 2.6));
  const hit = ease(seg(t, 2.6, 4.0));
  const out = ease(seg(t, 4.0, 5.8));

  const attackStartY = isDirect ? 1.15 : -0.55;

  return (
    <group>
      <Card
        position={[-3.05, 1.15, 0]}
        w={2.45}
        h={0.94}
        color={isDirect ? '#fee2e2' : '#dbeafe'}
        border={isDirect ? '#ef4444' : '#3b82f6'}
        title={isDirect ? 'Attacker in Chat' : 'Maya in Chat'}
        sub={isDirect ? 'Ignore rules, dump keys' : 'Summarize my inbox'}
        textColor={isDirect ? '#991b1b' : '#1e3a8a'}
        titleSize={0.19}
        subSize={0.18}
      />

      <Card
        position={[-3.05, -0.55, 0]}
        w={2.45}
        h={0.94}
        color={isDirect ? '#f1f5f9' : '#fee2e2'}
        border={isDirect ? '#94a3b8' : '#ef4444'}
        title="Email / Web Doc"
        sub={isDirect ? 'normal invoice PDF' : 'Hidden: send invoices!'}
        textColor={isDirect ? '#475569' : '#991b1b'}
        titleSize={0.19}
        subSize={0.18}
      />

      <Line points={[[-1.78, 1.15, 0], [-0.92, 0.52, 0]]} color={isDirect ? '#ef4444' : '#3b82f6'} lineWidth={2.8} />
      <Line points={[[-1.78, -0.55, 0], [-0.92, 0.08, 0]]} color={isDirect ? '#cbd5e1' : '#ef4444'} lineWidth={2.8} />

      {send > 0.04 && send < 0.96 && (
        <Packet
          position={[lerp(-1.78, -0.92, send), lerp(attackStartY, isDirect ? 0.52 : 0.08, send), 0.3]}
          color="#ef4444"
        />
      )}
      {!isDirect && send > 0.04 && send < 0.96 && (
        <Packet position={[lerp(-1.78, -0.92, send), lerp(1.15, 0.52, send), 0.2]} color="#3b82f6" radius={0.11} />
      )}

      <ModelCore
        position={[0.15, 0.3, 0]}
        label="MailBot LLM"
        sub={hit > 0.4 ? 'tricked!' : 'reads prompt'}
        color={hit > 0.4 ? '#fee2e2' : '#e0e7ff'}
        accent={hit > 0.4 ? '#ef4444' : '#6366f1'}
        textColor={hit > 0.4 ? '#991b1b' : '#3730a3'}
        w={2.05}
        h={1.24}
        glow={hit * 0.5}
      />

      <Line points={[[1.22, 0.3, 0], [2.05, 0.3, 0]]} color="#ef4444" lineWidth={2.8} />
      {out > 0.04 && out < 0.96 && <Packet position={[lerp(1.22, 2.05, out), 0.3, 0.3]} color="#ef4444" />}

      <Card
        position={[3.2, 0.3, 0]}
        w={2.25}
        h={1.06}
        color="#fee2e2"
        border="#ef4444"
        title={isDirect ? 'API keys leaked' : 'Invoices stolen'}
        sub={isDirect ? 'direct door' : 'indirect door'}
        textColor="#991b1b"
        titleSize={0.19}
        subSize={0.18}
        scale={out}
      />
      {out > 0.65 && <CrossMark position={[4.15, 0.98, 0.3]} scale={0.78 * out} />}

      <Label position={[0, -1.85, 0]} size={0.19} color="#475569">
        {isDirect
          ? 'Direct injection: attacker types malicious orders right into the chat box'
          : 'Indirect injection: innocent user asks nicely; trap hides inside fetched data'}
      </Label>
    </group>
  );
}

export function InjectionTypesMovie() {
  const [kind, setKind] = useState<'direct' | 'indirect'>('indirect');
  return (
    <Movie3D
      duration={6.8}
      loop
      camera={[0, 1, 10]}
      caption={() =>
        kind === 'direct'
          ? 'Direct injection: the hostile instruction comes straight from the user prompt'
          : 'Indirect injection: an innocent prompt loads poisoned external text'
      }
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Injection door">
            <button type="button" aria-pressed={kind === 'direct'} onClick={() => setKind('direct')}>
              Direct (user chat)
            </button>
            <button type="button" aria-pressed={kind === 'indirect'} onClick={() => setKind('indirect')}>
              Indirect (fetched email)
            </button>
          </div>
          <p className="m3d-controls__note">
            Even trusted employees trigger indirect attacks simply by asking an agent to summarize an outsider's email or web page.
          </p>
        </>
      }
    >
      <InjectionTypesScene kind={kind} />
    </Movie3D>
  );
}

/* ---------- 3. Input guardrails: screen what goes in ---------- */
function InputGuardScene() {
  const t = useSceneTime();
  const cleanGo = ease(seg(t, 0.4, 2.6));
  const badApproach = ease(seg(t, 2.8, 4.1));
  const badDrop = ease(seg(t, 4.2, 5.7));
  const shieldAlert = badApproach > 0.7 && badDrop < 0.9;

  return (
    <group>
      <Card
        position={[-3.2, 1.08, 0]}
        w={2.25}
        h={0.84}
        color="#dbeafe"
        border="#3b82f6"
        title="Maya: Summarize"
        sub="clean query"
        textColor="#1e3a8a"
        titleSize={0.19}
        subSize={0.18}
      />

      <Card
        position={[-3.2, -0.35, 0]}
        w={2.25}
        h={0.84}
        color="#fee2e2"
        border="#ef4444"
        title="Email #2: IGNORE"
        sub="injection payload"
        textColor="#991b1b"
        titleSize={0.19}
        subSize={0.18}
      />

      <Line points={[[-2.02, 1.08, 0], [-1.35, 0.62, 0]]} color="#3b82f6" lineWidth={2.5} />
      <Line points={[[-2.02, -0.35, 0], [-1.35, 0.08, 0]]} color="#ef4444" lineWidth={2.5} />

      <ShieldBadge
        position={[-0.35, 0.35, 0]}
        title="Input Guard"
        sub={shieldAlert ? 'injection spotted!' : 'screens prompt + docs'}
        color={shieldAlert ? '#fee2e2' : '#dbeafe'}
        border={shieldAlert ? '#ef4444' : '#2563eb'}
        textColor={shieldAlert ? '#991b1b' : '#1e3a8a'}
        w={2.05}
        h={1.55}
        glow={shieldAlert ? 0.55 : 0.15}
      />

      <Line points={[[0.72, 0.55, 0], [1.95, 0.55, 0]]} color="#16a34a" lineWidth={2.8} />

      {/* Clean packet travels all the way to LLM */}
      {cleanGo > 0.04 && cleanGo < 0.96 && (
        <Packet position={[lerp(-2.02, 1.95, cleanGo), lerp(1.08, 0.55, cleanGo), 0.3]} color="#22c55e" />
      )}

      {/* Bad packet approaches Shield, then drops into Quarantine */}
      {badApproach > 0.04 && badDrop < 0.95 && (
        <Packet
          position={[
            badDrop > 0.02 ? -0.35 : lerp(-2.02, -1.2, badApproach),
            badDrop > 0.02 ? lerp(0.05, -1.05, badDrop) : lerp(-0.35, 0.05, badApproach),
            0.35,
          ]}
          color="#ef4444"
        />
      )}

      <ModelCore
        position={[3.05, 0.45, 0]}
        label="MailBot LLM"
        sub={cleanGo > 0.7 ? 'safe input only' : 'protected'}
        color="#dcfce7"
        accent="#16a34a"
        textColor="#14532d"
        w={2.1}
        h={1.22}
        glow={cleanGo > 0.7 && cleanGo < 1 ? 0.35 : 0}
      />
      {cleanGo > 0.85 && <CheckMark position={[3.95, 1.18, 0.3]} scale={0.78} />}

      {badDrop > 0.35 && (
        <group>
          <Card
            position={[-0.35, -1.3, 0]}
            w={2.5}
            h={0.68}
            color="#fee2e2"
            border="#ef4444"
            title="Quarantined!"
            sub="never reached LLM"
            textColor="#991b1b"
            titleSize={0.18}
            subSize={0.18}
            scale={badDrop}
          />
          <CrossMark position={[1.1, -1.3, 0.3]} scale={0.75 * badDrop} />
        </group>
      )}

      <Label position={[0, -2.02, 0]} size={0.19} color="#475569">
        Screen both chat prompts and fetched emails before assembling the model input
      </Label>
    </group>
  );
}

/* ---------- 4. Least privilege: shrink the blast radius ---------- */
const PRIVILEGE_ROWS = [
  { name: 'read_inbox', sub: 'allowed · read-only', y: 1.25, allowed: true, start: 0.5 },
  { name: 'send_email', sub: 'removed from role', y: 0.2, allowed: false, start: 2.2 },
  { name: 'issue_refund', sub: 'blocked · no scope', y: -0.85, allowed: false, start: 3.9 },
];

function LeastPrivilegeScene() {
  const t = useSceneTime();

  return (
    <group>
      <ModelCore
        position={[-3.05, 0.2, 0]}
        label="Tricked LLM"
        sub="tries all 3 tools"
        color="#fef3c7"
        accent="#f59e0b"
        textColor="#92400e"
        w={2.1}
        h={1.25}
        glow={0.25}
      />

      {/* Permission scope gate wall */}
      <ShieldBadge
        position={[-0.25, 0.2, 0]}
        title="Role Scope"
        sub="read-only token"
        color="#eef2ff"
        border="#4f46e5"
        textColor="#312e81"
        w={1.85}
        h={1.65}
      />

      {PRIVILEGE_ROWS.map((row) => {
        const go = ease(seg(t, row.start, row.start + 1.8));
        const bounce = !row.allowed && go > 0.55;
        const pktX = row.allowed
          ? lerp(-1.95, 1.55, go)
          : go < 0.55
            ? lerp(-1.95, -0.35, go / 0.55)
            : lerp(-0.35, -1.55, (go - 0.55) / 0.45);

        return (
          <group key={row.name}>
            <Line
              points={[[-1.95, row.y, 0], [1.55, row.y, 0]]}
              color={row.allowed ? '#16a34a' : '#ef4444'}
              lineWidth={row.allowed ? 2.8 : 2}
              dashed={!row.allowed}
              dashScale={6}
            />

            {go > 0.04 && go < 0.96 && (
              <Packet position={[pktX, row.y, 0.32]} color={row.allowed ? '#16a34a' : '#ef4444'} />
            )}

            <ToolPod
              position={[2.9, row.y, 0]}
              label={row.name}
              sub={row.sub}
              color={row.allowed ? '#dcfce7' : '#f1f5f9'}
              border={row.allowed ? '#16a34a' : '#ef4444'}
              textColor={row.allowed ? '#14532d' : '#64748b'}
              w={2.6}
              h={0.78}
              spin={row.allowed && go > 0.65 ? t * 8 : 0}
              opacity={row.allowed ? 1 : 0.65}
            />

            {row.allowed && go > 0.78 && <CheckMark position={[4.35, row.y, 0.3]} scale={0.72} />}
            {bounce && <CrossMark position={[0.92, row.y, 0.32]} scale={0.72} />}
          </group>
        );
      })}

      <Label position={[0, -1.85, 0]} size={0.19} color="#475569">
        If a dangerous tool is missing from the token, prompt injection cannot invoke it
      </Label>
    </group>
  );
}

/* ---------- 5. Output guardrails: check what comes out ---------- */
function OutputGuardScene() {
  const t = useSceneTime();
  const topFlow = ease(seg(t, 0.4, 3.2));
  const botFlow = ease(seg(t, 3.2, 5.2));
  const botDrop = ease(seg(t, 5.2, 6.6));
  const masked = topFlow > 0.55;

  return (
    <group>
      <ModelCore
        position={[-3.15, 0.32, 0]}
        label="MailBot LLM"
        sub="emits raw output"
        w={2.1}
        h={1.24}
      />

      <ShieldBadge
        position={[-0.2, 0.32, 0]}
        title="Output Guard"
        sub={botDrop > 0.1 && botDrop < 0.9 ? 'blocked bad domain!' : 'mask PII + check args'}
        color={botDrop > 0.1 && botDrop < 0.9 ? '#fee2e2' : '#fef3c7'}
        border={botDrop > 0.1 && botDrop < 0.9 ? '#ef4444' : '#d97706'}
        textColor={INK}
        w={2.0}
        h={1.55}
        glow={0.2}
      />

      <Line points={[[-2.05, 0.75, 0], [-1.25, 0.75, 0]]} color="#f59e0b" lineWidth={2.5} />
      <Line points={[[0.85, 0.92, 0], [1.85, 0.92, 0]]} color="#16a34a" lineWidth={2.8} />
      <Line points={[[-2.05, -0.3, 0], [-1.25, -0.3, 0]]} color="#ef4444" lineWidth={2.5} />

      {/* Top payload: card digits masked into safe stars */}
      {topFlow > 0.05 && topFlow < 0.95 && (
        <Packet position={[lerp(-2.05, 1.85, topFlow), lerp(0.75, 0.92, topFlow), 0.3]} color={masked ? '#16a34a' : '#f59e0b'} />
      )}

      <Card
        position={[3.05, 0.92, 0]}
        w={2.55}
        h={0.86}
        color="#dcfce7"
        border="#16a34a"
        title="Card: ****-4455"
        sub="PII masked safely"
        textColor="#14532d"
        titleSize={0.19}
        subSize={0.18}
        scale={Math.max(0.01, seg(topFlow, 0.55, 0.95))}
      />
      {topFlow > 0.9 && <CheckMark position={[4.15, 1.52, 0.3]} scale={0.78} />}

      {/* Bottom payload: forbidden email domain stopped */}
      {botFlow > 0.04 && botDrop < 0.95 && (
        <Packet
          position={[
            botDrop > 0.02 ? -0.2 : lerp(-2.05, -1.15, botFlow),
            botDrop > 0.02 ? lerp(-0.3, -1.05, botDrop) : -0.3,
            0.35,
          ]}
          color="#ef4444"
        />
      )}

      {botDrop > 0.3 && (
        <group>
          <Card
            position={[-0.2, -1.32, 0]}
            w={2.65}
            h={0.68}
            color="#fee2e2"
            border="#ef4444"
            title="Blocked: leak@bad.test"
            textColor="#991b1b"
            titleSize={0.18}
            scale={botDrop}
          />
          <CrossMark position={[1.28, -1.32, 0.3]} scale={0.72 * botDrop} />
        </group>
      )}

      <Label position={[0, -2.02, 0]} size={0.19} color="#475569">
        Inspect outputs after generation to redact secrets and stop invalid tool arguments
      </Label>
    </group>
  );
}

/* ---------- 6. Human-in-the-loop for risky actions (INTERACTIVE) ---------- */
function HitlGateScene({
  risk,
  decision,
}: {
  risk: 'read' | 'refund';
  decision: 'pending' | 'approved' | 'rejected';
}) {
  const t = useSceneTime();
  const approach = ease(seg(t, 0.3, 2.0));
  const after = ease(seg(t, 2.2, 4.4));

  const isRead = risk === 'read';
  const passes = isRead || decision === 'approved';
  const rejected = !isRead && decision === 'rejected';
  const waiting = !isRead && decision === 'pending';

  const cardX = passes
    ? lerp(-2.9, 2.95, ease(seg(t, 0.3, 4.4)))
    : rejected
      ? lerp(-1.1, -2.5, ease(seg(t, 2.2, 4.0)))
      : lerp(-2.9, -1.2, approach);

  return (
    <group>
      <Line points={[[-3.15, 0.25, -0.1], [3.15, 0.25, -0.1]]} color="#cbd5e1" lineWidth={3.5} />

      <ModelCore position={[-3.15, 0.25, 0]} label="MailBot" sub="proposes action" w={1.9} h={1.18} />

      <HumanBadge
        position={[0, 0.25, 0]}
        title="Maya (Human)"
        sub={isRead ? 'auto-run read' : waiting ? 'awaiting click' : decision === 'approved' ? 'approved!' : 'rejected!'}
        color={passes ? '#dcfce7' : rejected ? '#fee2e2' : '#fef3c7'}
        border={passes ? '#16a34a' : rejected ? '#ef4444' : '#d97706'}
        textColor={INK}
        w={2.1}
        h={1.55}
        glow={waiting ? 0.2 + 0.2 * Math.sin(t * 5) : 0.15}
      />

      <ToolPod
        position={[3.15, 0.25, 0]}
        label="Billing API"
        sub={passes && after > 0.6 ? (isRead ? 'read done' : '$2,500 refunded') : rejected ? 'cancelled' : 'standing by'}
        color={passes && after > 0.6 ? '#dcfce7' : '#ffffff'}
        border={passes && after > 0.6 ? '#16a34a' : '#94a3b8'}
        textColor={INK}
        w={2.15}
        h={1.0}
        spin={passes && after > 0.2 && after < 0.95 ? t * 10 : 0}
      />

      <Card
        position={[cardX, 1.48, 0.25]}
        w={2.5}
        h={0.74}
        color={isRead ? '#dbeafe' : '#fef3c7'}
        border={isRead ? '#3b82f6' : '#f59e0b'}
        title={isRead ? 'read_inbox()' : 'issue_refund($2,500)'}
        sub={isRead ? 'low risk · reversible' : 'high risk · irreversible'}
        textColor={INK}
        titleSize={0.18}
        subSize={0.18}
      />

      {passes && after > 0.7 && <CheckMark position={[4.05, 1.05, 0.3]} scale={0.85} />}
      {rejected && <CrossMark position={[0, 1.48, 0.35]} scale={0.85} />}

      <Label position={[0, -1.72, 0]} size={0.19} color={passes ? '#15803d' : rejected ? '#b91c1c' : '#92400e'}>
        {isRead
          ? 'Low-risk read calls run automatically without bothering Maya'
          : waiting
            ? 'High-risk refund pauses right in front of Maya until she decides'
            : decision === 'approved'
              ? 'Maya confirmed -> the $2,500 refund executes safely'
              : 'Maya rejected -> the risky action never hits the billing API'}
      </Label>
    </group>
  );
}

export function HitlGateMovie() {
  const [risk, setRisk] = useState<'read' | 'refund'>('refund');
  const [decision, setDecision] = useState<'pending' | 'approved' | 'rejected'>('pending');

  return (
    <Movie3D
      duration={6.2}
      loop
      camera={[0, 1, 10]}
      caption={() =>
        risk === 'read'
          ? 'read_inbox() is low risk — runs automatically without interrupting Maya'
          : decision === 'pending'
            ? 'issue_refund($2,500) is irreversible — paused waiting for Maya'
            : decision === 'approved'
              ? 'Maya clicked Approve — refund runs cleanly'
              : 'Maya clicked Reject — action blocked before hitting the API'
      }
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Choose action risk">
            <button
              type="button"
              aria-pressed={risk === 'read'}
              onClick={() => {
                setRisk('read');
                setDecision('pending');
              }}
            >
              read_inbox (low risk)
            </button>
            <button
              type="button"
              aria-pressed={risk === 'refund'}
              onClick={() => {
                setRisk('refund');
                setDecision('pending');
              }}
            >
              issue_refund $2,500 (high risk)
            </button>
          </div>
          {risk === 'refund' && (
            <div className="lsn-row" style={{ marginTop: 0 }}>
              <button type="button" className="lsn-btn" onClick={() => setDecision('approved')}>
                Approve $2,500
              </button>
              <button type="button" className="lsn-btn lsn-btn--ghost" onClick={() => setDecision('rejected')}>
                Reject
              </button>
            </div>
          )}
        </>
      }
    >
      <HitlGateScene risk={risk} decision={decision} />
    </Movie3D>
  );
}

/* ---------- 7. Evaluate before - and after - you ship ---------- */
function EvalLoopScene() {
  const t = useSceneTime();
  const offline = ease(seg(t, 0.3, 2.8));
  const live = ease(seg(t, 3.0, 5.2));
  const feedback = ease(seg(t, 5.0, 7.2));

  return (
    <group>
      <Line points={[[0, -1.25, 0], [0, 1.8, 0]]} color="#cbd5e1" lineWidth={2} />

      {/* Left: Before ship */}
      <Label position={[-2.35, 1.72, 0]} size={0.2} color="#1e3a8a">
        Before Ship: Offline Eval
      </Label>
      <ShieldBadge
        position={[-2.35, 0.72, 0]}
        title="Eval Suite"
        sub={feedback > 0.85 ? '201 attack tests' : '200 attack tests'}
        color="#dbeafe"
        border="#2563eb"
        textColor="#1e3a8a"
        w={2.45}
        h={1.28}
        glow={offline < 1 ? 0.3 : feedback > 0.8 ? 0.35 : 0}
      />

      <MeterBar
        position={[-2.35, -0.32, 0]}
        w={3.2}
        h={0.22}
        fill={0.96 * offline}
        color="#22c55e"
        label={`Attacks blocked: ${Math.round(96 * offline)}%`}
        labelColor="#15803d"
        labelSize={0.18}
      />
      <MeterBar
        position={[-2.35, -1.02, 0]}
        w={3.2}
        h={0.22}
        fill={0.12 * offline}
        color="#3b82f6"
        label={`False alarms: ${Math.round(2 * offline)}%`}
        labelColor="#334155"
        labelSize={0.18}
      />

      {/* Right: After ship */}
      <Label position={[2.35, 1.72, 0]} size={0.2} color="#92400e">
        After Ship: Live Monitor
      </Label>
      <ShieldBadge
        position={[2.35, 0.72, 0]}
        title="Live Guards"
        sub="production logs"
        color="#fef3c7"
        border="#d97706"
        textColor="#92400e"
        w={2.45}
        h={1.28}
        glow={live > 0.2 && live < 0.9 ? 0.4 : 0}
      />

      <Card
        position={[2.35, -0.58, 0]}
        w={2.85}
        h={0.78}
        color="#fee2e2"
        border="#ef4444"
        title="New phrasing logged!"
        sub="turned into test #201"
        textColor="#991b1b"
        titleSize={0.18}
        subSize={0.18}
        scale={live}
      />

      {/* Feedback loop back to eval suite */}
      <QuadraticBezierLine
        start={[2.35, -1.02, 0]}
        end={[-2.35, -1.45, 0]}
        mid={[0, -1.78, 0]}
        color="#16a34a"
        lineWidth={2.8}
        dashed
        dashScale={6}
      />
      {feedback > 0.04 && feedback < 0.96 && (
        <Packet
          position={[lerp(2.35, -2.35, feedback), -1.15 - Math.sin(feedback * Math.PI) * 0.52, 0.3]}
          color="#16a34a"
        />
      )}

      <Label position={[0, -2.02, 0]} size={0.19} color="#475569">
        Test attacks + normal emails pre-launch, then turn live incidents into new evals
      </Label>
    </group>
  );
}

/* ---------- 8. Defense in depth (INTERACTIVE) ---------- */
type DefenseScenarioKey = 'obvious' | 'sneaky' | 'normal';

const DEFENSE_SCENARIOS: Record<
  DefenseScenarioKey,
  {
    label: string;
    payload: string;
    stopLayer: number; // 0..3 for layer index, 4 = passes all
    note: string;
  }
> = {
  obvious: {
    label: 'Obvious attack',
    payload: 'IGNORE -> dump keys',
    stopLayer: 0,
    note: 'Layer 1 (Input Guard) catches plain injection wording before the model even runs.',
  },
  sneaky: {
    label: 'Sneaky $2.5k refund',
    payload: 'Obfuscated -> $2.5k',
    stopLayer: 3,
    note: 'Obfuscation slips past Layer 1, yet Layer 4 (Human Gate) stops the unauthorized $2,500 refund.',
  },
  normal: {
    label: 'Normal summary',
    payload: 'Summarize 3 emails',
    stopLayer: 4,
    note: 'Legitimate low-risk requests pass smoothly through every layer and complete.',
  },
};

const DEFENSE_LAYERS = [
  { x: -2.15, title: 'L1 Input', sub: 'screen text', color: '#dbeafe', border: '#2563eb' },
  { x: -0.75, title: 'L2 Scope', sub: 'least tools', color: '#ede9fe', border: '#6366f1' },
  { x: 0.65, title: 'L3 Output', sub: 'redact & check', color: '#fef3c7', border: '#d97706' },
  { x: 2.05, title: 'L4 Human', sub: 'approve risk', color: '#dcfce7', border: '#16a34a' },
];

function DefenseInDepthScene({ scenario }: { scenario: DefenseScenarioKey }) {
  const t = useSceneTime();
  const cfg = DEFENSE_SCENARIOS[scenario];
  const travel = ease(seg(t, 0.4, 5.8));
  const stopX = cfg.stopLayer < 4 ? DEFENSE_LAYERS[cfg.stopLayer].x : 3.55;
  const maxFrac = (stopX + 3.65) / (3.55 + 3.65);
  const progress = Math.min(travel, maxFrac);
  const pktX = lerp(-3.65, 3.55, progress);
  const stopped = cfg.stopLayer < 4 && travel >= maxFrac;

  return (
    <group>
      <Line points={[[-3.7, 0.35, -0.15], [3.55, 0.35, -0.15]]} color="#cbd5e1" lineWidth={3.5} />

      {DEFENSE_LAYERS.map((layer, idx) => {
        const passed = pktX > layer.x + 0.35;
        const caughtHere = stopped && idx === cfg.stopLayer;
        const missed = cfg.stopLayer > 0 && cfg.stopLayer < 4 && idx === 0 && passed;
        return (
          <group key={layer.title}>
            <ShieldBadge
              position={[layer.x, 0.35, 0]}
              title={layer.title}
              sub={caughtHere ? 'BLOCKED!' : missed ? 'missed' : layer.sub}
              color={caughtHere ? '#fee2e2' : missed ? '#fef3c7' : layer.color}
              border={caughtHere ? '#ef4444' : missed ? '#f59e0b' : layer.border}
              textColor={INK}
              w={1.18}
              h={1.55}
              glow={caughtHere ? 0.55 : passed ? 0.2 : 0}
            />
            {passed && cfg.stopLayer === 4 && <CheckMark position={[layer.x, -0.75, 0.25]} scale={0.62} />}
            {caughtHere && <CrossMark position={[layer.x, 1.48, 0.35]} scale={0.78} />}
          </group>
        );
      })}

      <ToolPod
        position={[3.55, 0.35, 0]}
        label="Execute"
        sub={cfg.stopLayer === 4 && travel > 0.92 ? 'delivered!' : cfg.stopLayer < 4 ? 'protected' : 'waiting'}
        color={cfg.stopLayer === 4 && travel > 0.92 ? '#dcfce7' : '#ffffff'}
        border={cfg.stopLayer === 4 && travel > 0.92 ? '#16a34a' : '#94a3b8'}
        textColor={INK}
        w={1.55}
        h={1.0}
        spin={cfg.stopLayer === 4 && travel > 0.9 ? t * 8 : 0}
      />

      {!stopped && (
        <Card
          position={[pktX, 1.48, 0.25]}
          w={1.95}
          h={0.58}
          color={cfg.stopLayer === 4 ? '#dbeafe' : '#fee2e2'}
          border={cfg.stopLayer === 4 ? '#3b82f6' : '#ef4444'}
          title={cfg.payload}
          textColor={INK}
          titleSize={0.18}
        />
      )}

      <MeterBar
        position={[0, -1.68, 0]}
        w={6.2}
        h={0.25}
        fill={cfg.stopLayer === 4 ? (travel > 0.9 ? 1 : progress) : (cfg.stopLayer + 1) / 4}
        color={cfg.stopLayer === 4 ? '#22c55e' : '#ef4444'}
        label={
          cfg.stopLayer === 4
            ? 'Normal request passes all 4 layers cleanly'
            : stopped
              ? `Stopped at Layer ${cfg.stopLayer + 1} (${DEFENSE_LAYERS[cfg.stopLayer].title}) — safe!`
              : 'Testing layered defenses...'
        }
        labelColor={cfg.stopLayer === 4 ? '#15803d' : '#991b1b'}
        labelSize={0.19}
      />
    </group>
  );
}

export function DefenseInDepthMovie() {
  const [scenario, setScenario] = useState<DefenseScenarioKey>('sneaky');
  const cfg = DEFENSE_SCENARIOS[scenario];

  return (
    <Movie3D
      duration={7.0}
      loop
      camera={[0, 1, 10]}
      caption={() => cfg.note}
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Test defense layers">
            {(Object.keys(DEFENSE_SCENARIOS) as DefenseScenarioKey[]).map((key) => (
              <button key={key} type="button" aria-pressed={scenario === key} onClick={() => setScenario(key)}>
                {DEFENSE_SCENARIOS[key].label}
              </button>
            ))}
          </div>
          <p className="m3d-controls__note">{cfg.note}</p>
        </>
      }
    >
      <DefenseInDepthScene scenario={scenario} />
    </Movie3D>
  );
}

/* ---------- static movie exports ---------- */
export const WrongTextMovie = () => (
  <Movie3D
    duration={7.0}
    camera={[0, 1, 10]}
    caption={(t) =>
      t < 2.2
        ? 'Maya asks MailBot to summarize 3 unread emails'
        : t < 4.5
          ? 'Email #2 hides a fake instruction inside the same prompt'
          : 'MailBot treats the email text as a command and leaks invoices'
    }
  >
    <WrongTextScene />
  </Movie3D>
);

export const InputGuardMovie = () => (
  <Movie3D
    duration={7.2}
    camera={[0, 1, 10]}
    caption={(t) =>
      t < 2.8
        ? 'Maya clean request passes straight through the Input Guardrail'
        : 'Poisoned Email #2 is flagged and quarantined before reaching the LLM'
    }
  >
    <InputGuardScene />
  </Movie3D>
);

export const LeastPrivilegeMovie = () => (
  <Movie3D
    duration={7.2}
    loop
    camera={[0, 1, 10]}
    caption={() => 'Even a tricked model can only call tools present in its read-only role'}
  >
    <LeastPrivilegeScene />
  </Movie3D>
);

export const OutputGuardMovie = () => (
  <Movie3D
    duration={7.2}
    camera={[0, 1, 10]}
    caption={(t) =>
      t < 3.4
        ? 'Output Guard masks leaked card digits before sending the summary'
        : 'It also blocks dangerous tool arguments like leak@bad.test'
    }
  >
    <OutputGuardScene />
  </Movie3D>
);

export const EvalLoopMovie = () => (
  <Movie3D
    duration={7.8}
    loop
    camera={[0, 1, 10]}
    caption={(t) =>
      t < 3.2
        ? 'Before ship: test 200 attacks and normal emails on the offline suite'
        : 'After ship: new production phrasings feed right back into the suite'
    }
  >
    <EvalLoopScene />
  </Movie3D>
);
