import { useState, useEffect } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useApp } from '../lib/store';
import { api } from '../lib/api';

export default function Login() {
  const { role, setRole, refresh, showToast } = useApp();
  const nav = useNavigate();
  const [step, setStep] = useState('choose'); // choose | suma | pin
  const [quien, setQuien] = useState('Papá');
  const [pin, setPin] = useState('');
  const [sum, setSum] = useState({ a: 0, b: 0 });
  const [answer, setAnswer] = useState('');
  const [jugador, setJugador] = useState('Iago');
  const [avatares, setAvatares] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.config().then((c) => setAvatares(c.avatares || {})).catch(() => {});
  }, []);

  if (role === 'kid') return <Navigate to="/" replace />;
  if (role === 'parent') return <Navigate to="/padres" replace />;

  const pav = (url, emoji) => (url
    ? <span className="pav" style={{ padding: 0, overflow: 'hidden' }}><img src={url} alt="" className="avatar-img" /></span>
    : <span className="pav">{emoji}</span>);

  async function entrarKid() {
    await api.loginKid();
    await refresh();
    setRole('kid');
    nav('/', { replace: true });
  }

  async function pulsarIago() {
    setBusy(true);
    try {
      const cfg = await api.config();
      if (cfg.jugador_nombre) setJugador(cfg.jugador_nombre);
      if (cfg.entrada_suma) {
        setSum({ a: 2 + Math.floor(Math.random() * 8), b: 2 + Math.floor(Math.random() * 8) });
        setAnswer('');
        setStep('suma');
        setBusy(false);
      } else {
        await entrarKid();
      }
    } catch (e) { showToast(e.message, 'err'); setBusy(false); }
  }

  async function comprobarSuma() {
    if (parseInt(answer, 10) === sum.a + sum.b) {
      setBusy(true);
      try { await entrarKid(); } catch (e) { showToast(e.message, 'err'); setBusy(false); }
    } else {
      showToast('¡Casi! Vuelve a intentarlo', 'err');
      setAnswer('');
    }
  }

  async function submitPin(code) {
    setBusy(true);
    try {
      await api.loginParent(code);
      localStorage.setItem('quien', quien);
      await refresh();
      setRole('parent');
      nav('/padres', { replace: true });
    } catch (e) { showToast(e.message, 'err'); setPin(''); setBusy(false); }
  }

  useEffect(() => {
    if (step === 'pin' && pin.length === 4 && !busy) submitPin(pin);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin, step]);

  // --- pantalla de la suma (cofre) -----------------------------------------
  if (step === 'suma') {
    const press = (d) => setAnswer((a) => (a.length < 3 ? a + d : a));
    return (
      <div className="app">
        <div className="login">
          <button className="back" onClick={() => { setStep('choose'); setAnswer(''); }} aria-label="Volver">‹</button>
          <div className="pinwrap">
            <div style={{ fontSize: 52 }}>🔒</div>
            <div className="h-display" style={{ fontSize: 30, marginTop: 6 }}>Abre el cofre, {jugador}</div>
            <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--marron-mid)', marginTop: 6 }}>Resuelve la suma secreta</div>
            <div style={{ margin: '20px 26px 0', background: 'var(--crema)', border: '4px solid var(--oro)', borderRadius: 26, padding: 20 }}>
              <div style={{ fontFamily: 'var(--impact)', fontSize: 46, color: 'var(--marron)', letterSpacing: 1 }}>{sum.a} + {sum.b} = ?</div>
              <div style={{ marginTop: 14, height: 58, borderRadius: 18, background: '#f0e3c6', border: '3px dashed #c78e4a', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--impact)', fontSize: 36, color: 'var(--marron)' }}>{answer || ' '}</div>
            </div>
            <div className="keypad">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => <button key={d} className="key" onClick={() => press(String(d))}>{d}</button>)}
              <button className="key fn" onClick={() => setAnswer((a) => a.slice(0, -1))}>⌫</button>
              <button className="key" onClick={() => press('0')}>0</button>
              <button className="key" style={{ background: 'var(--teal)', color: '#fff', boxShadow: '0 4px 0 var(--teal-sh)', fontSize: 30 }} onClick={comprobarSuma} disabled={busy || !answer}>✓</button>
            </div>
            <div className="note">¿Te ayudo? Pídeselo a papá o mamá</div>
          </div>
        </div>
      </div>
    );
  }

  // --- pantalla del PIN (padres) -------------------------------------------
  if (step === 'pin') {
    const press = (d) => setPin((p) => (p.length < 4 ? p + d : p));
    return (
      <div className="app">
        <div className="login">
          <button className="back" onClick={() => { setStep('choose'); setPin(''); }} aria-label="Volver">‹</button>
          <div className="pinwrap">
            <div style={{ fontSize: 56 }}>🔒</div>
            <div className="h-display" style={{ fontSize: 30, marginTop: 8 }}>Clave de {quien.toLowerCase()}</div>
            <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--marron-mid)', marginTop: 6 }}>Introduce el PIN de 4 dígitos</div>
            <div className="pindots">{[0, 1, 2, 3].map((i) => <span key={i} className={`pindot ${i < pin.length ? 'on' : ''}`} />)}</div>
            <div className="keypad">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => <button key={d} className="key" onClick={() => press(String(d))}>{d}</button>)}
              <button className="key fn" onClick={() => setPin('')}>C</button>
              <button className="key" onClick={() => press('0')}>0</button>
              <button className="key fn" onClick={() => setPin((p) => p.slice(0, -1))}>⌫</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- elegir perfil --------------------------------------------------------
  return (
    <div className="app">
      <div className="login">
        <div className="hero">
          <div className="flag">🏴‍☠️</div>
          <div className="title">Cazadores del<br />tesoro en Cádiz</div>
          <div className="dates">Del 19 al 26 de agosto</div>
        </div>
        <div className="profiles">
          <button className="profile kid" onClick={pulsarIago} disabled={busy}>
            {pav(avatares.jugador, '🧒')}
            <span style={{ flex: 1 }}><span className="pn">IAGO</span><br /><span className="ps">Capitán de la Bahía</span></span>
            <span className="arrow">›</span>
          </button>
          <button className="profile parent" onClick={() => { setQuien('Papá'); setStep('pin'); }}>
            {pav(avatares.papa, '👨')}
            <span style={{ flex: 1 }}><span className="pn">Papá</span><br /><span className="ps">Aprobar retos y premios</span></span>
            <span className="arrow">›</span>
          </button>
          <button className="profile parent" onClick={() => { setQuien('Mamá'); setStep('pin'); }}>
            {pav(avatares.mama, '👩')}
            <span style={{ flex: 1 }}><span className="pn">Mamá</span><br /><span className="ps">Aprobar retos y premios</span></span>
            <span className="arrow">›</span>
          </button>
        </div>
        <div className="note">Toca tu foto para entrar · papá y mamá entran con la clave</div>
      </div>
    </div>
  );
}
