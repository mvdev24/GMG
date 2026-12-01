import type { LevelDefinition } from '../types';

/**
 * World 1 - Level 1: "Lockdown & Messages" (960x540 HD logic, 1920x1080 Retina, 32x32 tile grid)
 *
 * Struttura a difficoltà crescente stile Super Mario:
 * - Atto I: Blocchi `?` iniziali (Scudo Luce + monete), scuola Tartaruga-Guscio calciabile e primo Lanciatore.
 * - Atto II: Pedana mobile, passaggio segreto di Matteo (Souvenir #1), prima Torretta fissa e ascensore.
 * - Atto III: Ponte olografico di Gloria, deviazione/jam colpi, edificio antenne (Souvenir #2) e gauntlet sui tetti.
 * - Atto IV: Attraversamento ritmico sotto fuoco torretta, scalata finale (Souvenir #3) e Journey Star.
 */
export const WORLD1_LEVEL1: LevelDefinition = {
  id: 'world1_level1',
  worldId: 1,
  code: '1-1',
  name: 'Lockdown & Messages',
  italianSubtitle: 'Capitolo 1 · Messaggi nella notte e maratone in streaming',
  width: 6400,
  height: 864,
  spawn: { x: 144, y: 676 },
  journeyStar: { x: 6272, y: 416 },
  skyColors: {
    top: 0x09142c,
    bottom: 0x1b3a63,
  },
  platforms: [
    // --- ACT I: Finestre Lontane & Scuola Guscio ---
    { x: 0, y: 736, width: 640, height: 128, tileIndex: 0, fillTileIndex: 1 },
    { x: 448, y: 512, width: 128, height: 32, tileIndex: 3, oneWay: true },
    { x: 736, y: 704, width: 544, height: 160, tileIndex: 0, fillTileIndex: 1 },
    { x: 832, y: 576, width: 128, height: 32, tileIndex: 3, oneWay: true },
    { x: 1056, y: 512, width: 128, height: 32, tileIndex: 3, oneWay: true },
    { x: 1376, y: 736, width: 448, height: 128, tileIndex: 0, fillTileIndex: 1 },
    { x: 1472, y: 608, width: 128, height: 32, tileIndex: 3, oneWay: true },

    // --- ACT II: Maratona in Streaming & Passaggio Segreto ---
    { x: 2208, y: 640, width: 512, height: 224, tileIndex: 0, fillTileIndex: 1 },
    // Ledge leading up to Matteo's secret wall
    { x: 2176, y: 544, width: 96, height: 32, tileIndex: 5, oneWay: true },
    // Secret chamber floor behind the cracked wall (x: 2272..2304)
    { x: 2304, y: 544, width: 192, height: 32, tileIndex: 3 },
    // Roof ceiling above secret alcove
    { x: 2272, y: 416, width: 224, height: 32, tileIndex: 0 },
    // Alternative upper girder after secret alcove
    { x: 2528, y: 544, width: 128, height: 32, tileIndex: 5, oneWay: true },
    // Girder crossing after checkpoint
    { x: 2816, y: 672, width: 160, height: 32, tileIndex: 5 },

    // --- ACT III: Frequenze Sincronizzate (Gloria's Mechanism) ---
    { x: 3200, y: 576, width: 288, height: 288, tileIndex: 0, fillTileIndex: 1 },
    // Lower skill-jump backup platforms below the holographic bridge gap
    { x: 3552, y: 704, width: 128, height: 32, tileIndex: 5 },
    { x: 3728, y: 640, width: 128, height: 32, tileIndex: 5 },
    // Central antenna building
    { x: 3872, y: 544, width: 416, height: 320, tileIndex: 0, fillTileIndex: 1 },
    // High climb for Souvenir #2
    { x: 3936, y: 448, width: 128, height: 32, tileIndex: 3, oneWay: true },
    { x: 4096, y: 352, width: 192, height: 32, tileIndex: 4, oneWay: true },
    // Mid-city rooftop gauntlet
    { x: 4384, y: 640, width: 544, height: 224, tileIndex: 0, fillTileIndex: 1 },
    { x: 4512, y: 512, width: 160, height: 32, tileIndex: 3, oneWay: true },

    // --- ACT IV: Verso il Primo Incontro ---
    { x: 5280, y: 544, width: 352, height: 320, tileIndex: 0, fillTileIndex: 1 },
    // Upper climb for Souvenir #3
    { x: 5312, y: 448, width: 128, height: 32, tileIndex: 3, oneWay: true },
    { x: 5472, y: 352, width: 160, height: 32, tileIndex: 4, oneWay: true },
    // Final ascent toward the Journey Star
    { x: 5696, y: 512, width: 128, height: 32, tileIndex: 5 },
    { x: 5888, y: 480, width: 128, height: 32, tileIndex: 3 },
    { x: 6080, y: 480, width: 320, height: 384, tileIndex: 0, fillTileIndex: 1 },
  ],
  movingPlatforms: [
    {
      id: 'stream_bar_1',
      x: 1920,
      y: 688,
      width: 128,
      height: 32,
      tileIndex: 4,
      axis: 'x',
      min: 1856,
      max: 2048,
      speed: 116,
    },
    {
      id: 'stream_bar_2',
      x: 3040,
      y: 640,
      width: 128,
      height: 32,
      tileIndex: 4,
      axis: 'y',
      min: 536,
      max: 672,
      speed: 100,
    },
    {
      id: 'stream_bar_3',
      x: 5024,
      y: 592,
      width: 128,
      height: 32,
      tileIndex: 4,
      axis: 'x',
      min: 4992,
      max: 5152,
      speed: 124,
    },
  ],
  interactiveBlocks: [
    // Act I: Classic Mario 1-1 opening ? block cluster (flush row, zero tight 1-tile snag)
    { id: 'blk_intro_coin1', x: 352, y: 608, reward: 'coin' },
    { id: 'blk_intro_shield', x: 384, y: 608, reward: 'shield' },
    { id: 'blk_intro_multi', x: 416, y: 608, reward: 'multi_coin', coinCount: 5 },
    // Act I: Mid-rooftop coin block + hidden Matteo bonus heart
    { id: 'blk_act1_coin', x: 960, y: 576, reward: 'coin' },
    { id: 'blk_act1_hidden', x: 1120, y: 416, reward: 'heart', hidden: true },
    // Act II: Upper girder heart block
    { id: 'blk_act2_heart', x: 2576, y: 448, reward: 'heart' },
    // Act III: Flush Shield + multi-coin pair on central antenna building
    { id: 'blk_act3_shield', x: 4064, y: 416, reward: 'shield' },
    { id: 'blk_act3_multi', x: 4096, y: 416, reward: 'multi_coin', coinCount: 5 },
    // Act III: Hidden shield block above gauntlet (discoverable by Matteo [E])
    { id: 'blk_act3_hidden', x: 4704, y: 480, reward: 'shield', hidden: true },
    // Act IV: Final recovery heart & coin pair (flush)
    { id: 'blk_act4_heart', x: 5440, y: 416, reward: 'heart' },
    { id: 'blk_act4_coin', x: 5472, y: 416, reward: 'coin' },
  ],
  hazards: [
    { x: 1504, y: 704, width: 64, height: 32, tileIndex: 8 },
    { x: 4544, y: 608, width: 64, height: 32, tileIndex: 8 },
  ],
  enemies: [
    // Act I: Two Shell Turtles for instant Mario-style shell bowling!
    {
      id: 'turtle_1',
      kind: 'shell_turtle',
      x: 896,
      y: 668,
      patrolMinX: 768,
      patrolMaxX: 1024,
      speed: 92,
      facing: -1,
    },
    {
      id: 'turtle_2',
      kind: 'shell_turtle',
      x: 1152,
      y: 668,
      patrolMinX: 1024,
      patrolMaxX: 1248,
      speed: 96,
      facing: -1,
    },
    // Act I: First Thrower lobbing arc projectiles before stream_bar_1
    {
      id: 'thrower_1',
      kind: 'thrower',
      x: 1712,
      y: 696,
      patrolMinX: 1632,
      patrolMaxX: 1784,
      speed: 64,
      facing: -1,
      fireIntervalMs: 2400,
    },

    // Act II: Shell Turtle + Fixed Turret (kick the shell into the turret or take the high path!)
    {
      id: 'turtle_3',
      kind: 'shell_turtle',
      x: 2368,
      y: 604,
      patrolMinX: 2248,
      patrolMaxX: 2544,
      speed: 100,
      facing: -1,
    },
    {
      id: 'turret_1',
      kind: 'turret',
      x: 2640,
      y: 600,
      patrolMinX: 2640,
      patrolMaxX: 2640,
      speed: 0,
      facing: -1,
      fireIntervalMs: 2600,
      initialDelayMs: 1100,
    },
    // Act II: Aerial Drone over the girder gap
    {
      id: 'drone_1',
      kind: 'lag_drone',
      x: 2896,
      y: 556,
      patrolMinX: 2768,
      patrolMaxX: 3024,
      speed: 120,
    },

    // Act III: Drone patrolling over the holographic bridge gap
    {
      id: 'drone_2',
      kind: 'lag_drone',
      x: 3664,
      y: 492,
      patrolMinX: 3536,
      patrolMaxX: 3808,
      speed: 126,
    },
    // Act III: Turret + Shell Turtle on central antenna building
    {
      id: 'turret_2',
      kind: 'turret',
      x: 3920,
      y: 504,
      patrolMinX: 3920,
      patrolMaxX: 3920,
      speed: 0,
      facing: -1,
      fireIntervalMs: 2500,
      initialDelayMs: 800,
    },
    {
      id: 'turtle_4',
      kind: 'shell_turtle',
      x: 4128,
      y: 508,
      patrolMinX: 3984,
      patrolMaxX: 4256,
      speed: 108,
      facing: -1,
    },
    // Act III: Thrower guarding Souvenir #2 on the high ledge
    {
      id: 'thrower_2',
      kind: 'thrower',
      x: 4144,
      y: 312,
      patrolMinX: 4112,
      patrolMaxX: 4192,
      speed: 56,
      facing: -1,
      fireIntervalMs: 2500,
    },
    // Act III: Rooftop gauntlet (Shell Turtle -> Thrower -> Turret combo opportunity!)
    {
      id: 'turtle_5',
      kind: 'shell_turtle',
      x: 4464,
      y: 604,
      patrolMinX: 4408,
      patrolMaxX: 4520,
      speed: 98,
      facing: 1,
    },
    {
      id: 'thrower_3',
      kind: 'thrower',
      x: 4688,
      y: 600,
      patrolMinX: 4632,
      patrolMaxX: 4776,
      speed: 72,
      facing: -1,
      fireIntervalMs: 2200,
    },
    {
      id: 'turret_3',
      kind: 'turret',
      x: 4848,
      y: 600,
      patrolMinX: 4848,
      patrolMaxX: 4848,
      speed: 0,
      facing: -1,
      fireIntervalMs: 2350,
      initialDelayMs: 600,
    },

    // Act IV: Turret covering stream_bar_3 + Shell Turtle + final Drones
    {
      id: 'turret_4',
      kind: 'turret',
      x: 5328,
      y: 504,
      patrolMinX: 5328,
      patrolMaxX: 5328,
      speed: 0,
      facing: -1,
      fireIntervalMs: 2600,
      initialDelayMs: 900,
    },
    {
      id: 'turtle_6',
      kind: 'shell_turtle',
      x: 5488,
      y: 508,
      patrolMinX: 5392,
      patrolMaxX: 5600,
      speed: 112,
      facing: -1,
    },
    {
      id: 'drone_3',
      kind: 'lag_drone',
      x: 5440,
      y: 412,
      patrolMinX: 5312,
      patrolMaxX: 5600,
      speed: 132,
    },
    {
      id: 'drone_4',
      kind: 'lag_drone',
      x: 5840,
      y: 396,
      patrolMinX: 5712,
      patrolMaxX: 6000,
      speed: 138,
    },
  ],
  collectibles: [
    // Act I coins
    { id: 'c1', kind: 'coin', x: 480, y: 468 },
    { id: 'c2', kind: 'coin', x: 528, y: 468 },
    { id: 'c3', kind: 'coin', x: 688, y: 624 },
    { id: 'c4', kind: 'coin', x: 880, y: 532 },
    { id: 'c5', kind: 'coin', x: 1088, y: 468 },
    { id: 'c6', kind: 'coin', x: 1136, y: 468 },
    { id: 'c7', kind: 'coin', x: 1512, y: 564 },
    { id: 'c8', kind: 'coin', x: 1560, y: 564 },

    // Act II coins + Souvenir #1 inside secret alcove
    { id: 'c9', kind: 'coin', x: 1952, y: 632 },
    { id: 'c10', kind: 'coin', x: 2000, y: 632 },
    { id: 'c11', kind: 'coin', x: 2336, y: 496 },
    { id: 'c12', kind: 'coin', x: 2464, y: 496 },
    {
      id: 'souvenir_streaming',
      kind: 'souvenir',
      x: 2400,
      y: 496,
      title: 'Cuffie & Popcorn dello Streaming',
      description: 'Le prime serate a guardare serie TV insieme, ognuno dal proprio divano.',
    },
    { id: 'c13', kind: 'coin', x: 2880, y: 624 },
    { id: 'c14', kind: 'coin', x: 3104, y: 496 },

    // Act III coins + Souvenir #2
    { id: 'c15', kind: 'coin', x: 3616, y: 528 },
    { id: 'c16', kind: 'coin', x: 3680, y: 528 },
    { id: 'c17', kind: 'coin', x: 3744, y: 528 },
    { id: 'c18', kind: 'coin', x: 3984, y: 400 },
    {
      id: 'souvenir_message',
      kind: 'souvenir',
      x: 4240,
      y: 304,
      title: 'Il Primo Messaggio Salvato',
      description:
        'Un messaggio semplice che ha acceso tutto. [TODO_PERSONALIZE: inserisci la frase reale]',
    },
    { id: 'c19', kind: 'coin', x: 4560, y: 464 },
    { id: 'c20', kind: 'coin', x: 4608, y: 464 },
    { id: 'heart_2', kind: 'heart', x: 4784, y: 584 },

    // Act IV coins + Souvenir #3
    { id: 'c21', kind: 'coin', x: 5088, y: 536 },
    { id: 'c22', kind: 'coin', x: 5360, y: 400 },
    {
      id: 'souvenir_calendar',
      kind: 'souvenir',
      x: 5568,
      y: 304,
      title: 'Calendario: Primo Giorno Liberi',
      description:
        'Il conto alla rovescia verso il primo incontro dal vivo. [TODO_PERSONALIZE: luogo & data]',
    },
    { id: 'c23', kind: 'coin', x: 5760, y: 464 },
    { id: 'c24', kind: 'coin', x: 5952, y: 432 },
  ],
  secretZones: [
    {
      id: 'secret_streaming_alcove',
      wallX: 2272,
      wallY: 448,
      wallWidth: 32,
      wallHeight: 96,
      tileIndex: 6,
      hintText: 'Muro incrinato! Avvicinati con Matteo e premi [E] Impulso Esploratore.',
      revealMessage: 'Passaggio segreto scoperto grazie all’istinto di Matteo!',
    },
  ],
  mechanisms: [
    {
      id: 'sync_bridge_1',
      terminalX: 3360,
      terminalY: 544,
      bridgeX: 3520,
      bridgeY: 576,
      bridgeWidth: 320,
      bridgeHeight: 32,
      activateMessage: 'Gloria ha sincronizzato la frequenza! Ponte olografico attivato.',
    },
  ],
  signposts: [
    {
      x: 248,
      y: 704,
      speaker: 'Guida del Viaggio',
      text: 'Colpisci i blocchi [?] da sotto per monete e Scudo Luce! Salta sui nemici e calcia i gusci rossi.',
    },
    {
      x: 2224,
      y: 608,
      speaker: 'Matteo',
      text: 'Sento un passaggio dietro quel muro incrinato! Con [E] scopro anche blocchi [?] nascosti.',
    },
    {
      x: 3264,
      y: 544,
      speaker: 'Gloria',
      text: 'Passa a Gloria [TAB] e premi [E]: attivi ponti, devi proiettili e blocchi le torrette!',
    },
    {
      x: 6112,
      y: 448,
      speaker: 'Narratore',
      text: 'La distanza sta finendo. Raccogli la prima Journey Star!',
    },
  ],
  checkpoints: [
    { id: 'cp_1', x: 2656, y: 608 },
    { id: 'cp_2', x: 4864, y: 608 },
  ],
  introDialogue: [
    {
      speaker: 'Narratore',
      portrait: 'narrator',
      text: 'All’inizio c’erano solo notti silenziose, schermi accesi e la voglia di sentirsi vicini...',
    },
    {
      speaker: 'Matteo',
      portrait: 'matteo',
      emotion: 'happy',
      text: 'Ogni messaggio era un ponte. Dai, andiamo a cercare la prima Journey Star!',
    },
    {
      speaker: 'Gloria',
      portrait: 'gloria',
      emotion: 'ironic',
      text: 'Certo, partiamo. Però prima guardo la mappa, che tu parti sempre di corsa.',
    },
  ],
  outroDialogue: [
    {
      speaker: 'Narratore',
      portrait: 'narrator',
      text: 'I messaggi notturni e le maratone in streaming hanno costruito il primo ponte tra voi.',
    },
    {
      speaker: 'Gloria',
      portrait: 'gloria',
      emotion: 'ironic',
      text: 'Prima Journey Star recuperata. Visto? Con un po’ di piano si arriva ovunque.',
    },
    {
      speaker: 'Matteo',
      portrait: 'matteo',
      emotion: 'happy',
      text: 'E questo è solo il primo passo della nostra avventura. [TODO_PERSONALIZE: ricordo del primo incontro]',
    },
  ],
};
