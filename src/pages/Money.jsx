import { useState } from 'react';
import { Link } from 'react-router-dom';
import { finance, overview } from '../api/admin.js';
import { Band, Button, Chips, Confirm, Empty, ErrorNote, Field, Skeleton, Tag, label, useToast } from '../components/ui.jsx';
import { CATEGORY, SalesByCategory, SalesPerDay } from '../components/SalesCharts.jsx';
import { date, kobo, koboShort, num } from '../lib/format.js';
import { useLoad } from '../lib/useLoad.js';


function Sales() {
  const [days, setDays] = useState(30);
  const { data: o, error, loading, reload } = useLoad(() => overview(days), [days]);
  return (
    <>
      <div className="spread">
        <h2 className="section-title" style={{ margin: 0 }}>Sales</h2>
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
          <Skeleton rows={3} height={40} />
        ) : o ? (
          <dl className="figures" style={{ margin: 0 }}>
            <div className="figure">
              <dt>Sales</dt>
              <dd>{kobo(o.gmv_minor)}<small>{num(o.orders_paid)} paid orders</small></dd>
            </div>
            <div className="figure">
              <dt>Our commission</dt>
              <dd>{kobo(o.commission_minor)}<small>in this period</small></dd>
            </div>
            <div className="figure">
              <dt>Held in escrow</dt>
              <dd>{kobo(o.escrow_held_minor)}<small>right now</small></dd>
            </div>
            <div className="figure">
              <dt>All-time sales</dt>
              <dd>{koboShort(o.gmv_all_time_minor)}<small>since launch</small></dd>
            </div>
          </dl>
        ) : null}
      </div>
      {o && (
        <div className="overview-grid">
          <section className="pane pane-pad">
            <h3 className="card-title">Sales per day</h3>
            <SalesPerDay series={o.gmv_series || []} />
          </section>
          <section className="pane pane-pad">
            <h3 className="card-title">By category</h3>
            <SalesByCategory byCategory={o.gmv_by_category} />
          </section>
        </div>
      )}
    </>
  );
}

