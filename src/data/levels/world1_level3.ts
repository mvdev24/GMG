import type { LevelDefinition } from '../types';

/**
 * World 1 - Level 3: "First Steps Outside" (960x540 HD logic, 1920x1080 Retina, 32x32 tile grid)
 *
 * Struttura a 3 atti + Arena Boss Finale del Mondo 1:
 * - Atto I: "Aria Nuova sui Tetti" — discesa dai tetti all'alba, muro segreto di Matteo (Souvenir #1).
 * - Atto II: "Segnali Ritrovati" — ponte olografico di Gloria, combo torretta+guscio, Souvenir #2.
 * - Atto III: "Conto alla Rovescia" — sprint finale con pedane mobili fino al checkpoint dell'arena.
 * - Arena Boss: "Blackout · Il Buffer del Lockdown" (FSM a 3 fasi: Stomp stile Mario + abilità di Matteo & Gloria).
 *   La sconfitta del Boss sblocca la barriera verso il Souvenir #3, la Journey Star e il Mondo 2!
 */
export const WORLD1_LEVEL3: LevelDefinition = {
  id: 'world1_level3',
  worldId: 1,
  code: '1-3',
  name: 'First Steps Outside',
  italianSubtitle: 'Capitolo 1 · Verso il primo incontro e la sfida contro il Blackout',
  width: 6880,
  height: 864,
  spawn: { x: 144, y: 644 },
  journeyStar: { x: 6688, y: 544 },
  skyColors: {
    top: 0x11173a,
    bottom: 0x3b3366,
  },
  platforms: [
    // --- ACT I: Aria Nuova sui Tetti ---
    { x: 0, y: 704, width: 576, height: 160, tileIndex: 0, fillTileIndex: 1 },
    { x: 320, y: 576, width: 128, height: 32, tileIndex: 3, oneWay: true },
    { x: 672, y: 640, width: 416, height: 224, tileIndex: 0, fillTileIndex: 1 },
    // Secret balcony behind Matteo's cracked wall (x: 800..832)
    { x: 704, y: 544, width: 96, height: 32, tileIndex: 5, oneWay: true },
    { x: 832, y: 544, width: 192, height: 32, tileIndex: 3 },
    { x: 800, y: 416, width: 224, height: 32, tileIndex: 0 },
    { x: 1184, y: 704, width: 448, height: 160, tileIndex: 0, fillTileIndex: 1 },

    // --- ACT II: Segnali Ritrovati ---
    { x: 1920, y: 640, width: 480, height: 224, tileIndex: 0, fillTileIndex: 1 },
    // Backup girder stepping stones below Gloria's bridge (x: 2400..2720)
    { x: 2432, y: 736, width: 96, height: 32, tileIndex: 5 },
    { x: 2592, y: 704, width: 96, height: 32, tileIndex: 5 },
    { x: 2720, y: 608, width: 480, height: 256, tileIndex: 0, fillTileIndex: 1 },
    // Upper climb for Souvenir #2
    { x: 2816, y: 480, width: 128, height: 32, tileIndex: 3, oneWay: true },
    { x: 2976, y: 384, width: 192, height: 32, tileIndex: 4, oneWay: true },

    // --- ACT III: Conto alla Rovescia ---
    { x: 3488, y: 640, width: 448, height: 224, tileIndex: 0, fillTileIndex: 1 },
    { x: 3648, y: 512, width: 128, height: 32, tileIndex: 4, oneWay: true },
    { x: 4032, y: 576, width: 160, height: 32, tileIndex: 3, oneWay: true },
    { x: 4288, y: 640, width: 448, height: 224, tileIndex: 0, fillTileIndex: 1 },
    // Pre-Arena Staging Rooftop (Checkpoint #2 + Supply blocks)
    { x: 4864, y: 672, width: 320, height: 192, tileIndex: 0, fillTileIndex: 1 },

    // --- BOSS ARENA & FINAL CELEBRATION TERRACE ---
    // Continuous solid ground from x: 5248 to level end (6880)
    { x: 5248, y: 672, width: 1632, height: 192, tileIndex: 0, fillTileIndex: 1 },
    // Tactical arena ledges for dodging charges & aerial stomps
    { x: 5344, y: 544, width: 160, height: 32, tileIndex: 3, oneWay: true },
    { x: 5728, y: 448, width: 160, height: 32, tileIndex: 4, oneWay: true },
    { x: 6144, y: 544, width: 160, height: 32, tileIndex: 3, oneWay: true },
    // Elevated pedestal for the Journey Star past the Boss Barrier (x: 6368)
    { x: 6560, y: 608, width: 256, height: 64, tileIndex: 0, fillTileIndex: 1 },
  ],
  movingPlatforms: [
    {
      id: 'dawn_lift_1',
      x: 1728,
      y: 672,
      width: 128,
      height: 32,
      tileIndex: 4,
      axis: 'x',
      min: 1696,
      max: 1856,
      speed: 128,
    },
    {
      id: 'dawn_lift_2',
      x: 3296,
      y: 624,
      width: 128,
      height: 32,
      tileIndex: 4,
      axis: 'y',
      min: 528,
      max: 688,
      speed: 105,
    },
    {
      id: 'dawn_bridge_3',
      x: 4736,
      y: 656,
      width: 96,
      height: 32,
      tileIndex: 3,
      axis: 'y',
      min: 592,
      max: 704,
      speed: 96,
    },
  ],
  interactiveBlocks: [
    { id: 'blk_13_coin1', x: 224, y: 576, reward: 'coin' },
    { id: 'blk_13_shield1', x: 256, y: 576, reward: 'shield' },
    { id: 'blk_13_multi1', x: 1344, y: 576, reward: 'multi_coin', coinCount: 5 },
    { id: 'blk_13_hidden1', x: 2112, y: 512, reward: 'heart', hidden: true },
    { id: 'blk_13_flash1', x: 2848, y: 352, reward: 'camera_flash' },
    { id: 'blk_13_sprint1', x: 3712, y: 384, reward: 'star_sprint' },
    // Pre-boss supply blocks right next to Checkpoint #2
    { id: 'blk_13_preboss_heart', x: 5056, y: 544, reward: 'heart' },
    { id: 'blk_13_preboss_shield', x: 5088, y: 544, reward: 'shield' },
    // Hidden rescue heart inside Boss Arena (Matteo [E] reveals it!)
    { id: 'blk_13_arena_hidden', x: 5792, y: 320, reward: 'heart', hidden: true },
  ],
  springPads: [
    { id: 'sp_13_1', x: 288, y: 672, boostVelocity: -900 },
    { id: 'sp_13_2', x: 5280, y: 640, boostVelocity: -920 },
  ],
  crumblingPlatforms: [
    { id: 'crumble_13_1', x: 3936, y: 608, width: 96, height: 32 },
    { id: 'crumble_13_2', x: 4192, y: 608, width: 96, height: 32 },
  ],
  timedSwitches: [
    {
      id: 'tsw_13_1',
      x: 2784,
      y: 576,
      durationMs: 6500,
      label: 'P-SWITCH · SCALA ALBA',
      platforms: [{ x: 2944, y: 480, width: 96, height: 32, oneWay: true }],
      coins: [
        { x: 2944, y: 432 },
        { x: 2992, y: 432 },
        { x: 3040, y: 432 },
        { x: 3008, y: 336 },
        { x: 3152, y: 336 },
      ],
    },
  ],
  hazards: [
    { x: 1376, y: 672, width: 64, height: 32, tileIndex: 8 },
    { x: 3584, y: 608, width: 64, height: 32, tileIndex: 8 },
    { x: 4448, y: 608, width: 64, height: 32, tileIndex: 8 },
  ],
  enemies: [
    {
      id: 'l3_turtle_1',
      kind: 'shell_turtle',
      x: 416,
      y: 668,
      patrolMinX: 304,
      patrolMaxX: 544,
      speed: 102,
      facing: -1,
    },
    {
      id: 'l3_hopper_1',
      kind: 'hopper',
      x: 752,
      y: 604,
      patrolMinX: 704,
      patrolMaxX: 864,
      speed: 120,
      facing: 1,
    },
    {
      id: 'l3_thrower_1',
      kind: 'thrower',
      x: 960,
      y: 600,
      patrolMinX: 896,
      patrolMaxX: 1056,
      speed: 70,
      facing: -1,
      fireIntervalMs: 2250,
    },
    {
      id: 'l3_turtle_2',
      kind: 'shell_turtle',
      x: 1280,
      y: 668,
      patrolMinX: 1200,
      patrolMaxX: 1360,
      speed: 104,
      facing: 1,
    },
    {
      id: 'l3_turret_1',
      kind: 'turret',
      x: 1552,
      y: 664,
      patrolMinX: 1552,
      patrolMaxX: 1552,
      speed: 0,
      facing: -1,
      fireIntervalMs: 2300,
      initialDelayMs: 800,
    },
    {
      id: 'l3_spiky_1',
      kind: 'spiky',
      x: 2176,
      y: 604,
      patrolMinX: 2080,
      patrolMaxX: 2256,
      speed: 88,
      facing: -1,
    },
    {
      id: 'l3_drone_1',
      kind: 'lag_drone',
      x: 2560,
      y: 492,
      patrolMinX: 2432,
      patrolMaxX: 2688,
      speed: 134,
    },
    {
      id: 'l3_turtle_3',
      kind: 'shell_turtle',
      x: 2832,
      y: 572,
      patrolMinX: 2752,
      patrolMaxX: 2928,
      speed: 112,
      facing: -1,
    },
    {
      id: 'l3_spiky_2',
      kind: 'spiky',
      x: 3008,
      y: 572,
      patrolMinX: 2944,
      patrolMaxX: 3088,
      speed: 90,
      facing: -1,
    },
    {
      id: 'l3_turret_2',
      kind: 'turret',
      x: 3136,
      y: 568,
      patrolMinX: 3136,
      patrolMaxX: 3136,
      speed: 0,
      facing: -1,
      fireIntervalMs: 2200,
      initialDelayMs: 700,
    },
    {
      id: 'l3_thrower_2',
      kind: 'thrower',
      x: 3808,
      y: 600,
      patrolMinX: 3728,
      patrolMaxX: 3904,
      speed: 74,
      facing: -1,
      fireIntervalMs: 2100,
    },
    {
      id: 'l3_drone_2',
      kind: 'lag_drone',
      x: 4112,
      y: 468,
      patrolMinX: 3984,
      patrolMaxX: 4240,
      speed: 140,
    },
    {
      id: 'l3_turtle_4',
      kind: 'shell_turtle',
      x: 4368,
      y: 604,
      patrolMinX: 4304,
      patrolMaxX: 4432,
      speed: 112,
      facing: 1,
    },
    {
      id: 'l3_hopper_2',
      kind: 'hopper',
      x: 4544,
      y: 604,
      patrolMinX: 4512,
      patrolMaxX: 4624,
      speed: 126,
      facing: -1,
    },
    {
      id: 'l3_turret_3',
      kind: 'turret',
      x: 4656,
      y: 600,
      patrolMinX: 4656,
      patrolMaxX: 4656,
      speed: 0,
      facing: -1,
      fireIntervalMs: 2150,
      initialDelayMs: 600,
    },
  ],
  collectibles: [
    // Act I + Souvenir #1
    { id: 'l3_c1', kind: 'coin', x: 368, y: 528 },
    { id: 'l3_c2', kind: 'coin', x: 416, y: 528 },
    { id: 'l3_c3', kind: 'coin', x: 880, y: 496 },
    {
      id: 'souvenir_window_dawn',
      kind: 'souvenir',
      x: 928,
      y: 496,
      title: 'L’Ultima Sera alla Finestra',
      description:
        'L’aria fresca dell’alba prima di uscire di casa insieme. [TODO_PERSONALIZE: dettaglio di quella mattina]',
    },
    { id: 'l3_c4', kind: 'coin', x: 976, y: 496 },
    { id: 'l3_c5', kind: 'coin', x: 1456, y: 624 },
    { id: 'l3_c6', kind: 'coin', x: 1792, y: 608 },

    // Act II + Souvenir #2
    { id: 'l3_c7', kind: 'coin', x: 2496, y: 560 },
    { id: 'l3_c8', kind: 'coin', x: 2560, y: 560 },
    { id: 'l3_c9', kind: 'coin', x: 2624, y: 560 },
    { id: 'l3_c10', kind: 'coin', x: 2880, y: 432 },
    {
      id: 'souvenir_jacket_keys',
      kind: 'souvenir',
      x: 3088,
      y: 336,
      title: 'Zaino Pronto & Chiavi in Mano',
      description:
        'La lista di cose preparate prima di uscire per il primo appuntamento. [TODO_PERSONALIZE: oggetto portato]',
    },

    // Act III
    { id: 'l3_c11', kind: 'coin', x: 3360, y: 528 },
    { id: 'l3_c12', kind: 'coin', x: 3696, y: 464 },
    { id: 'l3_c13', kind: 'coin', x: 4096, y: 528 },
    { id: 'l3_c14', kind: 'coin', x: 4144, y: 528 },
    { id: 'l3_c15', kind: 'coin', x: 4576, y: 592 },

    // Post-Boss Celebration Terrace + Souvenir #3
    { id: 'l3_c16', kind: 'coin', x: 6448, y: 624 },
    { id: 'l3_c17', kind: 'coin', x: 6496, y: 624 },
    {
      id: 'souvenir_first_hug',
      kind: 'souvenir',
      x: 6592,
      y: 552,
      title: 'Il Primo Incontro Dal Vivo',
      description:
        'Finalmente niente più schermi tra voi due! [TODO_PERSONALIZE: luogo, data e primo ricordo insieme]',
    },
  ],
  secretZones: [
    {
      id: 'secret_balcony_dawn',
      wallX: 800,
      wallY: 448,
      wallWidth: 32,
      wallHeight: 96,
      tileIndex: 6,
      hintText: 'Muro incrinato sul tetto dell’alba! Usa Matteo [E].',
      revealMessage: 'Matteo ha svelato il balconcino segreto verso l’alba!',
    },
  ],
  mechanisms: [
    {
      id: 'sync_skywalk',
      terminalX: 2272,
      terminalY: 608,
      bridgeX: 2400,
      bridgeY: 640,
      bridgeWidth: 320,
      bridgeHeight: 32,
      activateMessage: 'Gloria ha collegato il ponte luminoso verso la piazza!',
    },
  ],
  signposts: [
    {
      x: 208,
      y: 672,
      speaker: 'Matteo',
      text: 'Ci siamo quasi! Scendiamo dai tetti: oggi ci si incontra davvero!',
    },
    {
      x: 4928,
      y: 640,
      speaker: 'Gloria',
      text: 'Attento là davanti: il Blackout del Lockdown blocca l’uscita. Usiamo salti e [E] insieme!',
    },
  ],
  checkpoints: [
    { id: 'l3_cp_1', x: 2000, y: 608 },
    { id: 'l3_cp_2', x: 4992, y: 640 },
  ],
  boss: {
    id: 'boss_blackout_buffer',
    kind: 'lockdown_buffer',
    name: 'BLACKOUT · IL BUFFER DEL LOCKDOWN',
    subtitle: 'Ultimo ostacolo tra la distanza e il primo abbraccio',
    x: 5984,
    y: 592,
    maxHp: 6,
    arenaMinX: 5280,
    arenaMaxX: 6320,
    triggerX: 5376,
    barrierX: 6368,
    barrierY: 288,
    barrierWidth: 32,
    barrierHeight: 384,
    introDialogue: [
      {
        speaker: 'Blackout Buffer',
        portrait: 'narrator',
        text: 'CONNESSIONE INTERROTTA! Nessuno uscirà finché il segnale resterà bloccato!',
      },
      {
        speaker: 'Gloria',
        portrait: 'gloria',
        emotion: 'determined',
        text: 'Colpiscilo dall’alto quando scende o resta stordito! E teniamoci pronti con [E] per i suoi scudi!',
      },
    ],
    defeatDialogue: [
      {
        speaker: 'Matteo',
        portrait: 'matteo',
        emotion: 'happy',
        text: 'Blackout sconfitto! La barriera si è aperta... finalmente si esce!',
      },
      {
        speaker: 'Gloria',
        portrait: 'gloria',
        emotion: 'happy',
        text: 'Andiamo a prenderci l’ultima Journey Star del capitolo! [TODO_PERSONALIZE: battuta vittoria]',
      },
    ],
  },
  introDialogue: [
    {
      speaker: 'Narratore',
      portrait: 'narrator',
      text: 'Le settimane di attesa stanno per finire: l’alba colora i tetti di viola e oro.',
    },
    {
      speaker: 'Gloria',
      portrait: 'gloria',
      emotion: 'determined',
      text: 'Ultimo tratto prima della piazza! Teniamo gli occhi aperti.',
    },
    {
      speaker: 'Matteo',
      portrait: 'matteo',
      emotion: 'happy',
      text: 'Zaino in spalla e macchina fotografica pronta: oggi inizia il vero viaggio!',
    },
  ],
  outroDialogue: [
    {
      speaker: 'Narratore',
      portrait: 'narrator',
      text: 'Il Blackout del lockdown è ormai alle spalle. I passi reali sostituiscono gli schermi.',
    },
    {
      speaker: 'Matteo',
      portrait: 'matteo',
      emotion: 'happy',
      text: 'Primo capitolo completato insieme! E ora... direzione Toscana! [TODO_PERSONALIZE: ricordo primo incontro]',
    },
    {
      speaker: 'Gloria',
      portrait: 'gloria',
      emotion: 'ironic',
      text: 'Mappa pronta. Questa volta niente videochiamate: si parte sul serio.',
    },
  ],
};
