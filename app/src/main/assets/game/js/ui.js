/* Chirpy Dash — UI Screens, 100-Level Select Grid, HUD & Lifecycle Coordinator */
(() => {
  const CG = (window.ChirpyGame = window.ChirpyGame || {});

  function byId(id) {
    return document.getElementById(id);
  }

  function drawScaledSprite(canvas, sprite) {
    if (!canvas || !sprite) return;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const scale = Math.min(canvas.width / sprite.width, canvas.height / sprite.height);
    const dw = Math.round(sprite.width * scale);
    const dh = Math.round(sprite.height * scale);
    const dx = Math.round((canvas.width - dw) * 0.5);
    const dy = Math.round((canvas.height - dh) * 0.5);
    ctx.drawImage(sprite, dx, dy, dw, dh);
  }

  class UIController {
    constructor() {
      this.portraitDismissed = false;
      this.activeOverlay = 'title'; // 'title' | 'levels' | 'howto' | 'playing' | 'pause' | 'clear' | 'gameover'

      this.dom = {
        canvas: byId('gameCanvas'),
        hud: byId('hud'),
        touchControls: byId('touchControls'),
        dpadZone: byId('dpadZone'),
        btnLeft: byId('btnLeft'),
        btnRight: byId('btnRight'),
        btnJump: byId('btnJump'),
        btnThrow: byId('btnThrow'),
        throwPreviewCanvas: byId('throwPreviewCanvas'),
        throwLabel: byId('throwLabel'),

        hudScore: byId('hudScore'),
        hudLives: byId('hudLives'),
        hudLevelCode: byId('hudLevelCode'),
        hudWorldName: byId('hudWorldName'),
        hudChicks: byId('hudChicks'),
        hudChainBadge: byId('hudChainBadge'),
        hudTimer: byId('hudTimer'),
        hudTimerPill: byId('hudTimerPill'),
        btnHudMute: byId('btnHudMute'),
        btnHudPause: byId('btnHudPause'),

        screenTitle: byId('screenTitle'),
        screenLevels: byId('screenLevels'),
        screenHowTo: byId('screenHowTo'),
        screenPause: byId('screenPause'),
        screenClear: byId('screenClear'),
        screenGameOver: byId('screenGameOver'),
        portraitPrompt: byId('portraitPrompt'),

        titleHighScore: byId('titleHighScore'),
        titleTotalStars: byId('titleTotalStars'),
        titleUnlocked: byId('titleUnlocked'),
        btnPlay: byId('btnPlay'),
        btnLevelSelect: byId('btnLevelSelect'),
        btnHowToPlay: byId('btnHowToPlay'),
        btnTitleMute: byId('btnTitleMute'),

        btnLevelsBack: byId('btnLevelsBack'),
        levelsStarSummary: byId('levelsStarSummary'),
        worldJumpBar: byId('worldJumpBar'),
        worldsGridContainer: byId('worldsGridContainer'),

        btnHowToClose: byId('btnHowToClose'),
        pauseStageLabel: byId('pauseStageLabel'),
        btnResume: byId('btnResume'),
        btnRestart: byId('btnRestart'),
        btnPauseLevels: byId('btnPauseLevels'),
        btnPauseTitle: byId('btnPauseTitle'),

        clearRibbon: byId('clearRibbon'),
        clearStageTitle: byId('clearStageTitle'),
        clearStars: byId('clearStars'),
        clearPerfectBadge: byId('clearPerfectBadge'),
        clearBreakdown: byId('clearBreakdown'),
        btnNextStage: byId('btnNextStage'),
        btnReplayClear: byId('btnReplayClear'),
        btnClearLevels: byId('btnClearLevels'),

        gameOverReason: byId('gameOverReason'),
        goScore: byId('goScore'),
        goHighScore: byId('goHighScore'),
        btnRetryGameOver: byId('btnRetryGameOver'),
        btnGoLevels: byId('btnGoLevels'),
        btnGoTitle: byId('btnGoTitle'),

        btnDismissPortrait: byId('btnDismissPortrait')
      };

      this.engine = new CG.Engine(this.dom.canvas, {
        onHudUpdate: (h) => this._updateHud(h),
        onHeldPropChange: (prop) => this._updateHeldProp(prop),
        onPauseChange: (paused) => this._onPauseChange(paused),
        onStageClear: (info) => this._showStageClear(info),
        onGameOver: (info) => this._showGameOver(info)
      });

      this.controls = new CG.InputController(this.engine, this.dom);

      this._renderStaticIcons();
      this._bindButtons();
      this._bindOrientationCheck();
      this._syncMuteUi();
      this._refreshTitleStats();
      this.engine.startLoop();
    }

    _renderStaticIcons() {
      drawScaledSprite(byId('titleSpriteBird'), CG.Sprites.bird.jump.right);
      drawScaledSprite(byId('titleSpriteChick'), CG.Sprites.chickYellow.hop.left);

      const howtoCanvases = document.querySelectorAll('#screenHowTo canvas[data-sprite]');
      howtoCanvases.forEach((c) => {
        const key = c.getAttribute('data-sprite');
        if (key === 'chickYellow') drawScaledSprite(c, CG.Sprites.chickYellow.idle.right);
        else if (key === 'cat') drawScaledSprite(c, CG.Sprites.cat.walk1.right);
        else if (key === 'prop') drawScaledSprite(c, CG.Sprites.props.teacup);
        else if (key === 'door') drawScaledSprite(c, CG.Sprites.exitDoorOpen);
      });
    }

    _hideAllOverlays() {
      this.dom.screenTitle.classList.add('hidden');
      this.dom.screenLevels.classList.add('hidden');
      this.dom.screenHowTo.classList.add('hidden');
      this.dom.screenPause.classList.add('hidden');
      this.dom.screenClear.classList.add('hidden');
      this.dom.screenGameOver.classList.add('hidden');
    }

    _setGameplayUiVisible(visible) {
      this.dom.hud.classList.toggle('hidden', !visible);
      this.dom.touchControls.classList.toggle('hidden', !visible);
    }

    showTitle() {
      this.activeOverlay = 'title';
      this.controls.reset();
      this.engine.returnToTitle();
      this._hideAllOverlays();
      this._setGameplayUiVisible(false);
      this._refreshTitleStats();
      this.dom.screenTitle.classList.remove('hidden');
    }

    showLevelSelect() {
      this.activeOverlay = 'levels';
      this.controls.reset();
      CG.Audio.stopBgm();
      this._hideAllOverlays();
      this._setGameplayUiVisible(false);
      this._buildLevelSelectGrid();
      this.dom.screenLevels.classList.remove('hidden');
    }

    showHowTo() {
      this.activeOverlay = 'howto';
      this._hideAllOverlays();
      this.dom.screenHowTo.classList.remove('hidden');
    }

    startStage(levelNum, keepScore = false) {
      CG.Audio.unlock();
      this.activeOverlay = 'playing';
      this.controls.reset();
      this._hideAllOverlays();
      this._setGameplayUiVisible(true);
      this.engine.startNewGame(levelNum, keepScore);
    }

    _refreshTitleStats() {
      this.dom.titleHighScore.textContent = CG.Storage.getHighScore().toLocaleString();
      this.dom.titleTotalStars.textContent = `★ ${CG.Storage.getTotalStars()} / 300`;
      const unlocked = CG.Storage.getUnlockedLevel();
      this.dom.titleUnlocked.textContent = CG.Worlds.formatLevelCode(unlocked);
      this.dom.btnPlay.textContent = unlocked > 1
        ? `▶ CONTINUE (${CG.Worlds.formatLevelCode(unlocked)})`
        : '▶ PLAY STAGE W1-1';
    }

    _buildLevelSelectGrid() {
      const unlockedMax = CG.Storage.getUnlockedLevel();
      this.dom.levelsStarSummary.textContent = `★ ${CG.Storage.getTotalStars()} / 300`;

      // Quick World 1..10 Jump Bar
      this.dom.worldJumpBar.innerHTML = '';
      this.dom.worldsGridContainer.innerHTML = '';

      CG.Worlds.LIST.forEach((world, wIdx) => {
        const wNum = wIdx + 1;
        const tab = document.createElement('button');
        tab.type = 'button';
        tab.className = 'world-tab';
        tab.textContent = `W${wNum}`;
        tab.addEventListener('click', () => {
          CG.Audio.playUiClick();
          const target = byId(`world-sec-${wNum}`);
          if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
        this.dom.worldJumpBar.appendChild(tab);

        const section = document.createElement('div');
        section.id = `world-sec-${wNum}`;
        section.className = 'world-section';

        const banner = document.createElement('div');
        banner.className = 'world-banner';
        banner.style.background = `linear-gradient(90deg, ${world.bgTop}, ${world.bgMid})`;
        banner.innerHTML = `
          <div>
            <div class="world-banner-title">WORLD ${wNum}: ${world.name}</div>
            <div class="world-banner-sub">${world.subtitle}</div>
          </div>
          <span class="world-badge">${world.badge}</span>
        `;
        section.appendChild(banner);

        const grid = document.createElement('div');
        grid.className = 'level-grid';

        for (let s = 1; s <= 10; s++) {
          const levelNum = wIdx * 10 + s;
          const isUnlocked = levelNum <= unlockedMax;
          const isBonus = levelNum % 5 === 0;
          const rec = CG.Storage.getLevelRecord(levelNum);

          const tile = document.createElement('button');
          tile.type = 'button';
          tile.className = `level-tile ${isUnlocked ? 'unlocked' : 'locked'} ${isBonus ? 'bonus' : ''}`;
          tile.disabled = !isUnlocked;

          const starsHtml = [1, 2, 3]
            .map((k) => (k <= rec.stars ? '★' : '<span class="empty-star">★</span>'))
            .join('');

          tile.innerHTML = `
            ${isBonus ? '<span class="tile-bonus-tag">BONUS</span>' : ''}
            <span class="tile-code">${isUnlocked ? `W${wNum}-${s}` : '🔒'}</span>
            <span class="tile-stars">${starsHtml}</span>
            <span class="tile-score">${rec.bestScore > 0 ? rec.bestScore.toLocaleString() : `#${levelNum}`}</span>
          `;

          if (isUnlocked) {
            tile.addEventListener('click', () => {
              CG.Audio.playUiClick();
              this.startStage(levelNum, false);
            });
          }

          grid.appendChild(tile);
        }

        section.appendChild(grid);
        this.dom.worldsGridContainer.appendChild(section);
      });
    }

    _updateHud(h) {
      this.dom.hudScore.textContent = String(h.score).padStart(6, '0');
      this.dom.hudLives.textContent = String(h.lives);
      this.dom.hudLevelCode.textContent = h.levelCode;
      this.dom.hudWorldName.textContent = h.worldName;
      this.dom.hudTimer.textContent = String(h.timeLeft);
      this.dom.hudTimerPill.classList.toggle('urgent', h.timeLeft <= 10);

      if (h.isBonus) {
        this.dom.hudChicks.textContent = `${h.bonusCaught}/${h.bonusTotal}`;
        this.dom.hudChainBadge.classList.add('hidden');
      } else {
        this.dom.hudChicks.textContent = String(h.remainingChicks);
        if (h.trailingChicks > 0) {
          this.dom.hudChainBadge.textContent = `x${h.trailingChicks}`;
          this.dom.hudChainBadge.classList.remove('hidden');
        } else {
          this.dom.hudChainBadge.classList.add('hidden');
        }
      }
    }

    _updateHeldProp(propKind) {
      const btn = this.dom.btnThrow;
      const preview = this.dom.throwPreviewCanvas;
      const label = this.dom.throwLabel;
      if (propKind && CG.Sprites.props[propKind]) {
        btn.classList.remove('empty');
        preview.classList.remove('hidden');
        drawScaledSprite(preview, CG.Sprites.props[propKind]);
        label.textContent = 'THROW';
      } else {
        btn.classList.add('empty');
        preview.classList.add('hidden');
        label.textContent = 'THROW';
      }
    }

    _onPauseChange(paused) {
      if (paused) {
        this.activeOverlay = 'pause';
        this.dom.pauseStageLabel.textContent = `${CG.Worlds.formatLevelCode(this.engine.levelNum)} · ${this.engine.level.world.name}`;
        this.dom.screenPause.classList.remove('hidden');
      } else {
        this.activeOverlay = 'playing';
        this.dom.screenPause.classList.add('hidden');
      }
    }

    _showStageClear(info) {
      this.activeOverlay = 'clear';
      this.controls.reset();
      const code = CG.Worlds.formatLevelCode(info.levelNum);
      const isFinal100 = info.levelNum >= 100;

      this.dom.clearRibbon.textContent = isFinal100
        ? '🏆 ALL 100 STAGES CONQUERED! 🏆'
        : (info.isBonus ? 'BONUS STAGE COMPLETE!' : 'STAGE CLEAR!');

      this.dom.clearStageTitle.textContent = `${code} COMPLETE`;
      this.dom.clearStars.innerHTML = [1, 2, 3]
        .map((k) => (k <= info.stars ? '★' : '<span style="opacity:0.25">★</span>'))
        .join('');

      this.dom.clearPerfectBadge.classList.toggle('hidden', !info.isPerfect);
      if (info.isPerfect) {
        this.dom.clearPerfectBadge.textContent = info.isBonus
          ? '★ 100% BONUS CATCH PERFECT! ★'
          : '★ PERFECT SINGLE-TRIP RESCUE! ★';
      }

      const rows = [];
      if (info.isBonus) {
        rows.push(['CHICKS CAUGHT', `${info.bonusCaught} / ${info.bonusTotal}`, false]);
        if (info.extraLifeWon) rows.push(['BONUS REWARD', '1-UP EXTRA LIFE!', true]);
      } else {
        rows.push(['TIME BONUS', `+${info.timeBonus.toLocaleString()}`, false]);
        if (info.perfectBonus > 0) {
          rows.push(['PERFECT BONUS', `+${info.perfectBonus.toLocaleString()}`, true]);
        }
      }
      rows.push(['STAGE SCORE', info.levelScore.toLocaleString(), false]);
      rows.push(['TOTAL SCORE', info.totalScore.toLocaleString(), true]);

      this.dom.clearBreakdown.innerHTML = rows
        .map(([k, v, hi]) => `<div class="bd-row ${hi ? 'highlight' : ''}"><span>${k}</span><strong>${v}</strong></div>`)
        .join('');

      this.dom.btnNextStage.textContent = isFinal100
        ? '★ PLAY STAGE W1-1'
        : `NEXT STAGE (${CG.Worlds.formatLevelCode(info.levelNum + 1)}) ▶`;

      this.dom.screenClear.classList.remove('hidden');
    }

    _showGameOver(info) {
      this.activeOverlay = 'gameover';
      this.controls.reset();
      this.dom.gameOverReason.textContent = `${CG.Worlds.formatLevelCode(info.levelNum)} · ${info.reason}`;
      this.dom.goScore.textContent = info.score.toLocaleString();
      this.dom.goHighScore.textContent = CG.Storage.getHighScore().toLocaleString();
      this.dom.screenGameOver.classList.remove('hidden');
    }

    handlePauseToggle() {
      if (this.engine.mode === 'playing') {
        CG.Audio.playUiClick();
        this.engine.pause();
      } else if (this.engine.mode === 'paused') {
        CG.Audio.playUiClick();
        this.engine.resume();
      }
    }

    handleMuteToggle() {
      CG.Audio.toggleMute();
      this._syncMuteUi();
    }

    _syncMuteUi() {
      const muted = CG.Audio.muted;
      this.dom.btnHudMute.textContent = muted ? '🔇' : '🔊';
      this.dom.btnTitleMute.textContent = muted ? '🔇 SOUND OFF' : '🔊 SOUND ON';
    }

    handleBackPress() {
      // Called by Android BackHandler; returns true if handled inside game
      if (this.activeOverlay === 'playing') {
        this.engine.pause();
        return true;
      }
      if (this.activeOverlay === 'pause') {
        this.engine.resume();
        return true;
      }
      if (this.activeOverlay === 'levels' || this.activeOverlay === 'howto' || this.activeOverlay === 'clear' || this.activeOverlay === 'gameover') {
        this.showTitle();
        return true;
      }
      return false; // On Title Screen -> allow Android to exit cleanly
    }

    _bindButtons() {
      this.dom.btnPlay.addEventListener('click', () => {
        CG.Audio.unlock();
        CG.Audio.playUiClick();
        this.startStage(CG.Storage.getUnlockedLevel(), false);
      });

      this.dom.btnLevelSelect.addEventListener('click', () => {
        CG.Audio.unlock();
        CG.Audio.playUiClick();
        this.showLevelSelect();
      });

      this.dom.btnHowToPlay.addEventListener('click', () => {
        CG.Audio.unlock();
        CG.Audio.playUiClick();
        this.showHowTo();
      });

      this.dom.btnTitleMute.addEventListener('click', () => {
        CG.Audio.unlock();
        this.handleMuteToggle();
      });

      this.dom.btnHudMute.addEventListener('click', () => {
        CG.Audio.unlock();
        this.handleMuteToggle();
      });

      this.dom.btnHudPause.addEventListener('click', () => {
        this.handlePauseToggle();
      });

      this.dom.btnLevelsBack.addEventListener('click', () => {
        CG.Audio.playUiClick();
        this.showTitle();
      });

      this.dom.btnHowToClose.addEventListener('click', () => {
        CG.Audio.playUiClick();
        this.showTitle();
      });

      this.dom.btnResume.addEventListener('click', () => {
        CG.Audio.playUiClick();
        this.engine.resume();
      });

      this.dom.btnRestart.addEventListener('click', () => {
        CG.Audio.playUiClick();
        this.startStage(this.engine.levelNum, true);
      });

      this.dom.btnPauseLevels.addEventListener('click', () => {
        CG.Audio.playUiClick();
        this.showLevelSelect();
      });

      this.dom.btnPauseTitle.addEventListener('click', () => {
        CG.Audio.playUiClick();
        this.showTitle();
      });

      this.dom.btnNextStage.addEventListener('click', () => {
        CG.Audio.playUiClick();
        const next = this.engine.levelNum >= 100 ? 1 : this.engine.levelNum + 1;
        this.startStage(next, true);
      });

      this.dom.btnReplayClear.addEventListener('click', () => {
        CG.Audio.playUiClick();
        this.startStage(this.engine.levelNum, false);
      });

      this.dom.btnClearLevels.addEventListener('click', () => {
        CG.Audio.playUiClick();
        this.showLevelSelect();
      });

      this.dom.btnRetryGameOver.addEventListener('click', () => {
        CG.Audio.playUiClick();
        this.startStage(this.engine.levelNum, false);
      });

      this.dom.btnGoLevels.addEventListener('click', () => {
        CG.Audio.playUiClick();
        this.showLevelSelect();
      });

      this.dom.btnGoTitle.addEventListener('click', () => {
        CG.Audio.playUiClick();
        this.showTitle();
      });

      this.dom.btnDismissPortrait.addEventListener('click', () => {
        this.portraitDismissed = true;
        this.dom.portraitPrompt.classList.add('hidden');
      });
    }

    _bindOrientationCheck() {
      const check = () => {
        const isPortrait = window.innerHeight > window.innerWidth * 1.08;
        if (!isPortrait) {
          this.portraitDismissed = false;
          this.dom.portraitPrompt.classList.add('hidden');
        } else if (!this.portraitDismissed) {
          this.dom.portraitPrompt.classList.remove('hidden');
        }
      };
      window.addEventListener('resize', check);
      window.addEventListener('orientationchange', check);
      check();

      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          if (this.engine.mode === 'playing') this.engine.pause();
          CG.Audio.suspend();
        } else {
          CG.Audio.resume();
        }
      });
    }
  }

  // Expose Android lifecycle hooks
  CG.onAppPause = () => {
    if (CG.UI && CG.UI.engine.mode === 'playing') CG.UI.engine.pause();
    CG.Audio.suspend();
  };

  CG.onAppResume = () => {
    CG.Audio.resume();
  };

  CG.handleBackPress = () => {
    return CG.UI ? CG.UI.handleBackPress() : false;
  };

  window.addEventListener('DOMContentLoaded', () => {
    CG.UI = new UIController();
  });
})();
