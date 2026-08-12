import { useState } from 'react';
import { useApp } from '../../lib/store';
import { api } from '../../lib/api';
import { ParentNav, Loading } from '../../ui';

export default function PadresPremios() {
  const { trip, refresh, showToast } = useApp();
  const quien = localStorage.getItem('quien') || 'Papá';
  const [edit, setEdit] = useState(null); // null | 'new' | reward

  if (!trip) return <Loading />;
  const saldo = trip.saldo.saldo;

  async function accion(fn, ok) {
    try { await fn(); await refresh(); if (ok) showToast(ok); }
    catch (e) { showToast(e.message, 'err'); }
  }

  async function guardar(form) {
    const body = { icono: form.icono || '🎁', nombre: form.nombre, coste: parseInt(form.coste, 10) || 0, nota: form.nota };
    if (!body.nombre) return showToast('Ponle un nombre al premio', 'err');
    if (edit === 'new') await accion(() => api.createReward(body), 'Premio añadido');
    else await accion(() => api.updateReward(edit.id, body), 'Premio guardado');
    setEdit(null);
  }

  return (
    <div className="app panel">
      <div className="screen">
        <div className="phead">
          <div className="top">
            <div style={{ flex: 1 }}><div className="n">Premios</div><div className="s">Iago tiene {saldo} doblones</div></div>
            <button className="pbtn dark" style={{ flex: 'none', padding: '10px 14px' }} onClick={() => setEdit('new')}>+ Nuevo</button>
          </div>
        </div>

        <div style={{ paddingTop: 8 }}>
          {trip.rewards.map((r) => (
            <div key={r.id} className={`pcard ${r.disponible ? 'hl' : ''}`}>
              <div className="prow">
                <div style={{ width: 54, height: 54, borderRadius: 16, background: r.entregado ? 'var(--teal)' : 'var(--naranja)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, flex: 'none' }}>{r.icono}</div>
                <div className="pt">
                  <div className="pn">{r.nombre}</div>
                  <div className="pd">{r.coste} doblones{r.nota ? ` · ${r.nota}` : ''}</div>
                  <div className="pd" style={{ marginTop: 2, fontWeight: 800, color: r.entregado ? 'var(--teal)' : r.disponible ? 'var(--coral)' : '#a89c88' }}>
                    {r.entregado ? '✓ Entregado' : r.disponible ? '¡Se puede canjear!' : `Faltan ${r.faltan}`}
                  </div>
                </div>
              </div>
              <div className="prowbtns">
                {r.entregado
                  ? <button className="pbtn ghost" onClick={() => accion(() => api.undeliver(r.id), 'Devuelto')}>↩ Deshacer entrega</button>
                  : <button className="pbtn ok" disabled={!r.disponible} style={{ opacity: r.disponible ? 1 : 0.5 }} onClick={() => accion(() => api.deliver(r.id, quien), '🎁 ¡Entregado! (−' + r.coste + ' doblones)')}>Entregar premio</button>}
                <button className="pbtn no" onClick={() => setEdit(r)} style={{ width: 52 }}>✏️</button>
              </div>
            </div>
          ))}
        </div>
        <div className="note">Al entregar un premio se descuentan los doblones del saldo de Iago.</div>
      </div>

      {edit && <RewardSheet reward={edit === 'new' ? null : edit} onClose={() => setEdit(null)} onSave={guardar}
        onDelete={edit !== 'new' ? () => { accion(() => api.deleteReward(edit.id), 'Premio borrado'); setEdit(null); } : null} />}

      <ParentNav />
    </div>
  );
}

function RewardSheet({ reward, onClose, onSave, onDelete }) {
  const [f, setF] = useState({ icono: reward?.icono || '🎁', nombre: reward?.nombre || '', coste: reward?.coste ?? 100, nota: reward?.nota || '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <h3>{reward ? 'Editar premio' : 'Nuevo premio'}</h3>
        <div className="row2">
          <div className="field" style={{ maxWidth: 90 }}><label>Icono</label><input className="input" value={f.icono} onChange={set('icono')} maxLength={4} /></div>
          <div className="field"><label>Coste (doblones)</label><input className="input" type="number" inputMode="numeric" value={f.coste} onChange={set('coste')} /></div>
        </div>
        <div className="field"><label>Nombre</label><input className="input" value={f.nombre} onChange={set('nombre')} placeholder="Helado en La Caleta" /></div>
        <div className="field"><label>Nota (opcional)</label><input className="input" value={f.nota} onChange={set('nota')} placeholder="Hay que comprarlo" /></div>
        <button className="btn sm teal" style={{ marginTop: 6 }} onClick={() => onSave(f)}>Guardar</button>
        {onDelete && <button className="btn sm" style={{ background: 'transparent', color: '#b53c2b', boxShadow: 'none', marginTop: 4 }} onClick={onDelete}>Borrar premio</button>}
        <button className="btn ghost" style={{ marginTop: 4 }} onClick={onClose}>Cancelar</button>
      </div>
    </div>
  );
}
