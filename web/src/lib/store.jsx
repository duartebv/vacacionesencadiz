import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { api } from './api';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export function AppProvider({ children }) {
  const [role, setRole] = useState(undefined); // undefined = cargando
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [celebration, setCelebration] = useState(null);
  const toastTimer = useRef(null);
  const tripRef = useRef(null);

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

  // Mantiene una referencia siempre al día del estado actual (para comparar).
  useEffect(() => { tripRef.current = trip; }, [trip]);

  // Mientras Iago juega, sondea el estado y celebra los retos recién aprobados.
  useEffect(() => {
    if (role !== 'kid') return undefined;
    const id = setInterval(async () => {
      const t = await api.trip();
      if (!t) return;
      const prev = tripRef.current;
      if (prev && t.saldo.earned > prev.saldo.earned) {
        const prevHechos = new Set(prev.days.flatMap((d) => d.actividades).filter((a) => a.estado === 'hecho').map((a) => a.id));
        const nuevos = t.days.flatMap((d) => d.actividades).filter((a) => a.estado === 'hecho' && !prevHechos.has(a.id));
        const prevBadges = new Set(prev.badges.filter((b) => b.conseguida).map((b) => b.id));
        const insignia = t.badges.find((b) => b.conseguida && !prevBadges.has(b.id)) || null;
        setCelebration({ doblones: t.saldo.earned - prev.saldo.earned, titulos: nuevos.map((a) => a.titulo), insignia });
      }
      tripRef.current = t;
      setTrip(t);
    }, 8000);
    return () => clearInterval(id);
  }, [role]);

  const clearCelebration = useCallback(() => setCelebration(null), []);

  const logout = useCallback(async () => {
    await api.logout().catch(() => {});
    setRole(null);
  }, []);

  const value = { role, setRole, trip, loading, refresh, refreshMe, logout, toast, showToast, celebration, clearCelebration };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
