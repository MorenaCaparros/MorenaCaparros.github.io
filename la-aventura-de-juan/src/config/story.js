// El cuento ilustrado ("Leer la historia"). TEXTOS BORRADOR: se pueden cambiar por las palabras del nene.
//
// ep:    0 = prólogo, 1-5 = episodios jugables, 6 = Enar / Temporada 2
// pages: cada una es una escena con dibujos y un texto abajo.
//   chars: [{ id, x, flip, s (escala), h (alto en px, para objetos), y (+ = más abajo, - = en el aire),
//             angle, tint, silhouette }]  · id = nombre del personaje ('juan', 'edric'...) o 'shield' / 'barricade'
//   text:  lo que se lee abajo
//   say:   un número (línea de EPISODES[ep-1].dialogue, se muestra como globo de diálogo)
//          o { who, text } para escribir uno propio
//   extra: { text, x, y, size, color } texto grande decorativo (por ejemplo "?")
export const STORY = [
  {
    ep: 0, title: 'Prólogo · Había una vez…', theme: 'forest',
    pages: [
      { chars: [{ id: 'juan', x: 640 }],
        text: 'Había una vez, en un mundo dibujado a lápiz, un héroe llamado Juan.' },
      { chars: [{ id: 'juan', x: 520 }, { id: 'shield', x: 780, h: 190, y: -50, angle: -8 }],
        text: 'Juan no tenía poderes mágicos, pero sí una armadura muy resistente. Su gran truco: bloquear justo a tiempo.' },
      { chars: [{ id: 'juan', x: 300 }, { id: 'pedro', x: 520 }, { id: 'endowork', x: 1000, s: 0.9, flip: true }, { id: 'endowork', x: 1160, s: 0.85, flip: true }],
        text: 'Pero el bosque se llenó de monstruos… y por suerte Juan no estaba solo: su amigo Pedro lo cuidaba desde cerca.' },
    ],
  },
  {
    ep: 1, title: 'Ep. 1 · Ataque de los Endowork', theme: 'forest',
    pages: [
      { chars: [{ id: 'juan', x: 260 }, { id: 'endowork', x: 760, flip: true }, { id: 'endowork', x: 950, flip: true }, { id: 'endowork', x: 1130, flip: true }],
        text: 'En el bosque aparecieron los Endowork: monstruos que solo atacan con la boca.' },
      { chars: [{ id: 'pedro', x: 320, s: 1.1 }, { id: 'juan', x: 680 }], say: 0,
        text: 'Pedro fue el primero en avisarle a Juan.' },
      { chars: [{ id: 'juan', x: 380 }, { id: 'endowork', x: 900, flip: true }], say: 1,
        text: 'Juan no tuvo miedo. Sabía lo que tenía que hacer.' },
      { chars: [{ id: 'juan', x: 340 }, { id: 'shield', x: 560, h: 160, y: -40 }, { id: 'endowork', x: 860, flip: true }, { id: 'endowork', x: 1060, flip: true }],
        text: 'Juan golpeó, bloqueó con su escudo y avanzó paso a paso. Pero ojo: si la armadura se rompe, se queda sin escudo un ratito.' },
      { chars: [{ id: 'juan', x: 560 }, { id: 'pedro', x: 780 }],
        text: '¡Así Juan despejó el camino! Pero era solo el comienzo de su aventura.' },
    ],
  },
  {
    ep: 2, title: 'Ep. 2 · Isabela se une', theme: 'hills',
    pages: [
      { chars: [{ id: 'juan', x: 420 }, { id: 'isabela', x: 860 }], say: 0,
        text: 'En las colinas, Juan conoció a Isabela, una reina con corona azul.' },
      { chars: [{ id: 'isabela', x: 640, s: 1.15 }],
        text: 'Isabela tiene una honda para disparar de lejos y un botiquín para curar a sus amigos.' },
      { chars: [{ id: 'juan', x: 300 }, { id: 'isabela', x: 520 }, { id: 'barricade', x: 740, h: 170 }, { id: 'endowork', x: 1010, flip: true }, { id: 'endowork', x: 1160, s: 0.9, flip: true }],
        text: 'Cuando Juan la llama, Isabela arma una barricada que frena a los monstruos, y dispara con su honda.' },
      { chars: [{ id: 'juan', x: 430 }, { id: 'isabela', x: 800 }], say: 2,
        text: 'Después se tiene que ir, pero siempre vuelve cuando la necesitan.' },
    ],
  },
  {
    ep: 3, title: 'Ep. 3 · Edric, el del cielo', theme: 'mountain',
    pages: [
      { chars: [{ id: 'juan', x: 360 }, { id: 'edric', x: 820, y: -90, angle: 8 }],
        text: 'En las montañas apareció Edric, con capa roja y una espada enorme.' },
      { chars: [{ id: 'juan', x: 380 }, { id: 'edric', x: 820 }], say: 0,
        text: 'Edric puede volar, y cuando se enoja nadie lo para.' },
      { chars: [{ id: 'edric', x: 330, y: -140, angle: 75 }, { id: 'endowork', x: 760, s: 0.85, flip: true }, { id: 'endowork', x: 890, s: 0.85, flip: true }, { id: 'endowork', x: 1020, s: 0.85, flip: true }, { id: 'endowork', x: 1150, s: 0.85, flip: true }],
        text: 'Cuando hay muchos monstruos juntos, Edric cruza la pantalla volando y los barre con su espada.' },
      { chars: [{ id: 'isabela', x: 470 }, { id: 'juan', x: 700 }, { id: 'edric', x: 930 }],
        text: 'Ahora Juan tenía un equipo: Isabela cuida y dispara, Edric vuela y golpea, y Juan aguanta todo con su armadura.' },
    ],
  },
  {
    ep: 4, title: 'Ep. 4 · El camino de Vaxto', theme: 'cave',
    pages: [
      { chars: [{ id: 'juan', x: 330 }, { id: 'vaxto', x: 860, s: 0.95 }],
        text: 'En una cueva llena de cristales vive Vaxto: una cara mitad blanca, mitad negra, y manchas rojas por todos lados.' },
      { chars: [{ id: 'pedro', x: 330 }, { id: 'juan', x: 580 }, { id: 'vaxto', x: 1040, s: 0.75, flip: true }], say: 0,
        text: 'Pedro conocía bien a Vaxto, y quiso avisarle a Juan.' },
      { chars: [{ id: 'juan', x: 380 }, { id: 'vaxto', x: 800, flip: true, tint: 0xFF8A8A, angle: 6 }],
        text: 'Cuando Vaxto se pone rojo es que se prepara… y embiste con todo su cuerpo. Después queda cansado.' },
      { chars: [{ id: 'juan', x: 470 }, { id: 'shield', x: 690, h: 190, y: -60 }, { id: 'vaxto', x: 1010, flip: true, s: 0.9, angle: 10 }],
        text: 'Juan lo esperó con el escudo en alto, bloqueó justo a tiempo y… ¡lo logró!' },
    ],
  },
  {
    ep: 5, title: 'Ep. 5 · La furia de Nykus', theme: 'lair',
    pages: [
      { chars: [{ id: 'juan', x: 290, s: 0.95 }, { id: 'nykus', x: 880, s: 0.85 }],
        text: 'En la guarida más oscura vive Nykus: ojos negros enormes, una boca llena de dientes y una cola dentada.' },
      { chars: [{ id: 'pedro', x: 320 }, { id: 'nykus', x: 940, s: 0.75 }], say: 0,
        text: 'Pedro tembló al verlo, pero le explicó el secreto de Nykus a Juan.' },
      { chars: [{ id: 'juan', x: 300, s: 0.9 }, { id: 'nykus', x: 860, s: 0.85 }],
        extra: { text: '¡FURIA!', x: 640, y: 150, size: 110, color: '#DC2626' },
        text: 'Cuando la furia de Nykus llega al cien por ciento, crea un remolino y arrastra a todos hacia su boca.' },
      { chars: [{ id: 'juan', x: 420 }, { id: 'nykus', x: 980, s: 0.7 }], say: 1,
        text: 'Juan sabía que su armadura pesada iba a ayudarlo a resistir.' },
      { chars: [{ id: 'juan', x: 380 }, { id: 'edric', x: 640, y: -40 }, { id: 'nykus', x: 1020, s: 0.65 }], say: 2,
        text: 'Pero hacía falta que alguien lo golpeara desde arriba…' },
      { chars: [{ id: 'isabela', x: 300 }, { id: 'juan', x: 560 }, { id: 'edric', x: 760, y: -60 }, { id: 'nykus', x: 1080, s: 0.55 }], say: 3,
        text: '¡Y ahí estaba el equipo completo!' },
      { chars: [{ id: 'pedro', x: 230, s: 0.9 }, { id: 'isabela', x: 450 }, { id: 'juan', x: 660 }, { id: 'edric', x: 880 }],
        text: 'Juan se ancló al piso con su escudo, Edric voló sobre Nykus y lo golpeó con su espada, e Isabela armó la barricada. ¡Entre todos vencieron a Nykus!' },
    ],
  },
  {
    ep: 6, title: 'Ep. 6 · El misterio de Enar (próximamente)', theme: 'lair',
    pages: [
      { chars: [{ id: 'juan', x: 330 }, { id: 'enar', x: 880 }],
        text: 'Pronto aparecerá Enar. Aturde a Juan y copia su forma, y de repente… ¡hay dos Juanes!' },
      { chars: [{ id: 'juan', x: 470 }, { id: 'juan', x: 800, flip: true, tint: 0xFFE08A }],
        extra: { text: '¿?', x: 640, y: 130, size: 120, color: '#7C2D12' },
        text: '¿Cuál es el verdadero Juan? Habrá que descubrirlo…' },
      { chars: [{ id: 'juan', x: 260, s: 0.9 }, { id: 'isabela', x: 450, s: 0.9 }, { id: 'edric', x: 640, s: 0.9 }],
        extra: { text: '? ?', x: 1000, y: 230, size: 200, color: '#7C2D12' },
        text: 'Temporada 2: el Pulporaña y un Dragón sin nombre ya se asoman a lo lejos… Esta historia continuará.' },
      { chars: [{ id: 'pedro', x: 260, s: 0.9 }, { id: 'juan', x: 480 }, { id: 'isabela', x: 700 }, { id: 'edric', x: 920 }],
        extra: { text: 'FIN', x: 640, y: 150, size: 140, color: '#DC2626' },
        text: 'Historia, personajes y dibujos: un pequeño creador. ¡Gracias por leer!' },
    ],
  },
];