function Commissions() {
  const toast = useToast();
  const { data, error, loading, reload, setData } = useLoad(finance.commissions, []);
  const [edit, setEdit] = useState(null);
  return (
    <section className="pane">
      <div className="pane-head">
        <div>
          <h2>Commission</h2>
          <p>What AutoScope keeps from each sale, per category.</p>
        </div>
      </div>
      {error && <div style={{ padding: 16 }}><ErrorNote error={error} onRetry={reload} /></div>}
      {loading && !data ? (
        <Skeleton rows={5} />
      ) : data ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Category</th>
                <th className="num">Rate</th>
                <th className="num">Cap per sale</th>
                <th>Paid through escrow</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.map((c) => (
                <tr key={c.category}>
                  <td className="cell-main">{CATEGORY[c.category] || label(c.category)}</td>
                  <td className="num">{(c.rate_bps / 100).toFixed(2).replace(/\.?0+$/, '')}%</td>
                  <td className="num">{c.cap_minor ? kobo(c.cap_minor) : 'No cap'}</td>
                  <td>{c.uses_escrow ? 'Yes' : 'No'}</td>
                  <td className="num">
                    <Button size="sm" variant="quiet" onClick={() => setEdit({ ...c, rate: String(c.rate_bps / 100), cap: c.cap_minor ? String(c.cap_minor / 100) : '' })}>
                      Change
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <Confirm
        open={Boolean(edit)}
        title={`Commission for ${edit ? CATEGORY[edit.category] || label(edit.category) : ''}`}
        confirmLabel="Save"
        onClose={() => setEdit(null)}
        onConfirm={async () => {
          const rate = Number(edit.rate);
          if (!(rate >= 0 && rate <= 50)) throw new Error('Rate must be between 0% and 50%.');
          const saved = await finance.setCommission(edit.category, {
            rate_bps: Math.round(rate * 100),
            cap_minor: edit.cap ? Math.round(Number(edit.cap) * 100) : null,
            uses_escrow: edit.uses_escrow,
          });
          setData((list) => list.map((c) => (c.category === saved.category ? saved : c)));
          toast('Commission saved. It applies to new orders.');
        }}
      >
        {edit && (
          <div className="stack" style={{ color: 'var(--ink)' }}>
            <Field label="Rate (%)">
              <input className="input" inputMode="decimal" value={edit.rate} onChange={(e) => setEdit({ ...edit, rate: e.target.value })} />
            </Field>
            <Field label="Cap per sale (₦)" hint="Leave empty for no cap.">
              <input className="input" inputMode="numeric" value={edit.cap} onChange={(e) => setEdit({ ...edit, cap: e.target.value.replace(/[^\d.]/g, '') })} />
            </Field>
            <label className="check">
              <input type="checkbox" checked={edit.uses_escrow} onChange={(e) => setEdit({ ...edit, uses_escrow: e.target.checked })} />
              Hold the money in escrow until the job is done
            </label>
            <p className="faint">Orders already placed keep the old rate.</p>
          </div>
        )}
      </Confirm>
    </section>
  );
}

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function PayoutSettings() {
  const toast = useToast();
  const { data, error, loading, reload, setData } = useLoad(finance.payoutSettings, []);
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const f = form || data;
  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setSaveError(null);
    try {
      const saved = await finance.setPayoutSettings({
        frequency: f.frequency,
        payout_weekday: Number(f.payout_weekday),
        hold_days: Number(f.hold_days),
        min_payout_minor: Math.round(Number(f.min_naira ?? f.min_payout_minor / 100) * 100),
        max_cancel_fee_bps: Math.round(Number(f.cancel_pct ?? f.max_cancel_fee_bps / 100) * 100),
      });
      setData(saved);
      setForm(null);
      toast('Payout schedule saved.');
    } catch (err) {
      setSaveError(err);
    } finally {
      setBusy(false);
    }
  }
  const set = (k) => (e) => setForm({ ...f, [k]: e.target.value });
  return (
    <section className="pane">
      <div className="pane-head">
        <div>
          <h2>Payout schedule</h2>
          <p>When providers get paid what they’ve earned.</p>
        </div>
      </div>
      {error && <div style={{ padding: 16 }}><ErrorNote error={error} onRetry={reload} /></div>}
      {loading && !data ? (
        <Skeleton rows={4} />
      ) : f ? (
        <form className="pane-pad stack" onSubmit={save}>
          <div className="form-grid">
            <Field label="How often">
              <select className="select" value={f.frequency} onChange={set('frequency')}>
                <option value="weekly">Every week</option>
                <option value="biweekly">Every two weeks</option>
                <option value="monthly">Every month</option>
              </select>
            </Field>
            <Field label="Payday">
              <select className="select" value={f.payout_weekday} onChange={set('payout_weekday')}>
                {WEEKDAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
              </select>
            </Field>
            <Field label="Hold earnings for (days)" hint="Time for buyers to raise a problem.">
              <input className="input" inputMode="numeric" value={f.hold_days} onChange={set('hold_days')} />
            </Field>
            <Field label="Smallest payout (₦)">
              <input className="input" inputMode="numeric" value={f.min_naira ?? f.min_payout_minor / 100} onChange={set('min_naira')} />
            </Field>
            <Field label="Highest cancellation fee (%)">
              <input className="input" inputMode="decimal" value={f.cancel_pct ?? f.max_cancel_fee_bps / 100} onChange={set('cancel_pct')} />
            </Field>
          </div>
          <ErrorNote error={saveError} />
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            {form && <Button variant="quiet" onClick={() => setForm(null)}>Undo changes</Button>}
            <Button type="submit" busy={busy} disabled={!form}>Save schedule</Button>
          </div>
        </form>
      ) : null}
    </section>
  );
}

function Payouts() {
  const toast = useToast();
  const [status, setStatus] = useState('scheduled');
  const { data, error, loading, reload } = useLoad(() => finance.payouts({ status, page_size: 100 }), [status]);
  const [ask, setAsk] = useState(null);
  const [job, setJob] = useState(null);
  return (
    <section className="pane">
      <div className="pane-head">
        <div>
          <h2>Payouts</h2>
          <p>Money going out to providers’ bank accounts.</p>
        </div>
        <div className="row">
          <Button size="sm" onClick={() => setJob('escrow')}>Release finished escrow now</Button>
          <Button size="sm" onClick={() => setJob('payouts')}>Schedule payouts now</Button>
        </div>
      </div>
      <div className="toolbar">
        <Chips
          label="Payout status"
          value={status}
          onChange={setStatus}
          items={[
            { value: 'scheduled', label: 'Scheduled' },
            { value: 'on_hold', label: 'On hold' },
            { value: 'paid', label: 'Paid' },
            { value: 'failed', label: 'Failed' },
          ]}
        />
      </div>
      {error && <div style={{ padding: 16 }}><ErrorNote error={error} onRetry={reload} /></div>}
      {loading && !data ? (
        <Skeleton rows={5} height={30} />
      ) : data?.items.length === 0 ? (
        <Empty icon="wallet" title={`No ${label(status).toLowerCase()} payouts`} />
      ) : data ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Provider</th>
                <th className="num">Amount</th>
                <th className="num">Orders</th>
                <th>Bank</th>
                <th>{status === 'paid' ? 'Paid' : 'Due'}</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.items.map((p) => (
                <tr key={p.id}>
                  <td><Link to={`/users/${p.provider_id}`}>Open provider</Link></td>
                  <td className="num cell-main">{kobo(p.amount_minor)}</td>
                  <td className="num">{p.transactions_count}</td>
                  <td>{p.bank_name || <span className="faint">No bank yet</span>}</td>
                  <td>{date(p.paid_at || p.due_date)}</td>
                  <td>
                    <Tag value={p.status} />
                    {p.failure_reason && <div className="cell-sub">{p.failure_reason}</div>}
                  </td>
                  <td className="num">
                    {p.status === 'scheduled' && <Button size="sm" variant="quiet" onClick={() => setAsk({ p, action: 'hold' })}>Hold</Button>}
                    {p.status === 'on_hold' && <Button size="sm" variant="quiet" onClick={() => setAsk({ p, action: 'release' })}>Release</Button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <Confirm
        open={Boolean(ask)}
        title={ask?.action === 'hold' ? `Hold this ${ask && kobo(ask.p.amount_minor)} payout?` : `Release this ${ask && kobo(ask.p.amount_minor)} payout?`}
        confirmLabel={ask?.action === 'hold' ? 'Hold payout' : 'Release payout'}
        tone={ask?.action === 'hold' ? 'danger' : 'primary'}
        onClose={() => setAsk(null)}
        onConfirm={async () => {
          await (ask.action === 'hold' ? finance.hold(ask.p.id) : finance.release(ask.p.id));
          toast(ask.action === 'hold' ? 'Payout on hold.' : 'Payout released to the next run.');
          reload();
        }}
      >
        {ask?.action === 'hold' ? 'It won’t go out until you release it.' : 'It goes out with the next payout run.'}
      </Confirm>
      <Confirm
        open={Boolean(job)}
        title={job === 'escrow' ? 'Release finished escrow now?' : 'Schedule payouts now?'}
        confirmLabel="Run now"
        onClose={() => setJob(null)}
        onConfirm={async () => {
          const res = await (job === 'escrow' ? finance.runEscrowRelease() : finance.runSchedulePayouts());
          toast(`${job === 'escrow' ? 'Released' : 'Scheduled'} ${num(res.processed)} ${res.processed === 1 ? 'item' : 'items'}.`);
          reload();
        }}
      >
        {job === 'escrow'
          ? 'Money for completed jobs whose hold period is over moves to the providers’ balances. This normally runs on its own every day.'
          : 'Providers’ balances are grouped into payouts for the next payday. This normally runs on its own.'}
      </Confirm>
    </section>
  );
}

export default function Money() {
  return (
    <>
      <Band title="Money" sub="Sales, commission and payouts. Only Super admins see this page." />
      <div className="page">
        <Sales />
        <Payouts />
        <Commissions />
        <PayoutSettings />
      </div>
    </>
  );
}
