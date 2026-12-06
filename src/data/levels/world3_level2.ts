import type { LevelDefinition } from '../types';

/**
 * World 3 - Level 2: "Moving Day" (960x540 HD logic, 1920x1080 Retina, 32x32 tile grid)
 *
 * Valorizza il **Blocco Progetto (`blueprint_block`)** di Gloria combinato con
 * **Doppio Salto**, **P-Switch**, **blocchi `?`** (Scudo Luce, Flash Fotocamera, Stella Sprint)
 * e il Martello da Cantiere di Matteo:
 * - Atto I: "Scatoloni & Blocco Progetto" — tetti alti e chiodi da scavalcare col Blocco Progetto di Gloria.
 * - Atto II: "Il Giorno del Trasloco" — Flash Fotocamera sui nemici da cantiere, muro segreto e Souvenir #1.
 * - Atto III: "Sospesi tra i Piani" — P-Switch + Blocco Progetto per Souvenir #2 e corsa con Stella Sprint.
 * - Atto IV: "Salotto con Vista" — scalata verticale su impalcature per Souvenir #3 e traguardo finale.
 */
export const WORLD3_LEVEL2: LevelDefinition = {
  id: 'world3_level2',
  worldId: 3,
  enemyTheme: 'construction_site',
  code: '3-2',
  name: 'Moving Day',
  italianSubtitle: 'Capitolo 3 · Trasloco, Blocco Progetto di Gloria e P-Switch',
  width: 6720,
  height: 864,
  spawn: { x: 144, y: 676 },
  journeyStar: { x: 6560, y: 384 },
  skyColors: {
    top: 0x225a88,
    bottom: 0xf2a55e,
  },
  platforms: [
    // --- ACT I: Scatoloni & Blocco Progetto ---
    { x: 0, y: 736, width: 640, height: 128, tileIndex: 0, fillTileIndex: 1 },
    // Mid scaffolding + high moving-box ledge ideal for Gloria's Blueprint Block!
    { x: 736, y: 672, width: 160, height: 32, tileIndex: 3, oneWay: true },
    { x: 928, y: 480, width: 192, height: 32, tileIndex: 4, oneWay: true },
    // Long floor with wide nail trap (bypass cleanly with Blueprint Block!)
    { x: 1120, y: 704, width: 608, height: 160, tileIndex: 0, fillTileIndex: 1 },
    { x: 1376, y: 544, width: 128, height: 32, tileIndex: 5, oneWay: true },

    // --- ACT II: Il Giorno del Trasloco ---
    { x: 1856, y: 672, width: 160, height: 32, tileIndex: 4, oneWay: true },
    { x: 2144, y: 672, width: 672, height: 192, tileIndex: 0, fillTileIndex: 1 },
    // Secret moving-box attic above main room (Matteo [E] + Souvenir #1)
    { x: 2240, y: 544, width: 160, height: 32, tileIndex: 3, oneWay: true },
    { x: 2432, y: 544, width: 224, height: 32, tileIndex: 4 },
    { x: 2400, y: 416, width: 256, height: 32, tileIndex: 0 },
    // Stepped moving terrace before terminal
    { x: 2944, y: 576, width: 320, height: 288, tileIndex: 0, fillTileIndex: 1 },
    { x: 3008, y: 416, width: 160, height: 32, tileIndex: 3, oneWay: true },

    // --- ACT III: Sospesi tra i Piani ---
    // Lower backup steel beams beneath Gloria's blueprint bridge (x: 3264..3584)
    { x: 3328, y: 704, width: 96, height: 32, tileIndex: 5 },
    { x: 3456, y: 672, width: 96, height: 32, tileIndex: 5 },
    { x: 3584, y: 608, width: 576, height: 256, tileIndex: 0, fillTileIndex: 1 },
    // High terrace for Souvenir #2 (combine P-Switch + Blueprint Block / Double Jump!)
    { x: 3968, y: 320, width: 192, height: 32, tileIndex: 4, oneWay: true },
    // Star Sprint gauntlet floor
    { x: 4320, y: 640, width: 608, height: 224, tileIndex: 0, fillTileIndex: 1 },
    { x: 4448, y: 480, width: 128, height: 32, tileIndex: 3, oneWay: true },

    // --- ACT IV: Salotto con Vista ---
    { x: 5248, y: 608, width: 448, height: 256, tileIndex: 0, fillTileIndex: 1 },
    // Vertical scaffolding tower (Blueprint Block + Double Jump showcase -> Souvenir #3!)
    { x: 5344, y: 448, width: 128, height: 32, tileIndex: 3, oneWay: true },
    { x: 5504, y: 288, width: 160, height: 32, tileIndex: 4, oneWay: true },
    // Final aerial moving boxes across to the sunlit living room
    { x: 5824, y: 544, width: 128, height: 32, tileIndex: 4, oneWay: true },
    { x: 6048, y: 448, width: 128, height: 32, tileIndex: 3, oneWay: true },
    { x: 6240, y: 480, width: 128, height: 32, tileIndex: 4, oneWay: true },
    // Final sunlit balcony & Journey Star
    { x: 6400, y: 448, width: 320, height: 416, tileIndex: 0, fillTileIndex: 1 },
  ],
  movingPlatforms: [
    {
      id: 'w3l2_crane_1',
      x: 1744,
      y: 672,
      width: 96,
      height: 32,
      tileIndex: 3,
      axis: 'y',
      min: 544,
      max: 704,
      speed: 102,
    },
    {
      id: 'w3l2_pallet_2',
      x: 4992,
      y: 576,
      width: 128,
      height: 32,
      tileIndex: 4,
      axis: 'x',
      min: 4960,
      max: 5120,
      speed: 124,
    },
    {
      id: 'w3l2_hoist_3',
      x: 5728,
      y: 576,
      width: 96,
      height: 32,
      tileIndex: 3,
      axis: 'y',
      min: 416,
      max: 608,
      speed: 108,
    },
  ],
  breakableBlocks: [
    {
      id: 'brk_32_attic_shortcut',
      x: 2976,
      y: 480,
      width: 32,
      height: 96,
      tileIndex: 6,
      rewardCoins: 3,
    },
    {
      id: 'brk_32_tower_guard',
      x: 5472,
      y: 512,
      width: 32,
      height: 96,
      tileIndex: 6,
      rewardCoins: 3,
    },
  ],
  interactiveBlocks: [
    { id: 'blk_32_coin1', x: 352, y: 608, reward: 'coin' },
    { id: 'blk_32_shield1', x: 992, y: 352, reward: 'shield' },
    { id: 'blk_32_multi1', x: 1408, y: 416, reward: 'multi_coin', coinCount: 5 },
    { id: 'blk_32_flash1', x: 2240, y: 544, reward: 'camera_flash' },
    { id: 'blk_32_hidden1', x: 2720, y: 544, reward: 'heart', hidden: true },
    { id: 'blk_32_shield2', x: 3648, y: 480, reward: 'shield' },
    { id: 'blk_32_sprint1', x: 4480, y: 352, reward: 'star_sprint' },
    { id: 'blk_32_hidden2', x: 4704, y: 512, reward: 'multi_coin', coinCount: 5, hidden: true },
    { id: 'blk_32_heart2', x: 5376, y: 320, reward: 'heart' },
  ],
  springPads: [
    { id: 'sp_32_1', x: 1216, y: 672, boostVelocity: -900 },
    { id: 'sp_32_2', x: 6272, y: 448, boostVelocity: -920 },
  ],
  crumblingPlatforms: [
    { id: 'crumble_32_1', x: 640, y: 704, width: 96, height: 32 },
    { id: 'crumble_32_2', x: 2016, y: 672, width: 96, height: 32 },
  ],
  timedSwitches: [
    {
      id: 'tsw_32_1',
      x: 3712,
      y: 576,
      durationMs: 6500,
      label: 'P-SWITCH · SCALA TRASLOCO',
      platforms: [
        { x: 3776, y: 448, width: 128, height: 32, oneWay: true },
        { x: 3936, y: 384, width: 96, height: 32, oneWay: true },
      ],
      coins: [
        { x: 3808, y: 408 },
        { x: 3856, y: 408 },
        { x: 3968, y: 344 },
        { x: 4016, y: 280 },
      ],
    },
    {
      id: 'tsw_32_2',
      x: 4800,
      y: 608,
      durationMs: 6000,
      label: 'P-SWITCH · CORSA SCATOLONI',
      platforms: [{ x: 4864, y: 480, width: 128, height: 32, oneWay: true }],
      coins: [
        { x: 4896, y: 440 },
        { x: 4944, y: 440 },
        { x: 4992, y: 440 },
      ],
    },
  ],
  hazards: [
    { x: 1376, y: 672, width: 128, height: 32, tileIndex: 8 },
    { x: 2624, y: 640, width: 64, height: 32, tileIndex: 8 },
    { x: 3904, y: 576, width: 64, height: 32, tileIndex: 8 },
    { x: 4640, y: 608, width: 64, height: 32, tileIndex: 8 },
  ],
  enemies: [
    {
      id: 'w3l2_box_1',
      kind: 'shell_turtle',
      x: 480,
      y: 700,
      patrolMinX: 352,
      patrolMaxX: 608,
      speed: 98,
      facing: -1,
    },
    {
      id: 'w3l2_drill_1',
      kind: 'lag_drone',
      x: 912,
      y: 592,
      patrolMinX: 736,
      patrolMaxX: 1120,
      speed: 126,
    },
    {
      id: 'w3l2_roller_1',
      kind: 'hopper',
      x: 1280,
      y: 668,
      patrolMinX: 1184,
      patrolMaxX: 1344,
      speed: 120,
      facing: -1,
    },
    {
      id: 'w3l2_thrower_1',
      kind: 'thrower',
      x: 1616,
      y: 668,
      patrolMinX: 1552,
      patrolMaxX: 1696,
      speed: 58,
      facing: -1,
      fireIntervalMs: 2350,
    },
    {
      id: 'w3l2_nail_1',
      kind: 'spiky',
      x: 2336,
      y: 636,
      patrolMinX: 2240,
      patrolMaxX: 2432,
      speed: 82,
      facing: -1,
    },
    {
      id: 'w3l2_guard_1',
      kind: 'shield_guard',
      x: 2512,
      y: 636,
      patrolMinX: 2432,
      patrolMaxX: 2592,
      speed: 72,
      facing: -1,
    },
    {
      id: 'w3l2_dolly_1',
      kind: 'charger',
      x: 3104,
      y: 540,
      patrolMinX: 3008,
      patrolMaxX: 3200,
      speed: 90,
      facing: -1,
    },
    {
      id: 'w3l2_drill_2',
      kind: 'lag_drone',
      x: 3424,
      y: 472,
      patrolMinX: 3280,
      patrolMaxX: 3568,
      speed: 132,
    },
    {
      id: 'w3l2_turret_1',
      kind: 'turret',
      x: 4096,
      y: 572,
      patrolMinX: 4096,
      patrolMaxX: 4096,
      speed: 0,
      facing: -1,
      fireIntervalMs: 2250,
    },
    {
      id: 'w3l2_roller_2',
      kind: 'hopper',
      x: 4448,
      y: 604,
      patrolMinX: 4368,
      patrolMaxX: 4544,
      speed: 124,
      facing: -1,
    },
    {
      id: 'w3l2_box_2',
      kind: 'shell_turtle',
      x: 4576,
      y: 604,
      patrolMinX: 4448,
      patrolMaxX: 4624,
      speed: 104,
      facing: -1,
    },
    {
      id: 'w3l2_nail_2',
      kind: 'spiky',
      x: 4752,
      y: 604,
      patrolMinX: 4720,
      patrolMaxX: 4864,
      speed: 86,
      facing: -1,
    },
    {
      id: 'w3l2_guard_2',
      kind: 'shield_guard',
      x: 5568,
      y: 572,
      patrolMinX: 5504,
      patrolMaxX: 5664,
      speed: 74,
      facing: -1,
    },
    {
      id: 'w3l2_drill_3',
      kind: 'lag_drone',
      x: 6112,
      y: 356,
      patrolMinX: 5888,
      patrolMaxX: 6320,
      speed: 140,
    },
  ],
  collectibles: [
    // Act I coins guiding Blueprint Block jumps
    { id: 'c32_1', kind: 'coin', x: 256, y: 696 },
    { id: 'c32_2', kind: 'coin', x: 304, y: 696 },
    { id: 'c32_3', kind: 'coin', x: 800, y: 632 },
    { id: 'c32_4', kind: 'coin', x: 992, y: 440 },
    { id: 'c32_5', kind: 'coin', x: 1056, y: 440 },
    { id: 'c32_6', kind: 'coin', x: 1408, y: 504 },
    { id: 'c32_7', kind: 'coin', x: 1472, y: 504 },

    // Act II coins + Souvenir #1 (inside secret attic)
    { id: 'c32_8', kind: 'coin', x: 1920, y: 632 },
    { id: 'c32_9', kind: 'coin', x: 2288, y: 504 },
    {
      id: 'souvenir_moving_boxes',
      kind: 'souvenir',
      x: 2544,
      y: 496,
      title: 'Montagna di Scatoloni',
      description:
        '[TODO_PERSONALIZE] Il ricordo più divertente o caotico del vostro trasloco tra scatoloni, mobili da montare e scotch ovunque.',
    },
    { id: 'c32_10', kind: 'coin', x: 2480, y: 504 },
    { id: 'c32_11', kind: 'coin', x: 3056, y: 376 },
    { id: 'c32_12', kind: 'coin', x: 3120, y: 376 },

    // Act III coins + Heart + Souvenir #2 (high terrace via P-Switch + Blueprint Block)
    { id: 'c32_13', kind: 'coin', x: 3360, y: 536 },
    { id: 'c32_14', kind: 'coin', x: 3424, y: 536 },
    { id: 'c32_15', kind: 'coin', x: 3488, y: 536 },
    { id: 'h32_1', kind: 'heart', x: 3632, y: 568 },
    {
      id: 'souvenir_first_dinner_floor',
      kind: 'souvenir',
      x: 4064,
      y: 272,
      title: 'Prima Cena sugli Scatoloni',
      description:
        '[TODO_PERSONALIZE] La vostra prima cena improvvisata nella casa nuova (pizza sugli scatoloni, brindisi sul pavimento o il primo caffè).',
    },
    { id: 'c32_16', kind: 'coin', x: 4512, y: 440 },
    { id: 'c32_17', kind: 'coin', x: 4576, y: 440 },

    // Act IV coins + Souvenir #3 (high scaffolding tower via Blueprint Block + Double Jump)
    { id: 'c32_18', kind: 'coin', x: 5408, y: 408 },
    {
      id: 'souvenir_new_home_view',
      kind: 'souvenir',
      x: 5584,
      y: 240,
      title: 'Prima Vista dalla Finestra',
      description:
        '[TODO_PERSONALIZE] Il primo tramonto o risveglio guardando fuori dalla finestra della vostra nuova casa insieme.',
    },
    { id: 'c32_19', kind: 'coin', x: 5888, y: 504 },
    { id: 'c32_20', kind: 'coin', x: 6112, y: 408 },
    { id: 'c32_21', kind: 'coin', x: 6304, y: 440 },
  ],
  secretZones: [
    {
      id: 'secret_w3_moving_attic',
      wallX: 2400,
      wallY: 448,
      wallWidth: 32,
      wallHeight: 96,
      tileIndex: 6,
      hintText:
        'Parete segreta tra gli scatoloni! Usa Matteo [E] per aprire il nascondiglio.',
      revealMessage: 'Matteo: «Trovato! Qui avevamo messo lo scatolone con i ricordi più belli!»',
    },
  ],
  mechanisms: [
    {
      id: 'mech_w3_moving_bridge',
      terminalX: 3168,
      terminalY: 544,
      bridgeX: 3264,
      bridgeY: 576,
      bridgeWidth: 320,
      bridgeHeight: 32,
      activateMessage:
        'Gloria: «Progetto attivato! Adesso possiamo portare gli scatoloni dall’altra parte senza inciampare.»',
    },
  ],
  signposts: [
    {
      x: 208,
      y: 704,
      speaker: 'Gloria',
      text: 'Giorno del Trasloco! Premi [E] con me lontano dai terminali per piazzare un BLOCCO PROGETTO (5.5s): perfetto per tetti alti e chiodi!',
    },
    {
      x: 3632,
      y: 576,
      speaker: 'Matteo',
      text: 'Combina il P-Switch qui davanti con il Blocco Progetto di Gloria o il mio Doppio Salto per arrivare in cima agli scatoloni!',
    },
    {
      x: 5296,
      y: 576,
      speaker: 'Gloria',
      text: 'Guarda lassù quel terrazzo con il Souvenir: piazza un Blocco Progetto, salta e godiamoci la vista della casa nuova!',
    },
  ],
  checkpoints: [
    { id: 'cp_32_1', x: 2720, y: 640 },
    { id: 'cp_32_2', x: 4384, y: 608 },
  ],
  introDialogue: [
    {
      speaker: 'Gloria',
      portrait: 'gloria',
      emotion: 'determined',
      text: 'Scatoloni ovunque, nastro adesivo e mille scale: benvenuti al Giorno del Trasloco! Oggi comanda la mia strategia.',
    },
    {
      speaker: 'Matteo',
      portrait: 'matteo',
      emotion: 'happy',
      text: 'Tra i tuoi Blocchi Progetto [E], il mio Doppio Salto e qualche power-up nascosto nei blocchi ?, questa casa la sistemiamo in un lampo!',
    },
  ],
  outroDialogue: [
    {
      speaker: 'Gloria',
      portrait: 'gloria',
      emotion: 'happy',
      text: 'Tutti gli scatoloni sono finalmente dentro! E guarda quanta luce entra da questa finestra.',
    },
    {
      speaker: 'Matteo',
      portrait: 'matteo',
      emotion: 'happy',
      text: 'Comincia davvero a sembrare casa nostra… manca solo l’ultima grande sfida del cantiere!',
    },
    {
      speaker: 'Narratore',
      portrait: 'narrator',
      text: '[TODO_PERSONALIZE] Qui inseriremo il ricordo reale del vostro giorno del trasloco e della prima sera in casa nuova.',
    },
  ],
};
