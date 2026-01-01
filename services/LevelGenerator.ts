import { LevelData, Platform, Enemy, Coin, Trap, Item, ItemType } from '../types';
import { CANVAS_HEIGHT, TILE_SIZE, BOSS_SIZE, TOTAL_LEVELS, COIN_SIZE, ITEM_SIZE, COLORS } from '../constants';

export const generateLevel = (levelIndex: number): LevelData => {
  const isBossLevel = levelIndex === TOTAL_LEVELS;
  const platforms: Platform[] = [];
  const enemies: Enemy[] = [];
  const traps: Trap[] = [];
  const coins: Coin[] = [];
  const items: Item[] = [];
  
  // Starting platform
  platforms.push({
    id: 'start',
    pos: { x: 0, y: CANVAS_HEIGHT - TILE_SIZE * 2 },
    size: { x: TILE_SIZE * 10, y: TILE_SIZE * 2 },
    color: 'ground',
    type: 'ground'
  });

  let currentX = TILE_SIZE * 10;
  let currentY = CANVAS_HEIGHT - TILE_SIZE * 2;
  
  // 3x Longer Maps: Base increased from 4000 to 12000
  const levelLength = isBossLevel ? 2000 : 12000 + (levelIndex * 800);
  const gapMax = isBossLevel ? 0 : 3 + Math.floor(levelIndex / 5);
  const heightVar = isBossLevel ? 0 : 2 + Math.floor(levelIndex / 5);
  const enemyChance = isBossLevel ? 0 : 0.3 + (levelIndex * 0.01);
  const trapChance = isBossLevel ? 0 : 0.2 + (levelIndex * 0.015);
  const itemChance = isBossLevel ? 0 : 0.05; // 5% chance per platform

  if (isBossLevel) {
    // Boss Arena: Flat wide ground
    platforms.push({
      id: 'boss_arena',
      pos: { x: currentX, y: currentY },
      size: { x: 1200, y: TILE_SIZE * 2 },
      color: 'ground',
      type: 'ground'
    });
    
    // Walls to trap player
    platforms.push({
      id: 'boss_wall_left',
      pos: { x: currentX - TILE_SIZE, y: 0 },
      size: { x: TILE_SIZE, y: CANVAS_HEIGHT },
      color: 'wall',
      type: 'wall'
    });
    
    platforms.push({
      id: 'boss_wall_right',
      pos: { x: currentX + 1200, y: 0 },
      size: { x: TILE_SIZE, y: CANVAS_HEIGHT },
      color: 'wall',
      type: 'wall'
    });

    // The Boss
    enemies.push({
      id: 'boss',
      pos: { x: currentX + 800, y: currentY - BOSS_SIZE.y },
      size: { ...BOSS_SIZE },
      color: 'boss',
      vel: { x: 0, y: 0 },
      patrolStart: currentX + 100,
      patrolEnd: currentX + 1100,
      isDead: false,
      type: 'boss',
      health: 100,
      maxHealth: 100,
      attackCooldown: 100
    });

    currentX += 1200;
  } else {
    // Procedural Generation
    while (currentX < levelLength) {
      const gap = Math.random() * gapMax * TILE_SIZE + 20;
      currentX += gap;

      const heightChange = (Math.random() * heightVar * 2 - heightVar) * TILE_SIZE;
      currentY += heightChange;

      // Clamp Y to keep inside screen roughly
      if (currentY > CANVAS_HEIGHT - TILE_SIZE) currentY = CANVAS_HEIGHT - TILE_SIZE;
      if (currentY < TILE_SIZE * 4) currentY = TILE_SIZE * 4;

      const platWidth = (Math.random() * 5 + 3) * TILE_SIZE;

      platforms.push({
        id: `plat_${currentX}`,
        pos: { x: currentX, y: currentY },
        size: { x: platWidth, y: TILE_SIZE * 20 }, // Extend down to simulate ground
        color: 'ground',
        type: 'ground'
      });

      // --- ITEM GENERATION (POWER-UPS) ---
      if (Math.random() < itemChance) {
          const typeRoll = Math.random();
          let itemType: ItemType = 'shield';
          let itemColor = COLORS.itemShield;

          if (typeRoll < 0.25) { itemType = 'shield'; itemColor = COLORS.itemShield; }
          else if (typeRoll < 0.5) { itemType = 'speed'; itemColor = COLORS.itemSpeed; }
          else if (typeRoll < 0.75) { itemType = 'double_jump'; itemColor = COLORS.itemJump; }
          else { itemType = 'magnet'; itemColor = COLORS.itemMagnet; }

          items.push({
              id: `item_${currentX}`,
              pos: { x: currentX + platWidth / 2 - ITEM_SIZE.x/2, y: currentY - TILE_SIZE * 2.5 },
              size: { ...ITEM_SIZE },
              color: itemColor,
              type: itemType,
              collected: false,
              floatOffset: Math.random() * Math.PI * 2
          });
      }

      // --- TRAP GENERATION ---
      if (Math.random() < trapChance) {
          const trapTypeRoll = Math.random();
          
          if (trapTypeRoll < 0.4) {
              // 1. Spikes (Surface)
              const spikeCount = Math.floor(Math.random() * 3) + 1;
              const spikeX = currentX + (platWidth / 2) - (spikeCount * 20);
              traps.push({
                  id: `spike_${currentX}`,
                  pos: { x: spikeX, y: currentY - 20 },
                  size: { x: spikeCount * 40, y: 20 },
                  color: '#999',
                  type: 'spike',
                  active: true,
                  timer: 0
              });
          } else if (trapTypeRoll < 0.7) {
              // 2. Lava Geyser (Surface)
              traps.push({
                  id: `geyser_${currentX}`,
                  pos: { x: currentX + platWidth / 2 - 20, y: currentY }, // Y is base, it erupts UP
                  size: { x: 40, y: 0 }, // Height grows
                  color: COLORS.lava,
                  type: 'lava_geyser',
                  active: false,
                  timer: Math.random() * 100
              });
          } else {
              // 3. Swinging Mace (Ceiling/Air)
              // Requires a pivot point higher up
              const pivotY = Math.max(50, currentY - 150 - Math.random() * 100);
              // Add a small block for it to hang from
              platforms.push({
                  id: `anchor_${currentX}`,
                  pos: { x: currentX + platWidth / 2 - 20, y: pivotY - 20 },
                  size: { x: 40, y: 20 },
                  color: 'wall',
                  type: 'wall'
              });
              
              traps.push({
                  id: `mace_${currentX}`,
                  pos: { x: 0, y: 0 }, // Calculated dynamically
                  size: { x: 30, y: 30 }, // Ball size
                  color: '#444',
                  type: 'swinging_mace',
                  active: true,
                  timer: Math.random() * 100,
                  pivot: { x: currentX + platWidth / 2, y: pivotY },
                  length: 120 + Math.random() * 60,
                  angle: 0
              });
          }
      }

      // Chance to spawn enemy (reduce chance if trap present? na, chaos is fun)
      if (Math.random() < enemyChance) {
        const enemyType = Math.random() > 0.7 ? 'flyer' : 'walker';
        const eY = enemyType === 'flyer' ? currentY - TILE_SIZE * 3 : currentY - TILE_SIZE;
        
        let variant: 'caterkiller' | 'crab' | 'moto' | 'buzz' | 'bat';
        if (enemyType === 'walker') {
            const rand = Math.random();
            if (rand < 0.33) variant = 'caterkiller';
            else if (rand < 0.66) variant = 'crab';
            else variant = 'moto';
        } else {
            variant = Math.random() > 0.5 ? 'buzz' : 'bat';
        }

        enemies.push({
          id: `enemy_${currentX}`,
          pos: { x: currentX + platWidth / 2, y: eY },
          size: { x: TILE_SIZE, y: TILE_SIZE },
          color: 'enemy',
          vel: { x: 1, y: 0 },
          patrolStart: currentX,
          patrolEnd: currentX + platWidth - TILE_SIZE,
          isDead: false,
          type: enemyType,
          variant: variant
        });
      }

      // Chance to spawn Coin (on platform)
      if (Math.random() < 0.4) {
          coins.push({
              id: `coin_${currentX}`,
              pos: { x: currentX + platWidth / 2 - 10, y: currentY - TILE_SIZE * 2 },
              size: { ...COIN_SIZE },
              color: 'coin',
              value: 10,
              collected: false
          });
      }

      currentX += platWidth;
    }

    // Finish Line
    platforms.push({
      id: 'finish',
      pos: { x: currentX + 100, y: currentY - TILE_SIZE * 3 },
      size: { x: 50, y: CANVAS_HEIGHT },
      color: 'finish',
      type: 'finish'
    });
  }

  return {
    id: levelIndex,
    platforms,
    enemies,
    traps,
    items,
    coins,
    width: currentX + 500,
    isBossLevel
  };
};