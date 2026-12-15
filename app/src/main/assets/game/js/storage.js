/* Chirpy Dash — Persistence Layer (localStorage + Android SharedPreferences mirror) */
(() => {
  const CG = (window.ChirpyGame = window.ChirpyGame || {});
  const SAVE_KEY = 'chirpy_dash_save_v1';

  const defaultData = () => ({
    unlockedLevel: 1,
    highScore: 0,
    muted: false,
    levels: {} // { [levelNum]: { stars: 0..3, bestScore: number, bestTime: number } }
  });

  function readRaw() {
    try {
      const fromLocal = window.localStorage.getItem(SAVE_KEY);
      if (fromLocal) return fromLocal;
    } catch (_) {
      // Ignore storage errors in restricted environments
    }
    try {
      if (window.AndroidStorage && typeof window.AndroidStorage.load === 'function') {
        const fromAndroid = window.AndroidStorage.load(SAVE_KEY);
        if (fromAndroid) {
          try {
            window.localStorage.setItem(SAVE_KEY, fromAndroid);
          } catch (_) {
            // Ignore mirror failure
          }
          return fromAndroid;
        }
      }
    } catch (_) {
      // Ignore bridge error
    }
    return null;
  }

  function writeRaw(json) {
    try {
      window.localStorage.setItem(SAVE_KEY, json);
    } catch (_) {
      // Ignore localStorage quota/restriction errors
    }
    try {
      if (window.AndroidStorage && typeof window.AndroidStorage.save === 'function') {
        window.AndroidStorage.save(SAVE_KEY, json);
      }
    } catch (_) {
      // Ignore bridge error
    }
  }

  class StorageManager {
    constructor() {
      this.data = this.load();
    }

    load() {
      const raw = readRaw();
      if (!raw) return defaultData();
      try {
        const parsed = JSON.parse(raw);
        return {
          unlockedLevel: Math.max(1, Math.min(100, Number(parsed.unlockedLevel) || 1)),
          highScore: Math.max(0, Number(parsed.highScore) || 0),
          muted: Boolean(parsed.muted),
          levels: parsed.levels && typeof parsed.levels === 'object' ? parsed.levels : {}
        };
      } catch (_) {
        return defaultData();
      }
    }

    save() {
      writeRaw(JSON.stringify(this.data));
    }

    getUnlockedLevel() {
      return this.data.unlockedLevel;
    }

    getHighScore() {
      return this.data.highScore;
    }

    isMuted() {
      return this.data.muted;
    }

    setMuted(muted) {
      this.data.muted = Boolean(muted);
      this.save();
    }

    getLevelRecord(levelNum) {
      const rec = this.data.levels[String(levelNum)];
      if (!rec) return { stars: 0, bestScore: 0, bestTime: 0 };
      return {
        stars: Math.max(0, Math.min(3, Number(rec.stars) || 0)),
        bestScore: Math.max(0, Number(rec.bestScore) || 0),
        bestTime: Math.max(0, Number(rec.bestTime) || 0)
      };
    }

    getTotalStars() {
      let total = 0;
      for (const key of Object.keys(this.data.levels)) {
        total += Math.max(0, Math.min(3, Number(this.data.levels[key].stars) || 0));
      }
      return total;
    }

    recordLevelClear(levelNum, stars, levelScore, totalScore, timeRemaining) {
      const key = String(levelNum);
      const prev = this.getLevelRecord(levelNum);
      this.data.levels[key] = {
        stars: Math.max(prev.stars, Math.min(3, Math.max(1, stars))),
        bestScore: Math.max(prev.bestScore, Math.floor(levelScore)),
        bestTime: Math.max(prev.bestTime, Math.floor(timeRemaining))
      };
      if (levelNum < 100 && this.data.unlockedLevel <= levelNum) {
        this.data.unlockedLevel = levelNum + 1;
      }
      if (totalScore > this.data.highScore) {
        this.data.highScore = Math.floor(totalScore);
      }
      this.save();
    }

    updateHighScore(score) {
      if (score > this.data.highScore) {
        this.data.highScore = Math.floor(score);
        this.save();
      }
    }
  }

  CG.Storage = new StorageManager();
})();
