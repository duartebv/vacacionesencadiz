// Panel de padres: editar retos, gestionar premios, ajustes, fotos, avatares.
import fs from 'node:fs';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { randomUUID } from 'node:crypto';
import { db, getActiveTrip, getSaldo, getSettings, hashPin } from '../db.js';

const CAMPOS_ACT = ['icono', 'titulo', 'descripcion', 'doblones', 'tipo', 'pista', 'lugar', 'momento', 'orden', 'requiere_foto'];
const IMG_EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/heic': '.heic' };
const ROLES = ['jugador', 'papa', 'mama'];

export default async function adminRoutes(app) {
  // --- editar un reto --------------------------------------------------------
  app.put('/api/activities/:id', { onRequest: app.requireParent }, async (req, reply) => {
    const act = db.prepare('SELECT * FROM activities WHERE id = ?').get(req.params.id);
    if (!act) return reply.code(404).send({ error: 'Reto no encontrado.' });

    const sets = [];
    const vals = [];
    for (const campo of CAMPOS_ACT) {
      if (req.body && Object.prototype.hasOwnProperty.call(req.body, campo)) {
        let v = req.body[campo];
        if (campo === 'doblones') v = Math.max(0, parseInt(v, 10) || 0);
        if (campo === 'requiere_foto') v = v ? 1 : 0;
        sets.push(`${campo} = ?`);
        vals.push(v);
      }
    }
    if (!sets.length) return reply.code(400).send({ error: 'Nada que actualizar.' });
    vals.push(act.id);
    db.prepare(`UPDATE activities SET ${sets.join(', ')} WHERE id = ?`).run(...vals);
    return { ok: true, activity: db.prepare('SELECT * FROM activities WHERE id = ?').get(act.id) };
  });

  // --- premios: crear / editar / borrar -------------------------------------
  app.post('/api/rewards', { onRequest: app.requireParent }, async (req, reply) => {
    const trip = getActiveTrip();
    if (!trip) return reply.code(404).send({ error: 'No hay viaje activo.' });
    const b = req.body || {};
    if (!b.nombre) return reply.code(400).send({ error: 'El premio necesita un nombre.' });
    const orden = db.prepare('SELECT COALESCE(MAX(orden), -1) + 1 AS n FROM rewards WHERE trip_id = ?').get(trip.id).n;
    const info = db.prepare(
      `INSERT INTO rewards (trip_id, icono, nombre, coste, nota, orden) VALUES (?, ?, ?, ?, ?, ?)`
    ).run(trip.id, b.icono || '🎁', b.nombre, Math.max(0, parseInt(b.coste, 10) || 0), b.nota || null, orden);
    return { ok: true, id: info.lastInsertRowid };
  });

  app.put('/api/rewards/:id', { onRequest: app.requireParent }, async (req, reply) => {
    const r = db.prepare('SELECT * FROM rewards WHERE id = ?').get(req.params.id);
    if (!r) return reply.code(404).send({ error: 'Premio no encontrado.' });
    const b = req.body || {};
    db.prepare(`UPDATE rewards SET icono=?, nombre=?, coste=?, nota=? WHERE id=?`).run(
      b.icono ?? r.icono, b.nombre ?? r.nombre,
      b.coste != null ? Math.max(0, parseInt(b.coste, 10) || 0) : r.coste,
      b.nota ?? r.nota, r.id
    );
    return { ok: true };
  });

  app.delete('/api/rewards/:id', { onRequest: app.requireParent }, async (req, reply) => {
    const r = db.prepare('SELECT * FROM rewards WHERE id = ?').get(req.params.id);
    if (!r) return reply.code(404).send({ error: 'Premio no encontrado.' });
    db.prepare('DELETE FROM rewards WHERE id = ?').run(r.id);
    return { ok: true };
  });

  // --- entregar / deshacer un premio ----------------------------------------
  app.post('/api/rewards/:id/deliver', { onRequest: app.requireParent }, async (req, reply) => {
    const r = db.prepare('SELECT * FROM rewards WHERE id = ?').get(req.params.id);
    if (!r) return reply.code(404).send({ error: 'Premio no encontrado.' });
    if (r.entregado_at) return reply.code(409).send({ error: 'Ese premio ya está entregado.' });

    const settings = getSettings(r.trip_id);
    if (settings?.premios_restan_doblones) {
      const { saldo } = getSaldo(r.trip_id);
      if (saldo < r.coste) return reply.code(400).send({ error: `Le faltan ${r.coste - saldo} doblones.` });
    }
    const now = new Date().toISOString();
    const quien = (req.body && req.body.quien) || 'padre';
    db.prepare(`UPDATE rewards SET entregado_at=?, entregado_por=? WHERE id=?`).run(now, quien, r.id);
    return { ok: true, saldo: getSaldo(r.trip_id) };
  });

  app.post('/api/rewards/:id/undeliver', { onRequest: app.requireParent }, async (req, reply) => {
    const r = db.prepare('SELECT * FROM rewards WHERE id = ?').get(req.params.id);
    if (!r) return reply.code(404).send({ error: 'Premio no encontrado.' });
    db.prepare(`UPDATE rewards SET entregado_at=NULL, entregado_por=NULL WHERE id=?`).run(r.id);
    return { ok: true, saldo: getSaldo(r.trip_id) };
  });

  // --- ajustes: PIN y modo de premios ---------------------------------------
  app.put('/api/settings', { onRequest: app.requireParent }, async (req, reply) => {
    const trip = getActiveTrip();
    if (!trip) return reply.code(404).send({ error: 'No hay viaje activo.' });
    const b = req.body || {};
    if (b.pin != null) {
      if (!/^\d{4,8}$/.test(String(b.pin))) return reply.code(400).send({ error: 'El PIN debe tener de 4 a 8 dígitos.' });
      db.prepare('UPDATE settings SET pin_hash = ? WHERE trip_id = ?').run(hashPin(String(b.pin)), trip.id);
    }
    if (b.premios_restan_doblones != null) {
      db.prepare('UPDATE settings SET premios_restan_doblones = ? WHERE trip_id = ?')
        .run(b.premios_restan_doblones ? 1 : 0, trip.id);
    }
    if (b.entrada_suma_activa != null) {
      db.prepare('UPDATE settings SET entrada_suma_activa = ? WHERE trip_id = ?')
        .run(b.entrada_suma_activa ? 1 : 0, trip.id);
    }
    return { ok: true };
  });

  // --- foto de perfil (avatar) de un rol ------------------------------------
  app.post('/api/avatar/:rol', { onRequest: app.requireParent }, async (req, reply) => {
    const rol = req.params.rol;
    if (!ROLES.includes(rol)) return reply.code(400).send({ error: 'Rol no válido.' });
    const trip = getActiveTrip();
    if (!trip) return reply.code(404).send({ error: 'No hay viaje activo.' });
    if (!req.isMultipart()) return reply.code(400).send({ error: 'Falta la foto.' });

    let filename = null;
    for await (const part of req.parts()) {
      if (part.type === 'file' && part.filename) {
        const ext = IMG_EXT[part.mimetype] || '.jpg';
        const name = `${rol}-${randomUUID()}${ext}`;
        await pipeline(part.file, fs.createWriteStream(path.join(app.AVATAR_DIR, name)));
        if (part.file.truncated) {
          fs.unlinkSync(path.join(app.AVATAR_DIR, name));
          return reply.code(413).send({ error: 'La foto es demasiado grande (máx. 12 MB).' });
        }
        filename = name;
      }
    }
    if (!filename) return reply.code(400).send({ error: 'Falta la foto.' });

    const prev = db.prepare('SELECT filename FROM avatars WHERE trip_id = ? AND rol = ?').get(trip.id, rol);
    if (prev) { try { fs.unlinkSync(path.join(app.AVATAR_DIR, prev.filename)); } catch { /* ya no existe */ } }
    db.prepare(`INSERT INTO avatars (trip_id, rol, filename) VALUES (?, ?, ?)
                ON CONFLICT(trip_id, rol) DO UPDATE SET filename = excluded.filename`).run(trip.id, rol, filename);

    return { ok: true, rol, url: `/api/avatars/${filename}` };
  });

  // --- vaciar todas las fotos (fin de viaje) --------------------------------
  app.post('/api/admin/wipe-photos', { onRequest: app.requireParent }, async () => {
    const rows = db.prepare(`SELECT id, foto_path FROM submissions WHERE foto_path IS NOT NULL`).all();
    let borradas = 0;
    for (const row of rows) {
      const file = path.join(app.UPLOAD_DIR, row.foto_path);
      try { if (fs.existsSync(file)) { fs.unlinkSync(file); borradas++; } } catch { /* ignora */ }
      db.prepare('UPDATE submissions SET foto_path = NULL WHERE id = ?').run(row.id);
    }
    return { ok: true, borradas };
  });
}
