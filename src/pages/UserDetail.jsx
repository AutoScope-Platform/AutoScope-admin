import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { users } from '../api/admin.js';
import { useAuth } from '../auth/AuthContext.jsx';
import Icon from '../components/Icon.jsx';
import { Avatar, Band, Button, Confirm, Empty, ErrorNote, Facts, Skeleton, Tag, label, useToast } from '../components/ui.jsx';
import { ago, dateTime } from '../lib/format.js';
import { useLoad } from '../lib/useLoad.js';
import BusinessPanel, { BUSINESS_ROLES, PersonOrders } from './BusinessPanel.jsx';

export default function UserDetail() {
  const { id } = useParams();
  const { isSuper, user: me } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { data: u, error, loading, reload, setData } = useLoad(() => users.get(id), [id]);
  const [ask, setAsk] = useState(null);

  const name = u ? u.business_name || u.full_name : 'User';
  const isStaff = u?.roles.some((r) => r === 'admin' || r === 'support');
  const isMe = u?.id === me.id;

  return (
    <>
      <Band
        title={name}
        sub={u ? `${u.ref} · ${u.roles.map(label).join(', ') || 'No role yet'}` : ' '}
      />
      <div className="page">
        <ErrorNote error={error} onRetry={reload} />
        {loading && !u ? (
          <div className="pane"><Skeleton rows={6} /></div>
        ) : !u ? (
          !error && <div className="pane"><Empty title="Account not found" /></div>
        ) : (
          <div className="grid-2" style={{ gridTemplateColumns: 'minmax(0, 1.6fr) minmax(0, 1fr)' }}>
            <section className="pane">
              <div className="case-head">
                <Avatar name={name} size="lg" />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <h2>{u.full_name}</h2>
                  {u.business_name && <div className="muted">{u.business_name}</div>}
                  <div className="row" style={{ marginTop: 8 }}>
                    <Tag value={u.status}>Account {u.status}</Tag>
                    <Tag value={u.kyc_status}>Verification {label(u.kyc_status).toLowerCase()}</Tag>
                    {isStaff && <Tag tone="brand">{u.roles.includes('admin') ? 'Super admin' : 'Support'}</Tag>}
                  </div>
                </div>
              </div>
              <div className="case-body">
                <Facts
                  items={[
                    ['Email', u.email || 'Not given'],
                    ['Phone', u.phone || 'Not given'],
                    ['City', u.city || 'Not given'],
                    ['Joined', dateTime(u.created_at)],
                    ['Last seen', u.last_active_at ? ago(u.last_active_at) : 'Never'],
                    ['Two-step sign-in', u.two_factor_enabled ? 'On' : 'Off'],
                  ]}
                />
              </div>
            </section>

            <section className="pane pane-pad stack" style={{ alignContent: 'start' }}>
              <h2 style={{ fontSize: 17 }}>Account actions</h2>
              {isMe ? (
                <p className="muted">This is your own account. Another Super admin has to change it.</p>
              ) : (
                <>
                  {u.status === 'suspended' ? (
                    <Button variant="primary" onClick={() => setAsk('reactivate')}>Reactivate account</Button>
                  ) : (
                    <Button variant="danger" onClick={() => setAsk('suspend')}>Suspend account</Button>
                  )}
                  {isSuper && !isStaff && (
                    <>
                      <Button onClick={() => setAsk('support')}>Make Support staff</Button>
                      <Button onClick={() => setAsk('admin')}>Make Super admin</Button>
                    </>
                  )}
                  {isSuper && isStaff && !u.roles.includes('admin') && (
                    <Button onClick={() => setAsk('admin')}>Make Super admin</Button>
                  )}
                  {isSuper && isStaff && (
                    <Button onClick={() => setAsk('unstaff')}>Remove staff access</Button>
                  )}
                  {isSuper && (
                    <Button variant="quiet" onClick={() => setAsk('remove')} disabled={isStaff} title={isStaff ? 'Remove their staff access first' : undefined}>
                      Remove account for good
                    </Button>
                  )}
                  <p className="faint">Suspending signs them out and hides their listings until you reactivate them.</p>
                </>
              )}
            </section>
          </div>
        )}
        {u && (u.roles.some((r) => BUSINESS_ROLES.includes(r)) ? (
          <BusinessPanel userId={u.id} name={name} onChanged={reload} />
        ) : !isStaff ? (
          <div style={{ marginTop: 18 }}><PersonOrders userId={u.id} /></div>
        ) : null)}
      </div>

      {u && (
        <>
          <Confirm
            open={ask === 'suspend'}
            title={`Suspend ${name}?`}
            confirmLabel="Suspend"
            tone="danger"
            reason
            reasonRequired
            reasonLabel="Reason (recorded in the audit log)"
            onClose={() => setAsk(null)}
            onConfirm={async (reason) => {
              setData(await users.suspend(u.id, reason));
              toast(`${name} is suspended.`);
            }}
          >
            They’re signed out everywhere and their listings are hidden.
          </Confirm>
          <Confirm
            open={ask === 'reactivate'}
            title={`Reactivate ${name}?`}
            confirmLabel="Reactivate"
            onClose={() => setAsk(null)}
            onConfirm={async () => {
              setData(await users.reactivate(u.id));
              toast(`${name} can use AutoScope again.`);
            }}
          />
          <Confirm
            open={ask === 'support' || ask === 'admin'}
            title={`Make ${u.full_name} ${ask === 'admin' ? 'a Super admin' : 'Support staff'}?`}
            confirmLabel="Give access"
            onClose={() => setAsk(null)}
            onConfirm={async () => {
              setData(await users.makeStaff(u.id, ask));
              toast(`${u.full_name} can now sign in to the console.`);
            }}
          >
            {ask === 'admin'
              ? 'Super admins can do everything here, including money settings, payouts and giving others access.'
              : 'Support staff can work the inbox, users, orders, announcements and the audit log, but not money.'}{' '}
            Two-step sign-in is switched on for them.
          </Confirm>
          <Confirm
            open={ask === 'unstaff'}
            title={`Remove ${u.full_name}’s staff access?`}
            confirmLabel="Remove access"
            tone="danger"
            onClose={() => setAsk(null)}
            onConfirm={async () => {
              let next = u;
              for (const role of u.roles.filter((r) => r === 'admin' || r === 'support')) {
                next = await users.removeStaff(u.id, role);
              }
              setData(next);
              toast(`${u.full_name} can no longer sign in to the console.`);
            }}
          >
            They can’t use this console from their next click. Their AutoScope account itself stays as it is, and you can give access back later.
          </Confirm>
          <Confirm
            open={ask === 'remove'}
            title={`Remove ${name} for good?`}
            confirmLabel="Remove account"
            tone="danger"
            reason
            reasonRequired
            reasonLabel="Which rule did they break?"
            onClose={() => setAsk(null)}
            onConfirm={async (reason) => {
              await users.remove(u.id, reason);
              toast(`${name} was removed.`);
              navigate('/users');
            }}
          >
            Their personal details are wiped, they’re signed out and their listings come down. Order records are kept. This can’t be undone.
          </Confirm>
        </>
      )}
    </>
  );
}
