// Lectura del estado del juego (mapa, retos, premios, insignias, saldo).
import { getActiveTrip, getFullState, getSettings, getAvatars } from '../db.js';

export default async function tripRoutes(app) {
  // Estado completo — lo consume tanto la app de Iago como el panel de padres.
  app.get('/api/trip/active', async (req, reply) => {
    const trip = getActiveTrip();
    if (!trip) return reply.code(404).send({ error: 'No hay ningún viaje activo.' });
    return getFullState(trip.id);
  });

  // Config mínima pública — la usa la pantalla de login antes de iniciar sesión.
  app.get('/api/config', async (req, reply) => {
    const trip = getActiveTrip();
    if (!trip) return reply.code(404).send({ error: 'No hay ningún viaje activo.' });
    const settings = getSettings(trip.id);
    return {
      jugador_nombre: trip.jugador_nombre,
      entrada_suma: settings ? !!settings.entrada_suma_activa : true,
      avatares: getAvatars(trip.id),
    };
  });
}
