import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../lib/store';
import { api } from '../lib/api';

export default function Login() {
  const { role, setRole, refresh, showToast } = useApp();
  const nav = useNavigate();
  const [step, setStep] = useState('choose'); // choose | pin
  const [quien, setQuien] = useState('Papá');
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);

  if (role === 'kid') return nav('/', { replace: true });
  if (role === 'parent') return nav('/padres', { replace: true });

  async function entrarIago() {
    setBusy(true);
    try { await api.loginKid(); await refresh(); setRole('kid'); nav('/', { replace: true }); }
    catch (e) { showToast(e.message, 'err'); setBusy(false); }
  }

  async function tryPin(nuevo) {
    setPin(nuevo);
    if (nuevo.length === 4) {
      setBusy(true);
      try {
        await api.loginParent(nuevo);
        localStorage.setItem('quien', quien);
        await refresh();
        setRole('parent');
        nav('/padres', { replace: true });
      } catch (e) {
        showToast(e.message, 'err');
        setPin('');
        setBusy(false);
      }
    }
  }

  if (step === 'pin') {
    const press = (d) => !busy && pin.length < 4 && tryPin(pin + d);
    return (
      <div className="app">
        <div className="login">
          <button className="back" onClick={() => { setStep('choose'); setPin(''); }} aria-label="Volver">‹</button>
          <div className="pinwrap">
            <div style={{ fontSize: 56 }}>🔒</div>
            <div className="h-display" style={{ fontSize: 30, marginTop: 8 }}>Clave de {quien.toLowerCase()}</div>
            <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--marron-mid)', marginTop: 6 }}>Introduce el PIN de 4 dígitos</div>
            <div className="pindots">
              {[0, 1, 2, 3].map((i) => <span key={i} className={`pindot ${i < pin.length ? 'on' : ''}`} />)}
            </div>
            <div className="keypad">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
                <button key={d} className="key" onClick={() => press(String(d))}>{d}</button>
              ))}
              <button className="key fn" onClick={() => setPin('')}>C</button>
              <button className="key" onClick={() => press('0')}>0</button>
              <button className="key fn" onClick={() => setPin(pin.slice(0, -1))}>⌫</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <div className="login">
        <div className="hero">
          <div className="flag">🏴‍☠️</div>
          <div className="title">Cazadores del<br />tesoro en Cádiz</div>
          <div className="dates">Del 19 al 26 de agosto</div>
        </div>
        <div className="profiles">
          <button className="profile kid" onClick={entrarIago} disabled={busy}>
            <span className="pav">🧒</span>
            <span style={{ flex: 1 }}><span className="pn">IAGO</span><br /><span className="ps">Capitán de la Bahía</span></span>
            <span className="arrow">›</span>
          </button>
          <button className="profile parent" onClick={() => { setQuien('Papá'); setStep('pin'); }}>
            <span className="pav">👨</span>
            <span style={{ flex: 1 }}><span className="pn">Papá</span><br /><span className="ps">Aprobar retos y premios</span></span>
            <span className="arrow">›</span>
          </button>
          <button className="profile parent" onClick={() => { setQuien('Mamá'); setStep('pin'); }}>
            <span className="pav">👩</span>
            <span style={{ flex: 1 }}><span className="pn">Mamá</span><br /><span className="ps">Aprobar retos y premios</span></span>
            <span className="arrow">›</span>
          </button>
        </div>
        <div className="note">Toca tu foto para entrar · papá y mamá entran con la clave</div>
      </div>
    </div>
  );
}
