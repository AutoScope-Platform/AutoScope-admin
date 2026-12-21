/** The right-hand side of the inbox: one panel per kind of case, each with its own decision. */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { disputes, kyc, listings, reports } from '../api/admin.js';
import Icon from '../components/Icon.jsx';
import { Button, Confirm, ErrorNote, Facts, Field, Skeleton, Tag, label } from '../components/ui.jsx';
import { dateTime, kobo } from '../lib/format.js';
import { useLoad } from '../lib/useLoad.js';

function Head({ icon, kind, title, tags, alarm }) {
  return (
    <div className="case-head">
      <span className={alarm ? 'queue-icon alarm' : 'queue-icon'} style={{ width: 44, height: 44 }}>
        <Icon name={icon} size={20} />
      </span>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div className="case-kind">{kind}</div>
        <h2>{title}</h2>
        {tags && <div className="row" style={{ marginTop: 8 }}>{tags}</div>}
      </div>
    </div>
  );
}

export function KycCase({ item, onDone }) {
  const { data: k, error, loading, reload } = useLoad(() => kyc.get(item.id), [item.id]);
  const [ask, setAsk] = useState(null);
  const raw = item.raw;
  return (
    <>
      <Head
        icon="shield"
        kind={`Verification · ${raw.ref}`}
        title={raw.provider_name}
        tags={
          <>
            {raw.roles.map((r) => <Tag key={r} tone="brand">{label(r)}</Tag>)}
            <Tag value={raw.id_check_status}>ID check {raw.id_check_status}</Tag>
          </>
        }
      />
      <div className="case-body">
        <ErrorNote error={error} onRetry={reload} />
        {raw.id_check_status === 'flagged' && <div className="note danger">The automatic ID check flagged this: {raw.id_check_reason || 'no reason given'}.</div>}
        {loading && !k ? (
          <Skeleton rows={5} />
        ) : k ? (
          <>
            <Facts
              items={[
                ['Contact', raw.contact_name],
                ['City', raw.city],
                ['Submitted', raw.submitted_at && dateTime(raw.submitted_at)],
                ['ID type', k.id_type && label(k.id_type)],
                ['ID number', k.id_number_last4 && `ends in ${k.id_number_last4}`],
                ['Name on the ID', k.verified_person_name],
                ['CAC number', k.registration_number],
                ['Name on CAC record', k.verified_business_name],
              ]}
            />
            {k.missing_documents?.length > 0 && (
              <div className="note warning">Missing: {k.missing_documents.map(label).join(', ')}.</div>
            )}
            <div className="case-section">
            <h3>Documents</h3>
              {k.documents.length === 0 ? (
                <p className="muted">No documents uploaded.</p>
              ) : (
                <div className="docs">
                  {k.documents.map((d) => (
                    <a key={d.id} className="doc" href={d.url} target="_blank" rel="noreferrer">
                      <Icon name="document" />
                      <span>
                        {label(d.doc_type)}
                        <br />
                        <small className="faint">{d.filename}</small>
                      </span>
                      <Icon name="external" size={15} />
                    </a>
                  ))}
                </div>
              )}
            </div>
            <Link to={`/users/${raw.user_id}`}>Open their account</Link>
          </>
        ) : null}
      </div>
      <div className="case-actions">
        <span className="hint">They’re told either way.</span>
        <Button variant="danger" onClick={() => setAsk('reject')}>Reject</Button>
        <Button variant="primary" icon="check" onClick={() => setAsk('approve')}>Approve</Button>
      </div>
      <Confirm
        open={ask === 'approve'}
        title={`Approve ${raw.provider_name}?`}
        confirmLabel="Approve"
        onClose={() => setAsk(null)}
        onConfirm={async () => {
          await kyc.decide(item.id, true);
          onDone(item, `${raw.provider_name} is verified.`);
        }}
      >
        They get the verified badge and can start selling. We’ll tell them by notification.
      </Confirm>
      <Confirm
        open={ask === 'reject'}
        title={`Reject ${raw.provider_name}?`}
        confirmLabel="Reject"
        tone="danger"
        reason
        reasonRequired
        reasonLabel="What they need to fix (they will see this)"
        onClose={() => setAsk(null)}
        onConfirm={async (reason) => {
          await kyc.decide(item.id, false, reason);
          onDone(item, `${raw.provider_name} was asked to fix their documents.`);
        }}
      />
    </>
  );
}

