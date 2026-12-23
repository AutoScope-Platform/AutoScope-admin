import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from './Icon.jsx';
import { useTheme } from '../lib/theme.js';
import { cx, initials } from '../lib/format.js';

export function Button({ variant = 'secondary', size, icon, busy, children, className, ...rest }) {
  return (
    <button
      type="button"
      className={cx('btn', `btn-${variant}`, size === 'sm' && 'btn-sm', !children && 'btn-icon', className)}
      disabled={busy || rest.disabled}
      aria-busy={busy || undefined}
      {...rest}
    >
      {busy ? (
        <span className="dots" aria-label="Working">
          <i />
          <i />
          <i />
        </span>
      ) : (
        <>
          {icon && <Icon name={icon} size={size === 'sm' ? 16 : 18} />}
          {children}
        </>
      )}
    </button>
  );
}

export function Field({ label, hint, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small className="faint">{hint}</small>}
    </label>
  );
}

const TONES = {
  pending: 'warning', incomplete: 'plain', approved: 'success', rejected: 'danger', live: 'success',
  suspended: 'danger', removed: 'danger', sold: 'brand', reserved: 'brand', active: 'success',
  open: 'warning', investigating: 'brand', resolved: 'success', dismissed: 'plain', actioned: 'success',
  scheduled: 'brand', sent: 'success', cancelled: 'plain', on_hold: 'warning', paid: 'success', failed: 'danger',
  passed: 'success', flagged: 'danger', high: 'danger', normal: 'plain', held: 'brand', frozen: 'warning',
  released: 'success', refunded: 'plain', none: 'plain', completed: 'success', declined: 'danger',
  not_required: 'plain', not_submitted: 'plain',
};

const ACRONYMS = /\b(nin|cac|id|vin|sku|sos|kyc|bvn|rc|km)\b/gi;
export const label = (value) =>
  value
    ? String(value)
        .replace(/_/g, ' ')
        .replace(/^./, (c) => c.toUpperCase())
        .replace(ACRONYMS, (w) => (w.toLowerCase() === 'km' ? 'km' : w.toUpperCase()))
    : '';

export function Tag({ tone, children, value }) {
  const t = tone || TONES[value] || 'plain';
  return <span className={cx('tag', t)}>{children ?? label(value)}</span>;
}

export function Avatar({ name, size }) {
  return <span className={cx('avatar', size === 'lg' && 'lg')} aria-hidden>{initials(name || '?')}</span>;
}

/** Filter chips. The selected one sits on a white pill that slides to it. */
export function Chips({ items, value, onChange, label: aria }) {
  const wrap = useRef(null);
  const [glide, setGlide] = useState(null);
  useLayoutEffect(() => {
    const el = wrap.current?.querySelector('[aria-pressed="true"]');
    if (el) setGlide({ x: el.offsetLeft, w: el.offsetWidth });
  }, [value, items]);
  return (
    <div className="chips" ref={wrap} role="group" aria-label={aria}>
      {glide && <span className="chip-glide" style={{ transform: `translateX(${glide.x}px)`, width: glide.w }} />}
      {items.map((item) => (
        <button key={item.value} type="button" className="chip" aria-pressed={item.value === value} onClick={() => onChange(item.value)}>
          {item.label}
          {item.count != null && <span className="count">{item.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Empty({ icon = 'inbox', title, children, action }) {
  return (
    <div className="empty">
      <span className="empty-icon">
        <Icon name={icon} size={24} />
      </span>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function ErrorNote({ error, onRetry }) {
  if (!error) return null;
  return (
    <div className="alert" role="alert">
      <span>{error.message || String(error)}</span>
      {onRetry && (
        <Button size="sm" variant="danger" icon="refresh" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function Skeleton({ rows = 4, height = 18 }) {
  return (
    <div className="stack" style={{ padding: 16 }} aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="skeleton" style={{ height, width: `${92 - ((i * 17) % 35)}%` }} />
      ))}
    </div>
  );
}

export function Facts({ items }) {
  return (
    <dl className="facts">
      {items
        .filter((item) => item && item[1] !== undefined && item[1] !== null && item[1] !== '')
        .map(([term, value]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{value}</dd>
          </div>
        ))}
    </dl>
  );
}

/**
 * Confirmation for actions that change something for a customer or move money.
 * `reason` adds a text box; `reasonRequired` blocks confirming without one.
 */
export function Confirm({ open, title, children, confirmLabel, tone = 'primary', reason, reasonLabel = 'Reason', reasonRequired, onConfirm, onClose }) {
  const ref = useRef(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setText('');
      setError(null);
      dialog.showModal();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);
  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      await onConfirm(text.trim());
      onClose();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog ref={ref} className="dialog" onClose={onClose} onCancel={(e) => busy && e.preventDefault()}>
      <div className="dialog-body">
        <h2>{title}</h2>
        {children && <div className="muted">{children}</div>}
        {reason && (
          <Field label={reasonLabel}>
            <textarea className="textarea" value={text} onChange={(e) => setText(e.target.value)} maxLength={500} autoFocus />
          </Field>
        )}
        <ErrorNote error={error} />
      </div>
      <div className="dialog-actions">
        <Button variant="quiet" onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button variant={tone} busy={busy} disabled={reasonRequired && !text.trim()} onClick={confirm}>
          {confirmLabel}
        </Button>
      </div>
    </dialog>
  );
}

const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const toast = useCallback((text, tone = 'ok') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);
  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={cx('toast', t.tone === 'error' && 'error')}>
            <Icon name={t.tone === 'error' ? 'alert' : 'check'} size={16} />
            {t.text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function Pager({ page, pageSize, total, onPage }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total <= pageSize) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <div className="pager">
      <span>
        {from}–{to} of {total}
      </span>
      <div className="row">
        <Button size="sm" variant="quiet" icon="chevronLeft" aria-label="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)} />
        <span>
          Page {page} of {pages}
        </span>
        <Button size="sm" variant="quiet" icon="chevronRight" aria-label="Next page" disabled={page >= pages} onClick={() => onPage(page + 1)} />
      </div>
    </div>
  );
}

/**
 * The curved purple header at the top of each page, like the mobile app's.
 * The back button returns to the previous page, or to Overview when there is none.
 */
/** Light/dark switch, shown at the top right of every page header. */
export function ThemeToggle() {
  const [theme, toggle] = useTheme();
  const next = theme === 'light' ? 'dark' : 'light';
  return (
    <button type="button" className="theme-toggle" onClick={toggle} aria-label={`Switch to ${next} mode`} title={`Switch to ${next} mode`}>
      <Icon name={theme === 'light' ? 'moon' : 'sun'} size={18} />
    </button>
  );
}

export function Band({ title, sub, actions, back = true }) {
  const navigate = useNavigate();
  const goBack = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/'));
  return (
    <header className="band">
      <div className="band-top">
        {back ? (
          <button type="button" className="band-back" onClick={goBack}>
            <Icon name="chevronLeft" size={18} />
            Back
          </button>
        ) : (
          <span />
        )}
        <ThemeToggle />
      </div>
      <div className="band-row">
        <div>
          <h1>{title}</h1>
          {sub && <p className="band-sub">{sub}</p>}
        </div>
        {actions && <div className="band-actions">{actions}</div>}
      </div>
    </header>
  );
}
