import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useApp } from '../lib/store';
import { api } from '../lib/api';
import { Back, Loading } from '../ui';

function findActivity(trip, id) {
  for (const d of trip?.days || []) {
    const a = d.actividades.find((x) => String(x.id) === String(id));
    if (a) return { act: a, dia: d };
  }
  return {};
}

export default function RetoDetalle() {
  const { id } = useParams();
  const { trip, refresh, showToast } = useApp();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);

  if (!trip) return <Loading />;
  const { act, dia } = findActivity(trip, id);
  if (!act) return <div className="app"><div className="center">Reto no encontrado<button className="btn ghost" style={{ maxWidth: 200 }} onClick={() => nav('/')}>Volver al mapa</button></div></div>;

  async function marcarHecho() {
    setBusy(true);
    try {
      await api.submit(act.id, new FormData());
      await refresh();
      nav('/enviado', { state: { titulo: act.titulo, doblones: act.doblones, foto: false } });
    } catch (e) { showToast(e.message, 'err'); setBusy(false); }
  }

  const accion = () => {
    if (act.estado === 'disponible') {
      if (act.requiere_foto) return <button className="btn" onClick={() => nav(`/reto/${act.id}/camara`)}>📸 ¡Hacer la foto!</button>;
      return <button className="btn teal" onClick={marcarHecho} disabled={busy}>{busy ? 'Enviando…' : '✋ ¡Ya lo he hecho!'}</button>;
    }
    if (act.estado === 'pendiente') return <button className="btn" disabled>⏳ Esperando visto bueno</button>;
    return <button className="btn teal" disabled>✓ ¡Reto conseguido!</button>;
  };

  return (
    <div className="app">
      <div className="screen nostrong" style={{ paddingBottom: 40 }}>
        <div style={{ height: 232, background: 'repeating-linear-gradient(135deg,#e6d3ae,#e6d3ae 12px,#dfc99f 12px,#dfc99f 24px)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 92 }}>
          <Back to="/" />
          <span>{act.icono}</span>
        </div>
        <div style={{ marginTop: -26, background: 'var(--arena)', borderRadius: '30px 30px 0 0', position: 'relative', paddingTop: 18 }}>
          <div className="pad" style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <span style={{ background: 'var(--coral)', color: '#fff', borderRadius: 999, padding: '6px 13px', fontSize: 12, fontWeight: 800 }}>
              {act.requiere_foto ? 'HACER FOTO' : 'RETO'}
            </span>
            <span style={{ background: '#fff5df', border: '3px solid var(--oro)', borderRadius: 999, padding: '4px 13px', fontFamily: 'var(--impact)', fontSize: 17, color: 'var(--oro-txt)' }}>+{act.doblones} 🪙</span>
          </div>
          <div className="pad h-display" style={{ fontSize: 30, marginTop: 12 }}>{act.titulo}</div>
          {act.descripcion && <div className="pad" style={{ fontSize: 17, color: '#6b4a29', lineHeight: 1.5, marginTop: 10 }}>{act.descripcion}</div>}

          {act.pista && (
            <div className="info"><span className="ii">💡</span><span className="it"><b>Pista:</b> {act.pista}</span></div>
          )}
          <div className="chips">
            {act.lugar && <div className="chip"><div className="ci">📍</div><div className="cl">{act.lugar}</div></div>}
            {act.momento && <div className="chip"><div className="ci">⏰</div><div className="cl">{act.momento}</div></div>}
            <div className="chip"><div className="ci">🏅</div><div className="cl">{dia.insignia_nombre?.split(' ')[0] || 'Insignia'}</div></div>
          </div>

          <div className="pad" style={{ marginTop: 20 }}>{accion()}</div>
          <div className="note">Papá o mamá lo aprueban desde su panel</div>
        </div>
      </div>
    </div>
  );
}
