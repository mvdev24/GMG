export type CharacterId = 'matteo' | 'gloria';

export type AbilityId =
  | 'explorer_pulse'
  | 'strategic_connection'
  | 'double_jump'
  | 'tactical_map'
  | 'breaker_smash'
  | 'blueprint_block';

export interface AbilityDefinition {
  id: AbilityId;
  characterId: CharacterId;
  name: string;
  shortLabel: string;
  description: string;
  unlockWorldId: number;
  kind: 'active' | 'passive';
  accentColor: string;
  accentHex: number;
  durationMs?: number;
}

export interface CharacterStats {
  id: CharacterId;
  name: string;
  title: string;
  signatureItem: string;
  abilityName: string;
  abilityDescription: string;
  accentColor: string;
  accentHex: number;
  maxSpeed: number;
  jumpVelocity: number;
  airControlMultiplier: number;
  abilityRadius: number;
}

export interface WorldLevelSummary {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  implemented: boolean;
}

export type EnemyThemeId = 'lockdown_tech' | 'tuscany_borgo' | 'construction_site';

export interface WorldDefinition {
  id: number;
  slug: string;
  name: string;
  italianSubtitle: string;
  themeSummary: string;
  enemyTheme?: EnemyThemeId;
  palette: {
    skyTop: string;
    skyBottom: string;
    accent: string;
    nodeColor: number;
  };
  mapPos: { x: number; y: number };
  unlockedByDefault: boolean;
  levels: WorldLevelSummary[];
}

export interface PlatformData {
  id?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  tileIndex: number;
  fillTileIndex?: number;
  oneWay?: boolean;
}

export interface MovingPlatformData {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  tileIndex: number;
  axis: 'x' | 'y';
  min: number;
  max: number;
  speed: number;
}

export interface HazardData {
  x: number;
  y: number;
  width: number;
  height: number;
  tileIndex: number;
}

export type EnemyKind =
  | 'shell_turtle'
  | 'thrower'
  | 'turret'
  | 'lag_drone'
  | 'spiky'
  | 'charger'
  | 'shield_guard'
  | 'hopper';

export interface EnemySpawnData {
  id: string;
  kind: EnemyKind;
  x: number;
  y: number;
  patrolMinX: number;
  patrolMaxX: number;
  speed: number;
  facing?: 1 | -1;
  fireIntervalMs?: number;
  initialDelayMs?: number;
}

export type BlockRewardKind =
  | 'coin'
  | 'multi_coin'
  | 'heart'
  | 'shield'
  | 'camera_flash'
  | 'star_sprint';

/** Ricompensa di un blocco `?` (alias semantico di `BlockRewardKind`). */
export type InteractiveBlockReward = BlockRewardKind;

/** Power-up attivi a tempo che si ottengono dai blocchi `?`. */
export type ActivePowerUpKind = 'camera_flash' | 'star_sprint';

export interface InteractiveBlockData {
  id: string;
  x: number;
  y: number;
  reward: InteractiveBlockReward;
  coinCount?: number;
  hidden?: boolean;
}

export interface SpringPadData {
  id: string;
  x: number;
  y: number;
  boostVelocity?: number;
}

export interface CrumblingPlatformData {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  shakeMs?: number;
  respawnMs?: number;
}

export interface TimedSwitchPlatformTarget {
  x: number;
  y: number;
  width: number;
  height: number;
  oneWay?: boolean;
}

export interface TimedSwitchCoinTarget {
  x: number;
  y: number;
}

export interface TimedSwitchData {
  id: string;
  x: number;
  y: number;
  durationMs?: number;
  label?: string;
  platforms?: TimedSwitchPlatformTarget[];
  coins?: TimedSwitchCoinTarget[];
}

export interface BreakableBlockData {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  tileIndex?: number;
  hintText?: string;
  rewardCoins?: number;
}

export interface CollectibleData {
  id: string;
  kind: 'coin' | 'souvenir' | 'heart';
  x: number;
  y: number;
  title?: string;
  description?: string;
}

export interface SecretZoneData {
  id: string;
  wallX: number;
  wallY: number;
  wallWidth: number;
  wallHeight: number;
  tileIndex: number;
  hintText: string;
  revealMessage: string;
}

export interface MechanismData {
  id: string;
  terminalX: number;
  terminalY: number;
  bridgeX: number;
  bridgeY: number;
  bridgeWidth: number;
  bridgeHeight: number;
  activateMessage: string;
}

export interface SignpostData {
  x: number;
  y: number;
  speaker: string;
  text: string;
}

export interface CheckpointData {
  id: string;
  x: number;
  y: number;
}

export type DialogueEmotion =
  | 'neutral'
  | 'happy'
  | 'anxious'
  | 'ironic'
  | 'determined'
  | 'surprised';

export interface DialogueLine {
  speaker: string;
  text: string;
  portrait?: CharacterId | 'narrator';
  emotion?: DialogueEmotion;
}

export type BossKind = 'lockdown_buffer' | 'tuscan_sentinel' | 'renovation_foreman';

export interface BossData {
  id: string;
  kind: BossKind;
  name: string;
  subtitle: string;
  x: number;
  y: number;
  maxHp: number;
  arenaMinX: number;
  arenaMaxX: number;
  triggerX: number;
  barrierX: number;
  barrierY: number;
  barrierWidth: number;
  barrierHeight: number;
  introDialogue: DialogueLine[];
  defeatDialogue: DialogueLine[];
}

export interface LevelDefinition {
  id: string;
  worldId: number;
  enemyTheme?: EnemyThemeId;
  code: string;
  name: string;
  italianSubtitle: string;
  width: number;
  height: number;
  spawn: { x: number; y: number };
  journeyStar: { x: number; y: number };
  skyColors: { top: number; bottom: number };
  platforms: PlatformData[];
  movingPlatforms: MovingPlatformData[];
  hazards: HazardData[];
  enemies: EnemySpawnData[];
  interactiveBlocks?: InteractiveBlockData[];
  breakableBlocks?: BreakableBlockData[];
  springPads?: SpringPadData[];
  crumblingPlatforms?: CrumblingPlatformData[];
  timedSwitches?: TimedSwitchData[];
  collectibles: CollectibleData[];
  secretZones: SecretZoneData[];
  mechanisms: MechanismData[];
  signposts: SignpostData[];
  checkpoints: CheckpointData[];
  boss?: BossData;
  introDialogue: DialogueLine[];
  outroDialogue: DialogueLine[];
}

export interface LevelSaveRecord {
  completed: boolean;
  stars: number;
  bestCoins: number;
  souvenirs: string[];
  bestTimeSeconds: number | null;
}

export interface GameSaveData {
  version: number;
  lastPlayedCharacter: CharacterId;
  unlockedWorldIds: number[];
  unlockedAbilityIds: AbilityId[];
  levels: Record<string, LevelSaveRecord>;
  /** Modalità Relax (5 cuori, burroni indolori). Retrocompatibile: default `false`. */
  relaxMode: boolean;
}
