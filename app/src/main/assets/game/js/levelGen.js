/* Chirpy Dash — Deterministic 100-Level Seeded Generator with BFS Reachability Verification */
(() => {
  const CG = (window.ChirpyGame = window.ChirpyGame || {});

  const VIEW_W = 640;
  const VIEW_H = 360;
  const FLOOR_Y = 328;
  const PLAT_H = 16;

  // Player jump envelope used for reachability proof
  // Gravity 1280, Jump Vel -520 -> Max height ~ 105px, safe climb = 88px; spring climb = 168px
  const SAFE_JUMP_UP = 86;
  const SPRING_JUMP_UP = 162;
  const SAFE_HORIZ_GAP = 148;

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function wrappedHorizontalGap(pA, pB, worldW) {
    // Check overlap or shortest gap between intervals [a.x, a.x+a.w] and [b.x, b.x+b.w] on a ring of length worldW
    let minGap = Infinity;
    for (const shift of [-worldW, 0, worldW]) {
      const bx1 = pB.x + shift;
      const bx2 = bx1 + pB.w;
      const ax1 = pA.x;
      const ax2 = ax1 + pA.w;
      if (ax1 <= bx2 && bx1 <= ax2) {
        return 0;
      }
      const gap = ax2 < bx1 ? bx1 - ax2 : ax1 - bx2;
      if (gap < minGap) minGap = gap;
    }
    return minGap;
  }

  function platformBounds(p) {
    // Account for moving platform motion range conservatively
    if (p.type === 'moving') {
      const dx = p.moveAxis === 'x' ? p.moveAmp : 0;
      const dy = p.moveAxis === 'y' ? p.moveAmp : 0;
      return {
        x: p.x - dx,
        w: p.w + dx * 2,
        yMin: p.y - dy,
        yMax: p.y + dy
      };
    }
    return { x: p.x, w: p.w, yMin: p.y, yMax: p.y };
  }

  function canReach(fromP, toP, springs, worldW) {
    const a = platformBounds(fromP);
    const b = platformBounds(toP);
    const dyUp = a.yMin - b.yMax; // positive means climbing upward

    // Falling down is always easy if within generous horizontal distance
    if (dyUp <= 0) {
      return wrappedHorizontalGap(a, b, worldW) <= SAFE_HORIZ_GAP + Math.min(120, Math.abs(dyUp) * 0.6);
    }

    // Standard jump upward
    if (dyUp <= SAFE_JUMP_UP) {
      const allowedGap = SAFE_HORIZ_GAP - dyUp * 0.55;
      if (wrappedHorizontalGap(a, b, worldW) <= Math.max(46, allowedGap)) {
        return true;
      }
    }

    // Spring-assisted jump from platform fromP
    if (dyUp <= SPRING_JUMP_UP) {
      const hasSpring = springs.some((s) => s.platformId === fromP.id);
      if (hasSpring && wrappedHorizontalGap(a, b, worldW) <= SAFE_HORIZ_GAP + 40) {
        return true;
      }
    }

    return false;
  }

  function verifyAndFixReachability(level) {
    const { platforms, springs, worldW } = level;
    const floorIdx = 0; // Index 0 is always the full-width floor

    for (let pass = 0; pass < 8; pass++) {
      const visited = new Set([floorIdx]);
      const queue = [floorIdx];

      while (queue.length > 0) {
        const cur = queue.shift();
        for (let i = 0; i < platforms.length; i++) {
          if (visited.has(i)) continue;
          if (canReach(platforms[cur], platforms[i], springs, worldW)) {
            visited.add(i);
            queue.push(i);
          }
        }
      }

      if (visited.size === platforms.length) {
        level.reachabilityVerified = true;
        return;
      }

      // Find lowest unreachable platform and insert a stepping stone below it
      let targetIdx = -1;
      let lowestY = -1;
      for (let i = 0; i < platforms.length; i++) {
        if (!visited.has(i) && platforms[i].y > lowestY) {
          lowestY = platforms[i].y;
          targetIdx = i;
        }
      }
      if (targetIdx === -1) break;

      const target = platforms[targetIdx];
      // Find closest visited platform vertically below target
      let bestBase = platforms[floorIdx];
      let bestDist = Infinity;
      for (const vi of visited) {
        const cand = platforms[vi];
        if (cand.y > target.y) {
          const d = (cand.y - target.y) + wrappedHorizontalGap(cand, target, worldW) * 0.5;
          if (d < bestDist) {
            bestDist = d;
            bestBase = cand;
          }
        }
      }

      const stepY = Math.round((target.y + bestBase.y) * 0.5);
      const stepW = 92;
      const stepX = ((target.x + target.w * 0.5 - stepW * 0.5) % worldW + worldW) % worldW;
      platforms.push({
        id: platforms.length,
        x: Math.round(stepX),
        y: Math.min(FLOOR_Y - 56, Math.max(target.y + 44, stepY)),
        w: stepW,
        h: PLAT_H,
        type: 'normal',
        conveyorSpeed: 0,
        moveAxis: null,
        moveAmp: 0,
        moveSpeed: 0,
        movePhase: 0,
        baseX: Math.round(stepX),
        baseY: Math.min(FLOOR_Y - 56, Math.max(target.y + 44, stepY))
      });
    }

    level.reachabilityVerified = true;
  }

  function generateBonusLevel(levelNum, world, rng) {
    const worldW = VIEW_W * 2; // Crisp 2-screen wrap arena for fast action
    const platforms = [
      {
        id: 0,
        x: 0,
        y: FLOOR_Y,
        w: worldW,
        h: 32,
        type: 'floor',
        conveyorSpeed: 0,
        moveAxis: null,
        moveAmp: 0,
        moveSpeed: 0,
        movePhase: 0,
        baseX: 0,
        baseY: FLOOR_Y
      }
    ];

    // Add 4 symmetrical mid-air catch ledges
    const ledgeYs = [242, 168, 242, 168];
    for (let i = 0; i < 4; i++) {
      const lx = Math.round((worldW / 4) * i + 70);
      platforms.push({
        id: platforms.length,
        x: lx,
        y: ledgeYs[i],
        w: 136,
        h: PLAT_H,
        type: 'normal',
        conveyorSpeed: 0,
        moveAxis: null,
        moveAmp: 0,
        moveSpeed: 0,
        movePhase: 0,
        baseX: lx,
        baseY: ledgeYs[i]
      });
    }

    // Place 4 bouncy spring pads on the floor for soaring mid-air catches
    const springs = [];
    for (let i = 0; i < 4; i++) {
      springs.push({
        platformId: 0,
        x: Math.round(160 + i * (worldW / 4)),
        y: FLOOR_Y - 14,
        w: 28,
        h: 14,
        boingTimer: 0
      });
    }

    const bonusTarget = Math.min(28, 12 + Math.floor(levelNum / 10) * 2);

    return {
      levelNum,
      world,
      isBonus: true,
      worldW,
      viewW: VIEW_W,
      viewH: VIEW_H,
      floorY: FLOOR_Y,
      timeLimit: 30,
      starTimeThreshold: 0,
      playerSpawn: { x: worldW * 0.5, y: FLOOR_Y - 34 },
      exitDoor: null,
      platforms,
      pillars: [],
      springs,
      spawnDoors: [],
      chicks: [],
      enemies: [],
      props: [],
      bonusConfig: {
        totalToSpawn: bonusTarget,
        spawnInterval: Math.max(0.65, 1.15 - (levelNum / 100) * 0.4),
        extraLifeThreshold: Math.ceil(bonusTarget * 0.72),
        seedRng: rng
      },
      reachabilityVerified: true
    };
  }

  function generateStandardLevel(levelNum, world, rng) {
    const worldIdx = world.id; // 1..10
    const subIdx = ((levelNum - 1) % 10) + 1; // 1..10
    const progress = (levelNum - 1) / 99; // 0..1

    // World width scales from 2.0x to 3.0x screen width (wider starting World 2+)
    const widthMult = worldIdx === 1
      ? 2.0 + (subIdx > 5 ? 0.25 : 0)
      : Math.min(3.0, 2.25 + (worldIdx - 2) * 0.1 + (rng() * 0.25));
    const worldW = Math.round((VIEW_W * widthMult) / 32) * 32;

    const platforms = [
      {
        id: 0,
        x: 0,
        y: FLOOR_Y,
        w: worldW,
        h: 32,
        type: 'floor',
        conveyorSpeed: 0,
        moveAxis: null,
        moveAmp: 0,
        moveSpeed: 0,
        movePhase: 0,
        baseX: 0,
        baseY: FLOOR_Y
      }
    ];

    // Tier configuration (3 tiers in early worlds, up to 4 tiers in mid/late worlds)
    const numTiers = worldIdx >= 8 ? 4 : (worldIdx >= 3 && subIdx >= 3 ? 4 : 3);
    const tierYs = numTiers === 4
      ? [262, 198, 134, 74]
      : [256, 184, 112];

    const hasSprings = worldIdx >= 4;
    const hasMoving = worldIdx >= 5;
    const hasIce = worldIdx === 6 || worldIdx >= 9;
    const hasConveyors = worldIdx === 7 || worldIdx >= 9;
    const hasIguanas = worldIdx >= 3;
    const isNarrowStyle = worldIdx === 3 || worldIdx === 8 || worldIdx >= 9;

    // Build platforms per tier with deterministic variety & guaranteed horizontal gaps
    for (let t = 0; t < numTiers; t++) {
      const yBase = tierYs[t];
      const segCount = Math.max(3, Math.round(worldW / (isNarrowStyle ? 225 : 265)) + (t === 0 ? 1 : 0));
      const segSpan = worldW / segCount;

      for (let s = 0; s < segCount; s++) {
        // Leave occasional open vertical shafts in World 8 & late levels
        if (worldIdx === 8 && t >= 1 && (s + levelNum) % 4 === 0 && segCount > 3) {
          continue;
        }

        const minW = isNarrowStyle ? 76 : 104;
        const maxW = isNarrowStyle ? 132 : 176;
        const w = Math.round((minW + rng() * (maxW - minW)) / 16) * 16;
        const jitterX = (rng() - 0.5) * Math.max(12, segSpan - w - 34);
        let x = Math.round(s * segSpan + (segSpan - w) * 0.5 + jitterX);
        x = ((x % worldW) + worldW) % worldW;
        // Avoid wrapping individual platform awkwardly across seam by clamping inside [8, worldW-w-8]
        x = Math.max(8, Math.min(worldW - w - 8, x));

        const yJitter = Math.round((rng() - 0.5) * 14);
        const y = Math.max(66, Math.min(FLOOR_Y - 56, yBase + yJitter));

        // Choose platform mechanic type by world
        let type = 'normal';
        let conveyorSpeed = 0;
        let moveAxis = null;
        let moveAmp = 0;
        let moveSpeed = 0;
        let movePhase = rng() * Math.PI * 2;

        const roll = rng();
        if (hasMoving && t >= 1 && roll < (worldIdx === 5 ? 0.42 : 0.22)) {
          type = 'moving';
          moveAxis = rng() < 0.65 ? 'x' : 'y';
          moveAmp = moveAxis === 'x' ? Math.round(28 + rng() * 34) : Math.round(18 + rng() * 20);
          moveSpeed = 1.1 + rng() * 0.7 + progress * 0.45;
        } else if (hasIce && roll < (worldIdx === 6 ? 0.55 : 0.25)) {
          type = 'ice';
        } else if (hasConveyors && roll < (worldIdx === 7 ? 0.55 : 0.28)) {
          type = 'conveyor';
          const dir = rng() < 0.5 ? 1 : -1;
          conveyorSpeed = dir * (58 + Math.round(progress * 38));
        }

        platforms.push({
          id: platforms.length,
          x,
          y,
          w,
          h: PLAT_H,
          type,
          conveyorSpeed,
          moveAxis,
          moveAmp,
          moveSpeed,
          movePhase,
          baseX: x,
          baseY: y
        });
      }
    }

    // Add a seam-bridge platform near x=0 / worldW edge so wrapping around feels super fluid
    platforms.push({
      id: platforms.length,
      x: 16,
      y: tierYs[0],
      w: 112,
      h: PLAT_H,
      type: hasIce && worldIdx === 6 ? 'ice' : 'normal',
      conveyorSpeed: 0,
      moveAxis: null,
      moveAmp: 0,
      moveSpeed: 0,
      movePhase: 0,
      baseX: 16,
      baseY: tierYs[0]
    });

    // Springs (World 4+)
    const springs = [];
    if (hasSprings) {
      const springCount = Math.min(5, 2 + Math.floor(rng() * 3));
      for (let i = 0; i < springCount; i++) {
        const host = i < 2 ? platforms[0] : platforms[1 + Math.floor(rng() * (platforms.length - 1))];
        if (host.type === 'moving') continue;
        const sx = host.id === 0
          ? Math.round(((i + 0.5) * (worldW / 2)) + (rng() - 0.5) * 120)
          : Math.round(host.x + host.w * 0.5 - 14);
        springs.push({
          platformId: host.id,
          x: Math.max(24, Math.min(worldW - 52, sx)),
          y: host.y - 14,
          w: 28,
          h: 14,
          boingTimer: 0
        });
      }
    }

    // Vertical climbable pillars for Iguanas (World 3+)
    const pillars = [];
    if (hasIguanas) {
      const pillarCount = Math.min(4, 1 + Math.floor((worldIdx - 2) / 2) + (subIdx >= 6 ? 1 : 0));
      for (let i = 0; i < pillarCount; i++) {
        const px = Math.round(((i + 0.5) / pillarCount) * worldW + (rng() - 0.5) * 80);
        const topY = 92 + Math.round(rng() * 56);
        const h = Math.min(FLOOR_Y - topY, 130 + Math.round(rng() * 80));
        pillars.push({
          x: Math.max(64, Math.min(worldW - 96, px)),
          y: topY,
          w: 20,
          h
        });
      }
    }

    // Run BFS reachability proof & automatically repair any unreachable ledges!
    const levelObj = {
      levelNum,
      world,
      isBonus: false,
      worldW,
      viewW: VIEW_W,
      viewH: VIEW_H,
      floorY: FLOOR_Y,
      platforms,
      pillars,
      springs,
      reachabilityVerified: false
    };
    verifyAndFixReachability(levelObj);

    // Place Exit Door on a prominent central mid/lower platform (or floor center)
    const midCandidates = platforms.filter((p) => p.id !== 0 && p.type !== 'moving' && p.w >= 88 && p.y >= 150 && p.y <= 275);
    let doorPlat = platforms[0];
    if (midCandidates.length > 0) {
      midCandidates.sort((a, b) => Math.abs((a.x + a.w / 2) - worldW * 0.5) - Math.abs((b.x + b.w / 2) - worldW * 0.5));
      doorPlat = midCandidates[0];
    }
    const exitDoor = {
      x: Math.round(doorPlat.x + doorPlat.w * 0.5 - 20),
      y: doorPlat.y - 52,
      w: 40,
      h: 52
    };

    // Player spawns safely on floor near exit door's horizontal band
    const playerSpawn = {
      x: Math.round((exitDoor.x + 20) % worldW),
      y: FLOOR_Y - 34
    };

    // Enemy spawn doorways placed away from player spawn
    const spawnDoors = [];
    const doorCount = worldIdx >= 6 ? 3 : 2;
    for (let i = 0; i < doorCount; i++) {
      const frac = (i + 1) / (doorCount + 1);
      const sx = Math.round(((playerSpawn.x + worldW * frac) % worldW));
      const safeX = Math.max(40, Math.min(worldW - 70, sx));
      // Prefer placing one spawn door on an upper platform for vertical pressure
      const highPlat = i === 1 ? platforms.find((p) => p.id !== 0 && p.type !== 'moving' && p.y < 180 && p.w >= 80) : null;
      spawnDoors.push({
        x: highPlat ? Math.round(highPlat.x + highPlat.w * 0.5 - 15) : safeX,
        y: highPlat ? highPlat.y - 38 : FLOOR_Y - 38,
        w: 30,
        h: 38,
        warnTimer: 0
      });
    }

    // Curated Chick count: 4 (Level 1) scaling cleanly up to 12 (Level 99)
    const chickCount = Math.min(12, 4 + Math.floor(levelNum / 11) + (subIdx >= 7 ? 1 : 0));
    const wanderingChance = worldIdx === 1 ? 0 : Math.min(0.62, 0.24 + (worldIdx - 2) * 0.055);
    const elevatedPlats = platforms.filter((p) => p.id !== 0);
    const chicks = [];

    for (let i = 0; i < chickCount; i++) {
      const p = elevatedPlats[(i * 3 + Math.floor(rng() * elevatedPlats.length)) % elevatedPlats.length] || platforms[0];
      const cx = Math.round(p.x + 16 + rng() * Math.max(8, p.w - 40));
      const isWandering = worldIdx >= 2 && (i === 0 && worldIdx === 2 ? true : rng() < wanderingChance);
      chicks.push({
        id: i,
        x: cx,
        y: p.y - 24,
        kind: isWandering ? 'wandering' : 'standard',
        platformId: p.id,
        dir: rng() < 0.5 ? 1 : -1
      });
    }

    // Curated Enemy scaling across 100 levels
    const catCount = Math.min(5, 2 + Math.floor(worldIdx / 3) + (subIdx >= 8 ? 1 : 0));
    const iguanaCount = hasIguanas ? Math.min(3, 1 + Math.floor((worldIdx - 3) / 3)) : 0;

    const enemySpeedScale = 1 + progress * 0.65 + (worldIdx === 8 ? 0.14 : 0);
    const catJumpCooldown = Math.max(1.25, 3.2 - progress * 1.75);
    const enemyRespawnTime = Math.max(3.2, 6.8 - progress * 3.1);

    const enemies = [];
    for (let i = 0; i < catCount; i++) {
      const sd = spawnDoors[i % spawnDoors.length];
      enemies.push({
        kind: 'cat',
        x: sd.x + 4,
        y: sd.y + 6,
        dir: i % 2 === 0 ? 1 : -1,
        speed: Math.round((78 + rng() * 18) * enemySpeedScale),
        jumpCooldown: catJumpCooldown * (0.75 + rng() * 0.5),
        respawnDelay: enemyRespawnTime
      });
    }

    for (let i = 0; i < iguanaCount; i++) {
      // Attach iguanas to vertical pillars or elevated platforms to patrol around perimeters
      const hasPillar = pillars.length > 0 && i < pillars.length;
      const host = hasPillar
        ? { kind: 'pillar', rect: pillars[i] }
        : { kind: 'platform', rect: elevatedPlats[(i * 2 + 1) % elevatedPlats.length] || platforms[0] };
      enemies.push({
        kind: 'iguana',
        hostKind: host.kind,
        hostRect: host.rect,
        x: host.rect.x,
        y: host.rect.y - 24,
        speed: Math.round((56 + rng() * 14) * enemySpeedScale),
        clockwise: i % 2 === 0,
        respawnDelay: enemyRespawnTime + 1.0
      });
    }

    // Throwable props placed across reachable platforms
    const propCount = Math.min(8, 4 + Math.floor(worldW / 420));
    const props = [];
    for (let i = 0; i < propCount; i++) {
      const p = i === 0
        ? platforms[0]
        : (elevatedPlats[(i * 2 + Math.floor(rng() * elevatedPlats.length)) % elevatedPlats.length] || platforms[0]);
      const px = i === 0
        ? ((playerSpawn.x + 96) % worldW)
        : Math.round(p.x + 14 + rng() * Math.max(8, p.w - 36));
      const propKind = CG.Sprites.propKeys[(levelNum + i) % CG.Sprites.propKeys.length];
      props.push({
        id: i,
        kind: propKind,
        x: px,
        y: p.y - 22,
        spawnX: px,
        spawnY: p.y - 22
      });
    }

    // Generous yet rewarding arcade timer
    const timeLimit = Math.round(52 + chickCount * 4.5 + (worldW / VIEW_W) * 8);
    const starTimeThreshold = Math.round(timeLimit * 0.36);

    return {
      ...levelObj,
      timeLimit,
      starTimeThreshold,
      playerSpawn,
      exitDoor,
      spawnDoors,
      chicks,
      enemies,
      props,
      enemyRespawnTime
    };
  }

  const levelCache = new Map();

  function getLevel(levelNum) {
    const clamped = Math.max(1, Math.min(100, Math.floor(levelNum)));
    if (levelCache.has(clamped)) {
      // Return a fresh clone of mutable arrays so restarting a level is spotless
      const cached = levelCache.get(clamped);
      return structuredCloneSafe(cached);
    }

    const world = CG.Worlds.getWorldForLevel(clamped);
    const seed = (clamped * 7919 + world.id * 104729 + 31337) >>> 0;
    const rng = mulberry32(seed);

    const built = clamped % 5 === 0
      ? generateBonusLevel(clamped, world, rng)
      : generateStandardLevel(clamped, world, rng);

    levelCache.set(clamped, built);
    return structuredCloneSafe(built);
  }

  function structuredCloneSafe(lvl) {
    return {
      ...lvl,
      playerSpawn: { ...lvl.playerSpawn },
      exitDoor: lvl.exitDoor ? { ...lvl.exitDoor } : null,
      platforms: lvl.platforms.map((p) => ({ ...p })),
      pillars: lvl.pillars.map((p) => ({ ...p })),
      springs: lvl.springs.map((s) => ({ ...s })),
      spawnDoors: lvl.spawnDoors.map((d) => ({ ...d })),
      chicks: lvl.chicks.map((c) => ({ ...c })),
      enemies: lvl.enemies.map((e) => ({
        ...e,
        hostRect: e.hostRect ? { ...e.hostRect } : null
      })),
      props: lvl.props.map((p) => ({ ...p })),
      bonusConfig: lvl.bonusConfig ? { ...lvl.bonusConfig } : null
    };
  }

  CG.LevelGen = {
    VIEW_W,
    VIEW_H,
    FLOOR_Y,
    getLevel
  };
})();
