import { Link, useParams } from 'react-router-dom';
import { transaction } from '../api/admin.js';
import { Band, Empty, ErrorNote, Facts, Skeleton, Tag, label } from '../components/ui.jsx';
import { date, dateTime, kobo } from '../lib/format.js';
import { useLoad } from '../lib/useLoad.js';

const KIND = {
  parts_order: 'Parts order',
  vehicle_sale: 'Car sale',
  service_booking: 'Mechanic booking',
  haulage_job: 'Tow or haulage job',
  policy_purchase: 'Insurance policy',
};

function Person({ title, p }) {
  if (!p) return null;
  return (
    <section className="pane pane-pad">
      <div className="section-title">
        <h2>{title}</h2>
        <Link to={`/users/${p.id}`} className="btn btn-sm btn-quiet">Open account</Link>
      </div>
      <div className="cell-main">{p.name}</div>
      {p.name !== p.contact_name && <div className="cell-sub">Contact: {p.contact_name}</div>}
      <Facts
        items={[
          ['Phone', p.phone ? <a href={`tel:${p.phone}`}>{p.phone}</a> : 'Not given'],
          ['Email', p.email ? <a href={`mailto:${p.email}`}>{p.email}</a> : 'Not given'],
          ['City', p.city || 'Not given'],
          ['Verification', label(p.kyc_status)],
        ]}
      />
    </section>
  );
}

