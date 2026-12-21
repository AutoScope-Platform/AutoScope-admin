import { useEffect, useState } from 'react';
import { audit } from '../api/admin.js';
import { useAuth } from '../auth/AuthContext.jsx';
import Icon from '../components/Icon.jsx';
import { Band, Button, Chips, Empty, ErrorNote, Pager, Skeleton, Tag, useToast } from '../components/ui.jsx';
import { dateTime } from '../lib/format.js';
import { useLoad } from '../lib/useLoad.js';

const PAGE = 25;

export default function AuditLog() {
  const { isSuper } = useAuth();
  const toast = useToast();
  const [category, setCategory] = useState('');
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setQuery(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);
  useEffect(() => setPage(1), [category, query, from, to]);
  const filters = { category, q: query, date_from: from, date_to: to };
  const { data, error, loading, reload } = useLoad(
    () => audit.list({ ...filters, page, page_size: PAGE }),
    [category, query, from, to, page],
  );

  async function exportCsv() {
    setExporting(true);
    try {
      await audit.exportCsv(filters);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setExporting(false);
    }
  }

  return (
    <>
      <Band
        title="Audit log"
        sub="Every sign-in and every staff action, newest first. Entries can’t be edited or deleted."
        actions={isSuper && <Button variant="secondary" icon="download" busy={exporting} onClick={exportCsv}>Download CSV</Button>}
      />
      <div className="page">
        <div className="pane">
          <div className="toolbar">
            <Chips
              label="Kind"
              value={category}
              onChange={setCategory}
              items={[{ value: '', label: 'Everything' }, { value: 'admin', label: 'Staff actions' }, { value: 'auth', label: 'Sign-ins' }]}
            />
            <label className="search">
              <Icon name="search" size={17} />
              <span className="sr-only">Search the log</span>
              <input className="input" placeholder="Person, action or item" value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
            <input className="input" type="date" style={{ width: 'auto' }} value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
            <input className="input" type="date" style={{ width: 'auto' }} value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" />
          </div>
          {error && <div style={{ padding: 16 }}><ErrorNote error={error} onRetry={reload} /></div>}
          {loading && !data ? (
            <Skeleton rows={10} height={26} />
          ) : data?.items.length === 0 ? (
            <Empty icon="log" title="Nothing matches">Try a wider date range or clear the search.</Empty>
          ) : data ? (
            <>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>When</th>
                      <th>Who</th>
                      <th>What</th>
                      <th>On</th>
                      <th>Kind</th>
                      <th>IP address</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((e) => (
                      <tr key={e.id}>
                        <td className="cell-sub" style={{ whiteSpace: 'nowrap' }}>{dateTime(e.created_at)}</td>
                        <td className="cell-main">{e.actor_name || 'System'}</td>
                        <td>{e.action}</td>
                        <td className="muted">{e.target || '—'}</td>
                        <td><Tag tone={e.category === 'auth' ? 'plain' : 'brand'}>{e.category === 'auth' ? 'Sign-in' : 'Staff'}</Tag></td>
                        <td className="cell-sub">{e.ip_address || '—'}</td>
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
