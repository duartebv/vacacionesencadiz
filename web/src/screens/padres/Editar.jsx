import { useState } from 'react';
import { useApp } from '../../lib/store';
import { api } from '../../lib/api';
import { ParentNav, Loading } from '../../ui';
import { pickCurrentDay, fechaLarga } from '../../lib/util';

export default function Editar() {
  const { trip, refresh, showToast } = useApp();
  const [abierto, setAbierto] = useState(() => pickCurrentDay(trip?.days)?.fecha || '');
  const [edit, setEdit] = useState(null); // actividad en edición

  if (!trip) return <Loading />;

  async function guardar(patch) {
    try {
      await api.editActivity(edit.id, patch);
      await refresh();
      showToast('Reto guardado');
      setEdit(null);
    } catch (e) { showToast(e.message, 'err'); }
  }

  return (
    <div className="app panel">
      <div className="screen">
        <div className="phead">
          <div className="top"><div style={{ flex: 1 }}><div className="n">Los 8 días</div><div className="s">Toca un reto para editarlo</div></div></div>
        </div>

        <div style={{ padding: '12px 0' }}>
          {trip.days.map((d) => {
            const open = abierto === d.fecha;
            return (
              <div key={d.fecha} style={{ margin: '0 20px 10px' }}>
                <button className="pcard" style={{ margin: 0, width: '100%', textAlign: 'left', border: 'none', display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }} onClick={() => setAbierto(open ? '' : d.fecha)}>
                  <span style={{ fontFamily: 'var(--impact)', fontSize: 20, color: 'var(--coral)', width: 30 }}>{d.fecha.slice(8)}</span>
                  <span style={{ flex: 1 }}><span className="pn">{d.titulo}</span><br /><span className="pd">{fechaLarga(d.fecha)} · {d.actividades.length} retos</span></span>
                  <span style={{ fontSize: 20, color: '#b09a76' }}>{open ? '▾' : '▸'}</span>
                </button>
                {open && (
                  <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {d.actividades.map((a) => (
                      <button key={a.id} className="pcard" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left', border: 'none', cursor: 'pointer', padding: 12 }} onClick={() => setEdit(a)}>
                        <span style={{ fontSize: 24 }}>{a.icono}</span>
                        <span style={{ flex: 1 }}><span className="pn" style={{ fontSize: 15 }}>{a.titulo}</span><br /><span className="pd">{a.doblones} 🪙 · {a.requiere_foto ? 'con foto' : 'sin foto'}</span></span>
                        <span style={{ fontSize: 18, color: '#b09a76' }}>✏️</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {edit && <ActSheet act={edit} onClose={() => setEdit(null)} onSave={guardar} />}
      <ParentNav />
    </div>
  );
}

function ActSheet({ act, onClose, onSave }) {
  const [f, setF] = useState({
    icono: act.icono || '', titulo: act.titulo || '', descripcion: act.descripcion || '',
    doblones: act.doblones ?? 0, pista: act.pista || '', lugar: act.lugar || '', momento: act.momento || '',
    requiere_foto: !!act.requiere_foto,
  });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <h3>Editar reto</h3>
        <div className="row2">
          <div className="field" style={{ maxWidth: 90 }}><label>Icono</label><input className="input" value={f.icono} onChange={set('icono')} maxLength={4} /></div>
          <div className="field"><label>Doblones</label><input className="input" type="number" inputMode="numeric" value={f.doblones} onChange={set('doblones')} /></div>
        </div>
        <div className="field"><label>Título</label><input className="input" value={f.titulo} onChange={set('titulo')} /></div>
        <div className="field"><label>Descripción</label><textarea className="textarea" value={f.descripcion} onChange={set('descripcion')} /></div>
        <div className="field"><label>Pista</label><input className="input" value={f.pista} onChange={set('pista')} /></div>
        <div className="row2">
          <div className="field"><label>Lugar</label><input className="input" value={f.lugar} onChange={set('lugar')} /></div>
          <div className="field"><label>Momento</label><input className="input" value={f.momento} onChange={set('momento')} /></div>
        </div>
        <div className="toggle" style={{ margin: '0 0 12px' }}>
          <div><div style={{ fontWeight: 800, color: '#2f2419' }}>Requiere foto</div><div style={{ fontSize: 12, color: '#7d7263' }}>Si no, Iago lo marca con «¡Hecho!»</div></div>
          <button className={`switch ${f.requiere_foto ? 'on' : ''}`} onClick={() => setF({ ...f, requiere_foto: !f.requiere_foto })} aria-label="Requiere foto" />
        </div>
        <button className="btn sm teal" onClick={() => onSave({ ...f, doblones: parseInt(f.doblones, 10) || 0, requiere_foto: f.requiere_foto ? 1 : 0 })}>Guardar</button>
        <button className="btn ghost" style={{ marginTop: 6 }} onClick={onClose}>Cancelar</button>
      </div>
    </div>
  );
}
