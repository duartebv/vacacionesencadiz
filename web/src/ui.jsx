import { useApp } from './lib/store';
import { useNavigate, useLocation } from 'react-router-dom';

export function Coins({ n }) {
  return (
    <div className="coins"><span className="coin" /><span>{n}</span></div>
  );
}

export function Loading() {
  return <div className="center"><div className="spinner" /><div>Cargando…</div></div>;
}

export function Toast() {
  const { toast } = useApp();
  if (!toast) return null;
  return <div className={`toast ${toast.type === 'err' ? 'err' : ''}`}>{toast.msg}</div>;
}

export function KidNav() {
  const nav = useNavigate();
  const { pathname } = useLocation();
  const on = (p) => (p === '/' ? pathname === '/' || pathname.startsWith('/reto') : pathname.startsWith(p));
  return (
    <nav className="bottomnav">
      <button className={`navbtn ${on('/') ? 'on' : ''}`} onClick={() => nav('/')}><span className="ni">🗺️</span>Mapa</button>
      <button className={`navbtn ${on('/premios') ? 'on' : ''}`} onClick={() => nav('/premios')}><span className="ni">🎁</span>Premios</button>
      <button className={`navbtn ${on('/insignias') ? 'on' : ''}`} onClick={() => nav('/insignias')}><span className="ni">🏅</span>Insignias</button>
    </nav>
  );
}

export function ParentNav() {
  const nav = useNavigate();
  const { pathname } = useLocation();
  const on = (p) => pathname === p;
  return (
    <nav className="bottomnav panel">
      <button className={`navbtn ${on('/padres') ? 'on' : ''}`} onClick={() => nav('/padres')}><span className="ni">✅</span>Aprobar</button>
      <button className={`navbtn ${on('/padres/dias') ? 'on' : ''}`} onClick={() => nav('/padres/dias')}><span className="ni">📅</span>Los 8 días</button>
      <button className={`navbtn ${on('/padres/premios') ? 'on' : ''}`} onClick={() => nav('/padres/premios')}><span className="ni">🎁</span>Premios</button>
      <button className={`navbtn ${on('/padres/ajustes') ? 'on' : ''}`} onClick={() => nav('/padres/ajustes')}><span className="ni">⚙️</span>Ajustes</button>
    </nav>
  );
}

export function Back({ to }) {
  const nav = useNavigate();
  return <button className="back" onClick={() => (to ? nav(to) : nav(-1))} aria-label="Volver">‹</button>;
}
