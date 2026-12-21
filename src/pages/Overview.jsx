import { useState } from 'react';
import { Link } from 'react-router-dom';
import { overview } from '../api/admin.js';
import { useAuth } from '../auth/AuthContext.jsx';
import Icon from '../components/Icon.jsx';
import { SalesByCategory, SalesPerDay } from '../components/SalesCharts.jsx';
import { Chips, Empty, ErrorNote, Skeleton, ThemeToggle } from '../components/ui.jsx';
import { useCounts, waiting } from '../lib/counts.jsx';
import { ago, kobo, koboShort, num } from '../lib/format.js';
import { useLoad } from '../lib/useLoad.js';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

/** Each queue that needs a person, where it leads, and what one item means. */
const WORK = [
  { key: 'sos', label: 'SOS tows without help', icon: 'siren', to: '/inbox?type=sos', alarm: true },
  { key: 'disputes_open', label: 'Disputes to settle', icon: 'scale', to: '/inbox?type=dispute' },
  { key: 'kyc_pending', label: 'Providers to verify', icon: 'shield', to: '/inbox?type=kyc' },
  { key: 'listings_pending', label: 'Listings to review', icon: 'tag', to: '/inbox?type=listing' },
  { key: 'reports_open', label: 'Reports to look at', icon: 'flag', to: '/inbox?type=report' },
  { key: 'flagged_users', label: 'Accounts with risk flags', icon: 'alert', to: '/risk' },
];

export default function Overview() {
  const { user, isSuper } = useAuth();
  const { counts } = useCounts();
  const [days, setDays] = useState(30);
  const { data: o, error, loading, reload } = useLoad(() => overview(days), [days]);
  const total = waiting(counts);
  const firstName = (user.full_name || '').split(' ')[0];
  const queue = counts ? { ...counts.overview?.queues, sos: counts.sos } : null;

  return (
    <>
      <section className="hero">
        <div className="hero-row">
          <div>
            <h1>
              {greeting()}, {firstName}
            </h1>
            <p>
              {total == null ? (
                'Checking what needs you…'
              ) : total === 0 ? (
                'Nothing is waiting for a decision. Everything is up to date.'
              ) : (
                <>
                  <strong>{num(total)}</strong> {total === 1 ? 'case is' : 'cases are'} waiting for a decision
                  {counts?.sos > 0 && (
                    <>
                      , including <strong>{counts.sos} SOS</strong>
                    </>
                  )}
                  .
                </>
              )}
            </p>
          </div>
          <div className="hero-actions">
            <Link className="btn btn-primary" to="/inbox">
              Open the inbox
              <Icon name="chevronRight" size={18} />
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </section>

      <div className="page">
        <div className="spread">
          <h2 className="section-title" style={{ margin: 0 }}>The marketplace</h2>
          <Chips
            label="Period"
            value={days}
            onChange={setDays}
            items={[{ value: 7, label: '7 days' }, { value: 30, label: '30 days' }, { value: 90, label: '90 days' }]}
          />
        </div>
        <ErrorNote error={error} onRetry={reload} />
        <div className="pane">
          {loading && !o ? (
            <Skeleton rows={2} height={44} />
          ) : o ? (
            <dl className="figures" style={{ margin: 0 }}>
              <div className="figure">
                <dt>Users</dt>
                <dd>
                  {num(o.users.total)}
                  <small>{num(o.users.new)} joined in {days} days</small>
                </dd>
              </div>
              <div className="figure">
                <dt>Live listings</dt>
                <dd>
                  {num(o.listings_live)}
                  <small>{num(o.queues.listings_pending)} waiting for review</small>
                </dd>
              </div>
              <div className="figure">
                <dt>Paid orders</dt>
                <dd>
                  {num(o.orders_paid)}
                  <small>in {days} days</small>
                </dd>
              </div>
              <div className="figure">
                <dt>Suspended accounts</dt>
                <dd>
                  {num(o.users.suspended)}
                  <small>{num(o.open_sos)} open SOS right now</small>
                </dd>
              </div>
            </dl>
          ) : null}
        </div>

        {isSuper && o && (
          <>
            <div className="pane">
              <dl className="figures" style={{ margin: 0 }}>
                <div className="figure">
                  <dt>Sales</dt>
                  <dd>
                    {kobo(o.gmv_minor)}
                    <small>in {days} days</small>
                  </dd>
                </div>
                <div className="figure">
                  <dt>Our commission</dt>
                  <dd>
                    {kobo(o.commission_minor)}
                    <small>in {days} days</small>
                  </dd>
                </div>
                <div className="figure">
                  <dt>Held in escrow</dt>
                  <dd>
                    {kobo(o.escrow_held_minor)}
                    <small>right now</small>
                  </dd>
                </div>
                <div className="figure">
                  <dt>All-time sales</dt>
                  <dd>
                    {koboShort(o.gmv_all_time_minor)}
                    <small>since launch</small>
                  </dd>
                </div>
              </dl>
            </div>
          </>
        )}

        <div className="overview-grid">
          <section className="pane">
            <div className="pane-head">
              <h2>Waiting for a decision</h2>
            </div>
            {!queue ? (
              <Skeleton rows={6} height={30} />
            ) : (
              <ul className="work-list">
                {WORK.map((w) => {
                  const n = queue[w.key] || 0;
                  return (
                    <li key={w.key}>
                      <Link to={w.to} className={n === 0 ? 'work-row quiet' : 'work-row'}>
                        <span className={w.alarm && n > 0 ? 'queue-icon alarm' : 'queue-icon'}>
                          <Icon name={w.icon} size={17} />
                        </span>
                        <span className="work-label">{w.label}</span>
                        <span className="work-count">{n === 0 ? 'None' : num(n)}</span>
                        <Icon name="chevronRight" size={16} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="pane">
            <div className="pane-head">
              <h2>Recent staff actions</h2>
              <Link to="/audit" className="btn btn-quiet btn-sm">
                Audit log
              </Link>
            </div>
            {loading && !o ? (
              <Skeleton rows={6} height={22} />
            ) : !o?.recent_actions?.length ? (
              <Empty icon="log" title="No staff actions yet">Approvals, suspensions and payouts show up here.</Empty>
            ) : (
              <ul className="activity">
                {o.recent_actions.slice(0, 8).map((a, i) => (
                  <li key={i}>
                    <span className="activity-text">
                      <b>{a.actor || 'System'}</b> {a.action.charAt(0).toLowerCase() + a.action.slice(1)}
                      {a.target && <span className="muted"> · {a.target}</span>}
                    </span>
                    <span className="faint">{ago(a.at)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {isSuper && o && (
          <>
            <div className="overview-grid">
              <section className="pane pane-pad">
                <h3 className="card-title">Sales per day</h3>
                <SalesPerDay series={o.gmv_series || []} />
              </section>
              <section className="pane pane-pad">
                <h3 className="card-title">Sales by category</h3>
                <SalesByCategory byCategory={o.gmv_by_category} />
              </section>
            </div>
          </>
        )}
      </div>
    </>
  );
}