function What({ kind, d }) {
  if (!d || Object.keys(d).length === 0) return <p className="muted">No details recorded.</p>;
  if (kind === 'parts_order' || kind === 'vehicle_sale') {
    return (
      <>
        <table className="table">
          <thead><tr><th>Item</th><th className="num">Qty</th><th className="num">Price</th></tr></thead>
          <tbody>
            {d.items.map((i, n) => (
              <tr key={n}>
                <td>{i.listing_id ? <Link to={`/listings/${i.listing_id}`}>{i.title}</Link> : i.title}</td>
                <td className="num">{i.quantity}</td>
                <td className="num">{kobo(i.unit_price_minor * i.quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <Facts
          items={[
            ['Deliver to', [d.delivery_address, d.delivery_city].filter(Boolean).join(', ') || 'Not given'],
            ['Contact phone', d.contact_phone || 'Not given'],
            ['Delivery fee', kobo(d.delivery_fee_minor)],
            ['Shipped', d.shipped_at ? dateTime(d.shipped_at) : 'Not yet'],
            ...(d.tracking_note ? [['Tracking note', d.tracking_note]] : []),
          ]}
        />
      </>
    );
  }
  if (kind === 'service_booking') {
    return (
      <Facts
        items={[
          ['Service', d.service],
          ['When', dateTime(d.scheduled_for)],
          ['Length', `${d.duration_minutes} min`],
          ['Quote asked', d.quote_requested ? 'Yes' : 'No'],
          ...(d.quote_note ? [['Quote note', d.quote_note]] : []),
          ...(d.description ? [['Customer’s note', d.description]] : []),
          ...(d.decline_reason ? [['Declined because', d.decline_reason]] : []),
        ]}
      />
    );
  }
  if (kind === 'haulage_job') {
    const maps = (p) => `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`;
    return (
      <Facts
        items={[
          ['Vehicle', `${d.vehicle}${d.vehicle_class ? ` (${label(d.vehicle_class)})` : ''}`],
          ['Pickup', <a key="p" href={maps(d.pickup)} target="_blank" rel="noreferrer">{d.pickup.address}</a>],
          ['Drop-off', <a key="d" href={maps(d.drop)} target="_blank" rel="noreferrer">{d.drop.address}</a>],
          ['Distance', `${d.distance_km} km`],
          ['Fare', kobo(d.fare_minor)],
          ['Dispatch rounds', d.dispatch_rounds],
          ...(d.scheduled_for ? [['Booked for', date(d.scheduled_for)]] : []),
          ['Accepted', d.accepted_at ? dateTime(d.accepted_at) : 'Not yet'],
          ['Picked up', d.picked_up_at ? dateTime(d.picked_up_at) : 'Not yet'],
          ['Last truck position', d.last_location_at ? dateTime(d.last_location_at) : 'None'],
          ...(d.notes ? [['Customer’s note', d.notes]] : []),
        ]}
      />
    );
  }
  if (kind === 'policy_purchase') {
    return (
      <Facts
        items={[
          ['Product', d.product],
          ['Cover', d.cover_type],
          ['Vehicle', d.vehicle],
          ['Term', `${d.term_months} months`],
          ['Premium', d.premium_minor != null ? kobo(d.premium_minor) : 'Not quoted yet'],
          ...(d.decline_reason ? [['Declined because', d.decline_reason]] : []),
        ]}
      />
    );
  }
  return null;
}

export default function OrderDetail() {
  const { ref } = useParams();
  const { data, error, loading, reload } = useLoad(() => transaction(ref), [ref]);
  const t = data?.transaction;

  return (
    <>
      <Band title={ref} sub={t ? `${KIND[t.kind] || label(t.kind)} · created ${dateTime(t.created_at)}` : ' '} />
      <div className="page">
        <ErrorNote error={error} onRetry={reload} />
        {loading && !data ? (
          <div className="pane"><Skeleton rows={8} /></div>
        ) : !data ? (
          !error && <div className="pane"><Empty icon="list" title="Order not found" /></div>
        ) : (
          <div className="grid-2" style={{ gridTemplateColumns: 'minmax(0, 1.6fr) minmax(0, 1fr)', alignItems: 'start' }}>
            <div className="stack">
              <section className="pane pane-pad">
                <div className="row" style={{ marginBottom: 14 }}>
                  <Tag value={t.status}>{label(t.status)}</Tag>
                  {t.escrow_status !== 'none' && <Tag value={t.escrow_status}>Escrow {label(t.escrow_status).toLowerCase()}</Tag>}
                  {t.is_sos && <Tag tone="danger">SOS</Tag>}
                  {t.payment_due && <Tag tone="warning">Payment due</Tag>}
                </div>
                <Facts
                  items={[
                    ['Amount', kobo(t.amount_minor)],
                    ['Our commission', t.commission_minor != null
                      ? `${kobo(t.commission_minor)}${data.commission_rate_bps != null ? ` (${(data.commission_rate_bps / 100).toFixed(1)}%)` : ''}`
                      : 'Not set yet'],
                    ['Provider gets', data.provider_net_minor != null ? kobo(data.provider_net_minor) : '—'],
                    ['Uses escrow', data.uses_escrow ? 'Yes' : 'No'],
                    ['Paid', t.paid_at ? dateTime(t.paid_at) : 'Not yet'],
                    ['Completed', t.completed_at ? dateTime(t.completed_at) : 'Not yet'],
                    ['Released to provider', data.released_at ? dateTime(data.released_at) : 'Not yet'],
                  ]}
                />
              </section>

              <section className="pane pane-pad">
                <div className="section-title"><h2>What was ordered</h2></div>
                <What kind={t.kind} d={data.details} />
              </section>

              <section className="pane pane-pad">
                <div className="section-title"><h2>Payments</h2></div>
                {data.payments.length === 0 ? (
                  <p className="muted">No payment attempts yet.</p>
                ) : (
                  <table className="table">
                    <thead><tr><th>Reference</th><th>Method</th><th>Status</th><th className="num">Amount</th><th>When</th></tr></thead>
                    <tbody>
                      {data.payments.map((p) => (
                        <tr key={p.reference}>
                          <td className="cell-sub">{p.reference}<br /><span className="faint">{label(p.gateway)}</span></td>
                          <td>{label(p.method)}</td>
                          <td><Tag value={p.status}>{label(p.status)}</Tag></td>
                          <td className="num">{kobo(p.amount_minor)}</td>
                          <td className="cell-sub">{dateTime(p.paid_at || p.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {data.refunds.length > 0 && (
                  <div className="note info" style={{ marginTop: 12 }}>
                    Refunded: {data.refunds.map((r) => `${kobo(r.amount_minor)} on ${date(r.created_at)} (${r.reason})`).join('; ')}
                  </div>
                )}
              </section>
            </div>

            <div className="stack">
              <Person title="Customer" p={data.customer} />
              <Person title="Provider" p={data.provider} />
              {!data.provider && (
                <section className="pane pane-pad"><p className="muted">No provider assigned yet.</p></section>
              )}
              <section className="pane pane-pad">
                <div className="section-title"><h2>Disputes</h2></div>
                {data.disputes.length === 0 ? (
                  <p className="muted">None.</p>
                ) : (
                  <div className="stack">
                    {data.disputes.map((d) => (
                      <Link key={d.id} to="/inbox?type=dispute" className="doc">
                        <span>
                          <strong>{d.ref}</strong> · {label(d.status)}
                          <br />
                          <small className="faint">{d.reason}{d.outcome ? ` · ${label(d.outcome)}` : ''}</small>
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </section>
              <section className="pane pane-pad">
                <div className="section-title"><h2>History</h2></div>
                <ol className="timeline">
                  {data.timeline.map((e, i) => (
                    <li key={i}>
                      <span>
                        <span className="cell-main">{e.label}</span>
                        <br />
                        <span className="cell-sub">{dateTime(e.at)}{e.by ? ` · ${e.by}` : ''}</span>
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
