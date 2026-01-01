import { PlayerStats, Achievement, AchievementType } from '../types';
import { ACHIEVEMENTS_DATA, SKINS } from '../constants';

const STATS_KEY = 'hyper_rush_stats';

const DEFAULT_STATS: PlayerStats = {
  totalDistance: 0,
  totalKills: 0,
  totalDashes: 0,
  totalCoins: 0,
  maxLevelReached: 1,
  unlockedSkins: ['default'],
  currentSkin: 'default',
  coinsBalance: 0,
  unlockedAchievements: []
};

export class AchievementSystem {
  stats: PlayerStats;
  listeners: ((achievement: Achievement) => void)[] = [];

  constructor() {
    this.stats = this.loadStats();
  }

  private loadStats(): PlayerStats {
    const saved = localStorage.getItem(STATS_KEY);
    if (saved) {
      return { ...DEFAULT_STATS, ...JSON.parse(saved) };
    }
    return { ...DEFAULT_STATS };
  }

  saveStats() {
    localStorage.setItem(STATS_KEY, JSON.stringify(this.stats));
  }

  resetStats() {
    this.stats = { ...DEFAULT_STATS };
    this.saveStats();
  }

  getAchievement(id: string): Achievement | undefined {
    return ACHIEVEMENTS_DATA.find(a => a.id === id);
  }

  checkAchievements(type: AchievementType, currentValue?: number) {
    ACHIEVEMENTS_DATA.forEach(ach => {
      if (this.stats.unlockedAchievements.includes(ach.id)) return;
      if (ach.type !== type) return;

      let achieved = false;
      
      // For cumulative stats, we check the global state
      if (type === 'ENEMIES_KILLED_TOTAL') achieved = this.stats.totalKills >= ach.target;
      if (type === 'DASHES_TOTAL') achieved = this.stats.totalDashes >= ach.target;
      if (type === 'COINS_TOTAL') achieved = this.stats.totalCoins >= ach.target;
      if (type === 'DISTANCE_TOTAL') achieved = this.stats.totalDistance >= ach.target;
      if (type === 'LEVEL_REACHED') achieved = this.stats.maxLevelReached >= ach.target;

      // For single-event checks (passed via currentValue)
      if (type === 'NO_DAMAGE_CLEAR' && currentValue === 1) achieved = true; // 1 means success
      if (type === 'PACIFIST_CLEAR' && currentValue === 1) achieved = true;
      if (type === 'BOSS_KILLED' && currentValue === 1) achieved = true;

      if (achieved) {
        this.unlock(ach);
      }
    });
  }

  unlock(ach: Achievement) {
    this.stats.unlockedAchievements.push(ach.id);
    
    // Give Rewards
    if (ach.rewardType === 'COIN') {
      this.stats.coinsBalance += (ach.rewardValue as number);
    } else if (ach.rewardType === 'SKIN') {
      const skinId = ach.rewardValue as string;
      if (!this.stats.unlockedSkins.includes(skinId)) {
        this.stats.unlockedSkins.push(skinId);
      }
    }

    this.saveStats();
    this.notify(ach);
  }

  notify(ach: Achievement) {
    this.listeners.forEach(cb => cb(ach));
  }

  subscribe(cb: (ach: Achievement) => void) {
    this.listeners.push(cb);
    return () => {
      this.listeners = this.listeners.filter(l => l !== cb);
    };
  }

  // Event Hooks from Game Engine
  onCoinCollected(amount: number) {
    this.stats.totalCoins += amount;
    this.stats.coinsBalance += amount;
    this.saveStats();
    this.checkAchievements('COINS_TOTAL');
  }

  onEnemyKilled(isBoss: boolean) {
    this.stats.totalKills++;
    this.saveStats();
    this.checkAchievements('ENEMIES_KILLED_TOTAL');
    if (isBoss) {
      this.checkAchievements('BOSS_KILLED', 1);
    }
  }

  onDashUsed() {
    this.stats.totalDashes++;
    this.saveStats();
    this.checkAchievements('DASHES_TOTAL');
  }

  onDistanceTravelled(dist: number) {
    this.stats.totalDistance += dist;
    // Don't save every frame, but check achievement. 
    // Optimization: Check only every 1000 units or save periodically.
    // For simplicity, we check but rely on periodic saves or specific events to flush to disk?
    // Actually JS is single threaded, memory update is fast. 
    this.checkAchievements('DISTANCE_TOTAL');
  }

  onLevelComplete(levelIndex: number, hasTakenDamage: boolean, enemiesKilledInLevel: number) {
    if (levelIndex > this.stats.maxLevelReached) {
      this.stats.maxLevelReached = levelIndex;
    }
    
    this.saveStats();
    this.checkAchievements('LEVEL_REACHED');

    if (!hasTakenDamage) {
      this.checkAchievements('NO_DAMAGE_CLEAR', 1);
    }

    if (enemiesKilledInLevel === 0 && levelIndex > 1) {
      this.checkAchievements('PACIFIST_CLEAR', 1);
    }
  }

  equipSkin(skinId: string) {
    if (this.stats.unlockedSkins.includes(skinId)) {
      this.stats.currentSkin = skinId;
      this.saveStats();
    }
  }

  getSkin() {
    return SKINS[this.stats.currentSkin] || SKINS.default;
  }
}