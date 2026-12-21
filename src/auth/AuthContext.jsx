import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { auth } from '../api/admin.js';
import { setSignedOutHandler } from '../api/client.js';
import { clearTokens, readTokens, saveTokens } from '../api/session.js';

/** The backend's two staff roles. Super admin can do everything; Support has no money or staff controls. */
export const STAFF = {
  admin: { label: 'Super admin', super: true },
  support: { label: 'Support', super: false },
};

/** Pages only a Super admin can open. */
const SUPER_ONLY = ['/money', '/staff'];

function staffRole(user) {
  if (user?.roles?.includes('admin')) return 'admin';
  if (user?.roles?.includes('support')) return 'support';
  return null;
}

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(() => Boolean(readTokens()));
  const [notice, setNotice] = useState(null);

  const signOut = useCallback(async (message) => {
    const tokens = readTokens();
    clearTokens();
    setUser(null);
    if (message) setNotice(message);
    if (tokens?.refresh) auth.logout(tokens.refresh).catch(() => {});
  }, []);

  useEffect(() => {
    setSignedOutHandler(() => {
      setUser(null);
      setNotice('Your session ended. Sign in again to carry on.');
    });
  }, []);

  /** Loads the signed-in account and makes sure it is staff. */
  const loadMe = useCallback(async () => {
    const me = await auth.me();
    if (!staffRole(me)) {
      await signOut('That account isn’t AutoScope staff. Use your staff account.');
      return null;
    }
    setUser(me);
    return me;
  }, [signOut]);

  useEffect(() => {
    if (!readTokens()) return;
    loadMe()
      .catch(() => clearTokens())
      .finally(() => setChecking(false));
  }, [loadMe]);

  /** Saves the tokens from a finished sign-in and loads the account. */
  const completeSignIn = useCallback(
    async (tokens, remember) => {
      saveTokens({ access: tokens.access_token, refresh: tokens.refresh_token }, remember);
      setNotice(null);
      return loadMe();
    },
    [loadMe],
  );

  const value = useMemo(() => {
    const role = staffRole(user);
    const isSuper = Boolean(role && STAFF[role].super);
    return {
      user,
      role,
      roleLabel: role ? STAFF[role].label : null,
      isSuper,
      can: (path) => isSuper || !SUPER_ONLY.some((p) => path.startsWith(p)),
      checking,
      notice,
      setNotice,
      completeSignIn,
      signOut,
    };
  }, [user, checking, notice, completeSignIn, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

export function RequireAuth({ children }) {
  const { user, checking } = useAuth();
  const location = useLocation();
  if (checking) return null;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}
