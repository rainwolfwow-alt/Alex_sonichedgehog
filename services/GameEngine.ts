import { Player, LevelData, Platform, Enemy, Projectile, Particle, GameStatus, Vector, Coin, Skin, Trap, Item } from '../types';
import { 
  GRAVITY, FRICTION, MOVE_SPEED, MAX_SPEED, JUMP_FORCE, 
  DASH_SPEED, DASH_DURATION, DASH_COST, CHARGE_REGEN, 
  CANVAS_WIDTH, CANVAS_HEIGHT, PLAYER_SIZE, COLORS, TILE_SIZE, BOSS_SIZE, STARTING_LIVES 
} from '../constants';

// Helper for AABB Collision
function rectIntersect(r1: {pos: Vector, size: Vector}, r2: {pos: Vector, size: Vector}) {
  return !(
    r2.pos.x > r1.pos.x + r1.size.x ||
    r2.pos.x + r2.size.x < r1.pos.x ||
    r2.pos.y > r1.pos.y + r1.size.y ||
    r2.pos.y + r2.size.y < r1.pos.y
  );
}

// Helper for Circle-Rect Collision (for Maces)
function circleRectIntersect(circle: {pos: Vector, radius: number}, rect: {pos: Vector, size: Vector}) {
    const distX = Math.abs(circle.pos.x - rect.pos.x - rect.size.x / 2);
    const distY = Math.abs(circle.pos.y - rect.pos.y - rect.size.y / 2);

    if (distX > (rect.size.x / 2 + circle.radius)) return false;
    if (distY > (rect.size.y / 2 + circle.radius)) return false;

    if (distX <= (rect.size.x / 2)) return true;
    if (distY <= (rect.size.y / 2)) return true;

    const dx = distX - rect.size.x / 2;
    const dy = distY - rect.size.y / 2;
    return (dx * dx + dy * dy <= (circle.radius * circle.radius));
}

export interface GameEvents {
  onStatusChange: (status: GameStatus) => void;
  onCoinCollected: (amount: number) => void;
  onEnemyKilled: (isBoss: boolean) => void;
  onDamageTaken: (amount: number) => void;
  onDashUsed: () => void;
  onDistanceTravelled: (dist: number) => void;
}

export class GameEngine {
  players: Player[];
  level: LevelData;
  projectiles: Projectile[] = [];
  particles: Particle[] = [];
  keys: Set<string> = new Set();
  status: GameStatus;
  cameraX: number = 0;
  events: GameEvents;
  
  // Local Level Stats
  hasTakenDamage: boolean = false;
  enemiesKilled: number = 0;
  lastX: number = 0;
  prevKeys: Set<string> = new Set();

  constructor(level: LevelData, skin: Skin, events: GameEvents, playerCount: number = 1) {
    this.level = level;
    this.events = events;
    this.status = GameStatus.PLAYING;
    this.players = [];

    // Initialize Players
    for (let i = 0; i < playerCount; i++) {
        const isP2 = i === 1;
        const startX = 100 + (i * 40);
        const startY = 100;
        this.players.push({
            id: `player_${i}`,
            pos: { x: startX, y: startY }, // Offset P2 slightly
            size: { ...PLAYER_SIZE },
            vel: { x: 0, y: 0 },
            // P1 is Blue (Sonic), P2 is Orange (Tails)
            color: isP2 ? '#f97316' : skin.color, 
            dashColor: isP2 ? '#fdba74' : skin.dashColor,
            isGrounded: false,
            isDashing: false,
            canDash: true,
            health: 100,
            lives: STARTING_LIVES,
            lastSafePos: { x: startX, y: startY },
            charge: 100,
            facingRight: true,
            invulnerableTime: 0,
            
            // Buffs
            hasShield: false,
            hasDoubleJump: false,
            jumpCount: 0,
            speedTimer: 0,
            magnetTimer: 0
        });
    }
    
    this.lastX = this.players[0].pos.x;
  }

  // Double Jump Input Hack:
  // We need to override input handling for the second jump because our main loop relies on `keys.has` which is continuous.
  // In `handleInput`, if it's a Jump Key DOWN event:
  handleInput(key: string, isPressed: boolean) {
      const k = key.toLowerCase();
      
      // Edge detection for jump
      if (isPressed && !this.keys.has(k)) {
          // Key Down Event
          if (k === 'w' || k === ' ' || k === 'arrowup') {
              this.attemptJump(k);
          }
      }

      if (isPressed) this.keys.add(k);
      else this.keys.delete(k);
  }

