/**
 * Where the staff session's tokens live. "Keep me signed in" keeps them across browser restarts
 * (localStorage); otherwise they last until the tab closes (sessionStorage).
 */
const KEY = 'autoscope-admin:session';

export function readTokens() {
  for (const store of [sessionStorage, localStorage]) {
    try {
      const value = JSON.parse(store.getItem(KEY));
      if (value?.access) return value;
    } catch {
      /* unreadable entry: ignore */
    }
  }
  return null;
}

export function saveTokens({ access, refresh }, remember) {
  clearTokens();
  const store = remember ? localStorage : sessionStorage;
  store.setItem(KEY, JSON.stringify({ access, refresh, remember: Boolean(remember) }));
}

export function clearTokens() {
  sessionStorage.removeItem(KEY);
  localStorage.removeItem(KEY);
}
