import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { listings } from '../api/admin.js';
import { Photos } from '../components/Documents.jsx';
import { Band, Button, Confirm, Empty, ErrorNote, Facts, Skeleton, Tag, label, useToast } from '../components/ui.jsx';
import { fileUrl } from '../lib/files.js';
import { dateTime, kobo, num } from '../lib/format.js';
import { useLoad } from '../lib/useLoad.js';

const TYPE = { vehicle: 'Car', part: 'Part', mechanic_service: 'Mechanic service', insurance_product: 'Insurance' };

export default function ListingDetail() {
  const { id } = useParams();
  const toast = useToast();
  const { data: l, error, loading, reload, setData } = useLoad(() => listings.get(id), [id]);
  const [ask, setAsk] = useState(null);
  const attrs = l
    ? Object.entries(l.attributes || {}).filter(([, v]) => v !== null && v !== '' && typeof v !== 'object')
    : [];

  return (
    <>
      <Band title={l?.title || 'Listing'} sub={l ? `${l.ref} · ${TYPE[l.type] || label(l.type)}` : ' '} />
      <div className="page">
        <ErrorNote error={error} onRetry={reload} />
        {loading && !l ? (
          <div className="pane"><Skeleton rows={8} /></div>
        ) : !l ? (
          !error && <div className="pane"><Empty icon="tag" title="Listing not found" /></div>
        ) : (
          <div className="grid-2" style={{ gridTemplateColumns: 'minmax(0, 1.6fr) minmax(0, 1fr)', alignItems: 'start' }}>
            <div className="stack">
              <section className="pane pane-pad">
                <div className="section-title">
                  <h2>Photos</h2>
                  <span className="cell-sub">{l.images.length} photo{l.images.length === 1 ? '' : 's'}</span>
                </div>
                <Photos images={l.images} title={l.title} />
                {l.video_url && (
                  <p style={{ marginTop: 12 }}>
                    <a href={fileUrl(l.video_url)} target="_blank" rel="noreferrer">Watch the video</a>
                  </p>
                )}
              </section>
              <section className="pane pane-pad">
                <div className="section-title"><h2>Details</h2></div>
                <Facts
                  items={[
                    ['Price', kobo(l.price_minor)],
                    ['City', l.city || 'Not given'],
                    ['Posted', dateTime(l.created_at)],
                    ...(l.stock != null ? [['In stock', num(l.stock)]] : []),
                    ...(l.sku ? [['SKU', l.sku]] : []),
                    ...(l.vin ? [['VIN', l.vin]] : []),
                    ...attrs.map(([k, v]) => [label(k), typeof v === 'boolean' ? (v ? 'Yes' : 'No') : typeof v === 'number' && !/year/i.test(k) ? num(v) : label(String(v))]),
                  ]}
                />
                {l.fits?.length > 0 && (
                  <p className="cell-sub" style={{ marginTop: 12 }}>
                    Fits: {l.fits.map((f) => [f.make, f.model, f.year_from && `${f.year_from}–${f.year_to || ''}`].filter(Boolean).join(' ')).join('; ')}
                  </p>
                )}
                <h3 style={{ marginTop: 18, fontSize: 15 }}>Description</h3>
                <p style={{ whiteSpace: 'pre-wrap' }}>{l.description || <span className="muted">No description.</span>}</p>
                {l.disclosure && <p className="cell-sub">{l.disclosure}</p>}
              </section>
            </div>

            <div className="stack">
              <section className="pane pane-pad stack">
                <div className="row">
                  <Tag value={l.status}>{label(l.status)}</Tag>
                  {l.fraud_signals?.length > 0 && <Tag tone="danger">Possible fraud</Tag>}
                </div>
                {l.fraud_signals?.length > 0 && (
                  <div className="note danger">
                    Fraud checks flagged: {l.fraud_signals.map(label).join(', ')}.
                  </div>
                )}
                {l.rejection_reason && <div className="note warning">Reason given: {l.rejection_reason}</div>}
                {l.status === 'pending' && (
                  <>
                    <Button variant="primary" icon="check" onClick={() => setAsk('approve')}>Approve and publish</Button>
                    <Button variant="danger" onClick={() => setAsk('reject')}>Reject</Button>
                  </>
                )}
                {l.status === 'live' && <Button variant="danger" onClick={() => setAsk('down')}>Take down</Button>}
                {l.status === 'suspended' && <Button variant="primary" onClick={() => setAsk('restore')}>Put back on sale</Button>}
              </section>

              <section className="pane pane-pad">
                <div className="section-title"><h2>Seller</h2></div>
                <div className="row" style={{ flexWrap: 'nowrap', alignItems: 'center' }}>
                  {l.seller.logo_url && <img className="logo-box" src={fileUrl(l.seller.logo_url)} alt="" />}
                  <div>
                    <Link to={`/users/${l.seller.id}`} className="cell-main">{l.seller.name}</Link>
                    <div className="cell-sub">
                      {l.seller.verified ? 'Verified business' : 'Not verified'}
                      {l.seller.city ? ` · ${l.seller.city}` : ''}
                      {l.seller.review_count ? ` · ${l.seller.rating.toFixed(1)}★ (${l.seller.review_count})` : ''}
                    </div>
                  </div>
                </div>
              </section>

              {l.stats && (
                <section className="pane pane-pad">
                  <div className="section-title"><h2>Activity</h2></div>
                  <Facts items={Object.entries(l.stats).filter(([, v]) => typeof v === 'number').map(([k, v]) => [label(k), num(v)])} />
                </section>
              )}
            </div>
          </div>
        )}
      </div>

      <Confirm open={ask === 'approve'} title={`Publish “${l?.title}”?`} confirmLabel="Approve"
        onClose={() => setAsk(null)}
        onConfirm={async () => { setData(await listings.decide(l.id, true)); toast('Listing approved and live.'); }}>
        It goes live in the app and the seller is told.
      </Confirm>
      <Confirm open={ask === 'reject'} title={`Reject “${l?.title}”?`} confirmLabel="Reject" tone="danger"
        reason reasonRequired reasonLabel="What the seller needs to fix (they will see this)"
        onClose={() => setAsk(null)}
        onConfirm={async (reason) => { setData(await listings.decide(l.id, false, reason)); toast('Listing rejected. The seller was told why.'); }} />
      <Confirm open={ask === 'down'} title={`Take down “${l?.title}”?`} confirmLabel="Take down" tone="danger"
        reason reasonRequired reasonLabel="Reason (the seller will see this)"
        onClose={() => setAsk(null)}
        onConfirm={async (reason) => { setData(await listings.suspend(l.id, reason)); toast('Listing taken down.'); }}>
        It disappears from the app straight away.
      </Confirm>
      <Confirm open={ask === 'restore'} title={`Put “${l?.title}” back on sale?`} confirmLabel="Put back on sale"
        onClose={() => setAsk(null)}
        onConfirm={async () => { setData(await listings.reinstate(l.id)); toast('Listing is live again.'); }}>
        Customers can see and buy it again.
      </Confirm>
    </>
  );
}
