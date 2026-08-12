import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { api } from './api';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export function AppProvider({ children }) {
  const [role, setRole] = useState(undefined); // undefined = cargando
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  const showToast = useCallback((msg, type = 'ok') => {
    setToast({ msg, type });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const refreshMe = useCallback(async () => {
    try { const { role } = await api.me(); setRole(role); return role; }
    catch { setRole(null); return null; }
  }, []);

  const refresh = useCallback(async () => {
    try { const t = await api.trip(); setTrip(t); return t; }
    catch { return null; }
  }, []);

  useEffect(() => {
    (async () => { await refreshMe(); await refresh(); setLoading(false); })();
  }, [refreshMe, refresh]);

  useEffect(() => {
    const onFocus = () => refresh();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refresh]);

  const logout = useCallback(async () => {
    await api.logout().catch(() => {});
    setRole(null);
  }, []);

  const value = { role, setRole, trip, loading, refresh, refreshMe, logout, toast, showToast };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
