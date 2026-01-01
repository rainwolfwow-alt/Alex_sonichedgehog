import { Skin, Achievement } from './types';

export const GRAVITY = 0.6;
export const FRICTION = 0.85;
export const MOVE_SPEED = 0.8;
export const MAX_SPEED = 8;
export const JUMP_FORCE = -14;
export const DASH_SPEED = 18;
export const DASH_DURATION = 15; // Frames
export const DASH_COST = 30;
export const CHARGE_REGEN = 0.2;
export const STARTING_LIVES = 5;

export const CANVAS_WIDTH = 800;
export const CANVAS_HEIGHT = 600;
export const PIXEL_SCALE = 2; // 400x300 Internal Resolution (Clearer than 4, still retro)

export const TILE_SIZE = 40;

export const PLAYER_SIZE = { x: 30, y: 30 };
export const BOSS_SIZE = { x: 100, y: 100 };
export const COIN_SIZE = { x: 20, y: 20 };
export const ITEM_SIZE = { x: 32, y: 32 }; // Slightly larger for icons

export const TOTAL_LEVELS = 20;

// Marble Zone / Purple Ruin Palette
export const COLORS = {
  player: '#2461e8', // Iconic Blue
  playerSkin: '#fccfa4', // Tan/Skin color
  playerShoes: '#e11e26', // Red Shoes
  ground: '#5b447a', // Purple Stone
  groundDark: '#382552', // Darker Purple Shadow
  groundLight: '#7e63a1', // Light Purple Highlight
  grass: '#3e8948', // Dark Green Top
  background: '#231238', // Deep Purple Wall Background
  brickLine: '#2d1a42', // Dark lines (Low contrast)
  enemy: '#d91e18', // Badnik Red
  boss: '#4a4a4a', // Dark Metal
  finish: '#facc15', // Signpost Yellow
  projectile: '#f59e0b', // Energy ball orange
  coin: '#fbbf24', // Ring Gold
  lava: '#e93b15', // Lava Red
  
  // Power-ups (Cartoon Palette)
  itemShield: '#60a5fa', // Sky Blue (Bubble)
  itemSpeed: '#fbbf24', // Electric Yellow
  itemJump: '#a78bfa', // Soft Purple (Wing)
  itemMagnet: '#f87171', // Soft Red (Magnet)
};

export const SKINS: Record<string, Skin> = {
  default: { id: 'default', name: 'Blue Blur', color: '#2461e8', dashColor: '#60a5fa' },
  gold: { id: 'gold', name: 'Super Form', color: '#facc15', dashColor: '#fef08a' },
  leaf: { id: 'leaf', name: 'Forest Spirit', color: '#22c55e', dashColor: '#86efac' },
  crimson: { id: 'crimson', name: 'Knuckle Red', color: '#ef4444', dashColor: '#fca5a5' },
  void: { id: 'void', name: 'Shadow Form', color: '#1f2937', dashColor: '#9ca3af' },
};

export const ACHIEVEMENTS_DATA: Achievement[] = [
  { id: 'first_steps', title: 'Act 1 Clear', description: 'Complete Level 1.', type: 'LEVEL_REACHED', target: 2, rewardType: 'COIN', rewardValue: 50 },
  { id: 'apprentice_dasher', title: 'Spin Dash', description: 'Use Dash 10 times.', type: 'DASHES_TOTAL', target: 10, rewardType: 'COIN', rewardValue: 50 },
  { id: 'enemy_crusher', title: 'Badnik Basher', description: 'Kill 10 enemies.', type: 'ENEMIES_KILLED_TOTAL', target: 10, rewardType: 'COIN', rewardValue: 100 },
  { id: 'treasure_hunter', title: 'Ring Collector', description: 'Collect 50 rings total.', type: 'COINS_TOTAL', target: 50, rewardType: 'SKIN', rewardValue: 'gold' },
  { id: 'untouchable', title: 'S-Rank Speed', description: 'Clear a level without taking damage.', type: 'NO_DAMAGE_CLEAR', target: 1, rewardType: 'COIN', rewardValue: 150 },
  { id: 'peace_keeper', title: 'Pacifist Run', description: 'Clear a level without killing enemies (Level > 1).', type: 'PACIFIST_CLEAR', target: 1, rewardType: 'SKIN', rewardValue: 'leaf' },
  { id: 'veteran', title: 'Zone 15', description: 'Reach Level 15.', type: 'LEVEL_REACHED', target: 15, rewardType: 'COIN', rewardValue: 200 },
  { id: 'executioner', title: 'Robot Destroyer', description: 'Kill 100 enemies.', type: 'ENEMIES_KILLED_TOTAL', target: 100, rewardType: 'SKIN', rewardValue: 'crimson' },
  { id: 'marathon', title: 'Gotta Go Fast', description: 'Travel 50,000 pixels distance.', type: 'DISTANCE_TOTAL', target: 50000, rewardType: 'COIN', rewardValue: 300 },
  { id: 'champion', title: 'Egg Scrambler', description: 'Defeat the Boss.', type: 'BOSS_KILLED', target: 1, rewardType: 'SKIN', rewardValue: 'void' },
];