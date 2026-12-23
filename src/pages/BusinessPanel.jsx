/** The business half of a user's page: profile, payout bank, verification with documents, listings, orders. */
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { kyc, listings, transactions, users } from '../api/admin.js';
import { Documents } from '../components/Documents.jsx';
import { Button, Confirm, Empty, ErrorNote, Facts, Skeleton, Tag, label, useToast } from '../components/ui.jsx';
import { fileUrl } from '../lib/files.js';
import { date, dateTime, kobo } from '../lib/format.js';
import { useLoad } from '../lib/useLoad.js';

export const BUSINESS_ROLES = ['dealer', 'parts_provider', 'mechanic', 'haulage_provider', 'insurer'];
const LISTING_TYPE = { vehicle: 'Car', part: 'Part', mechanic_service: 'Service', insurance_product: 'Insurance' };

export default function BusinessPanel({ userId, name, onChanged }) {
  const toast = useToast();
  const { data: b, error, loading, reload } = useLoad(() => users.business(userId), [userId]);
  const [ask, setAsk] = useState(null);
  const k = b?.kyc;

  if (loading && !b) return <div className="pane"><Skeleton rows={6} /></div>;
  if (!b) return <ErrorNote error={error} onRetry={reload} />;

  return (
    <div className="stack" style={{ marginTop: 18 }}>
      <div className="grid-2" style={{ gridTemplateColumns: 'minmax(0, 1.6fr) minmax(0, 1fr)', alignItems: 'start' }}>
        <section className="pane pane-pad">
          <div className="section-title">
            <h2>Verification</h2>
            {k ? <Tag value={k.status}>{label(k.status)}</Tag> : <Tag tone="warning">Not started</Tag>}
          </div>
          {!k ? (
            <p className="muted">They haven’t sent any documents yet. The app shows them a “Complete setup” card until they do.</p>
          ) : (
            <div className="stack">
              {k.id_check_status === 'flagged' && (
                <div className="note danger">The automatic ID check flagged this: {k.id_check_reason || 'no reason given'}.</div>
              )}
              {k.missing_documents?.length > 0 && (
                <div className="note warning">Still missing: {k.missing_documents.map(label).join(', ')}.</div>
              )}
              {k.rejection_reason && <div className="note warning">Last rejection: {k.rejection_reason}</div>}
              <Facts
                items={[
                  ['Reference', k.ref],
                  ['Sent', k.submitted_at ? dateTime(k.submitted_at) : 'Not finished'],
                  ['ID type', k.id_type ? label(k.id_type) : 'Not given'],
                  ['ID number', k.id_number_last4 ? `ends in ${k.id_number_last4}` : 'Not given'],
                  ['Name on the ID', k.verified_person_name || 'Not checked yet'],
                  ['CAC number', k.registration_number || 'Not given'],
                  ['Name on CAC record', k.verified_business_name || 'Not checked yet'],
                  ['Automatic ID check', label(k.id_check_status)],
                ]}
              />
              <h3 style={{ fontSize: 15 }}>Documents</h3>
              <Documents docs={k.documents} />
              {k.status === 'pending' && (
                <div className="row" style={{ justifyContent: 'flex-end' }}>
                  <Button variant="danger" onClick={() => setAsk('reject')}>Reject</Button>
                  <Button variant="primary" icon="check" onClick={() => setAsk('approve')}>Approve business</Button>
                </div>
              )}
            </div>
          )}
        </section>

        <div className="stack">
          <section className="pane pane-pad">
            <div className="section-title"><h2>Business</h2></div>
            <div className="row" style={{ flexWrap: 'nowrap', alignItems: 'center', marginBottom: 12 }}>
              {b.logo_url ? (
                <a href={fileUrl(b.logo_url)} target="_blank" rel="noreferrer"><img className="logo-box" src={fileUrl(b.logo_url)} alt={`${name} logo`} /></a>
              ) : (
                <span className="logo-box" style={{ display: 'grid', placeItems: 'center' }}><small className="faint">No logo</small></span>
              )}
              <div>
                <div className="cell-main">{b.business_name || 'No business name'}</div>
                <div className="cell-sub">{b.contact_name}{b.city ? ` · ${b.city}` : ''}</div>
              </div>
            </div>
            <Facts
              items={[
                ['Verified on', b.verified_at ? date(b.verified_at) : 'Not yet'],
                ['Rating', b.rating_count ? `${b.rating_average.toFixed(1)}★ from ${b.rating_count} review${b.rating_count === 1 ? '' : 's'}` : 'No reviews yet'],
                ['Live listings', b.live_listings],
                ['Jobs as provider', b.orders_as_provider],
              ]}
            />
          </section>
          <section className="pane pane-pad">
            <div className="section-title"><h2>Payout bank</h2></div>
            {b.bank ? (
              <Facts
                items={[
                  ['Bank', `${b.bank.bank_name} (${b.bank.bank_code})`],
                  ['Account name', b.bank.account_name],
                  ['Account number', `•••• ${b.bank.account_last4}`],
                ]}
              />
            ) : (
              <p className="muted">No bank account yet, so they can’t be paid out.</p>
            )}
            {b.bank && b.business_name && b.bank.account_name.toLowerCase() !== b.business_name.toLowerCase() &&
              b.bank.account_name.toLowerCase() !== b.contact_name.toLowerCase() && (
              <div className="note warning" style={{ marginTop: 10 }}>The account name doesn’t match the business or contact name. Check before paying out.</div>
            )}
          </section>
        </div>
      </div>

      <BusinessListings userId={userId} />
      <PersonOrders userId={userId} />

      <Confirm open={ask === 'approve'} title={`Approve ${name}?`} confirmLabel="Approve"
        onClose={() => setAsk(null)}
        onConfirm={async () => {
          await kyc.decide(k.id, true);
          toast(`${name} is verified.`);
          reload();
          onChanged?.();
        }}>
        They get the verified badge, can sell, and start getting tow and service requests. We’ll tell them by notification.
      </Confirm>
      <Confirm open={ask === 'reject'} title={`Reject ${name}?`} confirmLabel="Reject" tone="danger"
        reason reasonRequired reasonLabel="What they need to fix (they will see this)"
        onClose={() => setAsk(null)}
        onConfirm={async (reason) => {
          await kyc.decide(k.id, false, reason);
          toast(`${name} was asked to fix their documents.`);
          reload();
          onChanged?.();
        }} />
    </div>
  );
}

