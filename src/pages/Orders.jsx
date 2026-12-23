import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { transactions } from '../api/admin.js';
import Icon from '../components/Icon.jsx';
import { Band, Empty, ErrorNote, Pager, Skeleton, Tag, label } from '../components/ui.jsx';
import { dateTime, kobo } from '../lib/format.js';
import { useLoad } from '../lib/useLoad.js';

const KINDS = [
  ['', 'Everything'],
  ['parts_order', 'Parts orders'],
  ['vehicle_sale', 'Car sales'],
  ['service_booking', 'Mechanic bookings'],
  ['haulage_job', 'Tow jobs'],
  ['policy_purchase', 'Insurance'],
];
const PAGE = 20;

export default function Orders() {
  const navigate = useNavigate();
  const [kind, setKind] = useState('');
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  useEffect(() => {
    const t = setTimeout(() => setQuery(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);
  useEffect(() => setPage(1), [kind, status, query]);
  const { data, error, loading, reload } = useLoad(
    () => transactions({ kind, status, q: query, page, page_size: PAGE }),
    [kind, status, query, page],
  );
  return (
    <>
      <Band title="Orders and jobs" sub="Every sale, booking, tow job and policy, with where its money is." />
      <div className="page">
        <div className="pane">
          <div className="toolbar">
            <label className="search">
              <Icon name="search" size={17} />
              <span className="sr-only">Search by reference</span>
              <input className="input" placeholder="Reference, e.g. JOB-80056" value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
            <select className="select" value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Kind">
              {KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            <select className="select" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
              <option value="">Any status</option>
              {['pending', 'confirmed', 'in_progress', 'en_route', 'shipped', 'delivered', 'in_escrow', 'active', 'completed', 'declined', 'cancelled'].map((s) => (
                <option key={s} value={s}>{label(s)}</option>
              ))}
            </select>
          </div>
          {error && <div style={{ padding: 16 }}><ErrorNote error={error} onRetry={reload} /></div>}
          {loading && !data ? (
            <Skeleton rows={8} height={34} />
          ) : data?.items.length === 0 ? (
            <Empty icon="list" title="Nothing here yet">Orders and jobs show up here once customers start paying through the app.</Empty>
          ) : data ? (
            <>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Reference</th>
                      <th>Kind</th>
                      <th>Status</th>
                      <th>Escrow</th>
                      <th className="num">Amount</th>
                      <th className="num">Our cut</th>
                      <th>Created</th>
                      <th>People</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((t) => (
                      <tr key={t.id} className="clickable" onClick={() => navigate(`/orders/${t.ref}`)}>
                        <td>
                          <Link to={`/orders/${t.ref}`} className="cell-main" onClick={(e) => e.stopPropagation()}>{t.ref}</Link>
                          {t.is_sos && <Tag tone="danger">SOS</Tag>}
                        </td>
                        <td>{KINDS.find(([v]) => v === t.kind)?.[1] || label(t.kind)}</td>
                        <td><Tag value={t.status} /></td>
                        <td>{t.escrow_status === 'none' ? <span className="faint">—</span> : <Tag value={t.escrow_status} />}</td>
                        <td className="num">{kobo(t.amount_minor)}</td>
                        <td className="num">{t.commission_minor ? kobo(t.commission_minor) : '—'}</td>
                        <td className="cell-sub">{dateTime(t.created_at)}</td>
                        <td className="cell-sub">
                          <Link to={`/users/${t.customer_id}`} onClick={(e) => e.stopPropagation()}>Customer</Link>
                          {t.provider_id && (
                            <>
                              {' · '}
                              <Link to={`/users/${t.provider_id}`} onClick={(e) => e.stopPropagation()}>Provider</Link>
                            </>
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
    </>
  );
}
