import React, { useState, useEffect, useCallback, useRef } from 'react';
import GameCanvas from './components/GameCanvas';
import { HUD, MenuOverlay, AchievementPopup, AchievementsMenu, SkinsMenu, LevelSelectMenu, ControlsMenu } from './components/UI';
import { GameEngine, GameEvents } from './services/GameEngine';
import { generateLevel } from './services/LevelGenerator';
import { AchievementSystem } from './services/AchievementSystem';
import { GameStatus, Achievement } from './types';
import { TOTAL_LEVELS } from './constants';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameStatus>(GameStatus.MENU);
  const [currentLevelIndex, setCurrentLevelIndex] = useState(1);
  const [playerCount, setPlayerCount] = useState(1);
  const [renderTrigger, setRenderTrigger] = useState(0); 
  const [lastAchievement, setLastAchievement] = useState<Achievement | null>(null);
  
  // Persistent Systems
  const achievementSystemRef = useRef<AchievementSystem>(new AchievementSystem());
  const engineRef = useRef<GameEngine | null>(null);

  // Sync stats for UI
  const [stats, setStats] = useState(achievementSystemRef.current.stats);

  useEffect(() => {
    // Subscribe to achievements
    const unsubscribe = achievementSystemRef.current.subscribe((ach) => {
        setLastAchievement(ach);
        setTimeout(() => setLastAchievement(null), 4000);
        setStats({ ...achievementSystemRef.current.stats });
    });
    return unsubscribe;
  }, []);

  // Initialize engine for a specific level
  const initLevel = useCallback((levelIndex: number, pCount: number) => {
    const levelData = generateLevel(levelIndex);
    const skin = achievementSystemRef.current.getSkin();
    
    const events: GameEvents = {
        onStatusChange: (status) => {
            if (status === GameStatus.LEVEL_COMPLETE) {
                // Pass stats to system before changing state
                if (engineRef.current) {
                    achievementSystemRef.current.onLevelComplete(
                        levelIndex, 
                        engineRef.current.hasTakenDamage,
                        engineRef.current.enemiesKilled
                    );
                }
            }
            setGameState(status);
            setStats({ ...achievementSystemRef.current.stats });
        },
        onCoinCollected: (amount) => {
            achievementSystemRef.current.onCoinCollected(amount);
            setStats({ ...achievementSystemRef.current.stats });
        },
        onEnemyKilled: (isBoss) => {
            achievementSystemRef.current.onEnemyKilled(isBoss);
        },
        onDamageTaken: () => {
             // Handled internally by engine for level logic
        },
        onDashUsed: () => {
            achievementSystemRef.current.onDashUsed();
        },
        onDistanceTravelled: (dist) => {
            achievementSystemRef.current.onDistanceTravelled(dist);
        }
    };

    const newEngine = new GameEngine(levelData, skin, events, pCount);
    engineRef.current = newEngine;
    setGameState(GameStatus.PLAYING);
  }, []);

  const startAtLevel = (level: number, count: number) => {
    setPlayerCount(count);
    setCurrentLevelIndex(level);
    initLevel(level, count);
  };

  const nextLevel = () => {
    if (currentLevelIndex < TOTAL_LEVELS) {
      const next = currentLevelIndex + 1;
      setCurrentLevelIndex(next);
      initLevel(next, playerCount);
    } else {
      setGameState(GameStatus.VICTORY);
    }
  };

  const retryLevel = () => {
    initLevel(currentLevelIndex, playerCount);
  };

  const equipSkin = (skinId: string) => {
      achievementSystemRef.current.equipSkin(skinId);
      setStats({ ...achievementSystemRef.current.stats });
  };

  // Input Handling
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (engineRef.current && gameState === GameStatus.PLAYING) engineRef.current.handleInput(e.key, true);
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (engineRef.current && gameState === GameStatus.PLAYING) engineRef.current.handleInput(e.key, false);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [gameState]);

  // UI Sync Loop
  useEffect(() => {
    const interval = setInterval(() => {
      if (gameState === GameStatus.PLAYING) {
        setRenderTrigger(prev => prev + 1);
      }
    }, 100); 
    return () => clearInterval(interval);
  }, [gameState]);

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center p-4">
      <div className="relative w-full max-w-[800px] aspect-[4/3] rounded-xl overflow-hidden shadow-2xl ring-4 ring-gray-800">
        
        {/* Game Layer */}
        {engineRef.current && (
          <GameCanvas engine={engineRef.current} />
        )}

        {/* HUD Layer */}
        {gameState === GameStatus.PLAYING && engineRef.current && (
          <HUD 
            players={engineRef.current.players} 
            level={currentLevelIndex} 
            coins={stats.coinsBalance}
          />
        )}

        {/* Notifications */}
        {lastAchievement && <AchievementPopup achievement={lastAchievement} />}

        {/* Menu Layers */}
        {gameState === GameStatus.MENU && (
          <MenuOverlay 
            title="HYPER RUSH"
            subtitle={`Navigate high-speed zones, battle enemies, and defeat the Boss!\n\nCollect Power-ups to gain new abilities.`}
            buttonText="1 PLAYER"
            onAction={() => startAtLevel(1, 1)}
            secondaryButtonText="2 PLAYER CO-OP"
            onSecondaryAction={() => startAtLevel(1, 2)}
            color="text-blue-400"
          >
              <div className="flex flex-col gap-3 mt-4 w-full max-w-xs mx-auto">
                 <button 
                    onClick={() => setGameState(GameStatus.LEVEL_SELECT)}
                    className="w-full py-2 bg-blue-700 hover:bg-blue-600 border-b-4 border-blue-900 text-white font-bold rounded pixel-font text-xs"
                 >
                    LEVEL SELECT
                 </button>
                 <button 
                    onClick={() => setGameState(GameStatus.CONTROLS)}
                    className="w-full py-2 bg-gray-700 hover:bg-gray-600 border-b-4 border-gray-900 text-white font-bold rounded pixel-font text-xs"
                 >
                    CONTROLS GUIDE
                 </button>
                 <div className="flex gap-2 w-full">
                    <button 
                        onClick={() => setGameState(GameStatus.ACHIEVEMENTS)} 
                        className="flex-1 py-2 bg-blue-900/50 hover:bg-blue-800 border-2 border-yellow-400 text-yellow-400 font-bold rounded pixel-font text-[10px]"
                    >
                        ACHIEVEMENTS
                    </button>
                    <button 
                        onClick={() => setGameState(GameStatus.SKINS)} 
                        className="flex-1 py-2 bg-blue-900/50 hover:bg-blue-800 border-2 border-purple-400 text-purple-400 font-bold rounded pixel-font text-[10px]"
                    >
                        SKINS
                    </button>
                 </div>
              </div>
          </MenuOverlay>
        )}

        {gameState === GameStatus.LEVEL_SELECT && (
            <LevelSelectMenu 
                stats={stats} 
                onSelect={startAtLevel} 
                onClose={() => setGameState(GameStatus.MENU)} 
            />
        )}

        {gameState === GameStatus.CONTROLS && (
            <ControlsMenu onClose={() => setGameState(GameStatus.MENU)} />
        )}

        {gameState === GameStatus.ACHIEVEMENTS && (
            <AchievementsMenu stats={stats} onClose={() => setGameState(GameStatus.MENU)} />
        )}

        {gameState === GameStatus.SKINS && (
            <SkinsMenu stats={stats} onEquip={equipSkin} onClose={() => setGameState(GameStatus.MENU)} />
        )}

        {gameState === GameStatus.LEVEL_COMPLETE && (
           <MenuOverlay 
             title="LEVEL CLEAR"
             buttonText={currentLevelIndex === TOTAL_LEVELS ? "YOU WIN" : "NEXT LEVEL"}
             onAction={currentLevelIndex === TOTAL_LEVELS ? () => setGameState(GameStatus.VICTORY) : nextLevel}
             color="text-green-400"
           />
        )}

        {gameState === GameStatus.GAME_OVER && (
           <MenuOverlay 
             title="GAME OVER"
             subtitle={`You died on Level ${currentLevelIndex}.`}
             buttonText="RETRY"
             onAction={retryLevel}
             secondaryButtonText="MENU"
             onSecondaryAction={() => setGameState(GameStatus.MENU)}
             color="text-red-500"
           />
        )}

        {gameState === GameStatus.VICTORY && (
           <MenuOverlay 
             title="VICTORY!"
             subtitle="You defeated the Boss and conquered the 30th Floor!"
             buttonText="PLAY AGAIN"
             onAction={() => startAtLevel(1, 1)}
             color="text-yellow-400"
           />
        )}
      </div>
      
      <div className="mt-4 text-gray-500 text-sm font-mono text-center">
        Created for React • Web Audio & Canvas API
      </div>
    </div>
  );
};

export default App;