  update() {
    if (this.status !== GameStatus.PLAYING) return;

    let activePlayerCount = 0;
    let cameraTargetX = 0;

    // Loop through all players
    this.players.forEach((player, index) => {
        if (player.health <= 0) return; // Skip dead players
        activePlayerCount++;
        cameraTargetX += player.pos.x;

        const isP1 = index === 0;
        
        // --- Buff Timers ---
        if (player.speedTimer > 0) player.speedTimer--;
        if (player.magnetTimer > 0) player.magnetTimer--;

        // --- Input Handling ---
        // P1: WASD / Space / Shift
        // P2: Arrows / Enter(or Numpad 0) / Right Control
        
        let moveLeft = false;
        let moveRight = false;
        let jump = false;
        let dash = false;

        // Key mapping...
        if (isP1) {
            moveLeft = this.keys.has('a');
            moveRight = this.keys.has('d');
            jump = this.keys.has('w') || this.keys.has(' ');
            dash = this.keys.has('shift') || this.keys.has('f') || this.keys.has('z');
        } else {
            moveLeft = this.keys.has('arrowleft');
            moveRight = this.keys.has('arrowright');
            jump = this.keys.has('arrowup');
            dash = this.keys.has('enter') || this.keys.has('control');
        }

        // Movement with Speed Buff
        const currentMoveSpeed = player.speedTimer > 0 ? MOVE_SPEED * 1.5 : MOVE_SPEED;
        
        if (moveLeft) {
            player.vel.x -= currentMoveSpeed;
            player.facingRight = false;
        }
        if (moveRight) {
            player.vel.x += currentMoveSpeed;
            player.facingRight = true;
        }

        // Jump Logic (Basic Grounded Jump)
        if (jump) {
            if (player.isGrounded) {
                player.vel.y = JUMP_FORCE;
                player.isGrounded = false;
                player.jumpCount = 1;
                this.createParticles(player.pos.x + 15, player.pos.y + 30, 5, COLORS.ground);
            } 
            // Double Jump logic is handled in handleInput/attemptJump for "press" event
        }
        
        // Dash
        if (dash && player.canDash && player.charge >= DASH_COST && !player.isDashing) {
            player.isDashing = true;
            player.charge -= DASH_COST;
            player.canDash = false;
            this.events.onDashUsed();
            
            const dashVel = player.speedTimer > 0 ? DASH_SPEED * 1.3 : DASH_SPEED;
            player.vel.x = player.facingRight ? dashVel : -dashVel;
            player.vel.y = 0; 
        }

        if (!dash && !player.isDashing) {
            player.canDash = true;
        }

        // --- Physics ---
        // Gravity
        if (Math.abs(player.vel.x) > MAX_SPEED + 2 && player.isDashing) {
             player.vel.y = 0; // Float during dash
             this.createParticles(player.pos.x + 15, player.pos.y + 15, 1, player.dashColor);
        } else {
             player.isDashing = false;
             player.vel.y += GRAVITY;
        }

        // Friction
        player.vel.x *= FRICTION;

        // Max Speed Cap (non-dash)
        let currentMaxSpeed = player.speedTimer > 0 ? MAX_SPEED * 1.5 : MAX_SPEED;
        if (!player.isDashing) {
            if (Math.abs(player.vel.x) > currentMaxSpeed) {
                player.vel.x = Math.sign(player.vel.x) * currentMaxSpeed;
            }
        }

        // Regen
        if (player.charge < 100) {
            player.charge += CHARGE_REGEN;
            if (player.charge > 100) player.charge = 100;
        }

        // Invulnerability
        if (player.invulnerableTime > 0) player.invulnerableTime--;

        // Apply Velocity
        player.pos.x += player.vel.x;
        player.pos.y += player.vel.y;

        // --- Collisions ---
        
        // Platforms
        player.isGrounded = false;
        for (const plat of this.level.platforms) {
            if (rectIntersect(player, plat)) {
                if (plat.type === 'finish') {
                    this.status = GameStatus.LEVEL_COMPLETE;
                    this.events.onStatusChange(GameStatus.LEVEL_COMPLETE);
                    return;
                }

                const prevY = player.pos.y - player.vel.y;
                if (prevY + player.size.y <= plat.pos.y) {
                    player.pos.y = plat.pos.y - player.size.y;
                    player.vel.y = 0;
                    player.isGrounded = true;
                    player.jumpCount = 0; // Reset jumps
                    // Checkpoint Logic
                    if (plat.type === 'ground' || plat.id === 'boss_arena') {
                        player.lastSafePos = { x: player.pos.x, y: player.pos.y };
                    }
                } else if (prevY >= plat.pos.y + plat.size.y) {
                    player.pos.y = plat.pos.y + plat.size.y;
                    player.vel.y = 0;
                } else {
                    if (player.pos.x < plat.pos.x) {
                        player.pos.x = plat.pos.x - player.size.x;
                    } else {
                        player.pos.x = plat.pos.x + plat.size.x;
                    }
                    player.vel.x = 0;
                }
            }
        }

        // Coins (Magnet Logic)
        this.level.coins.forEach(coin => {
            if (coin.collected) return;
            
            // Magnet Pull
            if (player.magnetTimer > 0) {
                const dx = (player.pos.x + player.size.x/2) - (coin.pos.x + coin.size.x/2);
                const dy = (player.pos.y + player.size.y/2) - (coin.pos.y + coin.size.y/2);
                const dist = Math.sqrt(dx*dx + dy*dy);
                if (dist < 250) {
                    coin.pos.x += (dx / dist) * 10;
                    coin.pos.y += (dy / dist) * 10;
                }
            }

            if (rectIntersect(player, coin)) {
                coin.collected = true;
                this.events.onCoinCollected(coin.value);
                this.createParticles(coin.pos.x + 10, coin.pos.y + 10, 5, COLORS.coin);
            }
        });

        // ITEMS (Power-ups)
        this.level.items.forEach(item => {
            if (item.collected) return;
            if (rectIntersect(player, item)) {
                item.collected = true;
                this.applyItemEffect(player, item);
                this.createParticles(item.pos.x + 12, item.pos.y + 12, 10, item.color);
            }
        });

        // Death Pit
        if (player.pos.y > CANVAS_HEIGHT + 100) {
            this.handlePlayerDeath(player);
        }
    });
    
    // Update Previous Keys
    this.prevKeys = new Set(this.keys);

    // Check Game Over
    if (activePlayerCount === 0) {
        this.status = GameStatus.GAME_OVER;
        this.events.onStatusChange(GameStatus.GAME_OVER);
        return;
    }

    // Camera Logic
    if (activePlayerCount > 0) {
        cameraTargetX = cameraTargetX / activePlayerCount;
        
        let desiredCamX = cameraTargetX - CANVAS_WIDTH / 3;
        if (desiredCamX < 0) desiredCamX = 0;
        if (desiredCamX > this.level.width - CANVAS_WIDTH) desiredCamX = this.level.width - CANVAS_WIDTH;
        
        this.cameraX += (desiredCamX - this.cameraX) * 0.1;
    }

    // Track Distance
    const currentLeaderX = Math.max(...this.players.map(p => p.pos.x));
    const dist = Math.abs(currentLeaderX - this.lastX);
    if (dist > 0) {
        this.events.onDistanceTravelled(dist);
        this.lastX = currentLeaderX;
    }


    // --- TRAP UPDATES & COLLISION ---
    this.level.traps.forEach(trap => {
        // Optimize: skip far away traps
        if (Math.abs(trap.pos.x - this.cameraX) > CANVAS_WIDTH * 1.5 && trap.type !== 'swinging_mace') return;

        trap.timer++;

        // 1. Spikes
        if (trap.type === 'spike') {
             // Static collision
             this.players.forEach(player => {
                 if (player.health > 0 && rectIntersect(player, trap)) {
                     this.damagePlayer(player, 20);
                 }
             });
        }
        
        // 2. Lava Geyser
        else if (trap.type === 'lava_geyser') {
            // Cycle: 0-100 wait, 100-200 erupt
            const cycle = trap.timer % 200;
            if (cycle > 120 && cycle < 180) {
                trap.active = true;
                // Height animation
                trap.size.y = 150 * Math.sin(((cycle - 120) / 60) * Math.PI); 
                trap.pos.y = trap.pos.y - (trap.size.y > 0 ? 0 : 0); // Anchored bottom? Needs render adjustment
                
                // Collision
                // The trap pos y is the "base". We need to check the rect growing upwards.
                const hazardRect = {
                    pos: { x: trap.pos.x, y: trap.pos.y - trap.size.y },
                    size: { x: trap.size.x, y: trap.size.y }
                };
                
                this.players.forEach(player => {
                    if (player.health > 0 && rectIntersect(player, hazardRect)) {
                        this.damagePlayer(player, 30);
                        player.vel.y = -10; // Launch up
                        this.createParticles(player.pos.x, player.pos.y, 5, COLORS.lava);
                    }
                });

                // Particles
                if (Math.random() < 0.2) {
                     this.createParticles(trap.pos.x + Math.random() * trap.size.x, trap.pos.y - trap.size.y, 1, COLORS.lava);
                }

            } else {
                trap.active = false;
                trap.size.y = 0;
            }
        }

        // 3. Swinging Mace
        else if (trap.type === 'swinging_mace' && trap.pivot) {
             const period = 120;
             const amplitude = Math.PI / 3; // 60 degrees
             trap.angle = amplitude * Math.sin(trap.timer / 40);
             
             // Update Ball Position
             const len = trap.length || 150;
             trap.pos.x = trap.pivot.x + Math.sin(trap.angle) * len;
             trap.pos.y = trap.pivot.y + Math.cos(trap.angle) * len;
             
             // Collision (Circle vs Rect)
             this.players.forEach(player => {
                 if (player.health > 0) {
                     // Check collision with the ball
                     if (circleRectIntersect({pos: trap.pos, radius: trap.size.x/2}, player)) {
                         this.damagePlayer(player, 25);
                         // Knockback
                         player.vel.x = Math.sign(player.pos.x - trap.pos.x) * 15;
                         player.vel.y = -5;
                     }
                 }
             });
        }
    });

    // --- Global Entity Updates (Enemies/Projectiles) ---

    // Enemies
    this.level.enemies.forEach(enemy => {
      if (enemy.isDead) return;

      // Enemy Movement
      if (enemy.type === 'walker') {
        enemy.pos.x += enemy.vel.x;
        if (enemy.pos.x > enemy.patrolEnd || enemy.pos.x < enemy.patrolStart) enemy.vel.x *= -1;
      } else if (enemy.type === 'boss') {
         if (enemy.health && enemy.health > 0) {
             const targetPlayer = this.players.reduce((prev, curr) => 
                 (curr.health > 0 && Math.abs(curr.pos.x - enemy.pos.x) < Math.abs(prev.pos.x - enemy.pos.x)) ? curr : prev
             , this.players[0]);

             const dx = targetPlayer.pos.x - enemy.pos.x;
             enemy.vel.x = Math.sign(dx) * 2;
             enemy.pos.x += enemy.vel.x;
             
             if (enemy.pos.x < enemy.patrolStart) enemy.pos.x = enemy.patrolStart;
             if (enemy.pos.x > enemy.patrolEnd) enemy.pos.x = enemy.patrolEnd;

             if (enemy.attackCooldown && enemy.attackCooldown > 0) enemy.attackCooldown--;
             else {
                 enemy.attackCooldown = 120;
                 this.projectiles.push({
                     id: `proj_${Date.now()}`,
                     pos: { x: enemy.pos.x + BOSS_SIZE.x/2, y: enemy.pos.y + BOSS_SIZE.y/2 },
                     size: { x: 20, y: 20 },
                     color: COLORS.projectile,
                     vel: { x: (dx > 0 ? 10 : -10), y: 0 },
                     fromPlayer: false
                 });
             }
         }
      }

      // Interaction with Players
      this.players.forEach(player => {
          if (player.health <= 0) return;

          if (rectIntersect(player, enemy)) {
              // 1. Dash Attack (Invulnerable)
              if (player.isDashing) {
                  this.damageEnemy(enemy, 15, player);
              } 
              // 2. Stomp Attack
              else if (player.vel.y > 0 && player.pos.y + player.size.y < enemy.pos.y + enemy.size.y * 0.5) {
                  player.vel.y = -JUMP_FORCE * 0.8;
                  this.damageEnemy(enemy, 100, player); 
                  this.createParticles(enemy.pos.x, enemy.pos.y, 8, '#fff');
              }
              // 3. Take Damage
              else {
                  this.damagePlayer(player, 20);
                  player.vel.y = -8;
                  player.vel.x = (player.pos.x < enemy.pos.x) ? -10 : 10;
              }
          }
      });
    });

    // Projectiles
    this.projectiles.forEach((p, index) => {
      p.pos.x += p.vel.x;
      if (Math.abs(p.pos.x - this.cameraX) > CANVAS_WIDTH * 1.5) {
        this.projectiles.splice(index, 1);
        return;
      }
      
      this.players.forEach(player => {
          if (player.health <= 0) return;
          if (rectIntersect(player, p) && !p.fromPlayer) {
              if (player.isDashing) {
                  this.projectiles.splice(index, 1);
                  this.createParticles(p.pos.x, p.pos.y, 5, COLORS.projectile);
              } else {
                  this.damagePlayer(player, 10);
                  p.pos.y = -9999; 
              }
          }
      });
    });
    this.projectiles = this.projectiles.filter(p => p.pos.y > -5000);

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.pos.x += p.vel.x;
      p.pos.y += p.vel.y;
      p.life--;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  attemptJump(key: string) {
      // Find which player pressed it
      this.players.forEach((p, i) => {
          if (p.health <= 0) return;
          const isP1 = i === 0;
          const isJumpKey = isP1 ? (key === 'w' || key === ' ') : (key === 'arrowup');
          
          if (isJumpKey) {
              // Air Jump Check
              if (!p.isGrounded && p.hasDoubleJump && p.jumpCount < 2) {
                  p.vel.y = JUMP_FORCE * 0.9; // Slightly weaker second jump
                  p.jumpCount++;
                  this.createParticles(p.pos.x + 15, p.pos.y + 30, 5, COLORS.itemJump); // Green sparks
              }
          }
      });
  }

  applyItemEffect(player: Player, item: Item) {
      switch (item.type) {
          case 'shield':
              player.hasShield = true;
              break;
          case 'speed':
              player.speedTimer = 600; // 10 seconds (at 60fps)
              break;
          case 'double_jump':
              player.hasDoubleJump = true; // Lasts until level end or death
              break;
          case 'magnet':
              player.magnetTimer = 900; // 15 seconds
              break;
      }
  }

  damagePlayer(player: Player, amount: number) {
      if (player.invulnerableTime > 0) return;
      
      if (player.hasShield) {
          player.hasShield = false;
          player.invulnerableTime = 60;
          this.createParticles(player.pos.x, player.pos.y, 10, COLORS.itemShield); // Shield break effect
          return;
      }

      player.health -= amount;

      if (player.health <= 0) {
          this.handlePlayerDeath(player);
      } else {
          player.invulnerableTime = 60;
          this.hasTakenDamage = true;
          this.events.onDamageTaken(amount);
          this.createParticles(player.pos.x, player.pos.y, 5, '#f00');
      }
  }

  handlePlayerDeath(player: Player) {
      if (player.lives > 0) {
          player.lives--;
          player.health = 100;
          player.charge = 100;
          
          // Reset buffs on death
          player.hasShield = false;
          player.hasDoubleJump = false;
          player.speedTimer = 0;
          player.magnetTimer = 0;
          
          // Respawn logic
          player.pos = { ...player.lastSafePos };
          player.pos.y -= 50; // Drop from above to avoid getting stuck
          player.vel = { x: 0, y: 0 };
          player.invulnerableTime = 120; // 2 seconds of grace
          
          this.createParticles(player.pos.x, player.pos.y, 20, '#fff'); // Respawn flash
      } else {
          player.health = 0; // Confirm dead
          this.createParticles(player.pos.x, player.pos.y, 20, '#f00'); // Death explosion
      }
  }

  damageEnemy(enemy: Enemy, damage: number, attacker: Player) {
      if (enemy.type === 'boss') {
          enemy.health = (enemy.health || 100) - damage;
          this.createParticles(enemy.pos.x + 50, enemy.pos.y + 50, 10, COLORS.boss);
          // Bounce player
          attacker.vel.x = -attacker.vel.x;
          
          if (enemy.health <= 0) {
              enemy.isDead = true;
              this.status = GameStatus.VICTORY;
              this.events.onEnemyKilled(true);
              this.events.onStatusChange(GameStatus.VICTORY);
          }
      } else {
          enemy.isDead = true;
          this.createParticles(enemy.pos.x, enemy.pos.y, 10, COLORS.enemy);
          attacker.charge = Math.min(100, attacker.charge + 20);
          this.enemiesKilled++;
          this.events.onEnemyKilled(false);
      }
  }

  createParticles(x: number, y: number, count: number, color: string) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        id: `part_${Math.random()}`,
        pos: { x, y },
        size: { x: 4, y: 4 },
        color: color,
        vel: { x: (Math.random() - 0.5) * 10, y: (Math.random() - 0.5) * 10 },
        life: 20 + Math.random() * 20,
        maxLife: 40
      });
    }
  }
}