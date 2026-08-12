import { useNavigate } from 'react-router-dom';
import { useApp } from '../lib/store';
import { Coins, KidNav, Loading } from '../ui';

const COLORES = ['#3fb8a5', '#f0a03c', '#7d6cff', '#e2543f'];

export default function Premios() {
  const { trip } = useApp();
  const nav = useNavigate();
  if (!trip) return <Loading />;
  const saldo = trip.saldo.saldo;

  return (
    <div className="app">
      <div className="screen">
        <div className="glow" />
        <div className="khead">
          <button className="avatar" onClick={() => nav('/')}>🧒</button>
          <div className="hi"><div className="n">Tus premios</div><div className="t">Gana doblones y canjéalos</div></div>
          <Coins n={saldo} />
        </div>

        <div className="pad" style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 14 }}>
          {trip.rewards.map((r, i) => {
            const pct = Math.min(100, Math.round((saldo / r.coste) * 100));
            const color = COLORES[i % COLORES.length];
            return (
              <div key={r.id} className={`reward ${r.entregado ? 'ok' : ''}`}>
                <div className="ri" style={{ background: r.entregado ? 'var(--teal)' : color }}>{r.icono}</div>
                <div className="rt">
                  <div className="rn">{r.nombre}</div>
                  <div className="rd">
                    {r.entregado ? '✓ ¡Ya lo tienes!' : r.disponible ? `¡Listo! ${r.coste} doblones` : `${r.coste} doblones · te faltan ${r.faltan}`}
                  </div>
                  {!r.entregado && <div className="mini"><i style={{ width: `${pct}%`, background: color }} /></div>}
                </div>
              </div>
            );
          })}
        </div>
        <div className="note">Cuando llegues, enséñale la pantalla a papá o mamá para canjearlo</div>
      </div>
      <KidNav />
    </div>
  );
}
