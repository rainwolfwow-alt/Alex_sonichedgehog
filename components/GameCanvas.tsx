import React, { useRef, useEffect } from 'react';
import { GameEngine } from '../services/GameEngine';
import { CANVAS_WIDTH, CANVAS_HEIGHT, COLORS, PIXEL_SCALE } from '../constants';

interface GameCanvasProps {
  engine: GameEngine;
}

const GameCanvas: React.FC<GameCanvasProps> = ({ engine }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    // Crisp pixels
    ctx.imageSmoothingEnabled = false;

    let animationFrameId: number;

    const render = () => {
      engine.update();

      // Clear
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.save();
      const scale = 1 / PIXEL_SCALE;
      ctx.scale(scale, scale);

      // --- Background: Cleaner, Less Noisy ---
      const bgX = (engine.cameraX * 0.1) % 120; // Slower parallax
      const bgY = (engine.cameraX * 0.05) % 120;
      
      ctx.fillStyle = COLORS.background;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Faint brick pattern (Reduced contrast for clarity)
      ctx.lineWidth = 1 * PIXEL_SCALE;
      ctx.strokeStyle = COLORS.brickLine; 
      const brickW = 120; // Larger bricks = less noise
      const brickH = 60;
      
      ctx.beginPath();
      for(let y = -brickH; y < CANVAS_HEIGHT + brickH; y += brickH) {
          const rowOffset = (Math.floor(y / brickH) % 2) * (brickW / 2);
          for(let x = -brickW; x < CANVAS_WIDTH + brickW; x += brickW) {
             ctx.rect(x - bgX + rowOffset, y - bgY, brickW, brickH);
          }
      }
      ctx.stroke();

      // --- Main Game Layer ---
      ctx.translate(-Math.floor(engine.cameraX), 0);

      // Background Pillars (Darker/Subtle)
      engine.level.platforms.forEach((plat, i) => {
          if (i % 3 === 0 && plat.type === 'ground') {
             ctx.fillStyle = '#1e1030'; // Darker than BG
             ctx.fillRect(plat.pos.x + 20, plat.pos.y + 20, plat.size.x - 40, 600);
          }
      });

      // Helper for clean outlines
      const drawOutline = (path: Path2D | Function) => {
          ctx.lineWidth = 2 * PIXEL_SCALE; // Thick outline
          ctx.strokeStyle = '#000000'; // Black outline for clarity
          ctx.lineJoin = 'round';
          if (typeof path === 'function') {
             ctx.beginPath();
             path();
             ctx.stroke();
          } else {
             ctx.stroke(path);
          }
      };

      // 4. Draw Platforms
      engine.level.platforms.forEach(plat => {
        if (plat.type === 'ground') {
            // Outline
            ctx.fillStyle = '#000';
            ctx.fillRect(plat.pos.x - PIXEL_SCALE, plat.pos.y - PIXEL_SCALE, plat.size.x + PIXEL_SCALE*2, plat.size.y + PIXEL_SCALE*2);

            // Fill
            ctx.fillStyle = COLORS.ground;
            ctx.fillRect(plat.pos.x, plat.pos.y, plat.size.x, plat.size.y);
            
            // Simple Shadow Block (No busy texture)
            ctx.fillStyle = COLORS.groundDark;
            ctx.fillRect(plat.pos.x + plat.size.x - 10, plat.pos.y, 10, plat.size.y);
            ctx.fillRect(plat.pos.x, plat.pos.y + plat.size.y - 10, plat.size.x, 10);

            // Green Grass Top
            ctx.fillStyle = COLORS.grass;
            ctx.fillRect(plat.pos.x, plat.pos.y, plat.size.x, 6 * PIXEL_SCALE);
            
            // Grass Highlight
            ctx.fillStyle = '#4caf50';
            ctx.fillRect(plat.pos.x, plat.pos.y, plat.size.x, 2 * PIXEL_SCALE);

        } else if (plat.type === 'finish') {
            ctx.fillStyle = '#666';
            ctx.fillRect(plat.pos.x + 20, plat.pos.y, 10, plat.size.y);
            // Outline pole
            ctx.strokeStyle = '#000'; ctx.lineWidth = PIXEL_SCALE;
            ctx.strokeRect(plat.pos.x + 20, plat.pos.y, 10, plat.size.y);

            // Sign
            ctx.fillStyle = COLORS.finish;
            ctx.beginPath();
            ctx.arc(plat.pos.x + 25, plat.pos.y + 50, 30, 0, Math.PI*2);
            ctx.fill();
            ctx.stroke();
            
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(plat.pos.x + 25, plat.pos.y + 50, 10, 0, Math.PI*2);
            ctx.fill();

        } else {
            // Wall
            ctx.fillStyle = '#000';
            ctx.fillRect(plat.pos.x - PIXEL_SCALE, plat.pos.y - PIXEL_SCALE, plat.size.x + PIXEL_SCALE*2, plat.size.y + PIXEL_SCALE*2);
            
            ctx.fillStyle = COLORS.groundDark; 
            ctx.fillRect(plat.pos.x, plat.pos.y, plat.size.x, plat.size.y);
            
            // Rivets
            ctx.fillStyle = '#888';
            ctx.beginPath();
            ctx.arc(plat.pos.x + 10, plat.pos.y + 10, 4, 0, Math.PI*2);
            ctx.fill();
        }
      });

      // --- TRAPS ---
      engine.level.traps.forEach(trap => {
          if (Math.abs(trap.pos.x - engine.cameraX) > CANVAS_WIDTH * 1.5 && trap.type !== 'swinging_mace') return;

          if (trap.type === 'spike') {
              const spikeWidth = 20;
              const count = trap.size.x / spikeWidth;
              
              ctx.fillStyle = '#ccc'; // Brighter for clarity
              ctx.strokeStyle = '#000';
              ctx.lineWidth = PIXEL_SCALE;

              ctx.beginPath();
              for(let i=0; i<count; i++) {
                  const sx = trap.pos.x + (i * spikeWidth);
                  const sy = trap.pos.y + 20; 
                  ctx.moveTo(sx, sy);
                  ctx.lineTo(sx + spikeWidth/2, sy - 20); 
                  ctx.lineTo(sx + spikeWidth, sy);
              }
              ctx.fill();
              ctx.stroke();

          } else if (trap.type === 'lava_geyser') {
              if (trap.active) {
                  const gH = trap.size.y;
                  
                  // Main Body
                  ctx.fillStyle = COLORS.lava;
                  ctx.fillRect(trap.pos.x, trap.pos.y - gH, trap.size.x, gH);
                  // Outline
                  ctx.strokeStyle = '#fff'; // White hot outline
                  ctx.lineWidth = PIXEL_SCALE;
                  ctx.strokeRect(trap.pos.x, trap.pos.y - gH, trap.size.x, gH);
                  
                  // Bubbles
                  ctx.fillStyle = '#ffaa00';
                  ctx.fillRect(trap.pos.x + 10, trap.pos.y - gH + 10, 10, 10);
                  ctx.fillRect(trap.pos.x + 20, trap.pos.y - gH + 40, 8, 8);
              } else {
                  ctx.fillStyle = '#601010';
                  ctx.fillRect(trap.pos.x, trap.pos.y - 5, trap.size.x, 5);
              }
          } else if (trap.type === 'swinging_mace' && trap.pivot) {
              // Chain
              ctx.strokeStyle = '#aaa';
              ctx.lineWidth = 2 * PIXEL_SCALE;
              ctx.beginPath();
              ctx.moveTo(trap.pivot.x, trap.pivot.y);
              ctx.lineTo(trap.pos.x, trap.pos.y);
              ctx.stroke();
              
              // Pivot
              ctx.fillStyle = '#444';
              ctx.beginPath(); ctx.arc(trap.pivot.x, trap.pivot.y, 8, 0, Math.PI*2); ctx.fill();
              ctx.strokeStyle = '#000'; ctx.lineWidth = PIXEL_SCALE; ctx.stroke();

              // Ball
              const r = trap.size.x / 2;
              ctx.fillStyle = '#222';
              ctx.beginPath(); ctx.arc(trap.pos.x, trap.pos.y, r, 0, Math.PI*2); ctx.fill();
              ctx.strokeStyle = '#000'; ctx.lineWidth = 2 * PIXEL_SCALE; ctx.stroke();
              
              // Spikes
              ctx.fillStyle = '#fff'; // High contrast spikes
              for(let a=0; a<Math.PI*2; a+=Math.PI/4) {
                  const sx = trap.pos.x + Math.cos(a) * r;
                  const sy = trap.pos.y + Math.sin(a) * r;
                  const ex = trap.pos.x + Math.cos(a) * (r+10);
                  const ey = trap.pos.y + Math.sin(a) * (r+10);
                  
                  ctx.beginPath();
                  ctx.moveTo(sx + Math.cos(a+1.5)*5, sy + Math.sin(a+1.5)*5);
                  ctx.lineTo(ex, ey);
                  ctx.lineTo(sx + Math.cos(a-1.5)*5, sy + Math.sin(a-1.5)*5);
                  ctx.fill();
                  ctx.stroke();
              }
              // Shine
              ctx.fillStyle = '#666';
              ctx.beginPath(); ctx.arc(trap.pos.x - 5, trap.pos.y - 5, 5, 0, Math.PI*2); ctx.fill();
          }
      });

      // --- ITEMS ---
      engine.level.items.forEach(item => {
          if (item.collected) return;
          if (Math.abs(item.pos.x - engine.cameraX) > CANVAS_WIDTH * 1.5) return;

          const bounce = Math.sin(Date.now() / 300 + item.floatOffset) * 5;
          const cx = item.pos.x + item.size.x/2;
          const cy = item.pos.y + item.size.y/2 + bounce;
          const r = item.size.x / 2;

          // Black outline for Item
          ctx.strokeStyle = '#000';
          ctx.lineWidth = 2 * PIXEL_SCALE;
          ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();

          // Solid Fill
          ctx.fillStyle = item.color; 
          ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
          
          // Inner Shine
          ctx.fillStyle = 'rgba(255,255,255,0.4)';
          ctx.beginPath(); ctx.arc(cx - r*0.3, cy - r*0.3, r*0.3, 0, Math.PI * 2); ctx.fill();

          ctx.save();
          ctx.translate(cx, cy);
          
          // Iconic Symbols (White with Black Outline for readability)
          ctx.strokeStyle = '#000';
          ctx.lineWidth = 2 * PIXEL_SCALE;
          ctx.fillStyle = '#fff';
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';

          if (item.type === 'shield') {
              ctx.beginPath(); ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2); 
              ctx.stroke(); 
              // Inner clear stroke
              ctx.strokeStyle = '#fff'; ctx.lineWidth = PIXEL_SCALE; ctx.stroke();
          } else if (item.type === 'speed') {
              ctx.beginPath();
              ctx.moveTo(0, -10); ctx.lineTo(-8, 0); ctx.lineTo(0, 0);
              ctx.lineTo(-4, 10); ctx.lineTo(8, 0); ctx.lineTo(0, 0); 
              ctx.stroke(); ctx.fill();
          } else if (item.type === 'double_jump') {
              ctx.beginPath(); ctx.moveTo(-10, 0); ctx.quadraticCurveTo(0, -15, 10, -5); ctx.lineTo(0, 5); 
              ctx.stroke(); ctx.fill();
          } else if (item.type === 'magnet') {
              ctx.beginPath(); ctx.arc(0, 0, 6, Math.PI, 0); ctx.lineTo(6, 6); ctx.lineTo(3, 6); ctx.lineTo(3, 0); ctx.arc(0, 0, 3, 0, Math.PI, true); ctx.lineTo(-3, 6); ctx.lineTo(-6, 6); ctx.closePath();
              ctx.stroke(); ctx.fill();
          }
          
          ctx.restore();
      });

      // Draw Rings
      engine.level.coins.forEach(coin => {
          if (coin.collected) return;
          const cx = coin.pos.x + coin.size.x/2;
          const cy = coin.pos.y + coin.size.y/2;
          const radius = coin.size.x / 2;

          ctx.save();
          ctx.translate(cx, cy);
          
          // Black Outline
          ctx.strokeStyle = '#000';
          ctx.lineWidth = 2 * PIXEL_SCALE;
          ctx.beginPath(); ctx.arc(0, 0, radius - 2, 0, Math.PI * 2); ctx.stroke();

          // Gold Fill
          ctx.strokeStyle = COLORS.coin;
          ctx.lineWidth = 2 * PIXEL_SCALE;
          ctx.beginPath(); ctx.arc(0, 0, radius - 2, 0, Math.PI * 2); ctx.stroke();
          
          ctx.restore();
      });

      // 5. Draw Enemies (Clear Sprites with Outlines)
      engine.level.enemies.forEach(enemy => {
        if (enemy.isDead) return;
        const cx = enemy.pos.x + enemy.size.x/2;
        const cy = enemy.pos.y + enemy.size.y/2;
        
        if (enemy.type === 'boss') {
            const hpPct = (enemy.health || 0) / (enemy.maxHealth || 100);
            ctx.fillStyle = '#000'; ctx.fillRect(enemy.pos.x, enemy.pos.y - 30, enemy.size.x, 8);
            ctx.fillStyle = hpPct < 0.3 ? '#f00' : '#0f0';
            ctx.fillRect(enemy.pos.x, enemy.pos.y - 30, enemy.size.x * hpPct, 8);
            
            // Body Outline
            ctx.fillStyle = '#444';
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 2 * PIXEL_SCALE;
            
            ctx.beginPath(); ctx.arc(cx, cy + 10, 40, 0, Math.PI, false); 
            ctx.fill(); ctx.stroke();

            // Platform
            ctx.fillStyle = '#222';
            ctx.strokeRect(enemy.pos.x + 10, enemy.pos.y, enemy.size.x - 20, 50);
            ctx.fillRect(enemy.pos.x + 10, enemy.pos.y, enemy.size.x - 20, 50);
            
            // Glass Dome
            ctx.fillStyle = '#88ccff';
            ctx.beginPath(); ctx.arc(cx, cy - 10, 30, Math.PI, 0, false); 
            ctx.fill(); ctx.stroke();
            
            // Highlight
            ctx.fillStyle = '#fff';
            ctx.beginPath(); ctx.arc(cx - 15, cy - 20, 8, 0, Math.PI*2); ctx.fill();

            // Pilot
            ctx.fillStyle = '#000';
            ctx.beginPath(); ctx.arc(cx, cy - 15, 10, 0, Math.PI*2); ctx.fill();
            return;
        }

        const bounce = Math.sin(Date.now() / 200) * 3;
        ctx.save();
        ctx.translate(cx, cy + bounce);
        if (enemy.vel.x < 0) ctx.scale(-1, 1);

        // General Enemy Outline Style
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2 * PIXEL_SCALE;
        ctx.lineJoin = 'round';

        if (enemy.variant === 'caterkiller') {
             ctx.fillStyle = '#993399';
             // Draw segments
             ctx.beginPath();
             for(let i=0; i<3; i++) {
                 ctx.arc(-15 + (i*15), 0, 10, 0, Math.PI*2);
                 ctx.moveTo(-15 + ((i+1)*15) + 10, 0); // Move to next to avoid connecting lines nicely
             }
             ctx.stroke(); // Outline all
             ctx.fill();   // Fill all
             
             // Head
             ctx.fillStyle = '#d946ef';
             ctx.beginPath(); ctx.arc(20, -5, 12, 0, Math.PI*2); 
             ctx.stroke(); ctx.fill();

        } else if (enemy.variant === 'crab') {
             // Legs
             ctx.beginPath(); ctx.moveTo(-10, 10); ctx.lineTo(-18, 22); ctx.stroke();
             ctx.beginPath(); ctx.moveTo(10, 10); ctx.lineTo(18, 22); ctx.stroke();
             
             // Body
             ctx.fillStyle = '#ef4444';
             ctx.beginPath(); ctx.arc(0, 5, 15, Math.PI, 0, false); ctx.lineTo(0, 15); ctx.closePath();
             ctx.stroke(); ctx.fill();
             
             // Eyes
             ctx.fillStyle = '#fff';
             ctx.beginPath(); ctx.arc(-10, -15, 5, 0, Math.PI*2); ctx.stroke(); ctx.fill();
             ctx.beginPath(); ctx.arc(10, -15, 5, 0, Math.PI*2); ctx.stroke(); ctx.fill();

        } else {
             // Basic Sphere Enemy
             ctx.fillStyle = COLORS.enemy;
             ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI*2); 
             ctx.stroke(); ctx.fill();
             
             // Shine
             ctx.fillStyle = '#fff';
             ctx.beginPath(); ctx.arc(-5, -5, 4, 0, Math.PI*2); ctx.fill();
        }
        ctx.restore();
      });

      // 6. Draw Projectiles
      engine.projectiles.forEach(p => {
          ctx.fillStyle = COLORS.projectile; 
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = PIXEL_SCALE;
          ctx.beginPath(); ctx.arc(p.pos.x, p.pos.y, p.size.x/2, 0, Math.PI * 2); 
          ctx.fill(); ctx.stroke();
      });

      // 7. Draw Players (High Contrast + Outlines)
      engine.players.forEach((player, index) => {
          if (player.health <= 0) return;

          const px = player.pos.x;
          const py = player.pos.y;
          const pw = player.size.x;
          const ph = player.size.y;
          const facingRight = player.facingRight;
          
          if (player.invulnerableTime > 0 && Math.floor(Date.now() / 50) % 2 === 0) {
              ctx.globalAlpha = 0.5;
          }

          if (player.hasShield) {
              ctx.strokeStyle = '#60a5fa';
              ctx.lineWidth = 2 * PIXEL_SCALE;
              ctx.beginPath(); ctx.arc(px + pw/2, py + ph/2, pw, 0, Math.PI*2); ctx.stroke();
          }

          if (player.isDashing) {
              // Spin Ball
              ctx.fillStyle = player.dashColor;
              ctx.strokeStyle = '#000';
              ctx.lineWidth = 2 * PIXEL_SCALE;
              ctx.beginPath(); ctx.arc(px + pw/2, py + ph/2, pw/2, 0, Math.PI*2); 
              ctx.fill(); ctx.stroke();
              
              // Motion Streak
              ctx.fillStyle = '#fff';
              ctx.fillRect(px + pw/2 - 10, py + ph/2 - 2, 20, 4);
          } else {
              ctx.save();
              ctx.translate(px + pw/2, py + ph/2);
              if (!facingRight) ctx.scale(-1, 1);

              // Setup Outline
              ctx.strokeStyle = '#000';
              ctx.lineWidth = 2 * PIXEL_SCALE;
              ctx.lineJoin = 'round';
              ctx.lineCap = 'round';

              // Draw Body Parts (Head Spikes)
              ctx.fillStyle = player.color;
              
              // Back Spike
              ctx.beginPath(); ctx.moveTo(-5, -5); ctx.lineTo(-22, 5); ctx.lineTo(-5, 5); ctx.stroke(); ctx.fill();
              // Mid Spike
              ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(-18, 12); ctx.lineTo(-2, 8); ctx.stroke(); ctx.fill();
              
              // Head Circle
              ctx.beginPath(); ctx.arc(0, -6, 14, 0, Math.PI*2); ctx.stroke(); ctx.fill();

              // Face Mask
              ctx.fillStyle = COLORS.playerSkin;
              ctx.beginPath(); ctx.ellipse(4, -6, 8, 7, 0, 0, Math.PI*2); ctx.fill();

              // Eye
              ctx.fillStyle = '#fff';
              ctx.beginPath();
              ctx.ellipse(3, -9, 4, 6, -0.2, 0, Math.PI*2);
              ctx.fill();
              ctx.fillStyle = '#000';
              ctx.beginPath(); ctx.arc(5, -9, 1.5, 0, Math.PI*2); ctx.fill();

              // Body Circle
              ctx.fillStyle = player.color;
              ctx.beginPath(); ctx.arc(-2, 9, 8, 0, Math.PI*2); ctx.stroke(); ctx.fill();
              // Belly
              ctx.fillStyle = COLORS.playerSkin;
              ctx.beginPath(); ctx.arc(-2, 9, 4, 0, Math.PI*2); ctx.fill();

              // Legs (Stick figures with outline)
              ctx.strokeStyle = player.color;
              ctx.lineWidth = 3 * PIXEL_SCALE; // Thick legs
              
              const legOffset = (Math.abs(player.vel.x) > 0.1) ? Math.sin(Date.now() / 50) * 8 : 0;
              
              ctx.beginPath(); ctx.moveTo(0, 15); ctx.lineTo(4 + legOffset, 24); ctx.stroke();
              ctx.beginPath(); ctx.moveTo(-4, 15); ctx.lineTo(-4 - legOffset, 24); ctx.stroke();
              
              // Shoes (Red with white stripe)
              ctx.fillStyle = COLORS.playerShoes;
              ctx.strokeStyle = '#000';
              ctx.lineWidth = 1 * PIXEL_SCALE;
              
              // Back Shoe
              ctx.fillRect(-8 - legOffset, 22, 10, 6);
              ctx.strokeRect(-8 - legOffset, 22, 10, 6);
              // Front Shoe
              ctx.fillRect(2 + legOffset, 22, 10, 6);
              ctx.strokeRect(2 + legOffset, 22, 10, 6);

              ctx.restore();
          }

          ctx.globalAlpha = 1.0;
          
          if (index === 1) {
              ctx.fillStyle = '#ea580c';
              ctx.strokeStyle = '#fff';
              ctx.lineWidth = PIXEL_SCALE;
              ctx.beginPath();
              ctx.moveTo(px + pw/2, py - 20);
              ctx.lineTo(px + pw/2 - 6, py - 32);
              ctx.lineTo(px + pw/2 + 6, py - 32);
              ctx.fill(); ctx.stroke();
          }
      });

      // 8. Draw Particles (High Contrast Squares)
      engine.particles.forEach(p => {
        ctx.fillStyle = p.color;
        const s = Math.max(p.size.x, PIXEL_SCALE * 2);
        ctx.fillRect(p.pos.x, p.pos.y, s, s);
      });

      ctx.restore();
      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [engine]);

  return (
    <canvas
      ref={canvasRef}
      // Internal Resolution adjusted by Scale
      width={CANVAS_WIDTH / PIXEL_SCALE}
      height={CANVAS_HEIGHT / PIXEL_SCALE}
      className="border-4 border-yellow-500 rounded-lg shadow-2xl bg-[#231238] mx-auto pixel-art-canvas"
      style={{ 
        width: '100%', 
        maxWidth: '800px', 
        aspectRatio: '4/3', 
        imageRendering: 'pixelated' 
      }}
    />
  );
};

export default GameCanvas;