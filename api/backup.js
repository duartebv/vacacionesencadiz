// Copia de seguridad de la base de datos (snapshot consistente) y las fotos.
// Se ejecuta a diario por cron. Conserva las últimas BACKUP_KEEP de cada tipo.
import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'data.db');
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, 'uploads');
const OUT = process.env.BACKUP_DIR || path.join(__dirname, 'backups');
const KEEP = Number(process.env.BACKUP_KEEP || 14);

fs.mkdirSync(OUT, { recursive: true });
const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');

// 1) Base de datos: snapshot consistente con la API de backup de SQLite.
const db = new Database(DB_PATH, { readonly: true });
await db.backup(path.join(OUT, `data-${stamp}.db`));
db.close();

// 2) Fotos (retos + avatares).
if (fs.existsSync(UPLOAD_DIR)) {
  const dest = path.join(OUT, `uploads-${stamp}.tgz`);
  execSync(`tar czf "${dest}" -C "${path.dirname(UPLOAD_DIR)}" "${path.basename(UPLOAD_DIR)}"`);
}

// 3) Rotación: conserva sólo las KEEP más recientes de cada tipo.
for (const prefix of ['data-', 'uploads-']) {
  const viejas = fs.readdirSync(OUT).filter((f) => f.startsWith(prefix)).sort().reverse().slice(KEEP);
  for (const f of viejas) fs.unlinkSync(path.join(OUT, f));
}

console.log(`✅ Copia de seguridad ${stamp} guardada en ${OUT}`);
