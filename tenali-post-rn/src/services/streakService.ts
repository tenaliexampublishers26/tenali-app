import AsyncStorage from '@react-native-async-storage/async-storage';

export interface UserStreakStats {
  loginCount: number;
  practiceCount: number;
  currentStreak: number;
  bestStreak: number;
  lastActiveDate: string | null;
  lastPracticeDate: string | null;
}

const DEFAULT_STATS: UserStreakStats = {
  loginCount: 0,
  practiceCount: 0,
  currentStreak: 0,
  bestStreak: 0,
  lastActiveDate: null,
  lastPracticeDate: null,
};

function storageKey(userId?: string | null): string {
  return `@tenali_streak_v1_${userId || 'guest'}`;
}

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getYesterdayKey(date = new Date()): string {
  const yesterday = new Date(date);
  yesterday.setDate(yesterday.getDate() - 1);
  return getLocalDateKey(yesterday);
}

function applyDailyStreak(stats: UserStreakStats, now = new Date()): UserStreakStats {
  const todayKey = getLocalDateKey(now);
  if (stats.lastActiveDate === todayKey) {
    const currentStreak = Math.max(1, stats.currentStreak);
    return {
      ...stats,
      currentStreak,
      bestStreak: Math.max(stats.bestStreak, currentStreak),
    };
  }

  const yesterdayKey = getYesterdayKey(now);
  const nextStreak =
    stats.lastActiveDate === yesterdayKey ? Math.max(1, stats.currentStreak) + 1 : 1;

  return {
    ...stats,
    currentStreak: nextStreak,
    bestStreak: Math.max(stats.bestStreak, nextStreak),
    lastActiveDate: todayKey,
  };
}

export const StreakService = {
  async getStats(userId?: string | null): Promise<UserStreakStats> {
    try {
      const raw = await AsyncStorage.getItem(storageKey(userId));
      if (!raw) return { ...DEFAULT_STATS };
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_STATS, ...parsed };
    } catch {
      return { ...DEFAULT_STATS };
    }
  },

  async saveStats(userId: string | null | undefined, stats: UserStreakStats): Promise<void> {
    try {
      await AsyncStorage.setItem(storageKey(userId), JSON.stringify(stats));
    } catch {
      // Ignore storage errors gracefully
    }
  },

  async recordLogin(userId?: string | null): Promise<UserStreakStats> {
    const current = await this.getStats(userId);
    const withStreak = applyDailyStreak(current);
    const updated: UserStreakStats = {
      ...withStreak,
      loginCount: current.loginCount + 1,
    };
    await this.saveStats(userId, updated);
    return updated;
  },

  async recordDailyVisit(userId?: string | null): Promise<UserStreakStats> {
    const current = await this.getStats(userId);
    const todayKey = getLocalDateKey();
    if (current.lastActiveDate === todayKey && current.loginCount > 0) {
      return current;
    }
    const withStreak = applyDailyStreak(current);
    const updated: UserStreakStats = {
      ...withStreak,
      loginCount: Math.max(1, current.loginCount),
    };
    await this.saveStats(userId, updated);
    return updated;
  },

  async recordPractice(userId?: string | null): Promise<UserStreakStats> {
    const current = await this.getStats(userId);
    const todayKey = getLocalDateKey();
    const withStreak = applyDailyStreak(current);
    const updated: UserStreakStats = {
      ...withStreak,
      practiceCount: current.practiceCount + 1,
      lastPracticeDate: todayKey,
    };
    await this.saveStats(userId, updated);
    return updated;
  },
};
