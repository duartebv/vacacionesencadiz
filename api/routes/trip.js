// Lectura del estado del juego (mapa, retos, premios, insignias, saldo).
import { getActiveTrip, getFullState } from '../db.js';

export default async function tripRoutes(app) {
  // Estado completo — lo consume tanto la app de Iago como el panel de padres.
  app.get('/api/trip/active', async (req, reply) => {
    const trip = getActiveTrip();
    if (!trip) return reply.code(404).send({ error: 'No hay ningún viaje activo.' });
    return getFullState(trip.id);
  });
}
