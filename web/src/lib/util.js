export const DOW3 = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'];

// Elige el día "de hoy" del viaje; si el viaje aún no empezó, el primero; si acabó, el último.
export function pickCurrentDay(days) {
  if (!days || !days.length) return null;
  const hoy = new Date().toISOString().slice(0, 10);
  const exacto = days.find((d) => d.fecha === hoy);
  if (exacto) return exacto;
  if (hoy < days[0].fecha) return days[0];
  const futuros = days.filter((d) => d.fecha >= hoy);
  return futuros[0] || days[days.length - 1];
}

export function dowOf(fecha) {
  const d = new Date(fecha + 'T12:00:00');
  return DOW3[d.getDay()];
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export function fechaLarga(fecha) {
  const d = new Date(fecha + 'T12:00:00');
  return `${d.getDate()} de ${MESES[d.getMonth()]}`;
}

export const estadoLabel = {
  disponible: { cls: 'now', txt: '¡Te toca!' },
  pendiente: { cls: 'pend', txt: 'Esperando visto bueno' },
  hecho: { cls: 'done', txt: '✓ Hecho' },
};
