import { useState, useEffect, useRef } from 'react';

const HEALTHCARE_KW = [
  'nurse',
  'health',
  'care',
  'medical',
  'dental',
  'hospital',
  'aged',
  'nursing',
  'doctor',
  'clinical',
  'therapy',
  'wellbeing',
  'disability',
  'support care',
  'home doctor',
];
const CONSTRUCTION_KW = [
  'construction',
  'engineering',
  'mining',
  'building',
  'civil',
  'infrastructure',
  'minerals',
  'fabrication',
  'cement',
  'iron',
  'pybar',
  'weir',
  'freyssinet',
  'tetra',
  'ausgroup',
];

function getIndustryTag(name: string, priorityKw: string[]) {
  const n = name.toLowerCase();
  if (HEALTHCARE_KW.some((k) => n.includes(k)))
    return { label: 'Healthcare & aged care', color: '#0F6E56', bg: '#E1F5EE' };
  if (CONSTRUCTION_KW.some((k) => n.includes(k)))
    return {
      label: 'Construction & engineering',
      color: '#185FA5',
      bg: '#E6F1FB',
    };
  if ((priorityKw || []).some((k) => n.includes(k.toLowerCase())))
    return { label: 'Priority', color: '#854F0B', bg: '#FAEEDA' };
  return null;
}

function isPriority(name: string, kw: string[]) {
  return getIndustryTag(name, kw) !== null;
}
function getTodayKey() {
  return new Date().toISOString().split('T')[0];
}
function getStorage(ns: string) {
  try {
    return JSON.parse(localStorage.getItem(`zbd_${ns}`) || '{}');
  } catch {
    return {};
  }
}

const LOADING_MSGS = [
  'Scanning news and market signals...',
  'Analysing recruitment presence...',
  'Writing outreach email...',
  'Building follow-up sequences...',
];

const HOOK_TYPES = [
  {
    id: 'indeed',
    label: 'Indeed ad performance',
    icon: '📊',
    color: '#185FA5',
    bg: '#E6F1FB',
    desc: 'Poor apply rates, outdated listings, low visibility',
  },
  {
    id: 'glassdoor',
    label: 'Glassdoor profile',
    icon: '⭐',
    color: '#854F0B',
    bg: '#FAEEDA',
    desc: 'Reviews, gaps, competitors targeting their talent',
  },
  {
    id: 'market',
    label: 'Industry insight',
    icon: '📈',
    color: '#0F6E56',
    bg: '#E1F5EE',
    desc: 'Sector trends, hiring pressures, market shifts',
  },
];

