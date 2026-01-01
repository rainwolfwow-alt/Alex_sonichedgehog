
export enum GameStatus {
  MENU,
  LEVEL_SELECT,
  PLAYING,
  LEVEL_COMPLETE,
  GAME_OVER,
  VICTORY,
  ACHIEVEMENTS,
  SKINS,
  CONTROLS
}

export interface Vector {
  x: number;
  y: number;
}

export interface Entity {
  id: string;
  pos: Vector;
  size: Vector;
  color: string;
}

export interface Player extends Entity {
  vel: Vector;
  isGrounded: boolean;
  isDashing: boolean;
  canDash: boolean;
  health: number;
  charge: number; // 0 to 100
  lives: number;
  lastSafePos: Vector;
  facingRight: boolean;
  invulnerableTime: number;
  dashColor: string; // Dynamic dash color based on skin
  
  // Power-up States
  hasShield: boolean;
  hasDoubleJump: boolean;
  jumpCount: number; // For double jump logic
  speedTimer: number; // >0 means active
  magnetTimer: number; // >0 means active
}

export interface Platform extends Entity {
  type: 'ground' | 'wall' | 'finish';
}

export interface Enemy extends Entity {
  vel: Vector;
  patrolStart: number;
  patrolEnd: number;
  isDead: boolean;
  type: 'walker' | 'flyer' | 'boss';
  variant?: 'caterkiller' | 'crab' | 'moto' | 'buzz' | 'bat'; // New visual variants
  health?: number; // For boss
  maxHealth?: number; // For boss
  attackCooldown?: number; // For boss
}

export interface Trap extends Entity {
  type: 'spike' | 'lava_geyser' | 'swinging_mace';
  active: boolean;
  timer: number;
  // For swinging mace
  pivot?: Vector;
  angle?: number;
  length?: number;
}

export type ItemType = 'shield' | 'speed' | 'double_jump' | 'magnet';

export interface Item extends Entity {
  type: ItemType;
  collected: boolean;
  floatOffset: number;
}

export interface Coin extends Entity {
  value: number;
  collected: boolean;
}

export interface Projectile extends Entity {
  vel: Vector;
  fromPlayer: boolean;
}

export interface Particle extends Entity {
  vel: Vector;
  life: number;
  maxLife: number;
}

export interface LevelData {
  id: number;
  platforms: Platform[];
  enemies: Enemy[];
  traps: Trap[];
  coins: Coin[];
  items: Item[];
  width: number;
  isBossLevel: boolean;
}

export type AchievementType = 
  | 'LEVEL_REACHED'
  | 'ENEMIES_KILLED_TOTAL'
  | 'DASHES_TOTAL'
  | 'COINS_TOTAL'
  | 'DISTANCE_TOTAL'
  | 'NO_DAMAGE_CLEAR'
  | 'PACIFIST_CLEAR'
  | 'BOSS_KILLED';

export interface Achievement {
  id: string;
  title: string;
  description: string;
  type: AchievementType;
  target: number;
  rewardType: 'COIN' | 'SKIN';
  rewardValue: string | number; // Skin ID or Coin amount
}

export interface PlayerStats {
  totalDistance: number;
  totalKills: number;
  totalDashes: number;
  totalCoins: number;
  maxLevelReached: number;
  unlockedSkins: string[];
  currentSkin: string;
  coinsBalance: number;
  unlockedAchievements: string[];
}

export interface Skin {
  id: string;
  name: string;
  color: string;
  dashColor: string;
}
