import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { users } from '../api/admin.js';
import { Avatar, Band, Empty, ErrorNote, Pager, Skeleton, Tag, label } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { ago, date } from '../lib/format.js';
import { useLoad } from '../lib/useLoad.js';

const ROLES = ['vehicle_owner', 'dealer', 'parts_provider', 'mechanic', 'haulage_provider', 'insurer', 'admin', 'support'];
const ACCOUNTS = [
  ['', 'Any account'],
  ['active', 'Active'],
  ['suspended', 'Suspended'],
  ['verification_pending', 'Waiting for verification'],
  ['verification_rejected', 'Verification rejected'],
  ['verification_not_submitted', 'Setup not finished (no documents)'],
];
const PAGE = 20;

/** Only show verification when it says something: providers waiting, verified or turned down. */
const KYC_TAG = {
  pending: <Tag tone="warning">Waiting for verification</Tag>,
  approved: <Tag tone="brand">Verified</Tag>,
  rejected: <Tag tone="danger">Verification rejected</Tag>,
};

function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

function People() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [account, setAccount] = useState('');
  const [page, setPage] = useState(1);
  const query = useDebounced(q);
  useEffect(() => setPage(1), [query, role, account]);
  const { data, error, loading, reload } = useLoad(
    () => users.list({ q: query, role, account, page, page_size: PAGE }),
    [query, role, account, page],
  );
  return (
    <div className="pane">
      <div className="toolbar">
        <label className="search">
          <Icon name="search" size={17} />
          <span className="sr-only">Search users</span>
          <input className="input" placeholder="Name, business, email or phone" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <select className="select" value={role} onChange={(e) => setRole(e.target.value)} aria-label="Role">
          <option value="">Any role</option>
          {ROLES.map((r) => <option key={r} value={r}>{label(r)}</option>)}
        </select>
        <select className="select" value={account} onChange={(e) => setAccount(e.target.value)} aria-label="Account">
          {ACCOUNTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
      {error && <div style={{ padding: 16 }}><ErrorNote error={error} onRetry={reload} /></div>}
      {loading && !data ? (
        <Skeleton rows={8} height={34} />
      ) : data?.items.length === 0 ? (
        <Empty icon="users" title="No one matches">Try a shorter search or clear the filters.</Empty>
      ) : data ? (
        <>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Person or business</th>
                  <th className="hide-sm">Uses AutoScope as</th>
                  <th>Status</th>
                  <th className="hide-sm">Last seen</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((u) => (
                  <tr key={u.id} className="clickable" onClick={() => navigate(`/users/${u.id}`)}>
                    <td>
                      <div className="row" style={{ flexWrap: 'nowrap' }}>
                        <Avatar name={u.business_name || u.full_name} />
                        <div>
                          <a className="cell-main" href={`/users/${u.id}`} onClick={(e) => e.preventDefault()} style={{ color: 'inherit', textDecoration: 'none' }}>
                            {u.business_name || u.full_name}
                          </a>
                          <div className="cell-sub">{u.email || u.phone}</div>
                          <div className="cell-sub show-sm">{u.roles.map(label).join(', ') || 'No role yet'}</div>
                        </div>
                      </div>
                    </td>
                    <td className="hide-sm">
                      {u.roles.map(label).join(', ') || 'No role yet'}
                      <div className="cell-sub">{u.city || 'City not given'}</div>
                    </td>
                    <td>
                      <div className="row" style={{ gap: 6 }}>
                        {u.status === 'suspended' ? <Tag tone="danger">Suspended</Tag> : <Tag tone="success">Active</Tag>}
                        {KYC_TAG[u.kyc_status]}
                      </div>
                    </td>
                    <td className="cell-sub hide-sm">
                      {u.last_active_at ? ago(u.last_active_at) : 'Never'}
                      <div>Joined {date(u.created_at)}</div>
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
  );
}

const SIGNALS = {
  suspended_listings: 'suspended listings',
  upheld_reports: 'upheld reports',
  disputes_lost: 'disputes lost',
  rejected_listings: 'rejected listings',
  fraud_flagged_listings: 'listings flagged for fraud',
};

function RiskFlags() {
  const navigate = useNavigate();
  const [days, setDays] = useState(90);
  const { data, error, loading, reload } = useLoad(() => users.riskFlags(days), [days]);
  return (
    <div className="pane">
      <div className="toolbar">
        <span style={{ flex: 1 }} />
        <select className="select" value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Period">
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
          <option value={365}>Last year</option>
        </select>
      </div>
      {error && <div style={{ padding: 16 }}><ErrorNote error={error} onRetry={reload} /></div>}
      {loading && !data ? (
        <Skeleton rows={6} height={34} />
      ) : data?.items.length === 0 ? (
        <Empty icon="shield" title="No risky accounts">No one has a pattern of suspended listings, upheld reports or lost disputes in this period.</Empty>
      ) : data ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Account</th>
                <th className="num">Score</th>
                <th>Why</th>
                <th>Account</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((f) => (
                <tr key={f.user_id} className="clickable" onClick={() => navigate(`/users/${f.user_id}`)}>
                  <td>
                    <div className="cell-main">{f.name}</div>
                    <div className="cell-sub">{f.ref}</div>
                  </td>
                  <td className="num"><Tag tone={f.score >= 5 ? 'danger' : 'warning'}>{f.score}</Tag></td>
                  <td>
                    {(f.reasons?.length ? f.reasons : Object.entries(f.signals).filter(([, n]) => n > 0).map(([k, n]) => `${n} ${SIGNALS[k] || label(k)}`)).join(' · ')}
                  </td>
                  <td><Tag value={f.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}

function Staff() {
  const navigate = useNavigate();
  const { data, error, loading, reload } = useLoad(async () => {
    const [a, s] = await Promise.all([users.list({ role: 'admin', page_size: 100 }), users.list({ role: 'support', page_size: 100 })]);
    const seen = new Map();
    for (const u of [...a.items, ...s.items]) seen.set(u.id, u);
    return [...seen.values()];
  }, []);
  return (
    <div className="pane">
      <div className="toolbar">
        <p className="muted">
          <b>Super admin</b> can do everything. <b>Support</b> can do everything except Money and staff access. To add someone, open their account from Users and choose “Make Support staff” or “Make Super admin”. To take access away, open them and choose “Remove staff access”.
        </p>
      </div>
      {error && <div style={{ padding: 16 }}><ErrorNote error={error} onRetry={reload} /></div>}
      {loading && !data ? (
        <Skeleton rows={4} height={34} />
      ) : data?.length === 0 ? (
        <Empty icon="users" title="No staff yet" />
      ) : data ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Role</th>
                <th>Email</th>
                <th>Account</th>
                <th>Last seen</th>
              </tr>
            </thead>
            <tbody>
              {data.map((u) => (
                <tr key={u.id} className="clickable" onClick={() => navigate(`/users/${u.id}`)}>
                  <td>
                    <div className="row" style={{ flexWrap: 'nowrap' }}>
                      <Avatar name={u.full_name} />
                      <span className="cell-main">{u.full_name}</span>
                    </div>
                  </td>
                  <td><Tag tone="brand">{u.roles.includes('admin') ? 'Super admin' : 'Support'}</Tag></td>
                  <td>{u.email || '—'}</td>
                  <td><Tag value={u.status} /></td>
                  <td className="cell-sub">{u.last_active_at ? ago(u.last_active_at) : 'Never'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}

export default function Users() {
  return (
    <>
      <Band title="Users" sub="Everyone with an AutoScope account. Open someone to manage their account." />
      <div className="page">
        <People />
      </div>
    </>
  );
}

export function RiskFlagsPage() {
  return (
    <>
      <Band title="Risk flags" sub="Accounts with repeated trouble: taken-down listings, upheld reports, lost disputes." />
      <div className="page">
        <RiskFlags />
      </div>
    </>
  );
}

export function StaffPage() {
  return (
    <>
      <Band title="Staff" sub="People who can sign in to this console, and what they can do." />
      <div className="page">
        <Staff />
      </div>
    </>
  );
}
