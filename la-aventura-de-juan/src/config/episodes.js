// Episodios del juego. Para cambiar la historia o la dificultad, se edita solo este archivo.
// allies: [Isabela disponible, Edric disponible]
// enemies: lista de { type, x } repartidos por el nivel
const row = (xs, type = 'endowork') => xs.map((x) => ({ type, x }));
// Variantes por color: normal (colores varios), fast (naranja, rápido), tank (azul, aguanta más)
const mix = (xs, vs) => xs.map((x, i) => ({ type: 'endowork', x, variant: vs[i % vs.length] }));

// Manada de cachorros: devuelve n entradas 'pup' juntitas a partir de x
const pack = (x, n = 3) => Array.from({ length: n }, (_, i) => ({ type: 'endowork', x: x + i * 42, variant: 'pup' }));

export const EPISODES = [
  {
    id: 1, title: 'Ataque de los Endowork', theme: 'forest', width: 3400, allies: [false, false],
    intro: 'En el bosque aparecieron unos monstruos llamados Endowork. Solo Juan, con su armadura, puede pararlos.',
    tip: '¡Juntá las estrellitas y saltá los pinches!',
    platforms: [{ x: 1250, y: 115, w: 260 }, { x: 2150, y: 115, w: 280 }],
    stars: [{ x: 650, y: 70 }, { x: 850, y: 70 }, { x: 1250, y: 175 }, { x: 2150, y: 175 }, { x: 2800, y: 70 }, { x: 3050, y: 70 }],
    spikes: [{ x: 1700, w: 130 }],
    ambush: [{ x: 2450, count: 4, kinds: ['normal'] }],
    enemies: row([1000, 1450, 1900, 2300, 2650, 2950]),
    hint: '← → mover · ↑ saltar (mantené = más alto) · Z golpe · X escudo justo antes de la mordida · C embestida · ↓ en el aire = golpe sísmico',
    hintTouch: 'Joystick: moverte · botones: Golpe, Escudo, Carga y Saltar · joystick abajo en el aire = golpe sísmico',
    outro: { who: 'pedro', text: '¡Lo lograste, Juan! Pero esto recién empieza.' },
    dialogue: [
      { who: 'pedro', text: '¡Juan! Hay Endowork cerca. Son monstruos que solo atacan con la boca.' },
      { who: 'juan', text: 'Tranqui. Mi armadura es muy buena: si bloqueo justo a tiempo, no me hacen nada.' },
      { who: 'pedro', text: 'Pero ojo: si la armadura se rompe, quedás sin escudo un rato. ¡Suerte!' },
    ],
  },
  {
    id: 2, title: 'Isabela se une', theme: 'hills', width: 3800, allies: [true, false],
    intro: 'Entre los árboles de las colinas, alguien con una honda y un botiquín viene a ayudar.',
    tip: '¡Los hongos rojos te lanzan muy alto!',
    platforms: [{ x: 950, y: 115, w: 220 }, { x: 1150, y: 225, w: 200 }, { x: 2450, y: 115, w: 300 }, { x: 3050, y: 115, w: 220 }],
    stars: [{ x: 950, y: 175 }, { x: 1150, y: 285 }, { x: 1900, y: 70 }, { x: 2450, y: 175 }, { x: 3050, y: 175 }, { x: 3450, y: 70 }],
    springs: [1650, 2750],
    spikes: [{ x: 2050, w: 140 }],
    ambush: [{ x: 1500, count: 4, kinds: ['normal', 'fast'] }, { x: 3150, count: 5, kinds: ['normal', 'fast'] }],
    enemies: mix([1000, 1250, 1600, 1900, 2200, 2500, 2800, 3050, 3300], ['normal', 'normal', 'fast']),
    hint: 'Apretá Q para llamar a Isabela: arma una barricada, te cura y dispara con su honda',
    hintTouch: 'Tocá el botón de Isabela para pedirle ayuda',
    outro: { who: 'isabela', text: '¡Buen trabajo! Llamame cuando me necesites.' },
    dialogue: [
      { who: 'isabela', text: '¡Hola, Juan! Soy Isabela. Con mi honda y mi botiquín te puedo ayudar.' },
      { who: 'juan', text: '¡Genial! Si llamás a Isabela, aparece un segundo, arma una barricada y dispara.' },
      { who: 'isabela', text: 'Después me tengo que ir, pero vuelvo cuando me necesites. ¡Vamos!' },
    ],
  },
  {
    id: 3, title: 'Edric, el del cielo', theme: 'mountain', width: 4200, allies: [true, true],
    intro: 'Las montañas están llenas de monstruos. Desde el cielo se oye un grito: ¡alguien vuela hacia Juan!',
    tip: '¡Cuidado! Hay emboscadas, y los cascos aguantan un golpe',
    platforms: [{ x: 1050, y: 115, w: 200 }, { x: 1350, y: 230, w: 200 }, { x: 2300, y: 320, w: 280 }, { x: 3250, y: 115, w: 260 }],
    stars: [{ x: 1050, y: 175 }, { x: 1350, y: 290 }, { x: 2300, y: 380 }, { x: 2750, y: 70 }, { x: 3250, y: 175 }, { x: 3650, y: 70 }],
    springs: [1950, 3600],
    spikes: [{ x: 1650, w: 160 }, { x: 2950, w: 140 }],
    ambush: [{ x: 1800, count: 5, kinds: ['normal', 'fast', 'helmet'] }, { x: 3350, count: 6, kinds: ['normal', 'fast', 'tank', 'pup'] }],
    enemies: [
      ...mix([1000, 1250, 1450, 1800, 2050, 2300, 2650, 2900, 3150, 3400, 3650, 3850], ['normal', 'fast', 'tank', 'normal', 'fast']),
      ...mix([2500, 3000], ['helmet']), ...pack(2200), ...pack(3550, 4),
    ],
    hint: 'Apretá E para llamar a Edric. Los naranjas son rápidos, los azules aguantan más y los de casco no sienten el primer golpe',
    hintTouch: 'Tocá el botón de Edric para que cruce volando',
    outro: { who: 'edric', text: 'Cuando haya un monstruo duro, ahí voy a estar.' },
    dialogue: [
      { who: 'edric', text: 'Yo soy Edric. Puedo volar y tengo una espada enorme.' },
      { who: 'juan', text: '¿Y cuándo te llamo?' },
      { who: 'edric', text: 'Cuando haya muchos monstruos juntos o uno muy duro. ¡Cruzo la pantalla y los barro!' },
    ],
  },
  {
    id: 4, title: 'El camino de Vaxto', theme: 'cave', width: 3900, allies: [true, true],
    intro: 'Dentro de la cueva oscura hay pinches y emboscadas. Al final espera Vaxto, un monstruo mucho más fuerte.',
    tip: '¡Los cascos aguantan un golpe! Usá la embestida (C)',
    platforms: [{ x: 1250, y: 115, w: 260 }, { x: 1750, y: 225, w: 220 }, { x: 2550, y: 115, w: 260 }],
    stars: [{ x: 600, y: 70 }, { x: 1250, y: 175 }, { x: 1750, y: 285 }, { x: 2150, y: 380 }, { x: 2550, y: 175 }, { x: 3200, y: 70 }],
    springs: [2150],
    spikes: [{ x: 900, w: 160 }, { x: 1500, w: 120 }, { x: 2950, w: 180 }],
    ambush: [{ x: 2250, count: 5, kinds: ['normal', 'tank', 'helmet'] }],
    enemies: [...mix([1000, 1350, 1700, 2050, 2400, 2700], ['normal', 'tank', 'fast']), ...mix([1150, 1900, 2550], ['helmet']), ...pack(1550, 3), ...pack(3000, 4), { type: 'vaxto', x: 3350 }],
    hint: 'Vaxto se prepara y después embiste: bloqueá justo a tiempo o esquivalo saltando',
    hintTouch: 'Vaxto embiste: bloqueá o saltá a tiempo',
    outro: { who: 'juan', text: '¡Justo a tiempo! Vaxto ya no embiste a nadie.' },
    dialogue: [
      { who: 'pedro', text: 'Cuidado, en esta cueva vive Vaxto. Carga con todo su cuerpo.' },
      { who: 'juan', text: '¿Cómo lo frenamos?' },
      { who: 'pedro', text: 'Mirá cuando se pone rojo: es que va a embestir. Después queda cansado.' },
    ],
  },
  {
    id: 5, title: 'La furia de Nykus', theme: 'lair', width: 1700, allies: [true, true],
    intro: 'Es el último desafío. En la guarida, Nykus despierta con toda su furia. Juan y sus amigos no pueden fallar.',
    platforms: [{ x: 520, y: 130, w: 220 }, { x: 1150, y: 130, w: 220 }],
    stars: [{ x: 520, y: 190 }, { x: 1150, y: 190 }, { x: 830, y: 70 }],
    enemies: [{ type: 'nykus', x: 1300 }],
    boss: true,
    hint: '¡Cuando Nykus se enoja al 100% te arrastra a su boca! Mantené X para resistir',
    hintTouch: 'Cuando Nykus se enoja, mantené el botón de Escudo para resistir',
    outro: { who: 'juan', text: '¡Lo logramos entre todos!' },
    dialogue: [
      { who: 'pedro', text: 'Es Nykus. Cuando su furia llega al cien por ciento, crea un remolino y te arrastra a su boca.' },
      { who: 'juan', text: 'Mi armadura es muy pesada, voy a aguantar. Pero necesito que alguien lo golpee desde arriba.' },
      { who: 'edric', text: 'Dejámelo a mí. Mientras él te atrae, yo le doy con todo desde el aire.' },
      { who: 'isabela', text: '¡Y yo los cuido con la barricada! ¡Vamos, equipo!' },
    ],
  },
  { id: 6, title: 'El misterio de Enar', locked: true },
];

export const SEASON2_TEASER = 'Temporada 2: Enar, el Pulporaña y el Dragón sin nombre...';