function BusinessListings({ userId }) {
  const navigate = useNavigate();
  const { data, error, loading, reload } = useLoad(() => listings.list({ seller_id: userId, page_size: 50 }), [userId]);
  return (
    <section className="pane">
      <div className="pane-pad section-title" style={{ marginBottom: 0 }}><h2>Listings</h2>{data && <span className="cell-sub">{data.total}</span>}</div>
      <ErrorNote error={error} onRetry={reload} />
      {loading && !data ? <Skeleton rows={3} /> : data?.items.length === 0 ? (
        <Empty icon="tag" title="No listings yet" />
      ) : data ? (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Listing</th><th>Status</th><th className="num">Price</th><th>Posted</th></tr></thead>
            <tbody>
              {data.items.map((l) => (
                <tr key={l.id} className="clickable" onClick={() => navigate(`/listings/${l.id}`)}>
                  <td>
                    <Link to={`/listings/${l.id}`} className="cell-main" onClick={(e) => e.stopPropagation()}>{l.title}</Link>
                    <div className="cell-sub">{LISTING_TYPE[l.type] || label(l.type)} · {l.ref}</div>
                  </td>
                  <td><Tag value={l.status}>{label(l.status)}</Tag></td>
                  <td className="num">{kobo(l.price_minor)}</td>
                  <td className="cell-sub">{date(l.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}

export function PersonOrders({ userId }) {
  const navigate = useNavigate();
  const { data, error, loading, reload } = useLoad(() => transactions({ user_id: userId, page_size: 50 }), [userId]);
  return (
    <section className="pane">
      <div className="pane-pad section-title" style={{ marginBottom: 0 }}><h2>Orders and jobs</h2>{data && <span className="cell-sub">{data.total}</span>}</div>
      <ErrorNote error={error} onRetry={reload} />
      {loading && !data ? <Skeleton rows={3} /> : data?.items.length === 0 ? (
        <Empty icon="list" title="No orders or jobs yet" />
      ) : data ? (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Reference</th><th>As</th><th>Status</th><th className="num">Amount</th><th>Created</th></tr></thead>
            <tbody>
              {data.items.map((t) => (
                <tr key={t.id} className="clickable" onClick={() => navigate(`/orders/${t.ref}`)}>
                  <td><Link to={`/orders/${t.ref}`} className="cell-main" onClick={(e) => e.stopPropagation()}>{t.ref}</Link></td>
                  <td className="cell-sub">{t.provider_id === userId ? 'Provider' : 'Customer'}</td>
                  <td><Tag value={t.status}>{label(t.status)}</Tag></td>
                  <td className="num">{kobo(t.amount_minor)}</td>
                  <td className="cell-sub">{dateTime(t.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}
