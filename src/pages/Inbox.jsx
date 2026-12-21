import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { disputes, kyc, listings, reports, sos } from '../api/admin.js';
import Icon from '../components/Icon.jsx';
import { Band, Button, Chips, Empty, ErrorNote, Skeleton, label, useToast } from '../components/ui.jsx';
import { useCounts } from '../lib/counts.jsx';
import { ago, cx, koboShort, num } from '../lib/format.js';
import { useLoad } from '../lib/useLoad.js';
import { DisputeCase, KycCase, ListingCase, ReportCase, SosCase } from './inbox-cases.jsx';

export const TYPES = {
  sos: { label: 'SOS tow', plural: 'SOS tows', icon: 'siren' },
  dispute: { label: 'Dispute', plural: 'Disputes', icon: 'scale' },
  kyc: { label: 'Verification', plural: 'Verifications', icon: 'shield' },
  listing: { label: 'New listing', plural: 'Listings', icon: 'tag' },
  report: { label: 'Report', plural: 'Reports', icon: 'flag' },
};

const LISTING_TYPE = { vehicle: 'Car', part: 'Part', mechanic_service: 'Service', insurance_product: 'Insurance' };

/** Everything that needs a person, in one list: SOS first, then high-priority disputes, then oldest first. */
async function loadQueue() {
  const [k, l, r, open, investigating, s] = await Promise.all([
    kyc.list({ status: 'pending', page_size: 100 }),
    listings.list({ status: 'pending', page_size: 100 }),
    reports.list({ status: 'open', page_size: 100 }),
    disputes.list({ status: 'open', page_size: 100 }),
    disputes.list({ status: 'investigating', page_size: 100 }),
    sos(),
  ]);
  const items = [
    ...s.map((j) => ({
      key: `sos:${j.job_id}`, type: 'sos', id: j.job_id, raw: j, urgent: true,
      title: j.pickup_address || j.ref, meta: `${j.customer} · waiting ${j.waiting_minutes} min`,
      at: new Date(Date.now() - j.waiting_minutes * 60_000).toISOString(),
    })),
    ...[...open.items, ...investigating.items].map((d) => ({
      key: `dispute:${d.id}`, type: 'dispute', id: d.id, raw: d, urgent: d.priority === 'high',
      title: d.reason, meta: `${d.ref} · ${koboShort(d.escrow_amount_minor)} held`, at: d.created_at,
    })),
    ...k.items.map((x) => ({
      key: `kyc:${x.id}`, type: 'kyc', id: x.id, raw: x,
      title: x.provider_name, meta: `${x.roles.map(label).join(', ')}${x.city ? ` · ${x.city}` : ''}`, at: x.submitted_at,
      flag: x.id_check_status === 'flagged',
    })),
    ...l.items.map((x) => ({
      key: `listing:${x.id}`, type: 'listing', id: x.id, raw: x,
      title: x.title, meta: `${LISTING_TYPE[x.type] || label(x.type)} · ${x.seller?.name || 'Seller'}`, at: x.created_at,
      flag: x.fraud_signals?.length > 0,
    })),
    ...r.items.map((x) => ({
      key: `report:${x.id}`, type: 'report', id: x.id, raw: x,
      title: label(x.reason), meta: `${label(x.target_type)} · ${x.ref}`, at: x.created_at,
    })),
  ];
  const rank = (i) => (i.type === 'sos' ? 0 : i.urgent ? 1 : 2);
  items.sort((a, b) => rank(a) - rank(b) || new Date(a.at || 0) - new Date(b.at || 0));
  return items;
}

