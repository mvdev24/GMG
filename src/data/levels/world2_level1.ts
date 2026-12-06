import type { LevelDefinition } from '../types';

/**
 * World 2 - Level 1: "Tuscan Hills" (960x540 HD logic, 1920x1080 Retina, 32x32 tile grid)
 *
 * Introduce il Mondo 2 (Toscana al tramonto dorato) e il **Doppio Salto** di Matteo:
 * - Atto I: "Strada Bianca" — colline morbide, ponti in legno e introduzione sicura al Doppio Salto.
 * - Atto II: "Il Casale sul Colle" — salti tra colline alte, muro segreto in pietra (Souvenir #1) e blocchi '?' nascosti.
 * - Atto III: "Ponte tra i Cipressi" — piattaforme mobili in legno/terracotta, meccanismo di Gloria e Souvenir #2 sul pergolato alto.
 * - Atto IV: "Belvedere al Tramonto" — sequenza ariosa su ponti e colline con Doppio Salto, Souvenir #3 e Journey Star.
 */
export const WORLD2_LEVEL1: LevelDefinition = {
  id: 'world2_level1',
  worldId: 2,
  code: '2-1',
  name: 'Tuscan Hills',
  italianSubtitle: 'Capitolo 2 · Colline dorate, ponti in legno e Doppio Salto',
  width: 6720,
  height: 864,
  spawn: { x: 144, y: 676 },
  journeyStar: { x: 6560, y: 416 },
  skyColors: {
    top: 0x3b2142,
    bottom: 0xf0a654,
  },
  platforms: [
    // --- ACT I: Strada Bianca & Doppio Salto ---
    { x: 0, y: 736, width: 640, height: 128, tileIndex: 0, fillTileIndex: 1 },
    // Wooden bridge intro
    { x: 768, y: 672, width: 192, height: 32, tileIndex: 3, oneWay: true },
    // Elevated terracotta pergola rewarding Matteo's Double Jump
    { x: 992, y: 544, width: 160, height: 32, tileIndex: 4, oneWay: true },
    // Second rolling hill
    { x: 1120, y: 704, width: 576, height: 160, tileIndex: 0, fillTileIndex: 1 },
    // High dry-stone terrace reachable with Double Jump
    { x: 1344, y: 512, width: 160, height: 32, tileIndex: 5, oneWay: true },

    // --- ACT II: Il Casale sul Colle ---
    { x: 1856, y: 672, width: 192, height: 32, tileIndex: 3, oneWay: true },
    { x: 2176, y: 672, width: 608, height: 192, tileIndex: 0, fillTileIndex: 1 },
    // Step up to Matteo's secret cellar behind cracked Tuscan stone wall (x: 2304..2336)
    { x: 2176, y: 576, width: 128, height: 32, tileIndex: 5, oneWay: true },
    { x: 2336, y: 576, width: 192, height: 32, tileIndex: 4 },
    { x: 2304, y: 448, width: 224, height: 32, tileIndex: 0 },
    // High hillside overlook
    { x: 2944, y: 576, width: 320, height: 288, tileIndex: 0, fillTileIndex: 1 },
    { x: 3008, y: 416, width: 160, height: 32, tileIndex: 3, oneWay: true },

    // --- ACT III: Ponte tra i Cipressi ---
    // Backup dry-stone pillars beneath Gloria's golden bridge (x: 3264..3616)
    { x: 3328, y: 704, width: 96, height: 32, tileIndex: 5 },
    { x: 3488, y: 672, width: 96, height: 32, tileIndex: 5 },
    { x: 3616, y: 608, width: 544, height: 256, tileIndex: 0, fillTileIndex: 1 },
    // Rising wooden bridges + terracotta rooftop for Souvenir #2 (Double Jump showcase!)
    { x: 3744, y: 480, width: 128, height: 32, tileIndex: 3, oneWay: true },
    { x: 3968, y: 352, width: 192, height: 32, tileIndex: 4, oneWay: true },
    // Mid valley ridge
    { x: 4320, y: 640, width: 544, height: 224, tileIndex: 0, fillTileIndex: 1 },
    { x: 4480, y: 480, width: 160, height: 32, tileIndex: 3, oneWay: true },

    // --- ACT IV: Belvedere al Tramonto ---
    { x: 5248, y: 608, width: 416, height: 256, tileIndex: 0, fillTileIndex: 1 },
    // Double Jump sky-path to Souvenir #3
    { x: 5312, y: 448, width: 128, height: 32, tileIndex: 4, oneWay: true },
    { x: 5504, y: 320, width: 160, height: 32, tileIndex: 3, oneWay: true },
    // Final aerial wooden bridges across the golden valley
    { x: 5792, y: 544, width: 128, height: 32, tileIndex: 3, oneWay: true },
    { x: 6016, y: 480, width: 128, height: 32, tileIndex: 4, oneWay: true },
    { x: 6208, y: 512, width: 128, height: 32, tileIndex: 3, oneWay: true },
    // Final hill & Journey Star
    { x: 6400, y: 480, width: 320, height: 384, tileIndex: 0, fillTileIndex: 1 },
  ],
  movingPlatforms: [
    {
      id: 'tusc_bridge_1',
      x: 1728,
      y: 672,
      width: 96,
      height: 32,
      tileIndex: 3,
      axis: 'y',
      min: 576,
      max: 704,
      speed: 96,
    },
    {
      id: 'tusc_pergola_2',
      x: 4928,
      y: 608,
      width: 128,
      height: 32,
      tileIndex: 4,
      axis: 'x',
      min: 4896,
      max: 5088,
      speed: 118,
    },
    {
      id: 'tusc_lift_3',
      x: 5696,
      y: 576,
      width: 96,
      height: 32,
      tileIndex: 3,
      axis: 'y',
      min: 448,
      max: 608,
      speed: 102,
    },
  ],
  interactiveBlocks: [
    { id: 'blk_21_coin1', x: 352, y: 608, reward: 'coin' },
    { id: 'blk_21_shield1', x: 384, y: 608, reward: 'shield' },
    { id: 'blk_21_multi1', x: 1376, y: 384, reward: 'multi_coin', coinCount: 5 },
    { id: 'blk_21_hidden1', x: 2624, y: 544, reward: 'heart', hidden: true },
    { id: 'blk_21_flash1', x: 3040, y: 448, reward: 'camera_flash' },
    { id: 'blk_21_shield2', x: 3808, y: 352, reward: 'shield' },
    { id: 'blk_21_sprint1', x: 3840, y: 352, reward: 'star_sprint' },
    { id: 'blk_21_hidden2', x: 4544, y: 352, reward: 'multi_coin', coinCount: 5, hidden: true },
    { id: 'blk_21_heart2', x: 5440, y: 480, reward: 'heart' },
  ],
  springPads: [
    { id: 'sp_21_1', x: 1248, y: 672, boostVelocity: -900 },
    { id: 'sp_21_2', x: 3744, y: 576, boostVelocity: -900 },
  ],
  crumblingPlatforms: [
    { id: 'crumble_21_1', x: 640, y: 704, width: 96, height: 32 },
    { id: 'crumble_21_2', x: 2048, y: 672, width: 96, height: 32 },
  ],
  timedSwitches: [
    {
      id: 'tsw_21_1',
      x: 4448,
      y: 608,
      durationMs: 6000,
      label: 'P-SWITCH · SENTIERO D’ORO',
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
    { x: 2560, y: 640, width: 64, height: 32, tileIndex: 8 },
    { x: 3904, y: 576, width: 64, height: 32, tileIndex: 8 },
    { x: 4608, y: 608, width: 64, height: 32, tileIndex: 8 },
  ],
  enemies: [
    {
      id: 'w2l1_turtle_1',
      kind: 'shell_turtle',
      x: 496,
      y: 700,
      patrolMinX: 352,
      patrolMaxX: 608,
      speed: 94,
      facing: -1,
    },
    {
      id: 'w2l1_drone_1',
      kind: 'lag_drone',
      x: 912,
      y: 520,
      patrolMinX: 768,
      patrolMaxX: 1120,
      speed: 118,
    },
    {
      id: 'w2l1_turtle_2',
      kind: 'shell_turtle',
      x: 1216,
      y: 668,
      patrolMinX: 1152,
      patrolMaxX: 1312,
      speed: 102,
      facing: 1,
    },
    {
      id: 'w2l1_spiky_1',
      kind: 'spiky',
      x: 1392,
      y: 668,
      patrolMinX: 1312,
      patrolMaxX: 1456,
      speed: 80,
      facing: -1,
    },
    {
      id: 'w2l1_thrower_1',
      kind: 'thrower',
      x: 1616,
      y: 668,
      patrolMinX: 1568,
      patrolMaxX: 1664,
      speed: 54,
      facing: -1,
      fireIntervalMs: 2450,
    },
    {
      id: 'w2l1_charger_1',
      kind: 'charger',
      x: 2448,
      y: 636,
      patrolMinX: 2240,
      patrolMaxX: 2544,
      speed: 84,
      facing: -1,
    },
    {
      id: 'w2l1_drone_2',
      kind: 'lag_drone',
      x: 3440,
      y: 472,
      patrolMinX: 3280,
      patrolMaxX: 3600,
      speed: 126,
    },
    {
      id: 'w2l1_hopper_1',
      kind: 'hopper',
      x: 3824,
      y: 572,
      patrolMinX: 3776,
      patrolMaxX: 3888,
      speed: 122,
      facing: -1,
    },
    {
      id: 'w2l1_turret_1',
      kind: 'turret',
      x: 4096,
      y: 572,
      patrolMinX: 4096,
      patrolMaxX: 4096,
      speed: 0,
      facing: -1,
      fireIntervalMs: 2350,
    },
    {
      id: 'w2l1_hopper_2',
      kind: 'hopper',
      x: 4544,
      y: 444,
      patrolMinX: 4496,
      patrolMaxX: 4624,
      speed: 118,
      facing: -1,
    },
    {
      id: 'w2l1_thrower_2',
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
      id: 'w2l1_charger_2',
      kind: 'charger',
      x: 5520,
      y: 572,
      patrolMinX: 5344,
      patrolMaxX: 5632,
      speed: 92,
      facing: -1,
    },
    {
      id: 'w2l1_drone_3',
      kind: 'lag_drone',
      x: 6080,
      y: 388,
      patrolMinX: 5840,
      patrolMaxX: 6288,
      speed: 136,
    },
  ],
  collectibles: [
    // Act I coins guiding single + double jump arcs
    { id: 'c21_1', kind: 'coin', x: 256, y: 696 },
    { id: 'c21_2', kind: 'coin', x: 304, y: 696 },
    { id: 'c21_3', kind: 'coin', x: 832, y: 632 },
    { id: 'c21_4', kind: 'coin', x: 896, y: 632 },
    { id: 'c21_5', kind: 'coin', x: 1040, y: 504 },
    { id: 'c21_6', kind: 'coin', x: 1104, y: 504 },
    { id: 'c21_7', kind: 'coin', x: 1392, y: 472 },
    { id: 'c21_8', kind: 'coin', x: 1456, y: 472 },

    // Act II coins + Souvenir #1 (inside Matteo's Tuscan stone secret room)
    { id: 'c21_9', kind: 'coin', x: 1920, y: 632 },
    { id: 'c21_10', kind: 'coin', x: 1984, y: 632 },
    {
      id: 'souvenir_tuscany_road',
      kind: 'souvenir',
      x: 2448,
      y: 528,
      title: 'La Prima Fuga in Auto',
      description:
        '[TODO_PERSONALIZE] Il momento in cui siete partiti verso le colline toscane per il primo weekend insieme.',
    },
    { id: 'c21_11', kind: 'coin', x: 2384, y: 536 },
    { id: 'c21_12', kind: 'coin', x: 3056, y: 376 },
    { id: 'c21_13', kind: 'coin', x: 3120, y: 376 },

    // Act III coins + Heart + Souvenir #2 (high pergola reached via Double Jump)
    { id: 'c21_14', kind: 'coin', x: 3392, y: 536 },
    { id: 'c21_15', kind: 'coin', x: 3456, y: 536 },
    { id: 'c21_16', kind: 'coin', x: 3520, y: 536 },
    { id: 'h21_1', kind: 'heart', x: 3680, y: 568 },
    {
      id: 'souvenir_tuscany_cypress',
      kind: 'souvenir',
      x: 4064,
      y: 304,
      title: 'Viale di Cipressi al Tramonto',
      description:
        '[TODO_PERSONALIZE] Una foto o un dettaglio reale del vostro giro tra le colline e i cipressi della Toscana.',
    },
    { id: 'c21_17', kind: 'coin', x: 4528, y: 440 },
    { id: 'c21_18', kind: 'coin', x: 4592, y: 440 },

    // Act IV coins + Souvenir #3 (sky bridge path)
    { id: 'c21_19', kind: 'coin', x: 5360, y: 408 },
    {
      id: 'souvenir_tuscany_dinner',
      kind: 'souvenir',
      x: 5584,
      y: 272,
      title: 'Brindisi sulle Colline',
      description:
        '[TODO_PERSONALIZE] La cena, il vino o la chiacchierata indimenticabile della vostra prima sera in Toscana.',
    },
    { id: 'c21_20', kind: 'coin', x: 5856, y: 504 },
    { id: 'c21_21', kind: 'coin', x: 6080, y: 440 },
    { id: 'c21_22', kind: 'coin', x: 6272, y: 472 },
  ],
  secretZones: [
    {
      id: 'secret_tusc_cellar',
      wallX: 2304,
      wallY: 480,
      wallWidth: 32,
      wallHeight: 96,
      tileIndex: 6,
      hintText:
        'Pietra incrinata! Usa l’Impulso Esploratore di Matteo [E] per aprire la cantina segreta.',
      revealMessage: 'Matteo: «Un passaggio nascosto nel casale! E dentro c’è un Souvenir!»',
    },
  ],
  mechanisms: [
    {
      id: 'mech_tusc_bridge',
      terminalX: 3168,
      terminalY: 544,
      bridgeX: 3264,
      bridgeY: 576,
      bridgeWidth: 352,
      bridgeHeight: 32,
      activateMessage:
        'Gloria: «Connessione Strategica attiva! Il ponte dorato ci porta dall’altra parte della valle.»',
    },
  ],
  signposts: [
    {
      x: 208,
      y: 704,
      speaker: 'Matteo',
      text: 'Aria di Toscana! Ora posso fare il DOPPIO SALTO: premi di nuovo SALTA a mezz’aria per slanciarti più in alto!',
    },
    {
      x: 2224,
      y: 640,
      speaker: 'Gloria',
      text: 'Guarda quel muretto con le fessure luminose, Matteo: e con [E] io posso attivare la mia Mappa Tattica per 3 secondi!',
    },
    {
      x: 5296,
      y: 576,
      speaker: 'Narratore',
      text: 'Ultimo tratto sulle colline dorate: combina il Doppio Salto tra i ponti in legno per raggiungere la Journey Star!',
    },
  ],
  checkpoints: [
    { id: 'cp_21_1', x: 2688, y: 640 },
    { id: 'cp_21_2', x: 4384, y: 608 },
  ],
  introDialogue: [
    {
      speaker: 'Matteo',
      portrait: 'matteo',
      emotion: 'happy',
      text: 'Finalmente fuori città! Colline dorate, cipressi e un intero weekend in Toscana davanti a noi!',
    },
    {
      speaker: 'Gloria',
      portrait: 'gloria',
      emotion: 'ironic',
      text: 'E visto quanto sei entusiasta hai pure sbloccato il Doppio Salto. Io intanto ho aggiornato la mia Mappa Tattica [E]!',
    },
  ],
  outroDialogue: [
    {
      speaker: 'Matteo',
      portrait: 'matteo',
      emotion: 'happy',
      text: 'Che vista da quassù al tramonto! Saltare tra questi ponti è stato pazzesco.',
    },
    {
      speaker: 'Gloria',
      portrait: 'gloria',
      emotion: 'happy',
      text: 'E laggiù si vedono già le luci del borgo di pietra. Pronti per la prossima tappa?',
    },
    {
      speaker: 'Narratore',
      portrait: 'narrator',
      text: '[TODO_PERSONALIZE] Qui inseriremo il ricordo reale del vostro arrivo tra le colline toscane.',
    },
  ],
};
