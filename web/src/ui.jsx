import { useState, useEffect, useRef } from 'react';
import { useApp } from './lib/store';
import { useNavigate, useLocation } from 'react-router-dom';
import { playChime, burstConfetti } from './lib/celebrate';

export function Coins({ n }) {
  return (
    <div className="coins"><span className="coin" /><span>{n}</span></div>
  );
}

// Foto de perfil (o emoji de reserva) reutilizable.
export function Avatar({ url, emoji, className = 'avatar' }) {
  return url
    ? <span className={className} style={{ padding: 0, overflow: 'hidden' }}><img src={url} alt="" className="avatar-img" /></span>
    : <span className={className}>{emoji}</span>;
}

// Celebración a pantalla completa cuando aprueban un reto de Iago.
export function Celebration() {
  const { celebration, clearCelebration } = useApp();
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!celebration) return undefined;
    playChime();
    const stop = burstConfetti(canvasRef.current);
    const t = setTimeout(clearCelebration, 6000);
    return () => { stop(); clearTimeout(t); };
  }, [celebration, clearCelebration]);

  if (!celebration) return null;
  const { doblones, titulos = [], insignia } = celebration;
  return (
    <div className="celebrate" onClick={clearCelebration}>
      <canvas ref={canvasRef} className="confetti" />
      <div className="celebrate-card" onClick={(e) => e.stopPropagation()}>
        <div style={{ fontSize: 84, lineHeight: 1 }}>🪙</div>
        <div className="h-display" style={{ fontSize: 42, color: '#fff', textShadow: '0 4px 0 rgba(0,0,0,.15)', marginTop: 8 }}>¡+{doblones} doblones!</div>
        {titulos.length > 0 && (
          <div style={{ fontSize: 17, fontWeight: 600, color: 'rgba(255,255,255,.92)', marginTop: 10 }}>
            {titulos.length === 1 ? `Aprobado: ${titulos[0]}` : `${titulos.length} retos aprobados`}
          </div>
        )}
        {insignia && (
          <div className="celebrate-badge">
            <span style={{ fontSize: 26 }}>{insignia.icono}</span>
            <span>¡Insignia <b>{insignia.nombre}</b>!</span>
          </div>
        )}
        <button className="btn" style={{ marginTop: 24 }} onClick={clearCelebration}>¡Genial!</button>
      </div>
    </div>
  );
}

// Avatar de Iago con menú para cambiar de perfil (presente en todas sus pantallas).
export function KidAvatar() {
  const { trip, logout } = useApp();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const nombre = trip?.trip?.jugador_nombre || 'Iago';
  const foto = trip?.avatares?.jugador;

  return (
    <>
      <button className="avatar" style={foto ? { padding: 0, overflow: 'hidden' } : undefined} onClick={() => setOpen(true)} aria-label="Menú de perfil">
        {foto ? <img src={foto} alt="" className="avatar-img" /> : '🧒'}
      </button>
      {open && (
        <div className="overlay" onClick={() => setOpen(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <h3>Estás jugando como {nombre}</h3>
            <div style={{ fontSize: 14, color: 'var(--marron-mid)', marginBottom: 16 }}>
              ¿Quieres cambiar de perfil? Papá o mamá entran con su clave.
            </div>
            <button className="btn sm" onClick={async () => { await logout(); nav('/login', { replace: true }); }}>Cambiar de perfil</button>
            <button className="btn ghost" style={{ marginTop: 8 }} onClick={() => setOpen(false)}>Seguir jugando</button>
          </div>
        </div>
      )}
    </>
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
