import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../lib/store';
import { api } from '../../lib/api';
import { ParentNav, Loading } from '../../ui';

export default function Ajustes() {
  const { trip, refresh, logout, showToast } = useApp();
  const nav = useNavigate();
  const [pin1, setPin1] = useState('');
  const [pin2, setPin2] = useState('');
  const [restan, setRestan] = useState(null);
  const [suma, setSuma] = useState(null);
  const [confirmWipe, setConfirmWipe] = useState(false);

  if (!trip) return <Loading />;
  const restanActual = restan ?? trip.ajustes?.premios_restan_doblones ?? true;
  const sumaActual = suma ?? trip.ajustes?.entrada_suma_activa ?? true;

  async function guardarPin() {
    if (!/^\d{4,8}$/.test(pin1)) return showToast('El PIN debe tener de 4 a 8 dígitos', 'err');
    if (pin1 !== pin2) return showToast('Los dos PIN no coinciden', 'err');
    try { await api.settings({ pin: pin1 }); setPin1(''); setPin2(''); showToast('PIN cambiado'); }
    catch (e) { showToast(e.message, 'err'); }
  }

  async function toggleRestan() {
    const nuevo = !restanActual;
    setRestan(nuevo);
    try { await api.settings({ premios_restan_doblones: nuevo }); await refresh(); showToast('Ajuste guardado'); }
    catch (e) { showToast(e.message, 'err'); setRestan(!nuevo); }
  }

  async function toggleSuma() {
    const nuevo = !sumaActual;
    setSuma(nuevo);
    try { await api.settings({ entrada_suma_activa: nuevo }); await refresh(); showToast('Ajuste guardado'); }
    catch (e) { showToast(e.message, 'err'); setSuma(!nuevo); }
  }

  async function vaciarFotos() {
    try { const r = await api.wipePhotos(); showToast(`Fotos borradas: ${r.borradas}`); setConfirmWipe(false); }
    catch (e) { showToast(e.message, 'err'); }
  }

  return (
    <div className="app panel">
      <div className="screen">
        <div className="phead"><div className="top"><div style={{ flex: 1 }}><div className="n">Ajustes</div><div className="s">{trip.trip.nombre}</div></div></div></div>

        <div className="plabel">CAMBIAR EL PIN DE PADRES</div>
        <div className="pcard">
          <div className="field"><label>Nuevo PIN (4 a 8 dígitos)</label><input className="input" type="password" inputMode="numeric" value={pin1} onChange={(e) => setPin1(e.target.value.replace(/\D/g, ''))} /></div>
          <div className="field"><label>Repite el PIN</label><input className="input" type="password" inputMode="numeric" value={pin2} onChange={(e) => setPin2(e.target.value.replace(/\D/g, ''))} /></div>
          <button className="btn sm teal" onClick={guardarPin}>Guardar PIN</button>
        </div>

        <div className="plabel">ENTRADA DE IAGO</div>
        <div className="toggle">
          <div><div style={{ fontWeight: 800, color: '#2f2419' }}>Suma para entrar</div><div style={{ fontSize: 12, color: '#7d7263' }}>Iago resuelve una suma sencilla al entrar. Quítalo si le supone una barrera.</div></div>
          <button className={`switch ${sumaActual ? 'on' : ''}`} onClick={toggleSuma} aria-label="Suma para entrar" />
        </div>

        <div className="plabel">PREMIOS</div>
        <div className="toggle">
          <div><div style={{ fontWeight: 800, color: '#2f2419' }}>Los premios gastan doblones</div><div style={{ fontSize: 12, color: '#7d7263' }}>Al canjear, se descuentan del saldo de Iago</div></div>
          <button className={`switch ${restanActual ? 'on' : ''}`} onClick={toggleRestan} aria-label="Los premios gastan doblones" />
        </div>

        <div className="plabel">FIN DEL VIAJE</div>
        <div className="pcard">
          <div style={{ fontSize: 14, color: '#7d7263', marginBottom: 12 }}>Borra todas las fotos que Iago haya subido durante el viaje. No se puede deshacer.</div>
          {confirmWipe
            ? <div className="row2"><button className="pbtn ok" style={{ background: '#b53c2b' }} onClick={vaciarFotos}>Sí, borrar todas</button><button className="pbtn ghost" onClick={() => setConfirmWipe(false)}>Cancelar</button></div>
            : <button className="btn sm" onClick={() => setConfirmWipe(true)}>🗑️ Vaciar todas las fotos</button>}
        </div>

        <div style={{ padding: '10px 20px 20px' }}>
          <button className="btn ghost" onClick={async () => { await logout(); nav('/login', { replace: true }); }}>Cerrar sesión</button>
        </div>
      </div>
      <ParentNav />
    </div>
  );
}
