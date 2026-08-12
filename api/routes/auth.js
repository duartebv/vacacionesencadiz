// Autenticación: Iago entra libre; papá/mamá con PIN.
import { getActiveTrip, getSettings, verifyPin } from '../db.js';

export default async function authRoutes(app) {
  app.get('/api/auth/me', async (req) => ({ role: req.role }));

  app.post('/api/auth/kid', async (req, reply) => {
    app.setRole(reply, 'kid');
    return { ok: true, role: 'kid' };
  });

  app.post('/api/auth/parent', async (req, reply) => {
    const pin = (req.body && req.body.pin) || '';
    const trip = getActiveTrip();
    if (!trip) return reply.code(404).send({ error: 'No hay ningún viaje activo.' });
    const settings = getSettings(trip.id);
    if (!settings || !verifyPin(pin, settings.pin_hash)) {
      return reply.code(401).send({ error: 'PIN incorrecto.' });
    }
    app.setRole(reply, 'parent');
    return { ok: true, role: 'parent' };
  });

  app.post('/api/auth/logout', async (req, reply) => {
    reply.clearCookie('rol', { path: '/' });
    return { ok: true };
  });
}
