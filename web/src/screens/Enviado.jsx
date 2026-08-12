import { useLocation, useNavigate, Navigate } from 'react-router-dom';

export default function Enviado() {
  const { state } = useLocation();
  const nav = useNavigate();
  if (!state) return <Navigate to="/" replace />;

  return (
    <div className="app">
      <div className="screen nostrong" style={{ background: 'var(--teal)', minHeight: '100dvh', overflow: 'hidden', position: 'relative' }}>
        <div style={{ position: 'absolute', left: -70, top: -70, width: 250, height: 250, borderRadius: '50%', background: 'rgba(255,255,255,.12)' }} />
        <div style={{ position: 'absolute', right: -60, bottom: 120, width: 200, height: 200, borderRadius: '50%', background: 'rgba(255,255,255,.1)' }} />
        <div style={{ position: 'relative', padding: '120px 30px 0', textAlign: 'center' }}>
          <div style={{ fontSize: 88 }}>{state.foto ? '📸' : '🎉'}</div>
          <div className="h-display" style={{ fontSize: 40, color: '#fff', marginTop: 12, textShadow: '0 4px 0 rgba(0,0,0,.15)' }}>¡Enviado!</div>
          <div style={{ fontSize: 18, fontWeight: 600, color: 'rgba(255,255,255,.92)', marginTop: 12, lineHeight: 1.4 }}>
            Cuando papá o mamá lo aprueben,<br />ganarás <b>+{state.doblones} doblones</b> por<br />«{state.titulo}»
          </div>
          <div style={{ marginTop: 36, padding: '0 6px' }}>
            <button className="btn" onClick={() => nav('/')}>Seguir la búsqueda</button>
          </div>
        </div>
      </div>
    </div>
  );
}
