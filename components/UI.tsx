import React, { useState } from 'react';
import { Player, GameStatus, Achievement, PlayerStats } from '../types';
import { Heart, Zap, CircleDot, Trophy, Lock, CheckCircle, Users, User, Gamepad2, ArrowBigUp, ArrowBigRight, ArrowBigLeft, Keyboard } from 'lucide-react';
import { ACHIEVEMENTS_DATA, SKINS, TOTAL_LEVELS } from '../constants';

interface HUDProps {
  players: Player[];
  level: number;
  coins: number;
}

export const HUD: React.FC<HUDProps> = ({ players, level, coins }) => {
  return (
    <div className="absolute top-4 left-4 right-4 flex justify-between items-start pointer-events-none font-bold pixel-font text-white">
      <div className="flex flex-col gap-4">
        {players.map((player, idx) => (
             (player.lives > 0 || player.health > 0) && (
                <div key={player.id} className="flex flex-col gap-1">
                    <div className="text-[10px] text-white/80 flex justify-between items-center w-32">
                        <span>{idx === 0 ? "P1 (BLUE)" : "P2 (ORANGE)"}</span>
                        {/* Lives Counter */}
                        <div className="flex items-center gap-1 text-red-500">
                             <Heart size={10} fill="currentColor" />
                             <span className="text-white">x{player.lives}</span>
                        </div>
                    </div>
                    {/* Lives / Health */}
                    <div className="flex items-center gap-2">
                    <span className="text-yellow-400 text-shadow-md text-xs">HP</span>
                    <div className="w-32 h-4 bg-blue-900 border border-yellow-400 rounded skew-x-[-10deg]">
                        <div 
                        className="h-full bg-red-600 transition-all duration-200" 
                        style={{ width: `${Math.max(0, player.health)}%` }}
                        />
                    </div>
                    </div>

                    {/* Charge Meter */}
                    <div className="flex items-center gap-2">
                    <span className="text-yellow-400 text-shadow-md text-xs">PWR</span>
                    <div className="w-32 h-4 bg-blue-900 border border-yellow-400 rounded skew-x-[-10deg] relative">
                        <div 
                        className="h-full bg-yellow-400 transition-all duration-100" 
                        style={{ width: `${player.charge}%` }}
                        />
                         {/* Threshold Marker */}
                         <div className="absolute top-0 bottom-0 w-1 bg-blue-900 z-10" style={{ left: '30%' }}></div>
                    </div>
                    </div>
                </div>
             )
        ))}
      </div>

      <div className="flex flex-col items-end gap-1">
         <div className="text-yellow-400 text-shadow-black text-2xl tracking-widest">
            ZONE {level}
         </div>
         <div className="text-white text-shadow-black text-xl flex items-center gap-2">
            <CircleDot className="text-yellow-400 fill-yellow-400" size={20} />
            {coins}
         </div>
      </div>
    </div>
  );
};

interface MenuProps {
  title: string;
  subtitle?: string;
  buttonText?: string;
  onAction?: () => void;
  secondaryButtonText?: string;
  onSecondaryAction?: () => void;
  color?: string;
  children?: React.ReactNode;
}

export const MenuOverlay: React.FC<MenuProps> = ({ 
  title, subtitle, buttonText, onAction, secondaryButtonText, onSecondaryAction, color = 'text-yellow-400', children 
}) => (
  <div className="absolute inset-0 bg-blue-900/90 flex flex-col items-center justify-center text-center z-50 overflow-y-auto p-4">
    <div className="relative p-8 border-4 border-yellow-400 bg-blue-800 rounded-lg shadow-2xl max-w-2xl w-full">
        <h1 className={`text-4xl md:text-6xl mb-6 pixel-font ${color} drop-shadow-[4px_4px_0_#000]`}>{title}</h1>
        {subtitle && <p className="text-white mb-8 pixel-font leading-loose text-sm md:text-base whitespace-pre-wrap">{subtitle}</p>}
        
        {children}

        <div className="flex gap-4 mt-8 justify-center">
            {buttonText && onAction && (
            <button 
            onClick={onAction}
            className="px-8 py-4 bg-yellow-400 hover:bg-yellow-300 border-b-4 border-yellow-600 text-blue-900 font-bold rounded pixel-font transform hover:scale-105 transition-all"
            >
            {buttonText}
            </button>
            )}
            {secondaryButtonText && onSecondaryAction && (
            <button 
            onClick={onSecondaryAction}
            className="px-8 py-4 bg-orange-500 hover:bg-orange-400 border-b-4 border-orange-700 text-white font-bold rounded pixel-font transform hover:scale-105 transition-all"
            >
            {secondaryButtonText}
            </button>
            )}
        </div>
    </div>
  </div>
);

