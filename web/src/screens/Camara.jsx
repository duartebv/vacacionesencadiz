import { useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useApp } from '../lib/store';
import { api } from '../lib/api';
import { Back, Loading } from '../ui';

function findActivity(trip, id) {
  for (const d of trip?.days || []) {
    const a = d.actividades.find((x) => String(x.id) === String(id));
    if (a) return a;
  }
  return null;
}

export default function Camara() {
  const { id } = useParams();
  const { trip, refresh, showToast } = useApp();
  const nav = useNavigate();
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);

  if (!trip) return <Loading />;
  const act = findActivity(trip, id);
  if (!act) return <div className="app"><div className="center">Reto no encontrado</div></div>;

  function pick(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
  }

  async function enviar() {
    if (!file) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('foto', file);
      await api.submit(act.id, fd);
      await refresh();
      nav('/enviado', { state: { titulo: act.titulo, doblones: act.doblones, foto: true } });
    } catch (e) { showToast(e.message, 'err'); setBusy(false); }
  }

  return (
    <div className="app dark">
      <div className="screen nostrong" style={{ background: '#2a2118', minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: 'calc(env(safe-area-inset-top) + 44px) 20px 12px', display: 'flex', alignItems: 'center', gap: 12, color: '#fff' }}>
          <button className="back" style={{ position: 'static', background: 'rgba(255,255,255,.15)', color: '#fff' }} onClick={() => nav(-1)}>✕</button>
          <div style={{ flex: 1, fontFamily: 'var(--display)', fontSize: 20 }}>{act.titulo}</div>
          <span style={{ background: 'var(--coral)', borderRadius: 999, padding: '6px 12px', fontSize: 13, fontWeight: 800 }}>+{act.doblones} 🪙</span>
        </div>

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24 }}>
          {preview ? (
            <img src={preview} alt="Tu foto" style={{ width: 260, height: 260, objectFit: 'cover', borderRadius: 28, border: '4px solid rgba(255,255,255,.5)' }} />
          ) : (
            <div style={{ width: 260, height: 260, border: '4px dashed rgba(255,255,255,.35)', borderRadius: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 64 }}>📷</div>
          )}
          <div style={{ color: 'rgba(255,255,255,.75)', fontWeight: 600, fontSize: 15, textAlign: 'center' }}>
            {preview ? '¿Te gusta cómo ha quedado?' : 'Haz una foto para demostrar el reto'}
          </div>
          <input ref={inputRef} type="file" accept="image/*" capture="environment" onChange={pick} hidden />
        </div>

        <div style={{ padding: '0 22px calc(env(safe-area-inset-bottom) + 34px)', display: 'flex', flexDirection: 'column', gap: 12 }}>
          {preview
            ? <>
                <button className="btn teal" onClick={enviar} disabled={busy}>{busy ? 'Enviando…' : '✓ Enviar la foto'}</button>
                <button className="btn ghost" onClick={() => { setPreview(null); setFile(null); inputRef.current?.click(); }}>🔄 Repetir foto</button>
              </>
            : <button className="btn" onClick={() => inputRef.current?.click()}>📸 Abrir la cámara</button>}
        </div>
      </div>
    </div>
  );
}