export default function Inbox() {
  const { refresh } = useCounts();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const { data: items, error, loading, reload, setData } = useLoad(loadQueue, []);
  const filter = TYPES[params.get('type')] ? params.get('type') : 'all';
  const [selected, setSelected] = useState(null);
  const [showCase, setShowCase] = useState(false);

  const shown = useMemo(() => (items || []).filter((i) => filter === 'all' || i.type === filter), [items, filter]);
  const current = shown.find((i) => i.key === selected) || shown[0] || null;

  useEffect(() => {
    const t = setInterval(reload, 60_000);
    return () => clearInterval(t);
  }, [reload]);

  const countOf = (type) => (items || []).filter((i) => i.type === type).length;
  const tabs = [
    { value: 'all', label: 'Everything', count: items?.length ?? null },
    ...Object.entries(TYPES).map(([value, t]) => ({ value, label: t.plural, count: items ? countOf(value) : null })),
  ];

  function choose(type) {
    setParams(type === 'all' ? {} : { type }, { replace: true });
    setSelected(null);
    setShowCase(false);
  }

  /** A case was decided: drop it, move to the next one and refresh the counts. */
  function done(item, message) {
    const index = shown.findIndex((i) => i.key === item.key);
    const next = shown[index + 1] || shown[index - 1];
    setData((list) => list.filter((i) => i.key !== item.key));
    setSelected(next?.key || null);
    if (!next) setShowCase(false);
    toast(message);
    refresh();
  }

  const urgent = shown.filter((i) => i.urgent);
  const rest = shown.filter((i) => !i.urgent);
  const total = items?.length;

  const row = (item) => (
    <li key={item.key}>
      <button
        type="button"
        className="queue-item"
        aria-current={current?.key === item.key}
        onClick={() => {
          setSelected(item.key);
          setShowCase(true);
        }}
      >
        <span className={cx('queue-icon', (item.urgent || item.flag) && 'alarm')}>
          <Icon name={TYPES[item.type].icon} size={17} />
        </span>
        <span className="queue-title">{item.title}</span>
        <span className="queue-age">{item.at ? ago(item.at) : ''}</span>
        <span className="queue-meta">
          {TYPES[item.type].label} · {item.meta}
        </span>
      </button>
    </li>
  );

  return (
    <>
      <Band
        title="Inbox"
        sub={
          total == null
            ? 'Checking what needs a decision…'
            : total === 0
              ? 'Nothing is waiting. New cases appear here as they come in.'
              : `${num(total)} ${total === 1 ? 'case is' : 'cases are'} waiting for a decision. Urgent ones are at the top.`
        }
        actions={
          <Button icon="refresh" variant="secondary" busy={loading && Boolean(items)} onClick={() => { reload(); refresh(); }}>
            Refresh
          </Button>
        }
      />

      <div className="page">
        <Chips items={tabs} value={filter} onChange={choose} label="Show" />
        <ErrorNote error={error} onRetry={reload} />
        <div className={cx('inbox', showCase && current && 'show-case')}>
          <section className="pane queue" aria-label="Cases">
            {loading && !items ? (
              <Skeleton rows={7} height={40} />
            ) : shown.length === 0 ? (
              <Empty icon="check" title="All clear">
                {filter === 'all' ? 'No cases are waiting.' : `No ${TYPES[filter].plural.toLowerCase()} are waiting.`}
              </Empty>
            ) : (
              <ul className="queue-list">
                {urgent.length > 0 && <li className="queue-group">Urgent</li>}
                {urgent.map(row)}
                {rest.length > 0 && <li className="queue-group">{urgent.length ? 'Waiting, oldest first' : 'Oldest first'}</li>}
                {rest.map(row)}
              </ul>
            )}
          </section>

          <section className="pane case" aria-label="Selected case">
            <Button className="case-back" size="sm" variant="quiet" icon="chevronLeft" onClick={() => setShowCase(false)}>
              All cases
            </Button>
            {!current ? (
              <Empty icon="inbox" title={loading ? 'Loading…' : 'Nothing to decide'}>
                {loading ? 'Getting the latest from the server.' : 'When a case comes in, its details and the decision buttons show here.'}
              </Empty>
            ) : current.type === 'kyc' ? (
              <KycCase key={current.key} item={current} onDone={done} />
            ) : current.type === 'listing' ? (
              <ListingCase key={current.key} item={current} onDone={done} />
            ) : current.type === 'report' ? (
              <ReportCase key={current.key} item={current} onDone={done} />
            ) : current.type === 'dispute' ? (
              <DisputeCase key={current.key} item={current} onDone={done} />
            ) : (
              <SosCase key={current.key} item={current} />
            )}
          </section>
        </div>
      </div>
    </>
  );
}
