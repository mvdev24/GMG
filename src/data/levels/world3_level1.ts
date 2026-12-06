import type { LevelDefinition } from '../types';

/**
 * World 3 - Level 1: "Blueprints & Bricks" (960x540 HD logic, 1920x1080 Retina, 32x32 tile grid)
 *
 * Introduce il Mondo 3 ("Building Our World" · Acquisto e Ristrutturazione di Casa)
 * e mette in luce il **Martello da Cantiere (`breaker_smash`)** di Matteo:
 * - Atto I: "Le Chiavi & il Primo Muro" — primo muro di mattoni fragili (`breakableBlocks`), impalcature e trampolino.
 * - Atto II: "Stanze da Aprire" — parete fragile verso Souvenir #1, muro segreto e nemici da cantiere.
 * - Atto III: "Impalcature & Ponti Blueprint" — quadro elettrico di Gloria, P-Switch e Souvenir #2 dietro mattoni fragili.
 * - Atto IV: "Verso il Tetto" — Armadio Scudato, passaggio da abbattere col Martello, Souvenir #3 e Journey Star.
 */
export const WORLD3_LEVEL1: LevelDefinition = {
  id: 'world3_level1',
  worldId: 3,
  enemyTheme: 'construction_site',
  code: '3-1',
  name: 'Blueprints & Bricks',
  italianSubtitle: 'Capitolo 3 · Mattoni fragili, impalcature e Martello da Cantiere',
  width: 6720,
  height: 864,
  spawn: { x: 144, y: 676 },
  journeyStar: { x: 6560, y: 416 },
  skyColors: {
    top: 0x1e5c8a,
    bottom: 0xf0a868,
  },
  platforms: [
    // --- ACT I: Le Chiavi & il Primo Muro ---
    { x: 0, y: 736, width: 672, height: 128, tileIndex: 0, fillTileIndex: 1 },
    // Scaffolding deck over gap
    { x: 768, y: 672, width: 192, height: 32, tileIndex: 3, oneWay: true },
    // Stacked moving boxes platform
    { x: 992, y: 544, width: 160, height: 32, tileIndex: 4, oneWay: true },
    // Second renovation floor
    { x: 1120, y: 704, width: 576, height: 160, tileIndex: 0, fillTileIndex: 1 },
    // Upper steel girder balcony reachable via spring or Double Jump (houses breakable brick cache)
    { x: 1344, y: 480, width: 224, height: 32, tileIndex: 5, oneWay: true },

    // --- ACT II: Stanze da Aprire ---
    { x: 1856, y: 672, width: 160, height: 32, tileIndex: 3, oneWay: true },
    { x: 2176, y: 672, width: 640, height: 192, tileIndex: 0, fillTileIndex: 1 },
    // Upper renovation loft with breakable brick wall guarding Souvenir #1
    { x: 2176, y: 576, width: 160, height: 32, tileIndex: 5, oneWay: true },
    { x: 2336, y: 576, width: 224, height: 32, tileIndex: 4 },
    { x: 2336, y: 448, width: 256, height: 32, tileIndex: 0 },
    // High brick balcony before Gloria's electrical terminal
    { x: 2944, y: 576, width: 320, height: 288, tileIndex: 0, fillTileIndex: 1 },
    { x: 3008, y: 416, width: 160, height: 32, tileIndex: 3, oneWay: true },

    // --- ACT III: Impalcature & Ponti Blueprint ---
    // Safety steel beams below Gloria's blueprint bridge (x: 3264..3616)
    { x: 3328, y: 704, width: 96, height: 32, tileIndex: 5 },
    { x: 3488, y: 672, width: 96, height: 32, tileIndex: 5 },
    { x: 3616, y: 608, width: 576, height: 256, tileIndex: 0, fillTileIndex: 1 },
    // Scaffolding climb to high loft with Souvenir #2 behind breakable bricks
    { x: 3744, y: 480, width: 128, height: 32, tileIndex: 3, oneWay: true },
    { x: 3936, y: 352, width: 224, height: 32, tileIndex: 4, oneWay: true },
    // Mid-site concrete deck
    { x: 4320, y: 640, width: 544, height: 224, tileIndex: 0, fillTileIndex: 1 },
    { x: 4480, y: 480, width: 160, height: 32, tileIndex: 3, oneWay: true },

    // --- ACT IV: Verso il Tetto ---
    { x: 5248, y: 608, width: 448, height: 256, tileIndex: 0, fillTileIndex: 1 },
    // High mezzanine for Souvenir #3
    { x: 5312, y: 448, width: 128, height: 32, tileIndex: 4, oneWay: true },
    { x: 5504, y: 320, width: 160, height: 32, tileIndex: 3, oneWay: true },
    // Final scaffolding & moving-box steps to the new roof
    { x: 5792, y: 544, width: 128, height: 32, tileIndex: 3, oneWay: true },
    { x: 6016, y: 480, width: 128, height: 32, tileIndex: 4, oneWay: true },
    { x: 6208, y: 512, width: 128, height: 32, tileIndex: 3, oneWay: true },
    // Final new-home terrace & Journey Star
    { x: 6400, y: 480, width: 320, height: 384, tileIndex: 0, fillTileIndex: 1 },
  ],
  movingPlatforms: [
    {
      id: 'w3l1_hoist_1',
      x: 1728,
      y: 672,
      width: 96,
      height: 32,
      tileIndex: 3,
      axis: 'y',
      min: 544,
      max: 704,
      speed: 98,
    },
    {
      id: 'w3l1_trolley_2',
      x: 4928,
      y: 608,
      width: 128,
      height: 32,
      tileIndex: 4,
      axis: 'x',
      min: 4896,
      max: 5088,
      speed: 120,
    },
    {
      id: 'w3l1_lift_3',
      x: 5696,
      y: 576,
      width: 96,
      height: 32,
      tileIndex: 3,
      axis: 'y',
      min: 448,
      max: 608,
      speed: 104,
    },
  ],
  breakableBlocks: [
    {
      id: 'brk_31_intro_wall',
      x: 448,
      y: 640,
      width: 32,
      height: 96,
      tileIndex: 6,
      rewardCoins: 3,
      hintText: 'Muro di mattoni fragili! Premi [E] con Matteo per spaccarlo col Martello da Cantiere!',
    },
    {
      id: 'brk_31_loft_cache',
      x: 1472,
      y: 416,
      width: 32,
      height: 64,
      tileIndex: 6,
      rewardCoins: 3,
    },
    {
      id: 'brk_31_souvenir1_wall',
      x: 2336,
      y: 480,
      width: 32,
      height: 96,
      tileIndex: 6,
      rewardCoins: 2,
      hintText: 'Mattoni vecchi da demolire: usa il Martello da Cantiere [E] di Matteo!',
    },
    {
      id: 'brk_31_souvenir2_wall',
      x: 4000,
      y: 288,
      width: 32,
      height: 64,
      tileIndex: 6,
      rewardCoins: 3,
    },
    {
      id: 'brk_31_final_wall',
      x: 5536,
      y: 512,
      width: 32,
      height: 96,
      tileIndex: 6,
      rewardCoins: 4,
    },
  ],
  interactiveBlocks: [
    { id: 'blk_31_coin1', x: 288, y: 608, reward: 'coin' },
    { id: 'blk_31_shield1', x: 320, y: 608, reward: 'shield' },
    { id: 'blk_31_multi1', x: 1376, y: 352, reward: 'multi_coin', coinCount: 5 },
    { id: 'blk_31_hidden1', x: 2656, y: 544, reward: 'heart', hidden: true },
    { id: 'blk_31_flash1', x: 3040, y: 448, reward: 'camera_flash' },
    { id: 'blk_31_shield2', x: 3808, y: 352, reward: 'shield' },
    { id: 'blk_31_sprint1', x: 4544, y: 352, reward: 'star_sprint' },
    { id: 'blk_31_hidden2', x: 4704, y: 512, reward: 'multi_coin', coinCount: 5, hidden: true },
    { id: 'blk_31_heart2', x: 5408, y: 480, reward: 'heart' },
  ],
  springPads: [
    { id: 'sp_31_1', x: 1248, y: 672, boostVelocity: -900 },
    { id: 'sp_31_2', x: 3744, y: 576, boostVelocity: -920 },
  ],
  crumblingPlatforms: [
    { id: 'crumble_31_1', x: 672, y: 704, width: 96, height: 32 },
    { id: 'crumble_31_2', x: 2048, y: 672, width: 96, height: 32 },
  ],
  timedSwitches: [
    {
      id: 'tsw_31_1',
      x: 4448,
      y: 608,
      durationMs: 6200,
      label: 'P-SWITCH · PONTE CANTIERE',
      platforms: [{ x: 4672, y: 448, width: 128, height: 32, oneWay: true }],
      coins: [
        { x: 4640, y: 432 },
        { x: 4688, y: 400 },
        { x: 4736, y: 400 },
        { x: 4784, y: 400 },
        { x: 4832, y: 432 },
      ],
    },
  ],
  hazards: [
    { x: 1472, y: 672, width: 64, height: 32, tileIndex: 8 },
    { x: 2592, y: 640, width: 64, height: 32, tileIndex: 8 },
    { x: 3936, y: 576, width: 64, height: 32, tileIndex: 8 },
    { x: 4608, y: 608, width: 64, height: 32, tileIndex: 8 },
  ],
  enemies: [
    {
      id: 'w3l1_box_1',
      kind: 'shell_turtle',
      x: 560,
      y: 700,
      patrolMinX: 496,
      patrolMaxX: 640,
      speed: 96,
      facing: -1,
    },
    {
      id: 'w3l1_drill_1',
      kind: 'lag_drone',
      x: 912,
      y: 520,
      patrolMinX: 768,
      patrolMaxX: 1120,
      speed: 122,
    },
    {
      id: 'w3l1_box_2',
      kind: 'shell_turtle',
      x: 1216,
      y: 668,
      patrolMinX: 1152,
      patrolMaxX: 1328,
      speed: 102,
      facing: 1,
    },
    {
      id: 'w3l1_nail_1',
      kind: 'spiky',
      x: 1392,
      y: 668,
      patrolMinX: 1328,
      patrolMaxX: 1456,
      speed: 82,
      facing: -1,
    },
    {
      id: 'w3l1_brick_thrower_1',
      kind: 'thrower',
      x: 1616,
      y: 668,
      patrolMinX: 1568,
      patrolMaxX: 1664,
      speed: 56,
      facing: -1,
      fireIntervalMs: 2400,
    },
    {
      id: 'w3l1_dolly_charger_1',
      kind: 'charger',
      x: 2464,
      y: 636,
      patrolMinX: 2240,
      patrolMaxX: 2560,
      speed: 88,
      facing: -1,
    },
    {
      id: 'w3l1_drill_2',
      kind: 'lag_drone',
      x: 3440,
      y: 472,
      patrolMinX: 3280,
      patrolMaxX: 3600,
      speed: 128,
    },
    {
      id: 'w3l1_roller_hopper_1',
      kind: 'hopper',
      x: 3824,
      y: 572,
      patrolMinX: 3776,
      patrolMaxX: 3904,
      speed: 122,
      facing: -1,
    },
    {
      id: 'w3l1_mixer_turret_1',
      kind: 'turret',
      x: 4128,
      y: 572,
      patrolMinX: 4128,
      patrolMaxX: 4128,
      speed: 0,
      facing: -1,
      fireIntervalMs: 2350,
    },
    {
      id: 'w3l1_roller_hopper_2',
      kind: 'hopper',
      x: 4544,
      y: 444,
      patrolMinX: 4496,
      patrolMaxX: 4624,
      speed: 118,
      facing: -1,
    },
    {
      id: 'w3l1_brick_thrower_2',
      kind: 'thrower',
      x: 4768,
      y: 604,
      patrolMinX: 4704,
      patrolMaxX: 4832,
      speed: 58,
      facing: -1,
      fireIntervalMs: 2250,
    },
    {
      id: 'w3l1_wardrobe_guard_1',
      kind: 'shield_guard',
      x: 5440,
      y: 572,
      patrolMinX: 5344,
      patrolMaxX: 5504,
      speed: 74,
      facing: -1,
    },
    {
      id: 'w3l1_drill_3',
      kind: 'lag_drone',
      x: 6080,
      y: 388,
      patrolMinX: 5840,
      patrolMaxX: 6288,
      speed: 136,
    },
  ],
  collectibles: [
    // Act I coins
    { id: 'c31_1', kind: 'coin', x: 256, y: 696 },
    { id: 'c31_2', kind: 'coin', x: 384, y: 696 },
    { id: 'c31_3', kind: 'coin', x: 512, y: 696 },
    { id: 'c31_4', kind: 'coin', x: 832, y: 632 },
    { id: 'c31_5', kind: 'coin', x: 896, y: 632 },
    { id: 'c31_6', kind: 'coin', x: 1040, y: 504 },
    { id: 'c31_7', kind: 'coin', x: 1104, y: 504 },
    { id: 'c31_8', kind: 'coin', x: 1520, y: 440 },

    // Act II coins + Souvenir #1 (behind Matteo's breakable brick wall)
    { id: 'c31_9', kind: 'coin', x: 1904, y: 632 },
    { id: 'c31_10', kind: 'coin', x: 1968, y: 632 },
    {
      id: 'souvenir_house_keys',
      kind: 'souvenir',
      x: 2480,
      y: 528,
      title: 'Le Chiavi di Casa Nuova',
      description:
        '[TODO_PERSONALIZE] Il giorno del rogito o il momento esatto in cui avete girato per la prima volta le chiavi nella porta di casa vostra.',
    },
    { id: 'c31_11', kind: 'coin', x: 2416, y: 536 },
    { id: 'c31_12', kind: 'coin', x: 3056, y: 376 },
    { id: 'c31_13', kind: 'coin', x: 3120, y: 376 },

    // Act III coins + Heart + Souvenir #2 (high loft behind breakable bricks)
    { id: 'c31_14', kind: 'coin', x: 3392, y: 536 },
    { id: 'c31_15', kind: 'coin', x: 3456, y: 536 },
    { id: 'c31_16', kind: 'coin', x: 3520, y: 536 },
    { id: 'h31_1', kind: 'heart', x: 3680, y: 568 },
    {
      id: 'souvenir_first_blueprint',
      kind: 'souvenir',
      x: 4096,
      y: 304,
      title: 'La Planimetria sul Tavolo',
      description:
        '[TODO_PERSONALIZE] Le sere passate a disegnare muri, spostare mobili sulla carta e immaginare ogni stanza insieme.',
    },
    { id: 'c31_17', kind: 'coin', x: 4528, y: 440 },
    { id: 'c31_18', kind: 'coin', x: 4592, y: 440 },

    // Act IV coins + Souvenir #3 (high mezzanine)
    { id: 'c31_19', kind: 'coin', x: 5360, y: 408 },
    {
      id: 'souvenir_paint_samples',
      kind: 'souvenir',
      x: 5584,
      y: 272,
      title: 'Campioni di Colore sui Muri',
      description:
        '[TODO_PERSONALIZE] La scelta infinita dei colori delle pareti, delle piastrelle o del parquet della casa nuova.',
    },
    { id: 'c31_20', kind: 'coin', x: 5856, y: 504 },
    { id: 'c31_21', kind: 'coin', x: 6080, y: 440 },
    { id: 'c31_22', kind: 'coin', x: 6272, y: 472 },
  ],
  secretZones: [
    {
      id: 'secret_w3_plans',
      wallX: 2560,
      wallY: 480,
      wallWidth: 32,
      wallHeight: 96,
      tileIndex: 6,
      hintText:
        'Parete con fessure da cantiere! Usa Matteo [E] per aprire il ripostiglio segreto.',
      revealMessage: 'Matteo: «Ecco un passaggio segreto dietro i vecchi mattoni!»',
    },
  ],
  mechanisms: [
    {
      id: 'mech_w3_blueprint_bridge',
      terminalX: 3168,
      terminalY: 544,
      bridgeX: 3264,
      bridgeY: 576,
      bridgeWidth: 352,
      bridgeHeight: 32,
      activateMessage:
        'Gloria: «Quadro elettrico collegato! Ponte blueprint aperto verso la zona giorno.»',
    },
  ],
  signposts: [
    {
      x: 208,
      y: 704,
      speaker: 'Matteo',
      text: 'Benvenuti nel nostro cantiere! Con [E] ora ho il MARTELLO DA CANTIERE: spacca i muri di mattoni fragili e sbalza i nemici vicini!',
    },
    {
      x: 2224,
      y: 640,
      speaker: 'Gloria',
      text: 'E io ho il BLOCCO PROGETTO! Lontano dai terminali, premi [E] con me per piazzare una piattaforma blueprint temporanea (5.5s).',
    },
    {
      x: 5296,
      y: 576,
      speaker: 'Narratore',
      text: 'Ultimo tratto tra impalcature e scatoloni: abbatti i vecchi mattoni con Matteo e sali verso la Journey Star!',
    },
  ],
  checkpoints: [
    { id: 'cp_31_1', x: 2688, y: 640 },
    { id: 'cp_31_2', x: 4384, y: 608 },
  ],
  introDialogue: [
    {
      speaker: 'Matteo',
      portrait: 'matteo',
      emotion: 'happy',
      text: 'Eccola qui… la nostra futura casa! Certo, adesso è piena di mattoni, polvere e scatoloni, ma ha già un potenziale pazzesco!',
    },
    {
      speaker: 'Gloria',
      portrait: 'gloria',
      emotion: 'determined',
      text: 'Tu pensa a demolire i muri vecchi col Martello da Cantiere [E]: al progetto e ai Blocchi Blueprint [E] ci penso io!',
    },
  ],
  outroDialogue: [
    {
      speaker: 'Matteo',
      portrait: 'matteo',
      emotion: 'happy',
      text: 'Primo giro di lavori completato! Abbattere quei muri fragili è stato soddisfacentissimo.',
    },
    {
      speaker: 'Gloria',
      portrait: 'gloria',
      emotion: 'ironic',
      text: 'Non festeggiare troppo presto: adesso arriva il vero boss della ristrutturazione… il Giorno del Trasloco!',
    },
    {
      speaker: 'Narratore',
      portrait: 'narrator',
      text: '[TODO_PERSONALIZE] Qui inseriremo il ricordo reale dell’inizio lavori nella vostra casa nuova.',
    },
  ],
};
