import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { listings } from '../api/admin.js';
import { Band, Button, Chips, Confirm, Empty, ErrorNote, Pager, Skeleton, Tag, label, useToast } from '../components/ui.jsx';
import { fileUrl } from '../lib/files.js';
import { date, kobo } from '../lib/format.js';
import { useLoad } from '../lib/useLoad.js';

const TYPE = { vehicle: 'Car', part: 'Part', mechanic_service: 'Mechanic service', insurance_product: 'Insurance' };
const STATUSES = ['live', 'pending', 'suspended', 'rejected', 'sold'];
const PAGE = 20;

export default function Listings() {
  const toast = useToast();
  const navigate = useNavigate();
  const [status, setStatus] = useState('live');
  const [flagged, setFlagged] = useState(false);
  const [page, setPage] = useState(1);
  const [takeDown, setTakeDown] = useState(null);
  useEffect(() => setPage(1), [status, flagged]);
  const { data, error, loading, reload } = useLoad(
    () => listings.list({ status, flagged: flagged || undefined, page, page_size: PAGE }),
    [status, flagged, page],
  );
  const counts = data?.counts || {};
  return (
    <>
      <Band
        title="Listings"
        sub="Every car, part, service and insurance product. New ones are reviewed in the inbox."
      />
      <div className="page">
        <div className="spread">
          <Chips
            label="Status"
            value={status}
            onChange={setStatus}
            items={STATUSES.map((s) => ({ value: s, label: label(s), count: counts[s] ?? null }))}
          />
          <label className="check">
            <input type="checkbox" checked={flagged} onChange={(e) => setFlagged(e.target.checked)} />
            Only possible fraud
          </label>
        </div>
        <div className="pane">
          {error && <div style={{ padding: 16 }}><ErrorNote error={error} onRetry={reload} /></div>}
          {loading && !data ? (
            <Skeleton rows={8} height={34} />
          ) : data?.items.length === 0 ? (
            <Empty icon="tag" title={`No ${label(status).toLowerCase()} listings`}>
              {flagged ? 'None of them were flagged by the fraud checks.' : 'Try another status.'}
            </Empty>
          ) : data ? (
            <>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Listing</th>
                      <th>Seller</th>
                      <th className="num">Price</th>
                      <th>Posted</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((l) => (
                      <tr key={l.id} className="clickable" onClick={() => navigate(`/listings/${l.id}`)}>
                        <td>
                          <div className="row" style={{ flexWrap: 'nowrap' }}>
                            {l.images?.[0] ? (
                              <img src={fileUrl(l.images[0].thumb_url || l.images[0].url)} alt="" width="52" height="40" style={{ objectFit: 'cover', borderRadius: 8, flex: 'none', background: 'var(--ground-deep)' }} loading="lazy" />
                            ) : null}
                            <div>
                              <Link to={`/listings/${l.id}`} className="cell-main" onClick={(e) => e.stopPropagation()}>{l.title}</Link>
                              <div className="cell-sub">
                                {TYPE[l.type] || label(l.type)} · {l.ref}
                                {l.city ? ` · ${l.city}` : ''}
                              </div>
                              {l.fraud_signals?.length > 0 && <Tag tone="danger">Possible fraud</Tag>}
                              {l.rejection_reason && <div className="cell-sub">Reason: {l.rejection_reason}</div>}
                            </div>
                          </div>
                        </td>
                        <td>{l.seller ? <Link to={`/users/${l.seller.id}`} onClick={(e) => e.stopPropagation()}>{l.seller.name}</Link> : '—'}</td>
                        <td className="num">{l.price_minor != null ? kobo(l.price_minor) : '—'}</td>
                        <td className="cell-sub">{date(l.created_at)}</td>
                        <td className="num" onClick={(e) => e.stopPropagation()}>
                          {l.status === 'live' && (
                            <Button size="sm" variant="danger" onClick={() => setTakeDown(l)}>
                              Take down
                            </Button>
                          )}
                          {l.status === 'pending' && (
                            <Link className="btn btn-sm btn-quiet" to={`/listings/${l.id}`}>
                              Review
                            </Link>
                          )}
                          {l.status === 'suspended' && (
                            <Button size="sm" onClick={async () => { await listings.reinstate(l.id); toast('Listing is live again.'); reload(); }}>
                              Put back on sale
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pager page={page} pageSize={PAGE} total={data.total} onPage={setPage} />
            </>
          ) : null}
        </div>
      </div>
      <Confirm
        open={Boolean(takeDown)}
        title={`Take down “${takeDown?.title}”?`}
        confirmLabel="Take down"
        tone="danger"
        reason
        reasonRequired
        reasonLabel="Reason (the seller will see this)"
        onClose={() => setTakeDown(null)}
        onConfirm={async (reason) => {
          await listings.suspend(takeDown.id, reason);
          toast('Listing taken down. The seller was told why.');
          reload();
        }}
      >
        It disappears from the app straight away.
      </Confirm>
    </>
  );
}
