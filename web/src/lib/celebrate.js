// Sonido de recompensa con Web Audio (sin ficheros) + confeti en canvas.
let ctx = null;

// Debe llamarse tras un gesto del usuario para "desbloquear" el audio en móvil.
export function initAudio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx && ctx.state === 'suspended') ctx.resume();
  } catch { /* sin audio, no pasa nada */ }
}

// Alegre arpegio ascendente (Do–Mi–Sol–Do).
export function playChime() {
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, i) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.value = f;
    const t = now + i * 0.11;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.25, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.38);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.42);
  });
}

// Lanza confeti sobre un canvas durante ~2,2 s. Devuelve una función de parada.
export function burstConfetti(canvas) {
  if (!canvas) return () => {};
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const rnd = (() => { let s = 0; return () => { s += 1; return Math.abs(Math.sin(s * 12.9898) * 43758.5453) % 1; }; })();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = canvas.clientWidth, H = canvas.clientHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  const cx = canvas.getContext('2d');
  cx.scale(dpr, dpr);
  const colors = ['#e2543f', '#f0a03c', '#3fb8a5', '#ffd766', '#7d6cff', '#fff'];
  const N = 120;
  const parts = Array.from({ length: N }, () => ({
    x: W / 2 + (rnd() - 0.5) * 80,
    y: H * 0.34,
    vx: (rnd() - 0.5) * 9,
    vy: -6 - rnd() * 8,
    s: 5 + rnd() * 7,
    rot: rnd() * Math.PI,
    vr: (rnd() - 0.5) * 0.4,
    color: colors[Math.floor(rnd() * colors.length)],
  }));
  let raf, frames = 0, running = true;
  const tick = () => {
    if (!running) return;
    frames += 1;
    cx.clearRect(0, 0, W, H);
    for (const p of parts) {
      p.vy += 0.28; p.x += p.vx; p.y += p.vy; p.vx *= 0.99; p.rot += p.vr;
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.fillStyle = p.color;
      cx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.6); cx.restore();
    }
    if (frames < 140) raf = requestAnimationFrame(tick);
    else cx.clearRect(0, 0, W, H);
  };
  tick();
  return () => { running = false; cancelAnimationFrame(raf); cx.clearRect(0, 0, W, H); };
}
