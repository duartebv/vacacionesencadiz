// Servidor Fastify de Cazadores del Tesoro en Cádiz.
import Fastify from 'fastify';
import cookie from '@fastify/cookie';
import multipart from '@fastify/multipart';
import fastifyStatic from '@fastify/static';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { migrate } from './db.js';
import authRoutes from './routes/auth.js';
import tripRoutes from './routes/trip.js';
import submissionRoutes from './routes/submissions.js';
import adminRoutes from './routes/admin.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const PORT = Number(process.env.PORT || 3001);
const HOST = process.env.HOST || '0.0.0.0';
const COOKIE_SECRET = process.env.COOKIE_SECRET || 'cambia-esto-en-produccion-por-favor';
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, 'uploads');
const AVATAR_DIR = path.join(UPLOAD_DIR, 'avatars');
const WEB_DIST = path.join(__dirname, '..', 'web', 'dist');

fs.mkdirSync(UPLOAD_DIR, { recursive: true });
fs.mkdirSync(AVATAR_DIR, { recursive: true });
migrate();

const app = Fastify({ logger: { level: process.env.LOG_LEVEL || 'info' }, bodyLimit: 1024 * 1024 });

await app.register(cookie, { secret: COOKIE_SECRET });
await app.register(multipart, { limits: { fileSize: 12 * 1024 * 1024, files: 1 } });

// --- helpers de sesión (cookie firmada "rol" = 'kid' | 'parent') -------------
app.decorate('setRole', function (reply, role) {
  reply.setCookie('rol', role, {
    signed: true, httpOnly: true, sameSite: 'lax', path: '/',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 30,
  });
});
app.decorateRequest('role', null);
app.addHook('onRequest', async (req) => {
  const raw = req.cookies?.rol;
  if (!raw) { req.role = null; return; }
  const un = app.unsignCookie(raw);
  req.role = un.valid ? un.value : null;
});
app.decorate('requireParent', async (req, reply) => {
  if (req.role !== 'parent') return reply.code(401).send({ error: 'Necesitas ser papá o mamá (PIN).' });
});
app.decorate('requireAuth', async (req, reply) => {
  if (!req.role) return reply.code(401).send({ error: 'Inicia sesión.' });
});

// --- fotos de retos (servidas solo con sesión iniciada) ----------------------
await app.register(fastifyStatic, { root: UPLOAD_DIR, prefix: '/api/media/', decorateReply: true });
app.addHook('onRequest', async (req, reply) => {
  if (req.url.startsWith('/api/media/') && !req.role) {
    return reply.code(401).send({ error: 'No autorizado.' });
  }
});
// --- fotos de perfil (públicas: se ven en la pantalla de elegir perfil) -------
await app.register(fastifyStatic, { root: AVATAR_DIR, prefix: '/api/avatars/', decorateReply: false });
app.decorate('UPLOAD_DIR', UPLOAD_DIR);
app.decorate('AVATAR_DIR', AVATAR_DIR);

// --- rutas de la API ---------------------------------------------------------
app.get('/api/health', async () => ({ ok: true }));
await app.register(authRoutes);
await app.register(tripRoutes);
await app.register(submissionRoutes);
await app.register(adminRoutes);

// --- frontend en producción (web/dist) + fallback SPA ------------------------
if (fs.existsSync(WEB_DIST)) {
  await app.register(fastifyStatic, { root: WEB_DIST, prefix: '/', decorateReply: false });
  app.setNotFoundHandler((req, reply) => {
    if (req.raw.url.startsWith('/api/')) return reply.code(404).send({ error: 'No encontrado.' });
    return reply.sendFile('index.html', WEB_DIST);
  });
}

app.listen({ port: PORT, host: HOST })
  .then(() => app.log.info(`API lista en http://localhost:${PORT}`))
  .catch((err) => { app.log.error(err); process.exit(1); });