export const LevelSelectMenu: React.FC<{ stats: PlayerStats, onSelect: (level: number, players: number) => void, onClose: () => void }> = ({ stats, onSelect, onClose }) => {
    const [players, setPlayers] = useState(1);
    const levels = Array.from({ length: TOTAL_LEVELS }, (_, i) => i + 1);

    return (
        <MenuOverlay title="LEVEL SELECT" buttonText="BACK" onAction={onClose} color="text-yellow-400">
            <div className="flex justify-center gap-4 mb-6">
                 <button 
                    onClick={() => setPlayers(1)}
                    className={`px-4 py-2 border-2 rounded flex items-center gap-2 pixel-font text-xs ${players === 1 ? 'bg-yellow-400 text-blue-900 border-white' : 'bg-blue-900 text-gray-400 border-gray-600'}`}
                 >
                    <User size={14} /> 1 PLAYER
                 </button>
                 <button 
                    onClick={() => setPlayers(2)}
                    className={`px-4 py-2 border-2 rounded flex items-center gap-2 pixel-font text-xs ${players === 2 ? 'bg-orange-500 text-white border-white' : 'bg-blue-900 text-gray-400 border-gray-600'}`}
                 >
                    <Users size={14} /> 2 PLAYERS
                 </button>
            </div>

            <div className="grid grid-cols-5 md:grid-cols-6 gap-2 max-h-[50vh] overflow-y-auto custom-scrollbar p-1">
                {levels.map(lvl => {
                    const isLocked = lvl > stats.maxLevelReached;
                    const isBoss = lvl === TOTAL_LEVELS;
                    
                    return (
                        <button 
                            key={lvl}
                            disabled={isLocked}
                            onClick={() => onSelect(lvl, players)}
                            className={`
                                relative aspect-square border-2 rounded flex items-center justify-center pixel-font transition-all
                                ${isLocked 
                                    ? 'bg-gray-800 border-gray-600 text-gray-500 cursor-not-allowed' 
                                    : isBoss 
                                        ? 'bg-red-900 border-red-500 text-red-200 hover:scale-105 hover:bg-red-800 shadow-[0_0_10px_rgba(220,38,38,0.5)]' 
                                        : 'bg-blue-700 border-blue-400 text-white hover:scale-105 hover:bg-blue-600 shadow-sm'
                                }
                            `}
                        >
                            {isLocked ? <Lock size={16} /> : lvl}
                            {isBoss && !isLocked && <div className="absolute -top-1 -right-1 text-red-400">⚠️</div>}
                        </button>
                    )
                })}
            </div>
        </MenuOverlay>
    );
};

export const ControlsMenu: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    return (
        <MenuOverlay title="CONTROLS" buttonText="BACK" onAction={onClose} color="text-yellow-400">
            <div className="grid md:grid-cols-2 gap-8 w-full text-left p-4">
                {/* Player 1 */}
                <div className="bg-blue-900/50 p-6 rounded border-2 border-blue-400 flex flex-col gap-4">
                    <div className="flex items-center gap-2 text-blue-300 border-b border-blue-600 pb-2 mb-2">
                        <User size={24} />
                        <h3 className="pixel-font text-sm">PLAYER 1</h3>
                    </div>
                    
                    <div className="flex justify-between items-center text-white text-sm font-bold">
                        <span>MOVE</span>
                        <div className="flex gap-1">
                            <span className="w-8 h-8 border border-white rounded flex items-center justify-center bg-gray-800">A</span>
                            <span className="w-8 h-8 border border-white rounded flex items-center justify-center bg-gray-800">D</span>
                        </div>
                    </div>
                    
                    <div className="flex justify-between items-center text-white text-sm font-bold">
                        <span>JUMP</span>
                        <div className="flex gap-1">
                            <span className="w-16 h-8 border border-white rounded flex items-center justify-center bg-gray-800 text-xs">SPACE</span>
                            <span className="w-8 h-8 border border-white rounded flex items-center justify-center bg-gray-800">W</span>
                        </div>
                    </div>

                    <div className="flex justify-between items-center text-white text-sm font-bold">
                        <span>DASH</span>
                        <div className="flex gap-1">
                            <span className="w-16 h-8 border border-white rounded flex items-center justify-center bg-gray-800 text-xs">SHIFT</span>
                            <span className="w-8 h-8 border border-white rounded flex items-center justify-center bg-gray-800">F</span>
                        </div>
                    </div>
                </div>

                {/* Player 2 */}
                <div className="bg-orange-900/30 p-6 rounded border-2 border-orange-400 flex flex-col gap-4">
                    <div className="flex items-center gap-2 text-orange-300 border-b border-orange-600 pb-2 mb-2">
                        <Users size={24} />
                        <h3 className="pixel-font text-sm">PLAYER 2</h3>
                    </div>
                    
                    <div className="flex justify-between items-center text-white text-sm font-bold">
                        <span>MOVE</span>
                        <div className="flex gap-1">
                            <span className="w-8 h-8 border border-white rounded flex items-center justify-center bg-gray-800"><ArrowBigLeft size={16}/></span>
                            <span className="w-8 h-8 border border-white rounded flex items-center justify-center bg-gray-800"><ArrowBigRight size={16}/></span>
                        </div>
                    </div>
                    
                    <div className="flex justify-between items-center text-white text-sm font-bold">
                        <span>JUMP</span>
                         <span className="w-8 h-8 border border-white rounded flex items-center justify-center bg-gray-800"><ArrowBigUp size={16}/></span>
                    </div>

                    <div className="flex justify-between items-center text-white text-sm font-bold">
                        <span>DASH</span>
                        <div className="flex gap-1">
                             <span className="w-16 h-8 border border-white rounded flex items-center justify-center bg-gray-800 text-xs">ENTER</span>
                             <span className="w-12 h-8 border border-white rounded flex items-center justify-center bg-gray-800 text-xs">CTRL</span>
                        </div>
                    </div>
                </div>
            </div>
            <p className="text-gray-400 text-xs mt-4">
                * Jump while in mid-air to Double Jump (requires power-up) <br/>
                * Dash into enemies to destroy them safely
            </p>
        </MenuOverlay>
    );
};

