import { useNavigate } from 'react-router-dom';
import { useApp } from '../lib/store';
import { Coins, KidNav, Loading } from '../ui';

export default function Insignias() {
  const { trip, logout } = useApp();
  const nav = useNavigate();
  if (!trip) return <Loading />;
  const conseguidas = trip.badges.filter((b) => b.conseguida).length;

  return (
    <div className="app">
      <div className="screen">
        <div className="glow" />
        <div className="khead">
          <button className="avatar" onClick={() => nav('/')}>🧒</button>
          <div className="hi"><div className="n">Tus insignias</div><div className="t">{conseguidas} de {trip.badges.length} conseguidas</div></div>
          <Coins n={trip.saldo.saldo} />
        </div>

        <div className="pad" style={{ marginTop: 16 }}>
          <div className="badges">
            {trip.badges.map((b) => (
              <div key={b.id} className={`bcell ${b.conseguida ? 'got' : ''}`}>
                <div className="bx">{b.conseguida ? b.icono : '🔒'}</div>
                <div className="bn">{b.nombre}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="note">Completa los 5 retos de un día para ganar su insignia</div>
        <div style={{ padding: '0 20px 20px' }}>
          <button className="btn ghost" onClick={async () => { await logout(); nav('/login', { replace: true }); }}>Cambiar de perfil</button>
        </div>
      </div>
      <KidNav />
    </div>
  );
}
