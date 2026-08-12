// Base de datos SQLite + funciones de estado del juego.
import Database from 'better-sqlite3';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scryptSync, randomBytes, timingSafeEqual } from 'node:crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'data.db');

export const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ---------------------------------------------------------------- esquema
export function migrate() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS trips (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      slug           TEXT UNIQUE NOT NULL,
      nombre         TEXT NOT NULL,
      jugador_nombre TEXT NOT NULL,
      jugador_titulo TEXT,
      fecha_inicio   TEXT,
      fecha_fin      TEXT,
      activo         INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS days (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      trip_id         INTEGER NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
      fecha           TEXT NOT NULL,
      numero          INTEGER NOT NULL,
      dow             TEXT,
      titulo          TEXT NOT NULL,
      subtitulo       TEXT,
      insignia_nombre TEXT,
      insignia_icono  TEXT
    );

    CREATE TABLE IF NOT EXISTS activities (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      day_id        INTEGER NOT NULL REFERENCES days(id) ON DELETE CASCADE,
      orden         INTEGER NOT NULL DEFAULT 1,
      icono         TEXT,
      titulo        TEXT NOT NULL,
      descripcion   TEXT,
      doblones      INTEGER NOT NULL DEFAULT 0,
      tipo          TEXT,
      pista         TEXT,
      lugar         TEXT,
      momento       TEXT,
      estado        TEXT NOT NULL DEFAULT 'disponible',
      requiere_foto INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS submissions (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      activity_id  INTEGER NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
      foto_path    TEXT,
      comentario   TEXT,
      estado       TEXT NOT NULL DEFAULT 'pendiente',
      creado_at    TEXT NOT NULL,
      resuelto_por TEXT,
      resuelto_at  TEXT
    );

    CREATE TABLE IF NOT EXISTS rewards (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      trip_id      INTEGER NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
      icono        TEXT,
      nombre       TEXT NOT NULL,
      coste        INTEGER NOT NULL DEFAULT 0,
      nota         TEXT,
      orden        INTEGER NOT NULL DEFAULT 0,
      entregado_at TEXT,
      entregado_por TEXT
    );

    CREATE TABLE IF NOT EXISTS badges (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      trip_id      INTEGER NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
      icono        TEXT,
      nombre       TEXT NOT NULL,
      dia_fecha    TEXT,
      conseguida_at TEXT
    );

    CREATE TABLE IF NOT EXISTS settings (
      trip_id                 INTEGER PRIMARY KEY REFERENCES trips(id) ON DELETE CASCADE,
      pin_hash                TEXT NOT NULL,
      premios_restan_doblones INTEGER NOT NULL DEFAULT 1,
      entrada_suma_activa     INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS avatars (
      trip_id  INTEGER NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
      rol      TEXT NOT NULL,
      filename TEXT NOT NULL,
      PRIMARY KEY (trip_id, rol)
    );

    CREATE INDEX IF NOT EXISTS idx_days_trip       ON days(trip_id);
    CREATE INDEX IF NOT EXISTS idx_acts_day        ON activities(day_id);
    CREATE INDEX IF NOT EXISTS idx_subs_activity   ON submissions(activity_id);
    CREATE INDEX IF NOT EXISTS idx_subs_estado     ON submissions(estado);
  `);

  // Migraciones para bases de datos ya creadas (añadir columnas nuevas sin perder datos)
  const cols = db.prepare('PRAGMA table_info(settings)').all().map((c) => c.name);
  if (!cols.includes('entrada_suma_activa')) {
    db.exec('ALTER TABLE settings ADD COLUMN entrada_suma_activa INTEGER NOT NULL DEFAULT 1');
  }
}

// ---------------------------------------------------------------- PIN
export function hashPin(pin) {
  const salt = randomBytes(16);
  const hash = scryptSync(String(pin), salt, 64);
  return `${salt.toString('hex')}:${hash.toString('hex')}`;
}

export function verifyPin(pin, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [saltHex, hashHex] = stored.split(':');
  const hash = Buffer.from(hashHex, 'hex');
  const test = scryptSync(String(pin), Buffer.from(saltHex, 'hex'), 64);
  return test.length === hash.length && timingSafeEqual(test, hash);
}

// ---------------------------------------------------------------- consultas
export function getActiveTrip() {
  return db.prepare('SELECT * FROM trips WHERE activo = 1 ORDER BY id DESC LIMIT 1').get();
}

export function getSettings(tripId) {
  return db.prepare('SELECT * FROM settings WHERE trip_id = ?').get(tripId);
}

// Devuelve las URLs de las fotos de perfil por rol (o null si no hay).
export function getAvatars(tripId) {
  const rows = db.prepare('SELECT rol, filename FROM avatars WHERE trip_id = ?').all(tripId);
  const out = { jugador: null, papa: null, mama: null };
  for (const r of rows) out[r.rol] = `/api/avatars/${r.filename}`;
  return out;
}

// Saldo = ganado (retos aprobados) - gastado (premios entregados, si restan)
export function getSaldo(tripId) {
  const earned = db.prepare(`
    SELECT COALESCE(SUM(a.doblones), 0) AS n
    FROM activities a
    WHERE a.day_id IN (SELECT id FROM days WHERE trip_id = ?)
      AND EXISTS (SELECT 1 FROM submissions s WHERE s.activity_id = a.id AND s.estado = 'aprobado')
  `).get(tripId).n;

  const settings = getSettings(tripId);
  const restan = settings ? settings.premios_restan_doblones : 1;

  const spent = restan
    ? db.prepare(`SELECT COALESCE(SUM(coste), 0) AS n FROM rewards WHERE trip_id = ? AND entregado_at IS NOT NULL`).get(tripId).n
    : 0;

  return { earned, spent, saldo: earned - spent };
}

// Estado completo para la app (mapa, premios, insignias, saldo)
export function getFullState(tripId) {
  const trip = db.prepare('SELECT * FROM trips WHERE id = ?').get(tripId);
  if (!trip) return null;

  const days = db.prepare('SELECT * FROM days WHERE trip_id = ? ORDER BY numero').all(tripId);
  const actStmt = db.prepare('SELECT * FROM activities WHERE day_id = ? ORDER BY orden');
  for (const d of days) {
    d.actividades = actStmt.all(d.id).map((a) => ({ ...a, requiere_foto: !!a.requiere_foto }));
    d.completado = d.actividades.length > 0 && d.actividades.every((a) => a.estado === 'hecho');
  }

  const saldo = getSaldo(tripId);
  const rewards = db.prepare('SELECT * FROM rewards WHERE trip_id = ? ORDER BY orden, coste').all(tripId)
    .map((r) => ({
      ...r,
      entregado: !!r.entregado_at,
      disponible: !r.entregado_at && saldo.saldo >= r.coste,
      faltan: Math.max(0, r.coste - saldo.saldo),
    }));
  const badges = db.prepare('SELECT * FROM badges WHERE trip_id = ? ORDER BY dia_fecha').all(tripId)
    .map((b) => ({ ...b, conseguida: !!b.conseguida_at }));

  const settings = getSettings(tripId);

  return {
    trip: {
      id: trip.id,
      nombre: trip.nombre,
      jugador_nombre: trip.jugador_nombre,
      jugador_titulo: trip.jugador_titulo,
      fecha_inicio: trip.fecha_inicio,
      fecha_fin: trip.fecha_fin,
    },
    ajustes: {
      premios_restan_doblones: settings ? !!settings.premios_restan_doblones : true,
      entrada_suma_activa: settings ? !!settings.entrada_suma_activa : true,
    },
    avatares: getAvatars(tripId),
    saldo,
    days,
    rewards,
    badges,
  };
}

// Otorga la insignia del día si sus 5 retos están hechos
export function awardBadgeIfComplete(dayId, nowISO) {
  const day = db.prepare('SELECT * FROM days WHERE id = ?').get(dayId);
  if (!day) return;
  const acts = db.prepare('SELECT estado FROM activities WHERE day_id = ?').all(dayId);
  const completo = acts.length > 0 && acts.every((a) => a.estado === 'hecho');
  if (!completo) return;
  const badge = db.prepare('SELECT * FROM badges WHERE trip_id = ? AND dia_fecha = ?').get(day.trip_id, day.fecha);
  if (badge && !badge.conseguida_at) {
    db.prepare('UPDATE badges SET conseguida_at = ? WHERE id = ?').run(nowISO, badge.id);
  }
}
