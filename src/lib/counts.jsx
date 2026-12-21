import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { overview } from '../api/admin.js';

/** How many things wait for staff, shared by the sidebar and the inbox. Refreshed every minute. */
const CountsContext = createContext({ counts: null, refresh: () => {} });

export function CountsProvider({ children }) {
  const [counts, setCounts] = useState(null);
  const refresh = useCallback(async () => {
    try {
      const o = await overview(30);
      setCounts({ ...o.queues, sos: o.open_sos, overview: o });
    } catch {
      /* the inbox shows its own error; the sidebar just keeps the last numbers */
    }
  }, []);
  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 60_000);
    return () => clearInterval(t);
  }, [refresh]);
  return <CountsContext.Provider value={{ counts, refresh }}>{children}</CountsContext.Provider>;
}

export const useCounts = () => useContext(CountsContext);

export function waiting(c) {
  if (!c) return null;
  return c.kyc_pending + c.listings_pending + c.disputes_open + c.reports_open + c.sos;
}
