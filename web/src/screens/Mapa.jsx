import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../lib/store';
import { Coins, KidNav, KidAvatar, Loading } from '../ui';
import { pickCurrentDay, dowOf } from '../lib/util';

// Geometría del camino serpenteante (espacio lógico fijo de 335 de ancho).
const BOX = 335;
const TILE = 62;
const INSET = 8;
const START_Y = 44;
const GAP = 106;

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

  const acts = dia.actividades;
  const hechos = acts.filter((a) => a.estado === 'hecho').length;
  const total = acts.length;
  const pct = Math.round((hechos / total) * 100);
  const completo = dia.completado;
  const primeraDisp = acts.find((a) => a.estado === 'disponible')?.id;

  const estadoDe = (a) => a.estado === 'hecho' ? 'done' : a.estado === 'pendiente' ? 'pend'
    : (a.id === primeraDisp ? 'now' : 'wait');
  const statusText = (a) => a.estado === 'hecho' ? `✓ Hecho · ${a.doblones} 🪙`
    : a.estado === 'pendiente' ? `Esperando · ${a.doblones} 🪙`
    : (a.id === primeraDisp ? `¡Te toca! · ${a.doblones} 🪙` : `Por hacer · ${a.doblones} 🪙`);

  // Puntos del camino: paradas alternando izquierda/derecha + cofre final.
  const stops = acts.map((a, i) => {
    const left = i % 2 === 0;
    const cx = left ? INSET + TILE / 2 : BOX - INSET - TILE / 2;
    const cy = START_Y + i * GAP;
    return { a, i, left, cx, cy };
  });
  const goalCy = START_Y + stops.length * GAP;
  const nodes = [...stops.map((s) => ({ cx: s.cx, cy: s.cy })), { cx: BOX / 2, cy: goalCy }];
  const H = goalCy + 58;

  let d = `M ${nodes[0].cx} ${nodes[0].cy}`;
  for (let i = 1; i < nodes.length; i++) {
    const p0 = nodes[i - 1], p1 = nodes[i], my = (p0.cy + p1.cy) / 2;
    d += ` C ${p0.cx} ${my}, ${p1.cx} ${my}, ${p1.cx} ${p1.cy}`;
  }

  return (
    <div className="app">
      <div className="screen">
        <div className="glow" />
        <div className="khead">
          <KidAvatar />
          <div className="hi"><div className="n">¡Hola, {trip.trip.jugador_nombre}!</div><div className="t">{trip.trip.jugador_titulo}</div></div>
          <Coins n={trip.saldo.saldo} />
        </div>

        <div className="strip">
          {trip.days.map((day) => (
            <button key={day.fecha} className={`day ${day.fecha === dia.fecha ? 'on' : ''} ${day.completado ? 'done' : ''}`} onClick={() => setFecha(day.fecha)}>
              <div className="dow">{dowOf(day.fecha)}</div>
              <div className="dn">{day.fecha.slice(8)}</div>
            </button>
          ))}
        </div>

        <div className="prog">
          <div className="r"><span className="ttl">Día {dia.numero} · {dia.titulo}</span><span className="cnt">{hechos} de {total}</span></div>
          <div className={`bar ${pct === 100 ? 'teal' : ''}`}><i style={{ width: `${pct}%` }} /></div>
        </div>

        <div className="map-serp" style={{ height: H }}>
          <svg className="serp-svg" viewBox={`0 0 ${BOX} ${H}`} preserveAspectRatio="none" aria-hidden="true">
            <path className="serp-path" d={d} />
          </svg>

          {stops.map((s) => {
            const st = estadoDe(s.a);
            return (
              <button
                key={s.a.id}
                className={`stop ${s.left ? 'l' : 'r'}`}
                style={{ top: s.cy, [s.left ? 'left' : 'right']: INSET }}
                onClick={() => nav(`/reto/${s.a.id}`)}
              >
                <span className={`stile ${st}`}>{s.a.icono}</span>
                <span className="scard">
                  <span className="sct">{s.a.titulo}</span>
                  <span className={`scs ${st}`}>{statusText(s.a)}</span>
                </span>
              </button>
            );
          })}

          <div className="serp-goal" style={{ top: goalCy }}>
            <span className={`goal-tile ${completo ? 'done' : ''}`}>{completo ? (dia.insignia_icono || '🏅') : '🎁'}</span>
            <span className="goal-label">
              {completo ? <>¡Insignia <b>{dia.insignia_nombre}</b>!</> : <>Cofre del día<br /><b>{dia.insignia_nombre}</b></>}
            </span>
          </div>
        </div>
      </div>
      <KidNav />
    </div>
  );
}
