import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useApp } from './lib/store';
import { Loading, Toast, Celebration } from './ui';
import { initAudio } from './lib/celebrate';

import Login from './screens/Login';
import Mapa from './screens/Mapa';
import RetoDetalle from './screens/RetoDetalle';
import Camara from './screens/Camara';
import Enviado from './screens/Enviado';
import Premios from './screens/Premios';
import Insignias from './screens/Insignias';
import Aprobar from './screens/padres/Aprobar';
import PadresPremios from './screens/padres/PadresPremios';
import Editar from './screens/padres/Editar';
import Ajustes from './screens/padres/Ajustes';

function Guard({ need, children }) {
  const { role } = useApp();
  if (role === need) return children;
  if (role === 'kid') return <Navigate to="/" replace />;
  if (role === 'parent') return <Navigate to="/padres" replace />;
  return <Navigate to="/login" replace />;
}

export default function App() {
  const { role, loading } = useApp();

  // Desbloquea el audio con el primer toque (política de navegadores móviles).
  useEffect(() => {
    const unlock = () => initAudio();
    window.addEventListener('pointerdown', unlock, { once: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  if (loading) return <Loading />;

  return (
    <>
      <Routes>
        <Route path="/login" element={<Login />} />

        {/* App de Iago */}
        <Route path="/" element={<Guard need="kid"><Mapa /></Guard>} />
        <Route path="/reto/:id" element={<Guard need="kid"><RetoDetalle /></Guard>} />
        <Route path="/reto/:id/camara" element={<Guard need="kid"><Camara /></Guard>} />
        <Route path="/enviado" element={<Guard need="kid"><Enviado /></Guard>} />
        <Route path="/premios" element={<Guard need="kid"><Premios /></Guard>} />
        <Route path="/insignias" element={<Guard need="kid"><Insignias /></Guard>} />

        {/* Panel de padres */}
        <Route path="/padres" element={<Guard need="parent"><Aprobar /></Guard>} />
        <Route path="/padres/premios" element={<Guard need="parent"><PadresPremios /></Guard>} />
        <Route path="/padres/dias" element={<Guard need="parent"><Editar /></Guard>} />
        <Route path="/padres/ajustes" element={<Guard need="parent"><Ajustes /></Guard>} />

        <Route path="*" element={<Navigate to={role === 'parent' ? '/padres' : role === 'kid' ? '/' : '/login'} replace />} />
      </Routes>
      <Toast />
      <Celebration />
    </>
  );
}