async function fetchAccountIntel(
  companyName: string,
  hookType: string,
  config: any
) {
  const { userName, userTitle, userCompany, outreachAngle } = config;
  const signOff =
    userName && userTitle
      ? `${userName}\n${userTitle}${userCompany ? ', ' + userCompany : ''}`
      : userTitle
      ? `${userTitle}${userCompany ? ', ' + userCompany : ''}`
      : userCompany || 'The team';
  const introInstruction = userName
    ? `Open with ${userName} introducing themselves as the person who looks after this company's account at ${
        userCompany || 'the platform'
      } (not their job title).`
    : `Open with a brief introduction as the person who looks after this company's account at ${
        userCompany || 'the platform'
      } (no name or job title in opening).`;
  const angleNote =
    outreachAngle ||
    'Consultative, focused on helping them improve their recruitment advertising and employer brand.';

  const hookInstructions: Record<string, string> = {
    indeed: `Hook type: Indeed ad performance.
Write the hook referencing a specific, believable observation about their Indeed presence — e.g. job ads that may have low apply rates, missing sponsored visibility, incomplete job descriptions, outdated postings, or no employer branding on their profile. Be specific and consultative, not critical.
Include a screenshot reminder at the end of the email body as a bracketed note: [Attach screenshot: their Indeed job listings or apply rate data]`,
    glassdoor: `Hook type: Glassdoor profile and employer brand.
Write the hook referencing a specific, believable observation about their Glassdoor presence — e.g. unanswered reviews, a low or declining rating, a thin employer profile, or competitors in their space with a stronger Glassdoor presence actively targeting the same talent pool. Be consultative and helpful in tone.
Include a screenshot reminder at the end of the email body as a bracketed note: [Attach screenshot: their Glassdoor profile or competitor comparison]`,
    market: `Hook type: Industry and market insight.
Reference a specific, recent, and relevant news item, labour market trend, or industry development in Australia that would be meaningful to this company's hiring. Tie it naturally to why their recruitment advertising presence matters right now.`,
  };

  const prompt = `You are helping a sales professional prepare a short, consultative outreach email for a zero-billing account.

Company: "${companyName}"
Outreach angle: ${angleNote}
${hookInstructions[hookType]}

Return ONLY valid JSON, no markdown, no backticks:
{
  "hookSummary": "One sentence summarising the specific hook or observation for this company.",
  "hookTag": "One of: Low apply rate | Missing employer branding | Unanswered reviews | Competitor targeting | Low Glassdoor rating | Industry headwind | Hiring surge | Market trend | Regulatory change | Sector growth",
  "hookRelevance": "One sentence on why this is relevant to their recruitment or employer brand right now.",
  "contact": {
    "name": "Likely contact name or null",
    "title": "Most relevant title e.g. Head of Talent Acquisition, People and Culture Manager, HR Director",
    "emailGuess": "Best guess email e.g. firstname.lastname@company.com.au or null",
    "emailAvailable": true,
    "linkedinSearch": "Suggested LinkedIn search string"
  },
  "email": {
    "subject": "Short subject line, max 8 words, no hype",
    "body": "Short punchy email in Australian English. No m-dashes. 3 short paragraphs max. ${introInstruction} Weave in the hook naturally. Ask for a brief catch-up to walk through their current recruitment presence and where there might be room to improve. Sign off: ${signOff}"
  },
  "followUpSequence": [
    { "dayOffset": 3, "channel": "Email", "subject": "short subject", "message": "2-3 sentence follow-up. Australian English. No m-dashes. Sign off: ${signOff}" },
    { "dayOffset": 7, "channel": "Email", "subject": "short subject", "message": "2-3 sentence follow-up with new angle. Australian English. No m-dashes. Sign off: ${signOff}" },
    { "dayOffset": 14, "channel": "Email", "subject": "short subject", "message": "Final follow-up, easy opt-out. Australian English. No m-dashes. Sign off: ${signOff}" },
    { "dayOffset": 5, "channel": "LinkedIn", "message": "2-3 sentence LinkedIn message referencing original outreach. No m-dashes. Australian English." },
    { "dayOffset": 10, "channel": "LinkedIn", "message": "Short LinkedIn follow-up with new insight. No m-dashes. Australian English." }
  ]
}`;

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1000,
      tools: [{ type: 'web_search_20250305', name: 'web_search' }],
      messages: [{ role: 'user', content: prompt }],
    }),
  });
  const data = await res.json();
  const text = data.content
    .filter((b: any) => b.type === 'text')
    .map((b: any) => b.text)
    .join('');
  const clean = text.replace(/```json|```/g, '').trim();
  const m = clean.match(/\{[\s\S]*\}/);
  if (!m) throw new Error('No JSON');
  return { ...JSON.parse(m[0]), hookType };
}

function selectDailyFive(
  accounts: string[],
  storage: any,
  priorityKw: string[]
) {
  const todayKey = getTodayKey();
  if (storage[todayKey]?.accounts) return storage[todayKey].accounts;
  const statuses = storage.statuses || {};
  const contacted = new Set(
    Object.values(storage)
      .flatMap((d: any) => d?.accounts || [])
      .map((a: any) => a?.name)
      .filter(Boolean)
  );
  const available = accounts.filter(
    (a) => statuses[a] !== 'not_relevant' && statuses[a] !== 'meeting_booked'
  );
  const never = available.filter((a) => !contacted.has(a));
  const already = available.filter((a) => contacted.has(a));
  const pool = [
    ...never.filter((a) => isPriority(a, priorityKw)),
    ...never.filter((a) => !isPriority(a, priorityKw)),
    ...already.filter((a) => isPriority(a, priorityKw)),
    ...already.filter((a) => !isPriority(a, priorityKw)),
  ];
  return pool
    .slice(0, 5)
    .map((name) => ({ name, intel: null, status: null, hookType: null }));
}

function getFollowUps(storage: any) {
  const statuses = storage.statuses || {};
  const activity = storage.activity || {};
  const today = new Date();
  return Object.entries(statuses)
    .filter(([, s]) => s === 'emailed' || s === 'linkedined')
    .map(([name, status]) => {
      const lc = activity[name]?.lastContact;
      if (!lc) return null;
      const days = Math.floor(
        (today.getTime() - new Date(lc).getTime()) / 86400000
      );
      if (days < 3) return null;
      return {
        name,
        status,
        daysSince: days,
        intel: activity[name]?.intel || null,
        followUpStatus: activity[name]?.followUpStatus || null,
      };
    })
    .filter(Boolean)
    .sort((a: any, b: any) => b.daysSince - a.daysSince);
}

const TAG_STYLES: Record<string, { bg: string; color: string; label: string }> =
  {
    emailed: { bg: '#E1F5EE', color: '#0F6E56', label: 'Emailed' },
    linkedined: { bg: '#E6F1FB', color: '#185FA5', label: "LinkedIn'd" },
    meeting_booked: {
      bg: '#EAF3DE',
      color: '#3B6D11',
      label: 'Meeting booked',
    },
    not_relevant: { bg: '#F1EFE8', color: '#5F5E5A', label: 'Not relevant' },
    replied: { bg: '#EAF3DE', color: '#3B6D11', label: 'Replied' },
    ghosted: { bg: '#FCEBEB', color: '#A32D2D', label: 'Ghosted' },
  };

