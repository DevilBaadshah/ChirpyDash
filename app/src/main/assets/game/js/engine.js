/* Chirpy Dash — Core 60 FPS Flicky Arcade Game Engine & Canvas Renderer */
(() => {
  const CG = (window.ChirpyGame = window.ChirpyGame || {});
  const P = CG.Physics;
  const VIEW_W = CG.LevelGen.VIEW_W;
  const VIEW_H = CG.LevelGen.VIEW_H;

  const FIXED_DT = 1 / 60;

  function calcComboPoints(count) {
    if (count <= 0) return 0;
    const table = [0, 200, 500, 1000, 2000, 3500, 5000];
    if (count < table.length) return table[count];
    return 5000 + (count - 6) * 1500;
  }

  class GameEngine {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.ctx.imageSmoothingEnabled = false;
      this.cb = callbacks || {};

      this.mode = 'title'; // 'title' | 'playing' | 'paused' | 'stage_clear' | 'game_over'
      this.levelNum = 1;
      this.level = null;
      this.score = 0;
      this.levelScore = 0;
      this.lives = 3;
      this.nextExtraLifeScore = 25000;
      this.time = 0;
      this.timeLeft = 60;
      this.trips = 0;
      this.rescuedCount = 0;
      this.totalChicks = 0;
      this.hadChainBreak = false;

      // Juice timers
      this.hitStopTimer = 0;
      this.shakeTimer = 0;
      this.shakeMag = 0;
      this.bannerText = '';
      this.bannerSub = '';
      this.bannerTimer = 0;

      // Entities
      this.player = null;
      this.chicks = [];
      this.chain = [];
      this.enemies = [];
      this.props = [];
      this.projectiles = [];
      this.particles = [];
      this.popups = [];

      // Bonus stage state
      this.bonusSpawned = 0;
      this.bonusCaught = 0;
      this.bonusStreak = 0;
      this.bonusSpawnTimer = 0;
      this.bonusAwardedLife = false;

      // Camera
      this.cameraX = 0;
      this.cameraLookAhead = 0;

      // Input state
      this.input = {
        left: false,
        right: false,
        jumpHeld: false,
        jumpPressed: false,
        throwPressed: false
      };

      // Loop state
      this.rafId = null;
      this.lastTs = 0;
      this.accumulator = 0;
      this.hudTick = 0;

      this._initTitleDemo();
    }

    _initTitleDemo() {
      this.mode = 'title';
      this.level = CG.LevelGen.getLevel(1);
      this._setupEntitiesForLevel(this.level);
      this.cameraX = this.player.x - VIEW_W * 0.5;
    }

    startNewGame(levelNum = 1, keepProgressScore = false) {
      this.levelNum = Math.max(1, Math.min(100, levelNum));
      if (!keepProgressScore) {
        this.score = 0;
        this.lives = 3;
        this.nextExtraLifeScore = 25000;
      }
      this.loadLevel(this.levelNum);
    }

    loadLevel(levelNum) {
      this.levelNum = Math.max(1, Math.min(100, levelNum));
      this.level = CG.LevelGen.getLevel(this.levelNum);
      this.levelScore = 0;
      this.timeLeft = this.level.timeLimit;
      this.trips = 0;
      this.rescuedCount = 0;
      this.hadChainBreak = false;
      this.hitStopTimer = 0;
      this.shakeTimer = 0;
      this.particles = [];
      this.popups = [];
      this.projectiles = [];

      this._setupEntitiesForLevel(this.level);
      this.mode = 'playing';

      const code = CG.Worlds.formatLevelCode(this.levelNum);
      if (this.level.isBonus) {
        this._showBanner(`BONUS STAGE!`, `Catch bouncing chicks for 1-UP!`, 2.2);
        CG.Audio.stopBgm();
        CG.Audio.startBgm('bonus');
      } else {
        this._showBanner(`${code}  ${this.level.world.name.toUpperCase()}`, `Rescue ${this.totalChicks} Chicks!`, 2.0);
        CG.Audio.stopBgm();
        CG.Audio.startBgm('normal');
      }

      this._notifyHud(true);
      this._notifyHeldProp();
    }

    _setupEntitiesForLevel(lvl) {
      this.player = {
        x: lvl.playerSpawn.x,
        unwrappedX: lvl.playerSpawn.x,
        y: lvl.playerSpawn.y,
        w: 24,
        h: 28,
        vx: 0,
        vy: 0,
        facing: 1,
        onGround: false,
        groundPlat: null,
        coyoteTimer: 0,
        jumpBufferTimer: 0,
        invulnTimer: 1.4,
        heldProp: null,
        animTimer: 0,
        trail: []
      };

      // Seed trail behind spawn
      for (let i = 0; i < 90; i++) {
        this.player.trail.push({
          ux: this.player.unwrappedX - i * 3,
          y: this.player.y + 6,
          facing: 1
        });
      }

      this.chain = [];
      this.chicks = lvl.chicks.map((c) => ({
        id: c.id,
        x: c.x,
        y: c.y,
        w: 20,
        h: 20,
        vx: c.kind === 'wandering' ? c.dir * 52 : 0,
        vy: 0,
        dir: c.dir,
        kind: c.kind, // 'standard' | 'wandering'
        state: 'waiting', // 'waiting' | 'following' | 'scattered' | 'rescued'
        onGround: false,
        hopTimer: Math.random() * 1.5,
        jumpCooldown: 1.2 + Math.random() * 1.4,
        scatterCooldown: 0
      }));
      this.totalChicks = this.chicks.length;

      this.enemies = lvl.enemies.map((e, idx) => ({
        id: idx,
        kind: e.kind, // 'cat' | 'iguana'
        x: e.x,
        y: e.y,
        w: e.kind === 'cat' ? 26 : 24,
        h: e.kind === 'cat' ? 28 : 20,
        vx: e.kind === 'cat' ? e.dir * e.speed : 0,
        vy: 0,
        dir: e.dir || 1,
        facing: e.dir || 1,
        speed: e.speed,
        baseJumpCooldown: e.jumpCooldown || 2.2,
        jumpTimer: (e.jumpCooldown || 2.2) * (0.6 + idx * 0.2),
        crouchTimer: 0,
        onGround: false,
        state: 'active', // 'active' | 'ko' | 'respawning'
        koRot: 0,
        respawnTimer: 0,
        respawnDelay: e.respawnDelay || 5.0,
        animTimer: Math.random() * 2,
        // Iguana fields
        hostKind: e.hostKind || null,
        hostRect: e.hostRect || null,
        clockwise: Boolean(e.clockwise),
        perimPos: idx * 72,
        angle: 0
      }));

      this.props = lvl.props.map((p) => ({
        id: p.id,
        kind: p.kind,
        x: p.x,
        y: p.y,
        w: 20,
        h: 20,
        spawnX: p.spawnX,
        spawnY: p.spawnY,
        active: true,
        respawnTimer: 0
      }));

      // Bonus stage setup
      this.bonusSpawned = 0;
      this.bonusCaught = 0;
      this.bonusStreak = 0;
      this.bonusSpawnTimer = 0.6;
      this.bonusAwardedLife = false;

      this.cameraX = this.player.unwrappedX - VIEW_W * 0.5;
      this.cameraLookAhead = 0;
    }

    _showBanner(text, sub = '', duration = 1.8) {
      this.bannerText = text;
      this.bannerSub = sub;
      this.bannerTimer = duration;
    }

    setControl(name, value) {
      if (name === 'jump') {
        if (value && !this.input.jumpHeld) {
          this.input.jumpPressed = true;
        }
        this.input.jumpHeld = value;
      } else if (name === 'throw') {
        if (value) this.input.throwPressed = true;
      } else if (name === 'left' || name === 'right') {
        this.input[name] = value;
      }
    }

    clearControls() {
      this.input.left = false;
      this.input.right = false;
      this.input.jumpHeld = false;
      this.input.jumpPressed = false;
      this.input.throwPressed = false;
    }

    pause() {
      if (this.mode === 'playing') {
        this.mode = 'paused';
        this.clearControls();
        CG.Audio.stopBgm();
        if (this.cb.onPauseChange) this.cb.onPauseChange(true);
      }
    }

    resume() {
      if (this.mode === 'paused') {
        this.mode = 'playing';
        CG.Audio.startBgm(this.level && this.level.isBonus ? 'bonus' : 'normal');
        if (this.cb.onPauseChange) this.cb.onPauseChange(false);
      }
    }

    returnToTitle() {
      this.clearControls();
      CG.Audio.stopBgm();
      this._initTitleDemo();
    }

    startLoop() {
      if (this.rafId) return;
      this.lastTs = performance.now();
      const frame = (ts) => {
        const elapsed = Math.min(0.05, Math.max(0, (ts - this.lastTs) / 1000));
        this.lastTs = ts;
        this.accumulator += elapsed;

        while (this.accumulator >= FIXED_DT) {
          this._tick(FIXED_DT);
          this.accumulator -= FIXED_DT;
        }

        this._render();
        this.rafId = window.requestAnimationFrame(frame);
      };
      this.rafId = window.requestAnimationFrame(frame);
    }

    _tick(dt) {
      this.time += dt;

      if (this.mode === 'title') {
        this._tickTitleAttract(dt);
        return;
      }

      if (this.mode !== 'playing') {
        // Still animate celebratory particles & popups on overlays
        this._updateParticlesAndPopups(dt);
        return;
      }

      if (this.bannerTimer > 0) this.bannerTimer = Math.max(0, this.bannerTimer - dt);
      if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);

      if (this.hitStopTimer > 0) {
        this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
        this._updateParticlesAndPopups(dt * 0.4);
        return;
      }

      // Countdown timer
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (this.timeLeft <= 0) {
        if (this.level.isBonus) {
          this._finishBonusStage();
        } else {
          this._onTimeUp();
        }
        return;
      }

      // Moving platforms & springs
      P.updateMovingPlatforms(this.level.platforms, this.time, this.level.worldW);
      for (const s of this.level.springs) {
        if (s.boingTimer > 0) s.boingTimer = Math.max(0, s.boingTimer - dt);
      }
      for (const sd of this.level.spawnDoors) {
        if (sd.warnTimer > 0) sd.warnTimer = Math.max(0, sd.warnTimer - dt);
      }

      this._updatePlayer(dt);

      if (this.level.isBonus) {
        this._updateBonusStage(dt);
      } else {
        this._updateChicks(dt);
        this._updateEnemies(dt);
        this._updatePropsAndProjectiles(dt);
        this._checkExitDoor();
      }

      this._updateParticlesAndPopups(dt);
      this._updateCamera(dt);

      this.input.jumpPressed = false;
      this.input.throwPressed = false;

      this.hudTick += dt;
      if (this.hudTick >= 0.08) {
        this.hudTick = 0;
        this._notifyHud(false);
      }
    }

    _tickTitleAttract(dt) {
      const p = this.player;
      const lvl = this.level;
      p.unwrappedX += 62 * dt;
      p.x = P.wrapX(p.unwrappedX, lvl.worldW);
      p.facing = 1;
      p.animTimer += dt * 10;
      p.y = lvl.floorY - p.h - Math.abs(Math.sin(this.time * 4.5)) * 18;
      this.cameraX = p.unwrappedX - VIEW_W * 0.38;
      for (const c of this.chicks) {
        c.hopTimer += dt * 6;
      }
    }

    _updatePlayer(dt) {
      const p = this.player;
      const lvl = this.level;

      if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);

      // Carry player with moving platform & conveyor belt
      let onIce = false;
      let conveyorVx = 0;
      if (p.onGround && p.groundPlat) {
        if (p.groundPlat.type === 'moving') {
          p.unwrappedX += p.groundPlat.dx;
          p.x = P.wrapX(p.unwrappedX, lvl.worldW);
          p.y += p.groundPlat.dy;
        } else if (p.groundPlat.type === 'ice') {
          onIce = true;
        } else if (p.groundPlat.type === 'conveyor') {
          conveyorVx = p.groundPlat.conveyorSpeed;
        }
      }
      const prevBottom = p.y + p.h;

      // Snappy horizontal acceleration / deceleration (ice = low friction!)
      const moveDir = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
      const maxSpeed = 228;
      const accel = p.onGround ? (onIce ? 520 : 1850) : 1280;
      const decel = p.onGround ? (onIce ? 210 : 1650) : 420;

      if (moveDir !== 0) {
        // Skid dust puff when reversing direction sharply on ground
        if (p.onGround && Math.sign(p.vx) === -moveDir && Math.abs(p.vx) > 105) {
          this._spawnDust(p.x + p.w * 0.5, p.y + p.h, 3, onIce ? '#D9FAFF' : '#FFF1C9');
        }
        p.facing = moveDir;
        p.vx += moveDir * accel * dt;
        if (Math.abs(p.vx) > maxSpeed) {
          p.vx = Math.sign(p.vx) * maxSpeed;
        }
      } else {
        if (Math.abs(p.vx) <= decel * dt) {
          p.vx = 0;
        } else {
          p.vx -= Math.sign(p.vx) * decel * dt;
        }
      }

      // Coyote time & jump buffer for crisp touchscreen platforming
      if (p.onGround) {
        p.coyoteTimer = P.COYOTE_TIME;
      } else {
        p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
      }

      if (this.input.jumpPressed) {
        p.jumpBufferTimer = P.JUMP_BUFFER_TIME;
      } else {
        p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
      }

      if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0) {
        p.vy = P.JUMP_VELOCITY;
        p.onGround = false;
        p.groundPlat = null;
        p.coyoteTimer = 0;
        p.jumpBufferTimer = 0;
        CG.Audio.playJump();
        this._spawnDust(p.x + p.w * 0.5, p.y + p.h, 5, '#FFFFFF');
      }

      // Variable jump height when button released early
      if (!this.input.jumpHeld && p.vy < -180) {
        p.vy *= 0.86;
      }

      // Gravity
      p.vy = Math.min(P.MAX_FALL_SPEED, p.vy + P.GRAVITY * dt);

      // Integrate position with horizontal wrap-around
      const totalDx = (p.vx + conveyorVx) * dt;
      p.unwrappedX += totalDx;
      p.x = P.wrapX(p.unwrappedX, lvl.worldW);
      p.y += p.vy * dt;

      // Ceiling clamp
      if (p.y < 14) {
        p.y = 14;
        if (p.vy < 0) p.vy = 0;
      }

      // Resolve vertical platform landing
      const wasOnGround = p.onGround;
      const landed = P.resolveVerticalPlatforms(p, prevBottom, lvl.platforms, lvl.worldW);
      if (landed) {
        if (!wasOnGround) {
          this._spawnDust(p.x + p.w * 0.5, p.y + p.h, 5, landed.type === 'ice' ? '#BDF7FF' : '#FFEFC2');
        }
        p.onGround = true;
        p.groundPlat = landed;
      } else {
        p.onGround = false;
        p.groundPlat = null;
      }

      // Spring pad bounce check
      for (const s of lvl.springs) {
        if (p.vy >= -40 && P.aabbOverlapWrapped(p, s, lvl.worldW)) {
          p.vy = P.SPRING_VELOCITY;
          p.onGround = false;
          p.groundPlat = null;
          s.boingTimer = 0.28;
          CG.Audio.playSpring();
          this._spawnSparkles(s.x + s.w * 0.5, s.y, 8, '#3DF2FF');
        }
      }

      // Throw held prop
      if (this.input.throwPressed && p.heldProp) {
        this._throwHeldProp();
      }

      // Animation timer
      if (p.onGround && Math.abs(p.vx) > 20) {
        p.animTimer += dt * (8 + Math.abs(p.vx) * 0.04);
      } else {
        p.animTimer += dt * 4;
      }

      // Record unwrapped path history for smooth trailing chick chain across seams!
      const head = p.trail[0];
      const dist = Math.hypot(p.unwrappedX - head.ux, p.y - head.y);
      if (dist >= 4) {
        p.trail.unshift({ ux: p.unwrappedX, y: p.y + 6, facing: p.facing });
        if (p.trail.length > 220) p.trail.pop();
      }
    }

    _throwHeldProp() {
      const p = this.player;
      const kind = p.heldProp;
      p.heldProp = null;
      this._notifyHeldProp();

      this.projectiles.push({
        kind,
        x: P.wrapX(p.x + (p.facing > 0 ? p.w - 2 : -14), this.level.worldW),
        y: p.y + 4,
        w: 18,
        h: 18,
        vx: p.facing * 390 + p.vx * 0.35,
        vy: -135,
        rot: 0,
        life: 1.5,
        hits: 0
      });
      CG.Audio.playThrow();
      this._spawnDust(p.x + p.w * 0.5, p.y + 12, 4, '#FFFFFF');
    }

    _updateChicks(dt) {
      const p = this.player;
      const lvl = this.level;

      for (const c of this.chicks) {
        if (c.state === 'rescued') continue;
        c.hopTimer += dt * 7;

        if (c.state === 'following') {
          continue; // Positioned smoothly via trail loop below
        }

        if (c.scatterCooldown > 0) c.scatterCooldown = Math.max(0, c.scatterCooldown - dt);

        // Gravity & platform collision for waiting/wandering/scattered chicks
        const prevBottom = c.y + c.h;
        c.vy = Math.min(P.MAX_FALL_SPEED, c.vy + P.GRAVITY * 0.85 * dt);

        if (c.state === 'waiting' && c.kind === 'wandering') {
          // Wandering sunglasses chicks patrol platforms and hop small gaps!
          c.vx = c.dir * 66;
          c.jumpCooldown -= dt;
          if (c.onGround && c.jumpCooldown <= 0) {
            c.vy = -310;
            c.onGround = false;
            c.jumpCooldown = 1.4 + Math.random() * 1.4;
          }
        } else if (c.state === 'scattered') {
          c.vx *= 0.985;
        }

        c.x = P.wrapX(c.x + c.vx * dt, lvl.worldW);
        c.y += c.vy * dt;

        const landed = P.resolveVerticalPlatforms(c, prevBottom, lvl.platforms, lvl.worldW);
        if (landed) {
          c.onGround = true;
          if (c.state === 'scattered' && Math.abs(c.vy) < 5) {
            c.state = 'waiting';
            c.vx = c.kind === 'wandering' ? c.dir * 66 : 0;
          }
          // Wandering chick reverses or hops near edges of narrow platforms
          if (c.kind === 'wandering' && landed.type !== 'floor') {
            const distToLeft = P.wrappedDeltaX(landed.x, c.x, lvl.worldW);
            const distToRight = P.wrappedDeltaX(c.x + c.w, landed.x + landed.w, lvl.worldW);
            if ((c.dir < 0 && distToLeft < 6) || (c.dir > 0 && distToRight < 6)) {
              if (Math.random() < 0.45) {
                c.vy = -335; // Leap across gap!
                c.onGround = false;
              } else {
                c.dir *= -1;
              }
            }
          }
        } else {
          c.onGround = false;
        }

        // Player pickup check
        if (c.scatterCooldown <= 0 && P.aabbOverlapWrapped(p, c, lvl.worldW)) {
          c.state = 'following';
          this.chain.push(c);
          const pts = c.kind === 'wandering' ? 150 : 100;
          this._addScore(pts);
          CG.Audio.playChickPickup(this.chain.length);
          this._spawnSparkles(c.x + c.w * 0.5, c.y + c.h * 0.5, 8, c.kind === 'wandering' ? '#52EB7A' : '#FFE44D');
          this._spawnPopup(c.x + 10, c.y - 6, `+${pts}`, c.kind === 'wandering' ? '#63FF94' : '#FFE44D');
          this._notifyHud(true);
        }
      }

      // Position trailing chicks smoothly along player's unwrapped trail
      const trail = p.trail;
      for (let i = 0; i < this.chain.length; i++) {
        const c = this.chain[i];
        const targetIdx = Math.min(trail.length - 1, (i + 1) * 5);
        const sample = trail[targetIdx];
        const targetX = P.wrapX(sample.ux, lvl.worldW);
        const dx = P.wrappedDeltaX(c.x, targetX, lvl.worldW);
        c.x = P.wrapX(c.x + dx * Math.min(1, dt * 18), lvl.worldW);
        const hopOffset = Math.abs(Math.sin(this.time * 10 + i * 0.7)) * 4;
        c.y += (sample.y - hopOffset - c.y) * Math.min(1, dt * 18);
        c.dir = sample.facing;
      }
    }

    _breakChainAt(idx) {
      if (idx < 0 || idx >= this.chain.length) return;
      const detached = this.chain.splice(idx);
      this.hadChainBreak = true;
      CG.Audio.playChainBreak();
      this._triggerShake(0.22, 4);

      for (let i = 0; i < detached.length; i++) {
        const c = detached[i];
        c.state = 'scattered';
        c.scatterCooldown = 0.85;
        const spreadDir = i % 2 === 0 ? 1 : -1;
        c.vx = spreadDir * (85 + i * 24);
        c.vy = -255 - (i % 3) * 35;
        this._spawnSparkles(c.x + 10, c.y + 10, 6, '#FF6B6B');
      }
      if (detached.length > 0) {
        this._spawnPopup(detached[0].x + 10, detached[0].y - 14, 'CHAIN BREAK!', '#FF5C77', 1.25);
      }
      this._notifyHud(true);
    }

    _updateEnemies(dt) {
      const p = this.player;
      const lvl = this.level;

      for (const e of this.enemies) {
        e.animTimer += dt * 8;

        if (e.state === 'ko') {
          e.x = P.wrapX(e.x + e.vx * dt, lvl.worldW);
          e.y += e.vy * dt;
          e.vy += P.GRAVITY * 0.9 * dt;
          e.koRot += dt * 12;
          if (e.y > VIEW_H + 60) {
            e.state = 'respawning';
            e.respawnTimer = e.respawnDelay;
          }
          continue;
        }

        if (e.state === 'respawning') {
          e.respawnTimer -= dt;
          if (e.respawnTimer <= 0.9 && lvl.spawnDoors.length > 0) {
            const sd = lvl.spawnDoors[e.id % lvl.spawnDoors.length];
            sd.warnTimer = 0.3;
          }
          if (e.respawnTimer <= 0) {
            this._respawnEnemy(e);
          }
          continue;
        }

        // Active AI
        if (e.kind === 'cat') {
          this._updateCatAI(e, dt);
        } else if (e.kind === 'iguana') {
          P.stepIguanaPerimeter(e, dt);
        }

        // Check collision with player
        if (p.invulnTimer <= 0 && P.aabbOverlapWrapped(p, e, lvl.worldW)) {
          this._onPlayerHit();
          return;
        }

        // Check collision with trailing chicks (Chain Break!)
        if (p.invulnTimer <= 0 && this.chain.length > 0) {
          for (let i = 0; i < this.chain.length; i++) {
            if (P.aabbOverlapWrapped(this.chain[i], e, lvl.worldW)) {
              this._breakChainAt(i);
              break;
            }
          }
        }
      }
    }

    _updateCatAI(e, dt) {
      const p = this.player;
      const lvl = this.level;
      const prevBottom = e.y + e.h;

      if (e.crouchTimer > 0) {
        e.crouchTimer -= dt;
        e.vx *= 0.85;
        if (e.crouchTimer <= 0) {
          // Execute vertical chase leap!
          const dxToPlayer = P.wrappedDeltaX(e.x, p.x, lvl.worldW);
          e.dir = dxToPlayer >= 0 ? 1 : -1;
          e.facing = e.dir;
          e.vx = e.dir * e.speed * 1.12;
          e.vy = -465;
          e.onGround = false;
          e.jumpTimer = e.baseJumpCooldown * (0.7 + Math.random() * 0.6);
        }
      } else {
        e.vx = e.dir * e.speed;
        e.facing = e.dir;
        e.jumpTimer -= dt;

        // Periodically turn toward player or leap up to higher platforms
        const dxToPlayer = P.wrappedDeltaX(e.x, p.x, lvl.worldW);
        if (e.onGround && e.jumpTimer <= 0) {
          if (p.y + 18 < e.y || Math.abs(dxToPlayer) < 170) {
            e.crouchTimer = 0.24; // Readable arcade telegraph!
          } else {
            e.dir = dxToPlayer >= 0 ? 1 : -1;
            e.jumpTimer = e.baseJumpCooldown * 0.55;
          }
        }
      }

      e.vy = Math.min(P.MAX_FALL_SPEED, e.vy + P.GRAVITY * dt);
      e.x = P.wrapX(e.x + e.vx * dt, lvl.worldW);
      e.y += e.vy * dt;

      const landed = P.resolveVerticalPlatforms(e, prevBottom, lvl.platforms, lvl.worldW);
      if (landed) {
        e.onGround = true;
        // Gently bias turning toward player on platform edges occasionally
        if (landed.type !== 'floor') {
          const nearL = P.wrappedDeltaX(landed.x, e.x, lvl.worldW) < 4;
          const nearR = P.wrappedDeltaX(e.x + e.w, landed.x + landed.w, lvl.worldW) < 4;
          if ((e.dir < 0 && nearL) || (e.dir > 0 && nearR)) {
            if (p.y <= e.y + 10) {
              e.dir *= -1;
            }
          }
        }
      } else {
        e.onGround = false;
      }
    }

    _respawnEnemy(e) {
      const lvl = this.level;
      e.state = 'active';
      e.koRot = 0;
      e.vy = 0;
      if (e.kind === 'cat') {
        const sd = lvl.spawnDoors[e.id % lvl.spawnDoors.length];
        if (sd) {
          e.x = sd.x + 2;
          e.y = sd.y + 8;
        }
        e.dir = P.wrappedDeltaX(e.x, this.player.x, lvl.worldW) >= 0 ? 1 : -1;
        e.vx = e.dir * e.speed;
      } else if (e.kind === 'iguana') {
        P.stepIguanaPerimeter(e, 0);
      }
      this._spawnDust(e.x + e.w * 0.5, e.y + e.h * 0.5, 6, '#FF9E42');
    }

    _updatePropsAndProjectiles(dt) {
      const p = this.player;
      const lvl = this.level;

      // Ground props: auto-pickup when running over if hands empty
      for (const prop of this.props) {
        if (!prop.active) {
          prop.respawnTimer -= dt;
          if (prop.respawnTimer <= 0) {
            prop.active = true;
            prop.x = prop.spawnX;
            prop.y = prop.spawnY;
            this._spawnSparkles(prop.x + 10, prop.y + 10, 5, '#FFFFFF');
          }
          continue;
        }

        if (!p.heldProp && P.aabbOverlapWrapped(p, prop, lvl.worldW)) {
          p.heldProp = prop.kind;
          prop.active = false;
          prop.respawnTimer = 9.0;
          CG.Audio.playPropPickup();
          this._spawnSparkles(prop.x + 10, prop.y + 10, 5, '#7AF0FF');
          this._notifyHeldProp();
        }
      }

      // Thrown projectiles in slight arcade arc
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.life -= dt;
        pr.vy += P.GRAVITY * 0.52 * dt;
        pr.x = P.wrapX(pr.x + pr.vx * dt, lvl.worldW);
        pr.y += pr.vy * dt;
        pr.rot += dt * 14 * Math.sign(pr.vx || 1);

        // Hit active enemies!
        for (const e of this.enemies) {
          if (e.state !== 'active') continue;
          if (P.aabbOverlapWrapped(pr, e, lvl.worldW)) {
            e.state = 'ko';
            e.vx = Math.sign(pr.vx || 1) * 165;
            e.vy = -340;
            pr.hits += 1;
            const pts = pr.hits === 1 ? 500 : 1000 * pr.hits;
            this._addScore(pts);
            this.hitStopTimer = 0.048; // Crisp arcade hit-stop!
            this._triggerShake(0.18, 5);
            CG.Audio.playEnemyBonk(pr.hits);
            this._spawnSparkles(e.x + e.w * 0.5, e.y + e.h * 0.5, 12, '#FFE047');
            this._spawnPopup(
              e.x + 12,
              e.y - 10,
              pr.hits > 1 ? `x${pr.hits} BONK! +${pts}` : `+${pts}`,
              '#FFE047',
              1.15
            );
          }
        }

        if (pr.life <= 0 || pr.y > VIEW_H + 40) {
          this.projectiles.splice(i, 1);
        }
      }
    }

    _checkExitDoor() {
      const door = this.level.exitDoor;
      if (!door || this.chain.length === 0) return;

      if (P.aabbOverlapWrapped(this.player, door, this.level.worldW)) {
        const count = this.chain.length;
        this.trips += 1;
        for (const c of this.chain) {
          c.state = 'rescued';
        }
        this.chain = [];
        this.rescuedCount += count;

        const comboPts = calcComboPoints(count);
        this._addScore(comboPts);

        const isAllDone = this.rescuedCount >= this.totalChicks;
        const isPerfect = isAllDone && this.trips === 1;

        CG.Audio.playDoorDeposit(count, isPerfect);
        this._spawnSparkles(door.x + door.w * 0.5, door.y + 20, isPerfect ? 26 : 14, '#FFE44D');

        const label = count >= 2 ? `x${count} COMBO! +${comboPts}` : `+${comboPts}`;
        this._spawnPopup(door.x + 20, door.y - 8, label, '#5CE6FF', 1.3);

        if (isAllDone) {
          this._finishStandardStage(isPerfect);
        } else {
          this._notifyHud(true);
        }
      }
    }

    _finishStandardStage(isPerfect) {
      const lvl = this.level;
      const timeBonus = Math.floor(this.timeLeft) * 60;
      const perfectBonus = isPerfect ? 5000 + lvl.world.id * 500 : 0;
      this._addScore(timeBonus + perfectBonus);

      if (isPerfect) {
        this._spawnPopup(this.player.x + 12, this.player.y - 26, `PERFECT RESCUE! +${perfectBonus}`, '#FFE44D', 1.6);
      }

      // 3-star rating: 1 = clear, 2 = time bonus, 3 = single-trip perfect rescue
      let stars = 1;
      if (this.timeLeft >= lvl.starTimeThreshold) stars = 2;
      if (isPerfect) stars = 3;

      this.mode = 'stage_clear';
      this.clearControls();
      CG.Audio.stopBgm();
      CG.Audio.playLevelClear();

      CG.Storage.recordLevelClear(this.levelNum, stars, this.levelScore, this.score, this.timeLeft);
      this._notifyHud(true);

      if (this.cb.onStageClear) {
        this.cb.onStageClear({
          levelNum: this.levelNum,
          isBonus: false,
          stars,
          levelScore: this.levelScore,
          totalScore: this.score,
          timeBonus,
          perfectBonus,
          isPerfect,
          timeLeft: Math.floor(this.timeLeft)
        });
      }
    }

    _updateBonusStage(dt) {
      const cfg = this.level.bonusConfig;
      const p = this.player;
      const lvl = this.level;

      // Spawn bouncing chicks from left/right arcs
      this.bonusSpawnTimer -= dt;
      if (this.bonusSpawnTimer <= 0 && this.bonusSpawned < cfg.totalToSpawn) {
        this.bonusSpawnTimer = cfg.spawnInterval;
        this.bonusSpawned += 1;
        const fromLeft = this.bonusSpawned % 2 === 1;
        const spawnX = P.wrapX(this.cameraX + (fromLeft ? 16 : VIEW_W - 36), lvl.worldW);
        const isGreen = this.bonusSpawned % 3 === 0;
        this.chicks.push({
          id: this.bonusSpawned,
          x: spawnX,
          y: 42 + (this.bonusSpawned % 3) * 32,
          w: 22,
          h: 22,
          vx: (fromLeft ? 1 : -1) * (105 + (this.bonusSpawned % 4) * 28),
          vy: -120,
          dir: fromLeft ? 1 : -1,
          kind: isGreen ? 'wandering' : 'standard',
          state: 'bonus',
          bounces: 0,
          hopTimer: 0
        });
      }

      for (let i = this.chicks.length - 1; i >= 0; i--) {
        const c = this.chicks[i];
        c.hopTimer += dt * 10;
        const prevBottom = c.y + c.h;
        c.vy = Math.min(480, c.vy + P.GRAVITY * 0.65 * dt);
        c.x = P.wrapX(c.x + c.vx * dt, lvl.worldW);
        c.y += c.vy * dt;

        const landed = P.resolveVerticalPlatforms(c, prevBottom, lvl.platforms, lvl.worldW);
        if (landed) {
          c.vy = -415; // High joyful bounce!
          c.bounces += 1;
          this._spawnDust(c.x + 11, c.y + c.h, 3, '#FFE44D');
        }

        if (P.aabbOverlapWrapped(p, c, lvl.worldW)) {
          this.chicks.splice(i, 1);
          this.bonusCaught += 1;
          this.bonusStreak += 1;
          const pts = (c.kind === 'wandering' ? 300 : 200) + Math.min(600, this.bonusStreak * 50);
          this._addScore(pts);
          CG.Audio.playBonusCatch(this.bonusStreak);
          this._spawnSparkles(c.x + 11, c.y + 11, 10, '#FFE44D');
          this._spawnPopup(c.x + 11, c.y - 8, `+${pts}`, '#FFE44D', 1.1);

          if (!this.bonusAwardedLife && this.bonusCaught >= cfg.extraLifeThreshold) {
            this.bonusAwardedLife = true;
            this.lives = Math.min(9, this.lives + 1);
            CG.Audio.playExtraLife();
            this._spawnPopup(p.x + 12, p.y - 24, '1-UP EXTRA LIFE!', '#63FF94', 1.5);
          }
          this._notifyHud(true);
          continue;
        }

        if (c.bounces >= 7) {
          this.chicks.splice(i, 1);
          this.bonusStreak = 0;
        }
      }

      if (this.bonusSpawned >= cfg.totalToSpawn && this.chicks.length === 0) {
        this._finishBonusStage();
      }
    }

    _finishBonusStage() {
      const cfg = this.level.bonusConfig;
      const ratio = cfg.totalToSpawn > 0 ? this.bonusCaught / cfg.totalToSpawn : 1;
      const stars = ratio >= 0.8 ? 3 : ratio >= 0.5 ? 2 : 1;
      const bonusClearPts = this.bonusCaught === cfg.totalToSpawn ? 5000 : 0;
      if (bonusClearPts > 0) this._addScore(bonusClearPts);

      this.mode = 'stage_clear';
      this.clearControls();
      CG.Audio.stopBgm();
      CG.Audio.playLevelClear();

      CG.Storage.recordLevelClear(this.levelNum, stars, this.levelScore, this.score, this.timeLeft);
      this._notifyHud(true);

      if (this.cb.onStageClear) {
        this.cb.onStageClear({
          levelNum: this.levelNum,
          isBonus: true,
          stars,
          levelScore: this.levelScore,
          totalScore: this.score,
          bonusCaught: this.bonusCaught,
          bonusTotal: cfg.totalToSpawn,
          extraLifeWon: this.bonusAwardedLife,
          perfectBonus: bonusClearPts,
          isPerfect: this.bonusCaught === cfg.totalToSpawn
        });
      }
    }

    _onPlayerHit() {
      this.lives -= 1;
      CG.Audio.playPlayerHit();
      this.hitStopTimer = 0.08;
      this._triggerShake(0.32, 7);
      this._spawnSparkles(this.player.x + 12, this.player.y + 14, 16, '#FF5C77');

      if (this.chain.length > 0) {
        this._breakChainAt(0);
      }

      if (this.lives <= 0) {
        this.mode = 'game_over';
        this.clearControls();
        CG.Audio.stopBgm();
        CG.Storage.updateHighScore(this.score);
        this._notifyHud(true);
        if (this.cb.onGameOver) {
          this.cb.onGameOver({ levelNum: this.levelNum, score: this.score, reason: 'Out of Lives!' });
        }
        return;
      }

      // Respawn player safely with invulnerability frames
      this.player.x = this.level.playerSpawn.x;
      this.player.unwrappedX = this.level.playerSpawn.x;
      this.player.y = this.level.playerSpawn.y;
      this.player.vx = 0;
      this.player.vy = -180;
      this.player.invulnTimer = 2.4;
      this._notifyHud(true);
    }

    _onTimeUp() {
      this.lives -= 1;
      CG.Audio.playPlayerHit();
      if (this.lives <= 0) {
        this.mode = 'game_over';
        this.clearControls();
        CG.Audio.stopBgm();
        CG.Storage.updateHighScore(this.score);
        if (this.cb.onGameOver) {
          this.cb.onGameOver({ levelNum: this.levelNum, score: this.score, reason: 'Time Up!' });
        }
      } else {
        this.loadLevel(this.levelNum);
      }
    }

    _addScore(pts) {
      this.score += pts;
      this.levelScore += pts;
      if (this.score >= this.nextExtraLifeScore) {
        this.lives = Math.min(9, this.lives + 1);
        this.nextExtraLifeScore += 30000;
        CG.Audio.playExtraLife();
        this._spawnPopup(this.player.x + 12, this.player.y - 24, '1-UP!', '#63FF94', 1.4);
      }
    }

    _triggerShake(duration, mag) {
      this.shakeTimer = Math.max(this.shakeTimer, duration);
      this.shakeMag = Math.max(this.shakeMag, mag);
    }

    _spawnDust(x, y, count, color) {
      for (let i = 0; i < count; i++) {
        this.particles.push({
          x,
          y,
          vx: (Math.random() - 0.5) * 90,
          vy: -20 - Math.random() * 65,
          size: 2 + Math.random() * 3,
          color,
          life: 0.25 + Math.random() * 0.2,
          maxLife: 0.45
        });
      }
    }

    _spawnSparkles(x, y, count, color) {
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const spd = 60 + Math.random() * 140;
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 40,
          size: 3 + Math.random() * 2,
          color: i % 3 === 0 ? '#FFFFFF' : color,
          life: 0.35 + Math.random() * 0.3,
          maxLife: 0.65
        });
      }
    }

    _spawnPopup(x, y, text, color = '#FFFFFF', duration = 0.95) {
      this.popups.push({ x, y, text, color, life: duration, maxLife: duration });
    }

    _updateParticlesAndPopups(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= dt;
        pt.x = P.wrapX(pt.x + pt.vx * dt, this.level.worldW);
        pt.y += pt.vy * dt;
        pt.vy += 240 * dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.popups.length - 1; i >= 0; i--) {
        const pop = this.popups[i];
        pop.life -= dt;
        pop.y -= 32 * dt;
        if (pop.life <= 0) this.popups.splice(i, 1);
      }
    }

    _updateCamera(dt) {
      const targetLook = this.player.facing * 52;
      this.cameraLookAhead += (targetLook - this.cameraLookAhead) * Math.min(1, dt * 5.5);
      const targetCam = this.player.unwrappedX + this.cameraLookAhead - VIEW_W * 0.5;
      this.cameraX += (targetCam - this.cameraX) * Math.min(1, dt * 10);
    }

    _notifyHud(force) {
      if (!this.cb.onHudUpdate || !this.level) return;
      this.cb.onHudUpdate({
        score: this.score,
        lives: this.lives,
        levelNum: this.levelNum,
        levelCode: CG.Worlds.formatLevelCode(this.levelNum),
        worldName: this.level.isBonus ? 'BONUS STAGE' : this.level.world.name,
        timeLeft: Math.ceil(this.timeLeft),
        isBonus: this.level.isBonus,
        remainingChicks: this.level.isBonus
          ? Math.max(0, this.level.bonusConfig.totalToSpawn - this.bonusCaught)
          : Math.max(0, this.totalChicks - this.rescuedCount),
        trailingChicks: this.chain.length,
        bonusCaught: this.bonusCaught,
        bonusTotal: this.level.isBonus ? this.level.bonusConfig.totalToSpawn : 0,
        force
      });
    }

    _notifyHeldProp() {
      if (this.cb.onHeldPropChange && this.player) {
        this.cb.onHeldPropChange(this.player.heldProp);
      }
    }

    // --- SEAMLESS WRAP-AROUND RENDERER ---
    _forWrappedPositions(worldX, width, camMod, worldW, drawFn) {
      for (const shift of [-worldW, 0, worldW]) {
        const sx = worldX + shift - camMod;
        if (sx + width >= -48 && sx <= VIEW_W + 48) {
          drawFn(Math.round(sx));
        }
      }
    }

    _render() {
      const ctx = this.ctx;
      const lvl = this.level;
      if (!lvl) return;

      const worldW = lvl.worldW;
      const camMod = P.wrapX(this.cameraX, worldW);

      ctx.save();
      if (this.shakeTimer > 0) {
        const mag = this.shakeMag * (this.shakeTimer / 0.25);
        ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
      }

      // 1. Parallax world backdrop
      CG.Worlds.drawParallaxBackground(ctx, lvl.world, this.cameraX, VIEW_W, VIEW_H, this.time, lvl.isBonus);

      // 2. Vertical Pillars (for Iguanas)
      const pillarTile = CG.Sprites.specialTiles.pillar;
      for (const pil of lvl.pillars) {
        this._forWrappedPositions(pil.x, pil.w, camMod, worldW, (sx) => {
          for (let py = pil.y; py < pil.y + pil.h; py += 16) {
            const segH = Math.min(16, pil.y + pil.h - py);
            ctx.drawImage(pillarTile, 0, 0, 20, segH, sx, Math.round(py), pil.w, segH);
          }
          ctx.strokeStyle = '#121024';
          ctx.lineWidth = 1;
          ctx.strokeRect(sx + 0.5, pil.y + 0.5, pil.w - 1, pil.h - 1);
        });
      }

      // 3. Platforms (world tiles, ice, moving brass, animated conveyor belts)
      const worldTile = CG.Sprites.getWorldTile(`w${lvl.world.id}_p`, lvl.world.tile);
      const floorTile = CG.Sprites.getWorldTile(`w${lvl.world.id}_f`, lvl.world.floor);
      const iceTile = CG.Sprites.specialTiles.ice;
      const movingTile = CG.Sprites.specialTiles.moving;

      for (const plat of lvl.platforms) {
        if (plat.type === 'floor') {
          const offset = -(Math.round(camMod) % 32);
          for (let x = offset - 32; x < VIEW_W + 32; x += 32) {
            ctx.drawImage(floorTile, x, plat.y);
            ctx.drawImage(floorTile, x, plat.y + 16);
          }
          continue;
        }

        this._forWrappedPositions(plat.x, plat.w, camMod, worldW, (sx) => {
          const py = Math.round(plat.y);
          if (plat.type === 'conveyor') {
            this._drawConveyor(ctx, sx, py, plat.w, plat.h, plat.conveyorSpeed);
          } else {
            const tile = plat.type === 'ice' ? iceTile : plat.type === 'moving' ? movingTile : worldTile;
            for (let dx = 0; dx < plat.w; dx += 32) {
              const segW = Math.min(32, plat.w - dx);
              ctx.drawImage(tile, 0, 0, segW, 16, sx + dx, py, segW, plat.h);
            }
            ctx.fillStyle = '#0D0C1D';
            ctx.fillRect(sx, py, 2, plat.h);
            ctx.fillRect(sx + plat.w - 2, py, 2, plat.h);
          }
        });
      }

      // 4. Springs
      for (const s of lvl.springs) {
        const spr = s.boingTimer > 0 ? CG.Sprites.springBoing : CG.Sprites.springIdle;
        this._forWrappedPositions(s.x, s.w, camMod, worldW, (sx) => {
          ctx.drawImage(spr, sx, Math.round(s.y - 4));
        });
      }

      // 5. Enemy Spawn Doors
      for (const sd of lvl.spawnDoors) {
        const spr = sd.warnTimer > 0 ? CG.Sprites.spawnDoorWarn : CG.Sprites.spawnDoorIdle;
        this._forWrappedPositions(sd.x, sd.w, camMod, worldW, (sx) => {
          ctx.drawImage(spr, sx, Math.round(sd.y));
        });
      }

      // 6. Exit Door
      if (lvl.exitDoor) {
        const d = lvl.exitDoor;
        const glow = this.chain.length > 0;
        const spr = glow ? CG.Sprites.exitDoorOpen : CG.Sprites.exitDoorClosed;
        this._forWrappedPositions(d.x, d.w, camMod, worldW, (sx) => {
          if (glow) {
            ctx.fillStyle = `rgba(255, 228, 92, ${0.18 + Math.sin(this.time * 8) * 0.08})`;
            ctx.beginPath();
            ctx.arc(sx + d.w * 0.5, d.y + 30, 34, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.drawImage(spr, sx, Math.round(d.y));
        });
      }

      // 7. Ground Throwable Props
      for (const prop of this.props) {
        if (!prop.active) continue;
        const spr = CG.Sprites.props[prop.kind];
        const bob = Math.sin(this.time * 5 + prop.id) * 2;
        this._forWrappedPositions(prop.x, prop.w, camMod, worldW, (sx) => {
          ctx.drawImage(spr, sx - 2, Math.round(prop.y - 2 + bob));
        });
      }

      // 8. Chicks (waiting, wandering, trailing chain, bonus bouncing)
      for (const c of this.chicks) {
        if (c.state === 'rescued') continue;
        const bank = c.kind === 'wandering' ? CG.Sprites.chickGreen : CG.Sprites.chickYellow;
        const frame = Math.floor(c.hopTimer) % 2 === 0
          ? (c.kind === 'wandering' ? bank.idle : bank.idle)
          : (c.kind === 'wandering' ? bank.run : bank.hop);
        const spr = c.dir >= 0 ? frame.right : frame.left;
        const bounce = c.state === 'waiting' && c.kind === 'standard' ? Math.abs(Math.sin(c.hopTimer)) * 3 : 0;
        this._forWrappedPositions(c.x, c.w, camMod, worldW, (sx) => {
          ctx.drawImage(spr, sx - 2, Math.round(c.y - 2 - bounce));
        });
      }

      // 9. Enemies (Cats & Wall-Climbing Iguanas)
      for (const e of this.enemies) {
        if (e.state === 'respawning') continue;
        this._forWrappedPositions(e.x, e.w, camMod, worldW, (sx) => {
          const sy = Math.round(e.y);
          if (e.kind === 'cat') {
            let set = Math.floor(e.animTimer) % 2 === 0 ? CG.Sprites.cat.walk1 : CG.Sprites.cat.walk2;
            if (e.state === 'ko') set = CG.Sprites.cat.ko;
            else if (!e.onGround || e.crouchTimer > 0) set = CG.Sprites.cat.leap;
            const spr = e.facing >= 0 ? set.right : set.left;

            ctx.save();
            ctx.translate(sx + e.w * 0.5, sy + e.h * 0.5);
            if (e.state === 'ko') ctx.rotate(e.koRot);
            else if (e.crouchTimer > 0) ctx.scale(1.12, 0.85);
            ctx.drawImage(spr, -16, -16);
            ctx.restore();
          } else {
            const set = Math.floor(e.animTimer) % 2 === 0 ? CG.Sprites.iguana.crawl1 : CG.Sprites.iguana.crawl2;
            const spr = e.facing >= 0 ? set.right : set.left;
            ctx.save();
            ctx.translate(sx + e.w * 0.5, sy + e.h * 0.5);
            ctx.rotate(e.state === 'ko' ? e.koRot : e.angle);
            ctx.drawImage(spr, -16, -14);
            ctx.restore();
          }
        });
      }

      // 10. Hero Bird Player
      const p = this.player;
      const blinkHide = p.invulnTimer > 0 && Math.floor(this.time * 18) % 2 === 0 && this.mode === 'playing';
      if (!blinkHide) {
        let birdSet = CG.Sprites.bird.idle;
        if (!p.onGround) {
          birdSet = p.vy < 0 ? CG.Sprites.bird.jump : CG.Sprites.bird.fall;
        } else if (Math.abs(p.vx) > 22) {
          birdSet = Math.floor(p.animTimer) % 2 === 0 ? CG.Sprites.bird.run1 : CG.Sprites.bird.run2;
        }
        const birdSpr = p.facing >= 0 ? birdSet.right : birdSet.left;
        this._forWrappedPositions(p.x, p.w, camMod, worldW, (sx) => {
          ctx.drawImage(birdSpr, sx - 4, Math.round(p.y - 4));
          // Show held prop tucked cleanly in front/above bird
          if (p.heldProp) {
            const pSpr = CG.Sprites.props[p.heldProp];
            const ox = p.facing >= 0 ? 14 : -14;
            ctx.drawImage(pSpr, sx + ox, Math.round(p.y - 8));
          }
        });
      }

      // 11. Thrown Projectiles
      for (const pr of this.projectiles) {
        const spr = CG.Sprites.props[pr.kind];
        this._forWrappedPositions(pr.x, pr.w, camMod, worldW, (sx) => {
          ctx.save();
          ctx.translate(sx + 9, Math.round(pr.y + 9));
          ctx.rotate(pr.rot);
          ctx.drawImage(spr, -12, -12);
          ctx.restore();
        });
      }

      // 12. Particles
      for (const pt of this.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        this._forWrappedPositions(pt.x, pt.size, camMod, worldW, (sx) => {
          ctx.fillRect(sx, Math.round(pt.y), pt.size, pt.size);
        });
      }
      ctx.globalAlpha = 1;

      // 13. Floating Score & Combo Popups
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      for (const pop of this.popups) {
        ctx.globalAlpha = Math.min(1, (pop.life / pop.maxLife) * 1.4);
        this._forWrappedPositions(pop.x, 40, camMod, worldW, (sx) => {
          ctx.fillStyle = '#0D0B1A';
          ctx.fillText(pop.text, sx + 1, Math.round(pop.y + 1));
          ctx.fillStyle = pop.color;
          ctx.fillText(pop.text, sx, Math.round(pop.y));
        });
      }
      ctx.globalAlpha = 1;

      // 14. Mini Radar Bar at top-center showing Exit Door + Remaining Chicks on the wrap ring
      if (this.mode === 'playing' && !lvl.isBonus) {
        this._drawMiniRadar(ctx, lvl);
      }

      // 15. Stage Start Banner
      if (this.bannerTimer > 0 && this.mode === 'playing') {
        const alpha = Math.min(1, this.bannerTimer * 1.8);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = 'rgba(13, 11, 32, 0.82)';
        ctx.fillRect(VIEW_W * 0.5 - 190, VIEW_H * 0.5 - 34, 380, 58);
        ctx.strokeStyle = lvl.world.accent;
        ctx.lineWidth = 2;
        ctx.strokeRect(VIEW_W * 0.5 - 190, VIEW_H * 0.5 - 34, 380, 58);

        ctx.textAlign = 'center';
        ctx.font = 'bold 15px monospace';
        ctx.fillStyle = '#FFE44D';
        ctx.fillText(this.bannerText, VIEW_W * 0.5, VIEW_H * 0.5 - 10);
        ctx.font = 'bold 11px monospace';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(this.bannerSub, VIEW_W * 0.5, VIEW_H * 0.5 + 11);
        ctx.restore();
      }

      ctx.restore();
    }

    _drawConveyor(ctx, sx, sy, w, h, speed) {
      ctx.fillStyle = '#2B2F4A';
      ctx.fillRect(sx, sy, w, h);
      ctx.fillStyle = '#FF9933';
      ctx.fillRect(sx, sy, w, 3);
      ctx.fillStyle = '#151829';
      ctx.fillRect(sx, sy + h - 3, w, 3);

      // Animated scrolling directional chevrons
      const dir = speed >= 0 ? 1 : -1;
      const shift = (((this.time * speed * 0.7) % 16) + 16) % 16;
      ctx.fillStyle = '#FFE047';
      for (let x = sx + shift - 16; x < sx + w; x += 16) {
        if (x < sx + 2 || x > sx + w - 8) continue;
        if (dir > 0) {
          ctx.fillRect(x, sy + 5, 4, 2);
          ctx.fillRect(x + 2, sy + 7, 4, 2);
          ctx.fillRect(x, sy + 9, 4, 2);
        } else {
          ctx.fillRect(x + 2, sy + 5, 4, 2);
          ctx.fillRect(x, sy + 7, 4, 2);
          ctx.fillRect(x + 2, sy + 9, 4, 2);
        }
      }
      ctx.strokeStyle = '#0D0C1D';
      ctx.strokeRect(sx + 0.5, sy + 0.5, w - 1, h - 1);
    }

    _drawMiniRadar(ctx, lvl) {
      const rw = 160;
      const rh = 10;
      const rx = VIEW_W * 0.5 - rw * 0.5;
      const ry = 36;
      ctx.fillStyle = 'rgba(13, 11, 30, 0.55)';
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = 1;
      ctx.strokeRect(rx, ry, rw, rh);

      const scale = rw / lvl.worldW;
      // Exit door marker (cyan/gold)
      if (lvl.exitDoor) {
        ctx.fillStyle = '#3DF2FF';
        ctx.fillRect(rx + lvl.exitDoor.x * scale - 2, ry + 1, 4, rh - 2);
      }
      // Uncollected chick dots (yellow / green)
      for (const c of this.chicks) {
        if (c.state === 'rescued' || c.state === 'following') continue;
        ctx.fillStyle = c.kind === 'wandering' ? '#52EB7A' : '#FFE44D';
        ctx.fillRect(rx + c.x * scale - 1.5, ry + 3, 3, 4);
      }
      // Player dot (white + bright blue)
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(rx + this.player.x * scale - 2, ry + 2, 4, 6);
    }
  }

  CG.Engine = GameEngine;
})();
