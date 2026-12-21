import { useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { auth } from '../api/admin.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { Button, ErrorNote, Field } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';

function Code({ value, onChange, disabled }) {
  const refs = useRef([]);
  const digits = value.padEnd(6, ' ').slice(0, 6).split('');
  function set(i, d) {
    const next = digits.map((x, j) => (j === i ? d : x)).join('').replace(/ /g, '');
    onChange(next.slice(0, 6));
  }
  return (
    <div className="otp" role="group" aria-label="Sign-in code">
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => (refs.current[i] = el)}
          className="input"
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          aria-label={`Digit ${i + 1}`}
          value={d.trim()}
          disabled={disabled}
          autoFocus={i === 0}
          onChange={(e) => {
            const typed = e.target.value.replace(/\D/g, '');
            if (typed.length > 1) {
              onChange(typed.slice(0, 6));
              refs.current[Math.min(typed.length, 5)]?.focus();
              return;
            }
            set(i, typed);
            if (typed && i < 5) refs.current[i + 1]?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Backspace' && !d.trim() && i > 0) refs.current[i - 1]?.focus();
          }}
        />
      ))}
    </div>
  );
}

export default function Login() {
  const { user, completeSignIn, notice, setNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [step, setStep] = useState('password');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(false);
  const [challenge, setChallenge] = useState(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [info, setInfo] = useState(null);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  if (user) return <Navigate to={location.state?.from || '/'} replace />;

  async function finish(tokens) {
    const me = await completeSignIn(tokens, remember);
    if (me) navigate(location.state?.from || '/', { replace: true });
  }

  async function submitPassword(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await auth.login(identifier.trim(), password, remember);
      if (res.requires_otp) {
        setChallenge({ token: res.challenge_token, to: res.otp_sent_to });
        setStep('code');
        setResendIn(30);
      } else if (res.tokens) {
        await finish(res.tokens);
      }
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  async function submitCode(e) {
    e?.preventDefault();
    if (code.length !== 6) return;
    setBusy(true);
    setError(null);
    try {
      await finish(await auth.verify(challenge.token, code));
    } catch (err) {
      setError(err);
      setCode('');
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setError(null);
    try {
      await auth.resend(challenge.token);
      setInfo('We sent a new code.');
      setResendIn(30);
    } catch (err) {
      setError(err);
    }
  }

  async function forgot() {
    if (!identifier.trim()) {
      setError({ message: 'Type your work email first, then choose “Forgot password”.' });
      return;
    }
    setError(null);
    try {
      await auth.forgot(identifier.trim());
      setInfo('If that account exists, we’ve sent a reset code to it. Reset your password in the AutoScope app, then sign in here.');
    } catch (err) {
      setError(err);
    }
  }

  return (
    <div className="signin">
      <section className="signin-field">
        <div className="brand" style={{ color: '#fff', position: 'relative', zIndex: 1 }}>
          <span className="brand-mark" style={{ background: 'rgba(255,255,255,0.16)', boxShadow: 'none' }}>
            <Icon name="car" size={20} />
          </span>
          <span className="brand-name">
            AutoScope
            <small style={{ color: 'rgba(255,255,255,0.75)' }}>Admin</small>
          </span>
        </div>
        <div>
          <h1>
            Keep the marketplace <em>safe</em> and the money moving.
          </h1>
          <p>Verify providers, review listings, settle disputes and run payouts for AutoScope.</p>
        </div>
        <p className="signin-foot">For AutoScope staff only. Every sign-in is recorded in the audit log.</p>
      </section>

      <section className="signin-panel">
        {step === 'password' ? (
          <form className="signin-form" onSubmit={submitPassword}>
            <div>
              <h2>Sign in</h2>
              <p className="muted">Use your AutoScope staff account.</p>
            </div>
            {notice && <div className="note info">{notice}</div>}
            {info && <div className="note success">{info}</div>}
            <ErrorNote error={error} />
            <Field label="Email or phone">
              <input className="input" type="text" autoComplete="username" value={identifier} onChange={(e) => setIdentifier(e.target.value)} required autoFocus />
            </Field>
            <Field label="Password">
              <div style={{ position: 'relative' }}>
                <input
                  className="input"
                  type={show ? 'text' : 'password'}
                  autoComplete="current-password"
                  aria-label="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  style={{ paddingRight: 70 }}
                />
                <button type="button" className="btn btn-quiet btn-sm" style={{ position: 'absolute', right: 5, top: 5 }} onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"}>
                  {show ? 'Hide' : 'Show'}
                </button>
              </div>
            </Field>
            <div className="spread">
              <label className="check">
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                Keep me signed in on this computer
              </label>
              <button type="button" className="btn btn-quiet btn-sm" onClick={forgot}>
                Forgot password?
              </button>
            </div>
            <Button variant="primary" type="submit" busy={busy} disabled={!identifier || !password}>
              Continue
            </Button>
          </form>
        ) : (
          <form className="signin-form" onSubmit={submitCode}>
            <div>
              <h2>Enter your code</h2>
              <p className="muted">
                We sent a 6-digit code to <strong>{challenge?.to || 'your phone or email'}</strong>.
              </p>
            </div>
            {info && <div className="note success">{info}</div>}
            <ErrorNote error={error} />
            <Code value={code} onChange={setCode} disabled={busy} />
            <Button variant="primary" type="submit" busy={busy} disabled={code.length !== 6}>
              Verify and sign in
            </Button>
            <div className="spread">
              <button type="button" className="btn btn-quiet btn-sm" onClick={() => { setStep('password'); setCode(''); setError(null); setInfo(null); }}>
                Use a different account
              </button>
              <button type="button" className="btn btn-quiet btn-sm" disabled={resendIn > 0} onClick={resend}>
                {resendIn > 0 ? `Send a new code in ${resendIn}s` : 'Send a new code'}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