export function ListingCase({ item, onDone }) {
  const l = item.raw;
  const [ask, setAsk] = useState(null);
  const attrs = Object.entries(l.attributes || {}).filter(([, v]) => v !== null && v !== '' && typeof v !== 'object');
  return (
    <>
      <Head
        icon="tag"
        kind={`Listing · ${l.ref}`}
        title={l.title}
        tags={
          <>
            <Tag tone="brand">{label(l.type)}</Tag>
            {l.fraud_signals?.length > 0 && <Tag tone="danger">Possible fraud</Tag>}
          </>
        }
      />
      <div className="case-body">
        {l.fraud_signals?.length > 0 && (
          <div className="note danger">Our checks noticed: {l.fraud_signals.map(label).join('; ')}.</div>
        )}
        {l.images?.length > 0 && (
          <div className="photos">
            {l.images.map((img, i) => (
              <a key={img.url} href={img.url} target="_blank" rel="noreferrer">
                <img src={img.url} alt={`Photo ${i + 1} of ${l.title}`} loading="lazy" />
              </a>
            ))}
          </div>
        )}
        <Facts
          items={[
            ['Price', l.price_minor != null && kobo(l.price_minor)],
            ['City', l.city],
            ['Seller', l.seller && <Link to={`/users/${l.seller.id}`}>{l.seller.name}</Link>],
            ['Seller verified', l.seller && (l.seller.verified ? 'Yes' : 'No')],
            ['Posted', dateTime(l.created_at)],
            ...attrs.slice(0, 9).map(([k, v]) => [label(k), String(v)]),
          ]}
        />
        {l.description && (
          <div className="case-section">
            <h3>Description</h3>
            <p className="muted" style={{ maxWidth: '70ch', whiteSpace: 'pre-line' }}>{l.description}</p>
          </div>
        )}
      </div>
      <div className="case-actions">
        <span className="hint">The seller is told either way.</span>
        <Button variant="danger" onClick={() => setAsk('reject')}>Reject</Button>
        <Button variant="primary" icon="check" onClick={() => setAsk('approve')}>Approve and publish</Button>
      </div>
      <Confirm
        open={ask === 'approve'}
        title="Publish this listing?"
        confirmLabel="Publish"
        onClose={() => setAsk(null)}
        onConfirm={async () => {
          await listings.decide(l.id, true);
          onDone(item, 'Listing published.');
        }}
      >
        It goes live in the app straight away.
      </Confirm>
      <Confirm
        open={ask === 'reject'}
        title="Reject this listing?"
        confirmLabel="Reject"
        tone="danger"
        reason
        reasonRequired
        reasonLabel="Reason (the seller will see this)"
        onClose={() => setAsk(null)}
        onConfirm={async (reason) => {
          await listings.decide(l.id, false, reason);
          onDone(item, 'Listing rejected. The seller was told why.');
        }}
      />
    </>
  );
}

const REPORT_ACTION = {
  listing: 'Suspend the listing',
  review: 'Remove the review',
  account: 'Suspend the account',
};

export function ReportCase({ item, onDone }) {
  const r = item.raw;
  const [ask, setAsk] = useState(null);
  const target =
    r.target_type === 'account' ? <Link to={`/users/${r.target_id}`}>Open the account</Link> : <span className="muted">{r.target_id}</span>;
  return (
    <>
      <Head icon="flag" kind={`Report · ${r.ref}`} title={label(r.reason)} tags={<Tag tone="brand">{label(r.target_type)}</Tag>} />
      <div className="case-body">
        <Facts items={[['Reported', dateTime(r.created_at)], ['About', target]]} />
        <div className="case-section">
            <h3>What they said</h3>
          <p className="muted" style={{ maxWidth: '70ch', whiteSpace: 'pre-line' }}>{r.details || 'No details given.'}</p>
        </div>
      </div>
      <div className="case-actions">
        <Button variant="quiet" onClick={() => setAsk('dismiss')}>Dismiss</Button>
        <Button variant="primary" onClick={() => setAsk('act')}>{REPORT_ACTION[r.target_type] || 'Take action'}</Button>
      </div>
      <Confirm
        open={ask === 'act'}
        title={`${REPORT_ACTION[r.target_type] || 'Take action'}?`}
        confirmLabel={REPORT_ACTION[r.target_type] || 'Take action'}
        tone="danger"
        onClose={() => setAsk(null)}
        onConfirm={async () => {
          await reports.resolve(r.id, true);
          onDone(item, 'Done. Other open reports about the same thing were closed too.');
        }}
      >
        Other open reports about the same {r.target_type} close with this one.
      </Confirm>
      <Confirm
        open={ask === 'dismiss'}
        title="Dismiss this report?"
        confirmLabel="Dismiss"
        onClose={() => setAsk(null)}
        onConfirm={async () => {
          await reports.resolve(r.id, false);
          onDone(item, 'Report dismissed.');
        }}
      >
        Nothing changes for the {r.target_type}.
      </Confirm>
    </>
  );
}

