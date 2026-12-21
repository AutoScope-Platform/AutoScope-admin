import { useState } from 'react';
import { announcements } from '../api/admin.js';
import { Band, Button, Confirm, Empty, ErrorNote, Field, Pager, Skeleton, Tag, label, useToast } from '../components/ui.jsx';
import { dateTime, num } from '../lib/format.js';
import { useLoad } from '../lib/useLoad.js';

const AUDIENCE = ['vehicle_owner', 'dealer', 'parts_provider', 'mechanic', 'haulage_provider', 'insurer'];
const CHANNELS = [
  ['push', 'App notification'],
  ['email', 'Email'],
  ['sms', 'Text message'],
];
const BLANK = { title: '', body: '', roles: [], city: '', channels: ['push'], when: 'now', send_at: '' };
const PAGE = 15;

function toggle(list, value) {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

export default function Announcements() {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useLoad(() => announcements.list({ page, page_size: PAGE }), [page]);
  const [form, setForm] = useState(BLANK);
  const [confirm, setConfirm] = useState(false);
  const [cancel, setCancel] = useState(null);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const ready = form.title.trim() && form.body.trim() && form.channels.length && (form.when === 'now' || form.send_at);
  const audience = form.roles.length ? form.roles.map(label).join(', ') : 'everyone';

  return (
    <>
      <Band title="Announcements" sub="Tell customers and providers about changes, outages or offers." />
      <div className="page">
        <div className="grid-2" style={{ gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.3fr)', alignItems: 'start' }}>
          <form className="pane pane-pad stack" onSubmit={(e) => { e.preventDefault(); if (ready) setConfirm(true); }}>
            <h2 style={{ fontSize: 17 }}>New announcement</h2>
            <Field label="Title">
              <input className="input" maxLength={120} value={form.title} onChange={set('title')} />
            </Field>
            <Field label="Message">
              <textarea className="textarea" maxLength={1000} value={form.body} onChange={set('body')} style={{ minHeight: 120 }} />
            </Field>
            <div className="field">
              <span>Who gets it</span>
              <div className="row" style={{ gap: 6 }}>
                {AUDIENCE.map((r) => (
                  <button key={r} type="button" className="chip" style={{ background: form.roles.includes(r) ? 'var(--orange-soft)' : 'var(--field)', color: form.roles.includes(r) ? 'var(--orange-text)' : undefined }} aria-pressed={form.roles.includes(r)} onClick={() => setForm({ ...form, roles: toggle(form.roles, r) })}>
                    {label(r)}
                  </button>
                ))}
              </div>
              <small className="faint">Pick none to send it to everyone.</small>
            </div>
            <Field label="Only people in this city (optional)">
              <input className="input" maxLength={80} placeholder="e.g. Lagos" value={form.city} onChange={set('city')} />
            </Field>
            <div className="field">
              <span>Send as</span>
              <div className="row">
                {CHANNELS.map(([v, l]) => (
                  <label key={v} className="check">
                    <input type="checkbox" checked={form.channels.includes(v)} onChange={() => setForm({ ...form, channels: toggle(form.channels, v) })} />
                    {l}
                  </label>
                ))}
              </div>
            </div>
            <div className="field">
              <span>When</span>
              <div className="row">
                <label className="check">
                  <input type="radio" name="when" checked={form.when === 'now'} onChange={() => setForm({ ...form, when: 'now' })} />
                  Right away
                </label>
                <label className="check">
                  <input type="radio" name="when" checked={form.when === 'later'} onChange={() => setForm({ ...form, when: 'later' })} />
                  Later
                </label>
              </div>
              {form.when === 'later' && <input className="input" type="datetime-local" value={form.send_at} onChange={set('send_at')} aria-label="Send at" />}
            </div>
            <Button variant="primary" type="submit" icon="send" disabled={!ready}>
              {form.when === 'now' ? 'Send announcement' : 'Schedule announcement'}
            </Button>
          </form>

          <section className="pane">
            <div className="pane-head">
              <h2>Sent and scheduled</h2>
            </div>
            {error && <div style={{ padding: 16 }}><ErrorNote error={error} onRetry={reload} /></div>}
            {loading && !data ? (
              <Skeleton rows={5} height={40} />
            ) : data?.items.length === 0 ? (
              <Empty icon="megaphone" title="No announcements yet">What you send appears here with how many people it reached.</Empty>
            ) : data ? (
              <>
                <ul className="queue-list" style={{ padding: 0 }}>
                  {data.items.map((a) => (
                    <li key={a.id} style={{ padding: '14px 20px', boxShadow: 'inset 0 -1px 0 var(--line)' }}>
                      <div className="spread">
                        <span className="cell-main">{a.title}</span>
                        <Tag value={a.status} />
                      </div>
                      <p className="muted" style={{ margin: '4px 0 6px', maxWidth: '70ch' }}>{a.body}</p>
                      <div className="spread faint">
                        <span>
                          {a.roles.length ? a.roles.map(label).join(', ') : 'Everyone'}
                          {a.city ? ` in ${a.city}` : ''} · {a.channels.map((c) => CHANNELS.find(([v]) => v === c)?.[1] || c).join(', ')}
                        </span>
                        <span>
                          {a.status === 'sent'
                            ? `Reached ${num(a.recipients_count || 0)} · ${dateTime(a.sent_at)}`
                            : a.status === 'scheduled'
                              ? `Goes out ${dateTime(a.send_at)}`
                              : `Cancelled`}
                        </span>
                      </div>
                      {a.status === 'scheduled' && (
                        <Button size="sm" variant="quiet" style={{ marginTop: 6 }} onClick={() => setCancel(a)}>
                          Cancel it
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
                <Pager page={page} pageSize={PAGE} total={data.total} onPage={setPage} />
              </>
            ) : null}
          </section>
        </div>
      </div>
      <Confirm
        open={confirm}
        title={form.when === 'now' ? 'Send this now?' : 'Schedule this?'}
        confirmLabel={form.when === 'now' ? 'Send' : 'Schedule'}
        onClose={() => setConfirm(false)}
        onConfirm={async () => {
          await announcements.create({
            title: form.title.trim(),
            body: form.body.trim(),
            roles: form.roles,
            city: form.city.trim() || null,
            channels: form.channels,
            send_at: form.when === 'later' ? new Date(form.send_at).toISOString() : null,
          });
          setForm(BLANK);
          toast(form.when === 'now' ? 'Announcement is going out.' : 'Announcement scheduled.');
          setPage(1);
          reload();
        }}
      >
        “{form.title}” goes to {audience}
        {form.city.trim() ? ` in ${form.city.trim()}` : ''}. Messages that have gone out can’t be taken back.
      </Confirm>
      <Confirm
        open={Boolean(cancel)}
        title="Cancel this announcement?"
        confirmLabel="Cancel announcement"
        tone="danger"
        onClose={() => setCancel(null)}
        onConfirm={async () => {
          await announcements.cancel(cancel.id);
          toast('Announcement cancelled.');
          reload();
        }}
      >
        “{cancel?.title}” won’t be sent.
      </Confirm>
    </>
  );
}
