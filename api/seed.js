// Carga data/datos-actividades.json en la base de datos.
// Uso:  npm run seed          (no hace nada si ya hay un viaje)
//       npm run seed:reset    (borra y vuelve a cargar)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, migrate, hashPin, getActiveTrip } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RESET = process.argv.includes('--reset');
const PIN = process.env.PARENT_PIN || '1234';
const SEED_FILE = process.env.SEED_FILE || path.join(__dirname, '..', 'data', 'datos-actividades.json');

// Retos que se demuestran con foto; el resto se marcan con "¡Hecho!"
const TIPOS_CON_FOTO = new Set(['foto', 'dibujar']);

function run() {
  migrate();

  if (RESET) {
    db.exec(`DELETE FROM settings; DELETE FROM badges; DELETE FROM rewards;
             DELETE FROM submissions; DELETE FROM activities; DELETE FROM days; DELETE FROM trips;`);
    console.log('🗑️  Datos anteriores borrados (--reset).');
  } else if (getActiveTrip()) {
    console.log('ℹ️  Ya existe un viaje activo. Usa "npm run seed:reset" para recargar.');
    process.exit(0);
  }

  const data = JSON.parse(fs.readFileSync(SEED_FILE, 'utf8'));
  const dias = data.dias || [];
  const fechas = dias.map((d) => d.fecha).sort();

  const insertTrip = db.prepare(`
    INSERT INTO trips (slug, nombre, jugador_nombre, jugador_titulo, fecha_inicio, fecha_fin, activo)
    VALUES (@slug, @nombre, @jugador_nombre, @jugador_titulo, @fecha_inicio, @fecha_fin, 1)`);
  const insertDay = db.prepare(`
    INSERT INTO days (trip_id, fecha, numero, dow, titulo, subtitulo, insignia_nombre, insignia_icono)
    VALUES (@trip_id, @fecha, @numero, @dow, @titulo, @subtitulo, @insignia_nombre, @insignia_icono)`);
  const insertAct = db.prepare(`
    INSERT INTO activities (day_id, orden, icono, titulo, descripcion, doblones, tipo, pista, lugar, momento, estado, requiere_foto)
    VALUES (@day_id, @orden, @icono, @titulo, @descripcion, @doblones, @tipo, @pista, @lugar, @momento, 'disponible', @requiere_foto)`);
  const insertReward = db.prepare(`
    INSERT INTO rewards (trip_id, icono, nombre, coste, nota, orden) VALUES (@trip_id, @icono, @nombre, @coste, @nota, @orden)`);
  const insertBadge = db.prepare(`
    INSERT INTO badges (trip_id, icono, nombre, dia_fecha) VALUES (@trip_id, @icono, @nombre, @dia_fecha)`);
  const insertSettings = db.prepare(`
    INSERT INTO settings (trip_id, pin_hash, premios_restan_doblones) VALUES (?, ?, 1)`);

  const tx = db.transaction(() => {
    const trip = insertTrip.run({
      slug: data.slug || 'cadiz-agosto-2026',
      nombre: data.nombre || 'Cazadores del Tesoro en Cádiz',
      jugador_nombre: data.jugador?.nombre || 'Iago',
      jugador_titulo: data.jugador?.titulo || 'Capitán de la Bahía',
      fecha_inicio: fechas[0] || null,
      fecha_fin: fechas[fechas.length - 1] || null,
    });
    const tripId = trip.lastInsertRowid;

    // insignias -> badges (mapa id -> {icono, nombre, dia})
    const insigniasById = {};
    for (const ins of data.insignias || []) {
      insigniasById[ins.id] = ins;
      insertBadge.run({ trip_id: tripId, icono: ins.icono, nombre: ins.nombre, dia_fecha: ins.dia });
    }

    // premios
    (data.premios || []).forEach((p, i) => {
      insertReward.run({ trip_id: tripId, icono: p.icono, nombre: p.nombre, coste: p.coste, nota: p.nota || null, orden: i });
    });

    // días + actividades
    for (const d of dias) {
      const ins = insigniasById[d.insignia] || {};
      const day = insertDay.run({
        trip_id: tripId,
        fecha: d.fecha,
        numero: d.numero,
        dow: d.diaSemana || null,
        titulo: d.titulo,
        subtitulo: d.subtitulo || null,
        insignia_nombre: ins.nombre || null,
        insignia_icono: ins.icono || null,
      });
      const dayId = day.lastInsertRowid;
      for (const a of d.actividades || []) {
        insertAct.run({
          day_id: dayId,
          orden: a.orden,
          icono: a.icono,
          titulo: a.titulo,
          descripcion: a.descripcion || null,
          doblones: a.doblones || 0,
          tipo: a.tipo || null,
          pista: a.pista || null,
          lugar: a.lugar || null,
          momento: a.momento || null,
          requiere_foto: TIPOS_CON_FOTO.has(a.tipo) ? 1 : 0,
        });
      }
    }

    insertSettings.run(tripId, hashPin(PIN));
    return tripId;
  });

  const tripId = tx();
  const nDays = db.prepare('SELECT COUNT(*) n FROM days WHERE trip_id = ?').get(tripId).n;
  const nActs = db.prepare('SELECT COUNT(*) n FROM activities WHERE day_id IN (SELECT id FROM days WHERE trip_id = ?)').get(tripId).n;
  console.log(`✅ Viaje cargado: ${nDays} días, ${nActs} retos. PIN de padres: ${PIN}`);
}

run();