const OUTCOMES = [
  { value: 'refund_buyer', label: 'Refund the buyer' },
  { value: 'release_provider', label: 'Pay the provider' },
  { value: 'split', label: 'Split it' },
];

export function DisputeCase({ item, onDone }) {
  const { data: d, error, loading, reload, setData } = useLoad(() => disputes.get(item.id), [item.id]);
  const [reply, setReply] = useState('');
  const [internal, setInternal] = useState(true);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState(null);
  const [outcome, setOutcome] = useState(null);
  const raw = item.raw;

  async function send(e) {
    e.preventDefault();
    if (!reply.trim()) return;
    setSending(true);
    setSendError(null);
    try {
      const msg = await disputes.reply(item.id, reply.trim(), internal);
      setData((x) => ({ ...x, messages: [...(x.messages || []), msg] }));
      setReply('');
    } catch (err) {
      setSendError(err);
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <Head
        icon="scale"
        kind={`Dispute · ${raw.ref}`}
        title={raw.reason}
        tags={
          <>
            <Tag value={raw.status} />
            {raw.priority === 'high' && <Tag tone="danger">High priority</Tag>}
          </>
        }
      />
      <div className="case-body">
        <Facts items={[['Held in escrow', kobo(raw.escrow_amount_minor)], ['Opened', dateTime(raw.created_at)]]} />
        <ErrorNote error={error} onRetry={reload} />
        {loading && !d ? (
          <Skeleton rows={4} />
        ) : (
          <div className="case-section">
            <h3>Conversation</h3>
            <div className="thread">
              {(d?.messages || []).length === 0 && <p className="muted">No messages yet.</p>}
              {(d?.messages || []).map((m) => (
                <div key={m.id} className={m.internal ? 'msg internal' : 'msg'}>
                  <div className="msg-who">
                    {m.author_name} · {dateTime(m.created_at)}
                    {m.internal && ' · staff note'}
                  </div>
                  <div style={{ whiteSpace: 'pre-line' }}>{m.body}</div>
                </div>
              ))}
            </div>
            <form className="stack" onSubmit={send}>
              <textarea
                className="textarea"
                placeholder={internal ? 'Note for staff only' : 'Message to both sides'}
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                maxLength={2000}
              />
              <ErrorNote error={sendError} />
              <div className="spread">
                <label className="check">
                  <input type="checkbox" checked={internal} onChange={(e) => setInternal(e.target.checked)} />
                  Staff note (the buyer and provider won’t see it)
                </label>
                <Button type="submit" icon="send" busy={sending} disabled={!reply.trim()}>
                  {internal ? 'Add note' : 'Send'}
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
      <div className="case-actions">
        <span className="hint">Settle with:</span>
        {OUTCOMES.map((o, i) => (
          <Button key={o.value} variant={i === 0 ? 'primary' : 'secondary'} onClick={() => setOutcome(o)}>
            {o.label}
          </Button>
        ))}
      </div>
      <Confirm
        open={Boolean(outcome)}
        title={`${outcome?.label}?`}
        confirmLabel={outcome?.label || ''}
        reason
        reasonLabel="Note for the record (optional)"
        onClose={() => setOutcome(null)}
        onConfirm={async (note) => {
          await disputes.resolve(item.id, outcome.value, note);
          onDone(item, `Dispute ${raw.ref} settled.`);
        }}
      >
        This settles the dispute and moves the {kobo(raw.escrow_amount_minor)} held in escrow. It can’t be undone.
      </Confirm>
    </>
  );
}

export function SosCase({ item }) {
  const j = item.raw;
  return (
    <>
      <Head alarm icon="siren" kind={`SOS tow · ${j.ref}`} title={j.pickup_address || 'Pickup address not given'} tags={<Tag value={j.status} />} />
      <div className="case-body">
        <div className="note danger">
          {j.customer} has been waiting {j.waiting_minutes} minutes{j.provider ? ` for ${j.provider}` : ' and no tow provider has accepted yet'}.
        </div>
        <Facts
          items={[
            ['Customer', j.customer],
            ['Tow provider', j.provider || 'None yet'],
            ['Fare', j.fare_minor != null ? kobo(j.fare_minor) : 'Not set'],
            ['Waiting', `${j.waiting_minutes} min`],
          ]}
        />
        <p className="muted" style={{ maxWidth: '62ch' }}>
          Call the customer and the nearest tow providers to get this moving. The case leaves this list once a provider is on the way or the job ends.
        </p>
      </div>
    </>
  );
}

export { Field };
