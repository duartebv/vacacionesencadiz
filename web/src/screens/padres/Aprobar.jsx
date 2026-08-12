import { useState, useEffect, useCallback } from 'react';
import { useApp } from '../../lib/store';
import { api } from '../../lib/api';
import { ParentNav, Loading } from '../../ui';
import { pickCurrentDay } from '../../lib/util';

function haceRato(iso) {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'hace un momento';
  if (s < 3600) return `hace ${Math.floor(s / 60)} min`;
  if (s < 86400) return `hace ${Math.floor(s / 3600)} h`;
  return `hace ${Math.floor(s / 86400)} días`;
}

export default function Aprobar() {
  const { trip, refresh, showToast } = useApp();
  const [pend, setPend] = useState(null);
  const quien = localStorage.getItem('quien') || 'Papá';

  const cargar = useCallback(async () => {
    try { setPend(await api.submissions('pendiente')); } catch { /* red */ }
  }, []);

  useEffect(() => {
    cargar();
    const t = setInterval(cargar, 6000);
    return () => clearInterval(t);
  }, [cargar]);

  async function resolver(id, accion) {
    try {
      await api[accion](id, quien);
      await Promise.all([cargar(), refresh()]);
      showToast(accion === 'approve' ? '✓ Aprobado' : 'Rechazado');
    } catch (e) { showToast(e.message, 'err'); }
  }

  if (!trip || pend === null) return <Loading />;
  const hoy = pickCurrentDay(trip.days);
  const hechosHoy = hoy ? hoy.actividades.filter((a) => a.estado === 'hecho').length : 0;
  const totalHoy = hoy ? hoy.actividades.length : 0;

  return (
    <div className="app panel">
      <div className="screen">
        <div className="phead">
          <div className="top">
            {(() => {
              const foto = trip.avatares?.[quien === 'Mamá' ? 'mama' : 'papa'];
              return (
                <div style={{ width: 44, height: 44, borderRadius: 15, background: 'var(--coral)', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}>
                  {foto ? <img src={foto} alt="" className="avatar-img" /> : (quien === 'Mamá' ? '👩' : '👨')}
                </div>
              );
            })()}
            <div style={{ flex: 1 }}><div className="n">Panel de {quien}</div><div className="s">{hoy ? `Día ${hoy.numero} · ${hoy.titulo}` : 'Cazadores del Tesoro'}</div></div>
          </div>
          <div className="stats">
            <div className="pstat"><div className="v" style={{ color: '#ffd766' }}>{trip.saldo.saldo}</div><div className="l">doblones de Iago</div></div>
            <div className="pstat"><div className="v" style={{ color: '#fff' }}>{hechosHoy}/{totalHoy}</div><div className="l">retos de hoy</div></div>
            <div className="pstat"><div className="v" style={{ color: '#e2543f' }}>{pend.length}</div><div className="l">por aprobar</div></div>
          </div>
        </div>

        <div className="plabel">PENDIENTE DE APROBAR</div>
        {pend.length === 0 && <div className="empty">Nada pendiente ahora mismo 🎉<br />Cuando Iago envíe un reto, aparecerá aquí.</div>}
        {pend.map((s) => (
          <div key={s.id} className="pcard">
            <div className="prow">
              {s.foto_url
                ? <img className="photo" src={s.foto_url} alt="Foto de Iago" />
                : <div className="photo" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 30 }}>{s.icono}</div>}
              <div className="pt">
                <div className="pn">{s.reto}</div>
                <div className="pd">{s.dia_titulo} · {haceRato(s.creado_at)} · +{s.doblones} 🪙</div>
                {s.comentario && <div className="pd" style={{ marginTop: 4, fontStyle: 'italic' }}>«{s.comentario}»</div>}
              </div>
            </div>
            <div className="prowbtns">
              <button className="pbtn ok" onClick={() => resolver(s.id, 'approve')}>✓ Aprobar</button>
              <button className="pbtn no" onClick={() => resolver(s.id, 'reject')}>✕</button>
            </div>
          </div>
        ))}
      </div>
      <ParentNav />
    </div>
  );
}