export const AchievementPopup: React.FC<{ achievement: Achievement }> = ({ achievement }) => (
    <div className="absolute top-20 right-4 bg-blue-800 border-2 border-yellow-400 p-4 rounded shadow-xl flex items-center gap-4 animate-bounce z-50">
        <div className="bg-yellow-400 p-2 rounded-full border-2 border-white">
            <Trophy className="text-blue-900" />
        </div>
        <div>
            <div className="text-yellow-400 font-bold text-xs pixel-font tracking-widest">ACHIEVEMENT!</div>
            <div className="text-white font-bold pixel-font text-sm mt-1">{achievement.title}</div>
            <div className="text-gray-300 text-xs mt-1">{achievement.rewardType === 'COIN' ? `+${achievement.rewardValue} Rings` : `New Skin Available`}</div>
        </div>
    </div>
);

export const AchievementsMenu: React.FC<{ stats: PlayerStats, onClose: () => void }> = ({ stats, onClose }) => {
    return (
        <MenuOverlay title="RECORDS" buttonText="BACK" onAction={onClose} color="text-yellow-400">
            <div className="w-full grid gap-3 text-left max-h-[50vh] overflow-y-auto pr-2 custom-scrollbar">
                {ACHIEVEMENTS_DATA.map(ach => {
                    const unlocked = stats.unlockedAchievements.includes(ach.id);
                    return (
                        <div key={ach.id} className={`p-4 border-2 rounded flex justify-between items-center transition-all ${unlocked ? 'border-yellow-400 bg-blue-700' : 'border-blue-900 bg-blue-950 opacity-60'}`}>
                            <div>
                                <h3 className={`font-bold pixel-font text-sm mb-1 ${unlocked ? 'text-yellow-300' : 'text-gray-500'}`}>{ach.title}</h3>
                                <p className="text-xs text-white font-sans">{ach.description}</p>
                            </div>
                            <div className="text-right ml-4">
                                {unlocked ? <CheckCircle className="text-green-400 inline mb-1 w-5 h-5" /> : <Lock className="text-gray-500 inline mb-1 w-5 h-5" />}
                                <div className="text-[10px] text-yellow-500 font-bold pixel-font mt-1">
                                    {ach.rewardType === 'COIN' ? `${ach.rewardValue} RINGS` : 'SKIN'}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </MenuOverlay>
    );
}

export const SkinsMenu: React.FC<{ stats: PlayerStats, onEquip: (id: string) => void, onClose: () => void }> = ({ stats, onEquip, onClose }) => {
    return (
        <MenuOverlay title="CHARACTER" buttonText="BACK" onAction={onClose} color="text-yellow-400">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 w-full">
                {Object.values(SKINS).map(skin => {
                    const unlocked = stats.unlockedSkins.includes(skin.id);
                    const equipped = stats.currentSkin === skin.id;
                    
                    return (
                        <div 
                            key={skin.id} 
                            onClick={() => unlocked && onEquip(skin.id)}
                            className={`p-4 border-2 rounded flex flex-col items-center gap-3 cursor-pointer transition-all hover:scale-105 ${
                                equipped ? 'border-yellow-400 bg-blue-600 shadow-lg' : 
                                unlocked ? 'border-blue-500 hover:border-blue-300 bg-blue-800' : 
                                'border-gray-700 bg-gray-900 opacity-50 cursor-not-allowed grayscale'
                            }`}
                        >
                            <div className="w-12 h-12 rounded-full border-4 border-white shadow-md" style={{ backgroundColor: skin.color }}></div>
                            <div className="pixel-font text-[10px] text-center text-white">{skin.name}</div>
                            {equipped && <div className="text-[10px] text-yellow-300 font-bold tracking-widest">SELECTED</div>}
                            {!unlocked && <div className="text-[10px] text-red-400 font-bold"><Lock size={10} className="inline mr-1"/> LOCKED</div>}
                        </div>
                    )
                })}
            </div>
        </MenuOverlay>
    )
}