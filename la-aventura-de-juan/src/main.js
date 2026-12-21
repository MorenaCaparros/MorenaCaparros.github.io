import Boot from './scenes/Boot.js';
import Menu from './scenes/Menu.js';
import MapScene from './scenes/Map.js';
import Game from './scenes/Game.js';
import UI from './scenes/UI.js';
import Dialogue from './scenes/Dialogue.js';
import Intro from './scenes/Intro.js';
import Pause from './scenes/Pause.js';
import Result from './scenes/Result.js';
import Credits from './scenes/Credits.js';
import Story from './scenes/Story.js';
import StoryIndex from './scenes/StoryIndex.js';
import Options from './scenes/Options.js';
import RigGallery from './scenes/RigGallery.js';
import Wardrobe from './scenes/Wardrobe.js';
import { unlockAudio } from './util/audio.js';
import { refreshMusic } from './util/music.js';
import { toggleMute } from './settings.js';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 1280,
  height: 720,
  backgroundColor: '#FDFBF7',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade', arcade: { gravity: { y: 1500 }, debug: false } },
  input: { activePointers: 4 },
  scene: [Boot, Menu, MapScene, Game, UI, Dialogue, Intro, Pause, Result, Credits, Story, StoryIndex, Options, RigGallery, Wardrobe],
});

window.__game = game; // handy for debugging from the browser console

// El sonido de los navegadores se activa recién con el primer toque o tecla.
const unlock = () => unlockAudio();
window.addEventListener('pointerdown', unlock, { once: true });
window.addEventListener('keydown', unlock, { once: true });

// Tecla M: silenciar / activar todo el sonido
window.addEventListener('keydown', (e) => {
  if (e.key === 'm' || e.key === 'M') { toggleMute(); refreshMusic(); }
});

// Fundido suave al entrar a cada pantalla grande
game.events.once('ready', () => {
  for (const name of ['Menu', 'Map', 'Story', 'StoryIndex', 'Credits']) {
    const s = game.scene.getScene(name);
    if (s) s.events.on('create', () => s.cameras.main.fadeIn(240, 253, 251, 247));
  }
});
