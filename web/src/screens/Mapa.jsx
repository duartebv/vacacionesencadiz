import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../lib/store';
import { Coins, KidNav, Loading } from '../ui';
import { pickCurrentDay, dowOf } from '../lib/util';

export default function Mapa() {
  const { trip } = useApp();
  const nav = useNavigate();
  const [fecha, setFecha] = useState(null);

  const dia = useMemo(() => {
    if (!trip) return null;
    const f = fecha || pickCurrentDay(trip.days)?.fecha;
    return trip.days.find((d) => d.fecha === f) || trip.days[0];
  }, [trip, fecha]);

  if (!trip || !dia) return <Loading />;

  const hechos = dia.actividades.filter((a) => a.estado === 'hecho').length;
  const total = dia.actividades.length;
  const pct = Math.round((hechos / total) * 100);
  const badge = trip.badges.find((b) => b.dia_fecha === dia.fecha);
  let primeraDisp = dia.actividades.find((a) => a.estado === 'disponible')?.id;

  const tileClass = (a) => a.estado === 'hecho' ? 'done' : a.estado === 'pendiente' ? 'pend'
    : (a.id === primeraDisp ? 'now' : 'wait');
  const statusText = (a) => a.estado === 'hecho' ? `✓ Hecho · ${a.doblones} 🪙`
    : a.estado === 'pendiente' ? `Esperando · ${a.doblones} 🪙`
    : (a.id === primeraDisp ? `¡Te toca! · ${a.doblones} 🪙` : `Por hacer · ${a.doblones} 🪙`);
  const statusCls = (a) => a.estado === 'hecho' ? 'done' : a.estado === 'pendiente' ? 'pend'
    : (a.id === primeraDisp ? 'now' : 'wait');

  return (
    <div className="app">
      <div className="screen">
        <div className="glow" />
        <div className="khead">
          <button className="avatar" onClick={() => nav('/premios')}>🧒</button>
          <div className="hi"><div className="n">¡Hola, {trip.trip.jugador_nombre}!</div><div className="t">{trip.trip.jugador_titulo}</div></div>
          <Coins n={trip.saldo.saldo} />
        </div>

        <div className="strip">
          {trip.days.map((d) => (
            <button key={d.fecha} className={`day ${d.fecha === dia.fecha ? 'on' : ''} ${d.completado ? 'done' : ''}`} onClick={() => setFecha(d.fecha)}>
              <div className="dow">{dowOf(d.fecha)}</div>
              <div className="dn">{d.fecha.slice(8)}</div>
            </button>
          ))}
        </div>

        <div className="prog">
          <div className="r"><span className="ttl">Día {dia.numero} · {dia.titulo}</span><span className="cnt">{hechos} de {total}</span></div>
          <div className={`bar ${pct === 100 ? 'teal' : ''}`}><i style={{ width: `${pct}%` }} /></div>
        </div>

        <div className={`badge-line ${badge?.conseguida ? 'got' : ''}`}>
          <span className="bi">{dia.insignia_icono || '🏅'}</span>
          <span className="bt">
            {badge?.conseguida
              ? <>¡Insignia conseguida!<br /><b>{dia.insignia_nombre}</b></>
              : <>Completa los 5 y ganas la insignia<br /><b>{dia.insignia_nombre}</b></>}
          </span>
        </div>

        <div className="acts">
          {dia.actividades.map((a, i) => (
            <button key={a.id} className={`act ${i % 2 ? 'right' : ''}`} onClick={() => nav(`/reto/${a.id}`)}>
              <span className={`tile ${tileClass(a)}`}>{a.icono}</span>
              <span className="card">
                <span className="ct">{a.titulo}</span>
                <span className={`cs ${statusCls(a)}`}>{statusText(a)}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
      <KidNav />
    </div>
  );
}
