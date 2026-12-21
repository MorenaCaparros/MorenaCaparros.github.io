// Guarda hasta qué episodio llegó el jugador y las estrellas (localStorage, con respaldo en memoria).
const KEY = 'juan_progress_v1';
let mem = { unlocked: 1, done: [], stars: {} };

export function getProgress() {
  let p = mem;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) p = JSON.parse(raw);
  } catch (e) { /* storage bloqueado */ }
  p = { unlocked: Math.max(1, p.unlocked || 1), done: p.done || [], stars: p.stars || {} };
  // ?all en la URL desbloquea todo (para probar)
  if (typeof location !== 'undefined' && location.search.includes('all')) p.unlocked = 5;
  return p;
}

function save(p) {
  mem = p;
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* ignorar */ }
}

export function completeEpisode(n, stars = 1) {
  const p = getProgress();
  if (!p.done.includes(n)) p.done.push(n);
  p.unlocked = Math.max(p.unlocked, Math.min(n + 1, 5));
  p.stars[n] = Math.max(p.stars[n] || 0, stars);
  save(p);
  return p;
}

export function resetProgress() { save({ unlocked: 1, done: [], stars: {} }); }
