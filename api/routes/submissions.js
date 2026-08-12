// Envío de retos (Iago) y aprobación/rechazo (padres).
import fs from 'node:fs';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { randomUUID } from 'node:crypto';
import { db, awardBadgeIfComplete } from '../db.js';

const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/heic': '.heic' };

export default async function submissionRoutes(app) {
  // --- Iago envía un reto (foto opcional según el reto) ---------------------
  app.post('/api/activities/:id/submit', { onRequest: app.requireAuth }, async (req, reply) => {
    const activity = db.prepare('SELECT * FROM activities WHERE id = ?').get(req.params.id);
    if (!activity) return reply.code(404).send({ error: 'Reto no encontrado.' });
    if (activity.estado === 'hecho') return reply.code(409).send({ error: 'Este reto ya está hecho.' });

    let fotoPath = null;
    let comentario = null;

    if (req.isMultipart()) {
      for await (const part of req.parts()) {
        if (part.type === 'file' && part.filename) {
          const ext = EXT[part.mimetype] || path.extname(part.filename) || '.jpg';
          const name = `${randomUUID()}${ext}`;
          await pipeline(part.file, fs.createWriteStream(path.join(app.UPLOAD_DIR, name)));
          if (part.file.truncated) {
            fs.unlinkSync(path.join(app.UPLOAD_DIR, name));
            return reply.code(413).send({ error: 'La foto es demasiado grande (máx. 12 MB).' });
          }
          fotoPath = name;
        } else if (part.type === 'field' && part.fieldname === 'comentario') {
          comentario = String(part.value || '').slice(0, 500);
        }
      }
    }

    if (activity.requiere_foto && !fotoPath) {
      return reply.code(400).send({ error: 'Este reto necesita una foto.' });
    }

    const now = new Date().toISOString();
    const info = db.prepare(
      `INSERT INTO submissions (activity_id, foto_path, comentario, estado, creado_at)
       VALUES (?, ?, ?, 'pendiente', ?)`
    ).run(activity.id, fotoPath, comentario, now);
    db.prepare(`UPDATE activities SET estado = 'pendiente' WHERE id = ?`).run(activity.id);

    return { ok: true, submissionId: info.lastInsertRowid, estado: 'pendiente' };
  });

  // --- Padres: cola de pendientes -------------------------------------------
  app.get('/api/submissions', { onRequest: app.requireParent }, async (req) => {
    const estado = req.query.estado || 'pendiente';
    const rows = db.prepare(`
      SELECT s.*, a.titulo AS reto, a.icono, a.doblones, a.tipo, d.titulo AS dia_titulo, d.fecha AS dia_fecha
      FROM submissions s
      JOIN activities a ON a.id = s.activity_id
      JOIN days d       ON d.id = a.day_id
      WHERE s.estado = ?
      ORDER BY s.creado_at DESC
    `).all(estado);
    return rows.map((r) => ({ ...r, foto_url: r.foto_path ? `/api/media/${r.foto_path}` : null }));
  });

  // --- Padres: aprobar -------------------------------------------------------
  app.post('/api/submissions/:id/approve', { onRequest: app.requireParent }, async (req, reply) => {
    const sub = db.prepare('SELECT * FROM submissions WHERE id = ?').get(req.params.id);
    if (!sub) return reply.code(404).send({ error: 'Envío no encontrado.' });
    const now = new Date().toISOString();
    const quien = (req.body && req.body.quien) || 'padre';

    const tx = db.transaction(() => {
      db.prepare(`UPDATE submissions SET estado='aprobado', resuelto_por=?, resuelto_at=? WHERE id=?`).run(quien, now, sub.id);
      db.prepare(`UPDATE activities SET estado='hecho' WHERE id=?`).run(sub.activity_id);
      const act = db.prepare('SELECT day_id FROM activities WHERE id=?').get(sub.activity_id);
      awardBadgeIfComplete(act.day_id, now);
    });
    tx();
    return { ok: true, estado: 'aprobado' };
  });

  // --- Padres: rechazar (el reto vuelve a estar disponible) ------------------
  app.post('/api/submissions/:id/reject', { onRequest: app.requireParent }, async (req, reply) => {
    const sub = db.prepare('SELECT * FROM submissions WHERE id = ?').get(req.params.id);
    if (!sub) return reply.code(404).send({ error: 'Envío no encontrado.' });
    const now = new Date().toISOString();
    const quien = (req.body && req.body.quien) || 'padre';

    db.transaction(() => {
      db.prepare(`UPDATE submissions SET estado='rechazado', resuelto_por=?, resuelto_at=? WHERE id=?`).run(quien, now, sub.id);
      // solo reabrir si no hay otra submission pendiente/aprobada
      const otras = db.prepare(`SELECT COUNT(*) n FROM submissions WHERE activity_id=? AND estado IN ('pendiente','aprobado')`).get(sub.activity_id).n;
      if (otras === 0) db.prepare(`UPDATE activities SET estado='disponible' WHERE id=?`).run(sub.activity_id);
    })();
    return { ok: true, estado: 'rechazado' };
  });
}