function StatusBadge({ status }: { status: string }) {
  const s = TAG_STYLES[status];
  if (!s) return null;
  return (
    <span
      style={{
        background: s.bg,
        color: s.color,
        fontSize: 11,
        padding: '2px 8px',
        borderRadius: 20,
        fontWeight: 500,
      }}
    >
      {s.label}
    </span>
  );
}

function CopyBtn({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard.writeText(text).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        });
      }}
      style={{
        fontSize: 11,
        padding: '3px 8px',
        cursor: 'pointer',
        flexShrink: 0,
      }}
    >
      {copied ? 'Copied!' : 'Copy'}
    </button>
  );
}

function HookPicker({
  onSelect,
  loading,
}: {
  onSelect: (id: string) => void;
  loading: boolean;
}) {
  return (
    <div style={{ padding: '12px 16px', borderTop: '0.5px solid #e0e0e0' }}>
      <div
        style={{
          fontSize: 12,
          color: '#888',
          marginBottom: 10,
          fontWeight: 500,
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
        }}
      >
        Choose your hook angle
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 8,
        }}
      >
        {HOOK_TYPES.map((h) => (
          <button
            key={h.id}
            onClick={() => !loading && onSelect(h.id)}
            disabled={loading}
            style={{
              background: h.bg,
              border: `0.5px solid ${h.color}40`,
              borderRadius: 8,
              padding: '10px 8px',
              cursor: loading ? 'default' : 'pointer',
              opacity: loading ? 0.6 : 1,
              textAlign: 'left',
            }}
          >
            <div
              style={{
                fontSize: 13,
                fontWeight: 500,
                color: h.color,
                marginBottom: 3,
              }}
            >
              {h.label}
            </div>
            <div
              style={{
                fontSize: 11,
                color: h.color,
                opacity: 0.85,
                lineHeight: 1.4,
              }}
            >
              {h.desc}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

function SequenceItem({ step }: { step: any }) {
  const isLI = step.channel === 'LinkedIn';
  return (
    <div
      style={{
        display: 'flex',
        gap: 10,
        marginBottom: 8,
        alignItems: 'flex-start',
      }}
    >
      <div style={{ minWidth: 72, fontSize: 12, color: '#aaa', paddingTop: 2 }}>
        Day {step.dayOffset}
        <span
          style={{
            display: 'block',
            background: isLI ? '#E6F1FB' : '#E1F5EE',
            color: isLI ? '#185FA5' : '#0F6E56',
            borderRadius: 10,
            padding: '1px 6px',
            marginTop: 2,
            fontSize: 11,
            fontWeight: 500,
          }}
        >
          {step.channel}
        </span>
      </div>
      <div
        style={{
          flex: 1,
          fontSize: 13,
          background: '#f7f7f7',
          borderRadius: 8,
          padding: '8px 10px',
          color: '#555',
          whiteSpace: 'pre-wrap',
        }}
      >
        {!isLI && step.subject && (
          <div style={{ fontWeight: 500, marginBottom: 4, color: '#222' }}>
            Subject: {step.subject}
          </div>
        )}
        {step.message}
      </div>
      <CopyBtn
        text={
          isLI ? step.message : `Subject: ${step.subject}\n\n${step.message}`
        }
      />
    </div>
  );
}

function HookTypeBadge({ hookType }: { hookType: string }) {
  const h = HOOK_TYPES.find((t) => t.id === hookType);
  if (!h) return null;
  return (
    <span
      style={{
        background: h.bg,
        color: h.color,
        fontSize: 11,
        padding: '2px 8px',
        borderRadius: 20,
        fontWeight: 500,
      }}
    >
      {h.label}
    </span>
  );
}

function ScreenshotReminder({ hookType }: { hookType: string }) {
  if (hookType === 'market') return null;
  const msgs: Record<string, { text: string; color: string; bg: string }> = {
    indeed: {
      text: 'Attach a screenshot of their Indeed job listings or apply rate data before sending.',
      color: '#185FA5',
      bg: '#E6F1FB',
    },
    glassdoor: {
      text: 'Attach a screenshot of their Glassdoor profile or a competitor comparison before sending.',
      color: '#854F0B',
      bg: '#FAEEDA',
    },
  };
  const m = msgs[hookType];
  return (
    <div
      style={{
        background: m.bg,
        borderRadius: 8,
        padding: '8px 12px',
        marginBottom: 12,
        display: 'flex',
        alignItems: 'flex-start',
        gap: 8,
      }}
    >
      <span style={{ fontSize: 14, marginTop: 1 }}>📎</span>
      <div style={{ fontSize: 13, color: m.color }}>
        <strong>Screenshot reminder:</strong> {m.text}
      </div>
    </div>
  );
}

function AccountCard({
  account,
  onAction,
  onSkip,
  isLoading,
  loadingMsg,
  onSelectHook,
  priorityKw,
}: any) {
  const [expanded, setExpanded] = useState(false);
  const tag = getIndustryTag(account.name, priorityKw);
  const intel = account.intel;
  const showPicker = !intel && !isLoading && account.hookType === null;
  const emailSeq =
    intel?.followUpSequence?.filter((s: any) => s.channel === 'Email') || [];
  const liSeq =
    intel?.followUpSequence?.filter((s: any) => s.channel === 'LinkedIn') || [];
  const hasEmail =
    intel?.contact?.emailAvailable !== false && intel?.contact?.emailGuess;

  return (
    <div
      style={{
        background: '#fff',
        border: '0.5px solid #e0e0e0',
        borderRadius: 12,
        marginBottom: 12,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          padding: '14px 16px',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          cursor: intel ? 'pointer' : 'default',
        }}
        onClick={() => intel && setExpanded((e) => !e)}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              flexWrap: 'wrap',
            }}
          >
            <span style={{ fontWeight: 500, fontSize: 15 }}>
              {account.name}
            </span>
            {tag && (
              <span
                style={{
                  background: tag.bg,
                  color: tag.color,
                  fontSize: 11,
                  padding: '2px 8px',
                  borderRadius: 20,
                  fontWeight: 500,
                }}
              >
                {tag.label}
              </span>
            )}
            {intel?.hookType && <HookTypeBadge hookType={intel.hookType} />}
            {intel?.hookTag && (
              <span
                style={{
                  background: '#F1EFE8',
                  color: '#5F5E5A',
                  fontSize: 11,
                  padding: '2px 8px',
                  borderRadius: 20,
                  fontWeight: 500,
                }}
              >
                {intel.hookTag}
              </span>
            )}
            {account.status && <StatusBadge status={account.status} />}
          </div>
          {isLoading && (
            <div style={{ fontSize: 13, color: '#888', marginTop: 4 }}>
              {loadingMsg}
            </div>
          )}
          {intel && !isLoading && (
            <div style={{ fontSize: 13, color: '#888', marginTop: 4 }}>
              {intel.hookSummary}
            </div>
          )}
          {!intel && !isLoading && account.hookType === null && (
            <div style={{ fontSize: 13, color: '#aaa', marginTop: 4 }}>
              Select a hook angle below to generate outreach
            </div>
          )}
          {!intel && !isLoading && account.hookType && (
            <div style={{ fontSize: 13, color: '#aaa', marginTop: 4 }}>
              Ready to load — click "Load intel"
            </div>
          )}
        </div>
        <div
          style={{ display: 'flex', gap: 6, flexShrink: 0 }}
          onClick={(e) => e.stopPropagation()}
        >
          {!account.status && (
            <>
              <button
                onClick={() => onAction(account.name, 'emailed')}
                style={{ fontSize: 12, padding: '5px 10px', cursor: 'pointer' }}
              >
                Emailed
              </button>
              <button
                onClick={() => onAction(account.name, 'linkedined')}
                style={{ fontSize: 12, padding: '5px 10px', cursor: 'pointer' }}
              >
                LinkedIn'd
              </button>
              <button
                onClick={() => onAction(account.name, 'meeting_booked')}
                style={{ fontSize: 12, padding: '5px 10px', cursor: 'pointer' }}
              >
                Booked
              </button>
              <button
                onClick={() => onSkip(account.name)}
                style={{
                  fontSize: 12,
                  padding: '5px 10px',
                  cursor: 'pointer',
                  color: '#aaa',
                }}
              >
                Skip
              </button>
            </>
          )}
          {account.status &&
            !['meeting_booked', 'not_relevant'].includes(account.status) && (
              <button
                onClick={() => onAction(account.name, 'not_relevant')}
                style={{
                  fontSize: 12,
                  padding: '5px 10px',
                  cursor: 'pointer',
                  color: '#aaa',
                }}
              >
                Not relevant
              </button>
            )}
        </div>
        {intel && (
          <span style={{ fontSize: 12, color: '#aaa', marginLeft: 2 }}>
            {expanded ? '▲' : '▼'}
          </span>
        )}
      </div>

      {showPicker && (
        <HookPicker
          onSelect={(ht) => onSelectHook(account.name, ht)}
          loading={isLoading}
        />
      )}

      {!intel && !isLoading && account.hookType && (
        <div
          style={{
            borderTop: '0.5px solid #e0e0e0',
            padding: '10px 16px',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <HookTypeBadge hookType={account.hookType} />
          <span style={{ fontSize: 13, color: '#888', flex: 1 }}>
            Hook selected
          </span>
          <button
            onClick={() => onSelectHook(account.name, null)}
            style={{
              fontSize: 12,
              padding: '4px 8px',
              cursor: 'pointer',
              color: '#aaa',
            }}
          >
            Change
          </button>
          <button
            onClick={() => onSelectHook(account.name, account.hookType, true)}
            style={{ fontSize: 12, padding: '5px 12px', cursor: 'pointer' }}
          >
            Load intel ↗
          </button>
        </div>
      )}

      {expanded && intel && (
        <div style={{ borderTop: '0.5px solid #e0e0e0', padding: '14px 16px' }}>
          <div style={{ marginBottom: 16 }}>
            <div
              style={{
                fontSize: 12,
                fontWeight: 500,
                color: '#888',
                marginBottom: 6,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              Hook
            </div>
            <div style={{ fontSize: 14, marginBottom: 4 }}>
              {intel.hookSummary}
            </div>
            <div style={{ fontSize: 13, color: '#888' }}>
              {intel.hookRelevance}
            </div>
          </div>
          <div style={{ marginBottom: 16 }}>
            <div
              style={{
                fontSize: 12,
                fontWeight: 500,
                color: '#888',
                marginBottom: 6,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              Best contact
            </div>
            <div style={{ fontSize: 14, fontWeight: 500 }}>
              {intel.contact?.name || 'Unknown'} — {intel.contact?.title}
            </div>
            {hasEmail ? (
              <div style={{ fontSize: 13, color: '#888', marginTop: 2 }}>
                Best guess email: {intel.contact.emailGuess}
              </div>
            ) : (
              <div style={{ fontSize: 13, color: '#854F0B', marginTop: 2 }}>
                Email not available — LinkedIn outreach recommended
              </div>
            )}
            <div style={{ fontSize: 13, color: '#888', marginTop: 2 }}>
              LinkedIn: {intel.contact?.linkedinSearch}
            </div>
          </div>
          <div style={{ marginBottom: 16 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 8,
              }}
            >
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 500,
                  color: '#888',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                }}
              >
                Hook email
              </div>
              <CopyBtn
                text={`Subject: ${intel.email?.subject}\n\n${intel.email?.body}`}
              />
            </div>
            <ScreenshotReminder hookType={intel.hookType} />
            <div
              style={{
                background: '#f7f7f7',
                borderRadius: 8,
                padding: '10px 12px',
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 6 }}>
                Subject: {intel.email?.subject}
              </div>
              <div
                style={{ fontSize: 13, whiteSpace: 'pre-wrap', color: '#555' }}
              >
                {intel.email?.body}
              </div>
            </div>
          </div>
          {emailSeq.length > 0 && (
            <div style={{ marginBottom: liSeq.length > 0 ? 16 : 0 }}>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 500,
                  color: '#888',
                  marginBottom: 8,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                }}
              >
                Email follow-up sequence
              </div>
              {emailSeq.map((s: any, i: number) => (
                <SequenceItem key={i} step={s} />
              ))}
            </div>
          )}
          {liSeq.length > 0 && (
            <div>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 500,
                  color: '#888',
                  marginBottom: 8,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                }}
              >
                LinkedIn sequence{' '}
                {!hasEmail && (
                  <span style={{ color: '#185FA5', fontSize: 11 }}>
                    (primary channel)
                  </span>
                )}
              </div>
              {liSeq.map((s: any, i: number) => (
                <SequenceItem key={i} step={s} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function FollowUpCard({ item, onFollowUpStatus }: any) {
  const [expanded, setExpanded] = useState(false);
  const urgencyColor =
    item.daysSince >= 14
      ? '#A32D2D'
      : item.daysSince >= 7
      ? '#854F0B'
      : '#185FA5';
  const emailSeq =
    item.intel?.followUpSequence?.filter((s: any) => s.channel === 'Email') ||
    [];
  const liSeq =
    item.intel?.followUpSequence?.filter(
      (s: any) => s.channel === 'LinkedIn'
    ) || [];
  return (
    <div
      style={{
        background: '#fff',
        border: '0.5px solid #e0e0e0',
        borderRadius: 12,
        marginBottom: 10,
      }}
    >
      <div
        style={{
          padding: '12px 16px',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          cursor: 'pointer',
        }}
        onClick={() => setExpanded((e) => !e)}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              flexWrap: 'wrap',
            }}
          >
            <span style={{ fontWeight: 500, fontSize: 14 }}>{item.name}</span>
            {item.intel?.hookType && (
              <HookTypeBadge hookType={item.intel.hookType} />
            )}
            <StatusBadge status={item.status} />
            {item.followUpStatus && (
              <StatusBadge status={item.followUpStatus} />
            )}
          </div>
          <div style={{ fontSize: 12, color: urgencyColor, marginTop: 3 }}>
            {item.daysSince} days since last contact
          </div>
        </div>
        <div
          style={{ display: 'flex', gap: 6, flexShrink: 0 }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => onFollowUpStatus(item.name, 'replied')}
            style={{ fontSize: 12, padding: '4px 9px', cursor: 'pointer' }}
          >
            Replied
          </button>
          <button
            onClick={() => onFollowUpStatus(item.name, 'ghosted')}
            style={{ fontSize: 12, padding: '4px 9px', cursor: 'pointer' }}
          >
            Ghosted
          </button>
          <button
            onClick={() => onFollowUpStatus(item.name, 'meeting_booked')}
            style={{ fontSize: 12, padding: '4px 9px', cursor: 'pointer' }}
          >
            Booked
          </button>
        </div>
        <span style={{ fontSize: 12, color: '#aaa' }}>
          {expanded ? '▲' : '▼'}
        </span>
      </div>
      {expanded && (emailSeq.length > 0 || liSeq.length > 0) && (
        <div style={{ borderTop: '0.5px solid #e0e0e0', padding: '12px 16px' }}>
          {emailSeq.length > 0 && (
            <div style={{ marginBottom: liSeq.length > 0 ? 16 : 0 }}>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 500,
                  color: '#888',
                  marginBottom: 8,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                }}
              >
                Email follow-ups
              </div>
              {emailSeq.map((s: any, i: number) => (
                <SequenceItem key={i} step={s} />
              ))}
            </div>
          )}
          {liSeq.length > 0 && (
            <div>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 500,
                  color: '#888',
                  marginBottom: 8,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                }}
              >
                LinkedIn follow-ups
              </div>
              {liSeq.map((s: any, i: number) => (
                <SequenceItem key={i} step={s} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SetupScreen({ onSave }: { onSave: (cfg: any) => void }) {
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [accountsText, setAccountsText] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setAccountsText(ev.target?.result as string);
    reader.readAsText(file);
  }

  function parseAccounts(raw: string) {
    return [
      ...new Set(
        raw
          .split(/[\n,;]+/)
          .map((s) => s.trim())
          .filter((s) => s.length > 1)
      ),
    ];
  }

  function handleSave() {
    const accounts = parseAccounts(accountsText);
    if (accounts.length === 0) return;
    onSave({
      userName: name.trim(),
      userTitle: title.trim(),
      userCompany: 'Indeed',
      outreachAngle:
        'Consultative, never product-led. Intro as the person who looks after their account at Indeed. Focus on employer brand, job ad performance, and recruitment advertising presence.',
      accounts,
      priorityKw: ['healthcare', 'aged care', 'construction', 'engineering'],
      namespace: `user_${Date.now()}`,
    });
  }

  const count = accountsText
    .split(/[\n,;]+/)
    .filter((s) => s.trim().length > 1).length;

  return (
    <div style={{ padding: '1.5rem 1rem', maxWidth: 600, margin: '0 auto' }}>
      <h2 style={{ margin: '0 0 6px', fontWeight: 500, fontSize: 22 }}>
        Set up your dashboard
      </h2>
      <p style={{ fontSize: 14, color: '#888', margin: '0 0 24px' }}>
        Fill in your details and upload your account list to get started.
      </p>
      <div style={{ display: 'grid', gap: 14 }}>
        <div>
          <label
            style={{
              fontSize: 13,
              color: '#888',
              display: 'block',
              marginBottom: 5,
            }}
          >
            Your name (leave blank to omit from emails)
          </label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Sarah"
            style={{
              width: '100%',
              boxSizing: 'border-box',
              padding: '8px 10px',
              border: '0.5px solid #ccc',
              borderRadius: 8,
              fontSize: 14,
            }}
          />
        </div>
        <div>
          <label
            style={{
              fontSize: 13,
              color: '#888',
              display: 'block',
              marginBottom: 5,
            }}
          >
            Your title
          </label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Sales Team Lead"
            style={{
              width: '100%',
              boxSizing: 'border-box',
              padding: '8px 10px',
              border: '0.5px solid #ccc',
              borderRadius: 8,
              fontSize: 14,
            }}
          />
        </div>
        <div>
          <label
            style={{
              fontSize: 13,
              color: '#888',
              display: 'block',
              marginBottom: 5,
            }}
          >
            Account list <span style={{ color: '#A32D2D' }}>*</span>
          </label>
          <textarea
            value={accountsText}
            onChange={(e) => setAccountsText(e.target.value)}
            placeholder="Paste company names here, one per line. Or upload a CSV below."
            rows={6}
            style={{
              width: '100%',
              boxSizing: 'border-box',
              fontSize: 13,
              padding: '8px 10px',
              border: '0.5px solid #ccc',
              borderRadius: 8,
              resize: 'vertical',
            }}
          />
          <div
            style={{
              marginTop: 8,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <button
              onClick={() => fileRef.current?.click()}
              style={{
                fontSize: 13,
                padding: '6px 14px',
                cursor: 'pointer',
                border: '0.5px solid #ccc',
                borderRadius: 8,
                background: '#fff',
              }}
            >
              Upload CSV
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.txt"
              style={{ display: 'none' }}
              onChange={handleFile}
            />
            {accountsText && (
              <span style={{ fontSize: 13, color: '#888' }}>
                {count} accounts detected
              </span>
            )}
          </div>
        </div>
        <button
          onClick={handleSave}
          disabled={!accountsText.trim()}
          style={{
            fontSize: 14,
            padding: '9px 20px',
            cursor: accountsText.trim() ? 'pointer' : 'default',
            opacity: accountsText.trim() ? 1 : 0.5,
            marginTop: 4,
            border: '0.5px solid #ccc',
            borderRadius: 8,
            background: '#fff',
          }}
        >
          Launch dashboard ↗
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const [config, setConfig] = useState<any>(() => {
    try {
      return JSON.parse(localStorage.getItem('zbd_config') || 'null');
    } catch {
      return null;
    }
  });
  const [storage, setStorage] = useState<any>(() =>
    config ? getStorage(config.namespace) : {}
  );
  const [tab, setTab] = useState('today');
  const [accounts, setAccounts] = useState<any[]>([]);
  const [loadingIdx, setLoadingIdx] = useState<number | null>(null);
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);

  function persistStorage(cfg: any, next: any) {
    setStorage(next);
    try {
      localStorage.setItem(`zbd_${cfg.namespace}`, JSON.stringify(next));
    } catch {}
  }

  function handleSetup(cfg: any) {
    localStorage.setItem('zbd_config', JSON.stringify(cfg));
    setConfig(cfg);
    const stored = getStorage(cfg.namespace);
    setStorage(stored);
    const todayKey = getTodayKey();
    const existing = stored[todayKey]?.accounts;
    if (existing) {
      setAccounts(existing);
    } else {
      const selected = selectDailyFive(cfg.accounts, stored, cfg.priorityKw);
      setAccounts(selected);
      persistStorage(cfg, { ...stored, [todayKey]: { accounts: selected } });
    }
  }

  useEffect(() => {
    if (!config) return;
    const stored = getStorage(config.namespace);
    setStorage(stored);
    const todayKey = getTodayKey();
    const existing = stored[todayKey]?.accounts;
    if (existing) {
      setAccounts(existing);
    } else {
      const selected = selectDailyFive(
        config.accounts,
        stored,
        config.priorityKw
      );
      setAccounts(selected);
      persistStorage(config, { ...stored, [todayKey]: { accounts: selected } });
    }
  }, []);

  useEffect(() => {
    if (loadingIdx === null) return;
    const iv = setInterval(
      () => setLoadingMsgIdx((i) => (i + 1) % LOADING_MSGS.length),
      1800
    );
    return () => clearInterval(iv);
  }, [loadingIdx]);

  function handleSelectHook(
    name: string,
    hookType: string | null,
    load = false
  ) {
    const updated = accounts.map((a) =>
      a.name === name
        ? { ...a, hookType, intel: hookType === null ? null : a.intel }
        : a
    );
    setAccounts(updated);
    const todayKey = getTodayKey();
    persistStorage(config, { ...storage, [todayKey]: { accounts: updated } });
    if (load && hookType) {
      const idx = updated.findIndex((a) => a.name === name);
      if (idx !== -1) triggerLoad(idx, updated, hookType);
    }
  }

  async function triggerLoad(
    idx: number,
    currentAccounts: any[],
    hookType: string
  ) {
    if (loadingIdx !== null) return;
    setLoadingIdx(idx);
    setLoadingMsgIdx(0);
    try {
      const intel = await fetchAccountIntel(
        currentAccounts[idx].name,
        hookType,
        config
      );
      const updated = currentAccounts.map((a, i) =>
        i === idx ? { ...a, intel } : a
      );
      setAccounts(updated);
      const todayKey = getTodayKey();
      const activity = {
        ...(storage.activity || {}),
        [currentAccounts[idx].name]: {
          ...(storage.activity?.[currentAccounts[idx].name] || {}),
          intel,
        },
      };
      persistStorage(config, {
        ...storage,
        [todayKey]: { accounts: updated },
        activity,
      });
    } catch (e) {
      console.error(e);
    }
    setLoadingIdx(null);
  }

  function handleAction(name: string, status: string) {
    const todayKey = getTodayKey();
    const updated = accounts.map((a) =>
      a.name === name ? { ...a, status } : a
    );
    setAccounts(updated);
    const statuses = { ...(storage.statuses || {}), [name]: status };
    const activity = {
      ...(storage.activity || {}),
      [name]: {
        ...(storage.activity?.[name] || {}),
        lastContact: new Date().toISOString(),
        status,
      },
    };
    persistStorage(config, {
      ...storage,
      [todayKey]: { accounts: updated },
      statuses,
      activity,
    });
  }

  function handleSkip(name: string) {
    const pool = (config?.accounts || []).filter((a: string) => {
      const s = (storage.statuses || {})[a];
      return (
        s !== 'not_relevant' &&
        s !== 'meeting_booked' &&
        !accounts.some((ac) => ac.name === a)
      );
    });
    if (!pool[0]) return;
    const updated = accounts.map((a) =>
      a.name === name
        ? { name: pool[0], intel: null, status: null, hookType: null }
        : a
    );
    setAccounts(updated);
    persistStorage(config, {
      ...storage,
      [getTodayKey()]: { accounts: updated },
    });
  }

  function handleFollowUpStatus(name: string, status: string) {
    const statuses = { ...(storage.statuses || {}), [name]: status };
    const activity = {
      ...(storage.activity || {}),
      [name]: { ...(storage.activity?.[name] || {}), followUpStatus: status },
    };
    persistStorage(config, { ...storage, statuses, activity });
  }

  if (!config) return <SetupScreen onSave={handleSetup} />;

  const followUps = getFollowUps(storage);
  const today = new Date().toLocaleDateString('en-AU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const statuses = storage.statuses || {};
  const totalContacted = Object.values(statuses).filter(
    (s: any) => s === 'emailed' || s === 'linkedined'
  ).length;
  const totalBooked = Object.values(statuses).filter(
    (s: any) => s === 'meeting_booked'
  ).length;
  const remaining =
    (config.accounts || []).length -
    Object.values(statuses).filter((s: any) =>
      ['not_relevant', 'meeting_booked'].includes(s)
    ).length;

  return (
    <div style={{ padding: '1.5rem 1rem', maxWidth: 720, margin: '0 auto' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          marginBottom: 14,
        }}
      >
        <div>
          <div style={{ fontSize: 13, color: '#888', marginBottom: 2 }}>
            {today}
          </div>
          <h2 style={{ margin: 0, fontWeight: 500, fontSize: 22 }}>
            Zero biller dashboard
          </h2>
          {config.userName && (
            <div style={{ fontSize: 13, color: '#888', marginTop: 2 }}>
              {config.userName}
              {config.userTitle ? ` — ${config.userTitle}` : ''}
            </div>
          )}
        </div>
        <button
          onClick={() => {
            localStorage.removeItem('zbd_config');
            setConfig(null);
            setAccounts([]);
            setStorage({});
          }}
          style={{
            fontSize: 12,
            padding: '5px 10px',
            cursor: 'pointer',
            color: '#aaa',
            border: '0.5px solid #e0e0e0',
            borderRadius: 8,
            background: '#fff',
            marginTop: 4,
          }}
        >
          Edit setup
        </button>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 10,
          marginBottom: 20,
        }}
      >
        {[
          ['Active accounts', remaining],
          ['Outreach sent', totalContacted],
          ['Meetings booked', totalBooked],
        ].map(([label, val]) => (
          <div
            key={label as string}
            style={{
              background: '#f7f7f7',
              borderRadius: 8,
              padding: '10px 12px',
            }}
          >
            <div style={{ fontSize: 12, color: '#888' }}>{label}</div>
            <div style={{ fontSize: 22, fontWeight: 500, marginTop: 2 }}>
              {val}
            </div>
          </div>
        ))}
      </div>

      <div
        style={{
          display: 'flex',
          gap: 8,
          borderBottom: '0.5px solid #e0e0e0',
          marginBottom: 20,
        }}
      >
        {[
          ['today', "Today's 5"],
          [
            'followups',
            `Follow-ups${followUps.length > 0 ? ` (${followUps.length})` : ''}`,
          ],
        ].map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            style={{
              background: 'transparent',
              border: 'none',
              borderBottom:
                tab === key ? '2px solid #222' : '2px solid transparent',
              padding: '6px 4px 8px',
              cursor: 'pointer',
              fontSize: 14,
              fontWeight: tab === key ? 500 : 400,
              color: tab === key ? '#222' : '#888',
              marginBottom: -1,
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'today' && (
        <div>
          <div style={{ fontSize: 13, color: '#888', marginBottom: 14 }}>
            Select a hook angle for each account, then load the intel to
            generate your outreach.
          </div>
          {accounts.map((account, idx) => (
            <AccountCard
              key={account.name}
              account={account}
              onAction={handleAction}
              onSkip={handleSkip}
              isLoading={loadingIdx === idx}
              loadingMsg={LOADING_MSGS[loadingMsgIdx]}
              onSelectHook={handleSelectHook}
              priorityKw={config.priorityKw}
            />
          ))}
        </div>
      )}

      {tab === 'followups' && (
        <div>
          {followUps.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '40px 0',
                color: '#888',
                fontSize: 14,
              }}
            >
              No follow-ups due yet. Start reaching out to build your pipeline.
            </div>
          ) : (
            <>
              <div style={{ fontSize: 13, color: '#888', marginBottom: 14 }}>
                {followUps.length} account{followUps.length !== 1 ? 's' : ''}{' '}
                awaiting follow-up, sorted by most overdue.
              </div>
              {followUps.map((item: any) => (
                <FollowUpCard
                  key={item.name}
                  item={item}
                  onFollowUpStatus={handleFollowUpStatus}
                />
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}
