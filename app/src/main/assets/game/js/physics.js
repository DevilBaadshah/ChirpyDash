/* Chirpy Dash — Wrap-Around Physics, Collision & Surface Helpers */
(() => {
  const CG = (window.ChirpyGame = window.ChirpyGame || {});

  const GRAVITY = 1280;
  const MAX_FALL_SPEED = 560;
  const JUMP_VELOCITY = -515;
  const SPRING_VELOCITY = -675;
  const COYOTE_TIME = 0.11;
  const JUMP_BUFFER_TIME = 0.125;

  function wrapX(x, worldW) {
    const m = x % worldW;
    return m < 0 ? m + worldW : m;
  }

  function wrappedDeltaX(fromX, toX, worldW) {
    let d = toX - fromX;
    const half = worldW * 0.5;
    if (d > half) d -= worldW;
    if (d < -half) d += worldW;
    return d;
  }

  function aabbOverlapWrapped(a, b, worldW) {
    if (a.y >= b.y + b.h || a.y + a.h <= b.y) return false;
    const acx = a.x + a.w * 0.5;
    const bcx = b.x + b.w * 0.5;
    const dx = Math.abs(wrappedDeltaX(acx, bcx, worldW));
    return dx < (a.w + b.w) * 0.5;
  }

  function updateMovingPlatforms(platforms, time, worldW) {
    for (const p of platforms) {
      p.dx = 0;
      p.dy = 0;
      if (p.type !== 'moving') continue;
      const prevX = p.x;
      const prevY = p.y;
      const offset = Math.sin(time * p.moveSpeed + p.movePhase) * p.moveAmp;
      if (p.moveAxis === 'x') {
        p.x = wrapX(p.baseX + offset, worldW);
      } else {
        p.y = p.baseY + offset;
      }
      p.dx = wrappedDeltaX(prevX, p.x, worldW);
      p.dy = p.y - prevY;
    }
  }

  function horizontalIntervalOverlap(ax, aw, bx, bw, worldW) {
    const acx = ax + aw * 0.5;
    const bcx = bx + bw * 0.5;
    return Math.abs(wrappedDeltaX(acx, bcx, worldW)) < (aw + bw) * 0.5;
  }

  /**
   * Resolves vertical landing on floor and one-way platforms (Flicky jump-through style).
   * Returns the platform landed on, or null.
   */
  function resolveVerticalPlatforms(entity, prevBottom, platforms, worldW) {
    if (entity.vy < 0) return null;

    const newBottom = entity.y + entity.h;
    let bestPlat = null;
    let bestY = Infinity;

    for (const p of platforms) {
      const pTop = p.y;
      const pPrevTop = pTop - (p.dy || 0);
      // Must have been at or above platform top (with tiny tolerance) and now at/below it
      const wasAbove = prevBottom <= pPrevTop + 8;
      const nowReached = newBottom >= pTop - 1;
      if (!wasAbove || !nowReached) continue;

      if (p.type === 'floor' || horizontalIntervalOverlap(entity.x + 2, entity.w - 4, p.x, p.w, worldW)) {
        if (pTop < bestY) {
          bestY = pTop;
          bestPlat = p;
        }
      }
    }

    if (bestPlat) {
      entity.y = bestPlat.y - entity.h;
      entity.vy = 0;
      return bestPlat;
    }
    return null;
  }

  /**
   * Moves an Iguana continuously along the 4-sided perimeter of its host pillar or platform.
   */
  function stepIguanaPerimeter(ig, dt) {
    const r = ig.hostRect;
    if (!r) return;
    const padX = ig.w * 0.5;
    const padY = ig.h * 0.5;
    const left = r.x - padX;
    const right = r.x + r.w + padX;
    const top = r.y - padY;
    const bottom = r.y + r.h + padY;

    const spanW = right - left;
    const spanH = bottom - top;
    const perim = (spanW + spanH) * 2;
    if (perim <= 0) return;

    ig.perimPos = (ig.perimPos + (ig.clockwise ? 1 : -1) * ig.speed * dt) % perim;
    if (ig.perimPos < 0) ig.perimPos += perim;

    const d = ig.perimPos;
    let cx, cy, angle;
    if (d < spanW) {
      // Top edge (crawling right)
      cx = left + d;
      cy = top;
      angle = 0;
    } else if (d < spanW + spanH) {
      // Right edge (crawling down)
      cx = right;
      cy = top + (d - spanW);
      angle = Math.PI * 0.5;
    } else if (d < spanW * 2 + spanH) {
      // Bottom ceiling edge (crawling left upside-down)
      cx = right - (d - spanW - spanH);
      cy = bottom;
      angle = Math.PI;
    } else {
      // Left edge (crawling up)
      cx = left;
      cy = bottom - (d - spanW * 2 - spanH);
      angle = -Math.PI * 0.5;
    }

    ig.x = cx - ig.w * 0.5;
    ig.y = cy - ig.h * 0.5;
    ig.angle = angle;
    ig.facing = ig.clockwise ? 1 : -1;
  }

  CG.Physics = {
    GRAVITY,
    MAX_FALL_SPEED,
    JUMP_VELOCITY,
    SPRING_VELOCITY,
    COYOTE_TIME,
    JUMP_BUFFER_TIME,
    wrapX,
    wrappedDeltaX,
    aabbOverlapWrapped,
    updateMovingPlatforms,
    horizontalIntervalOverlap,
    resolveVerticalPlatforms,
    stepIguanaPerimeter
  };
})();
