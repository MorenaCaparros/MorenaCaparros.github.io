// Opciones del jugador (se guardan en el navegador).
const KEY = 'juan_settings_v1';
// style: 'volume' = muñecos articulados con volumen · 'original' = el dibujo del nene tal cual
const DEFAULTS = { sound: true, music: true, difficulty: 'normal', style: 'volume', outfits: {} };

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch (e) { /* almacenamiento bloqueado: se usa en memoria */ }
  return { ...DEFAULTS };
}

export const settings = load();

export function saveSettings() {
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (e) { /* ignorar */ }
}

// Multiplicadores por dificultad: dmg = daño que recibe Juan, armor = desgaste de la armadura.
export const DIFFICULTY = {
  easy: { label: 'Fácil', dmg: 0.6, armor: 0.6, enemyHp: 0.85, heal: 1.4 },
  normal: { label: 'Normal', dmg: 1, armor: 1, enemyHp: 1, heal: 1 },
};
export const diff = () => DIFFICULTY[settings.difficulty] || DIFFICULTY.normal;

// Silenciar / activar todo (tecla M)
export function toggleMute() {
  const on = !(settings.sound || settings.music);
  settings.sound = on;
  settings.music = on;
  saveSettings();
  return on;
}
