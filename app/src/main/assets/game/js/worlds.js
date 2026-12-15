/* Chirpy Dash — 10 Themed Worlds & Seamless Parallax Backdrop Renderer */
(() => {
  const CG = (window.ChirpyGame = window.ChirpyGame || {});

  const WORLDS = [
    {
      id: 1,
      name: 'Cozy Living Room',
      badge: 'Classic Cats',
      subtitle: 'Wood & brick shelves with playful house cats',
      bgTop: '#36234E',
      bgMid: '#593A6E',
      bgBot: '#7B517D',
      accent: '#FFCB57',
      tile: { top: '#E8A866', main: '#B06A3B', shade: '#6B391E', accent: '#FFD49E', pattern: 'wood' },
      floor: { top: '#D97B4A', main: '#9E482C', shade: '#5C2515', accent: '#F2AE72', pattern: 'brick' },
      backdrop: 'living_room',
      mechanics: ['cats']
    },
    {
      id: 2,
      name: 'Garden Courtyard',
      badge: 'Wandering Chicks',
      subtitle: 'Wide sunlit terraces & cool sunglasses chicks',
      bgTop: '#2D82D6',
      bgMid: '#5BB6F5',
      bgBot: '#B4ECFF',
      accent: '#63EB7A',
      tile: { top: '#63D46A', main: '#33994B', shade: '#1D6133', accent: '#A8F59C', pattern: 'stone' },
      floor: { top: '#D4CCB8', main: '#9C9482', shade: '#615C50', accent: '#EDE7D5', pattern: 'brick' },
      backdrop: 'garden',
      mechanics: ['cats', 'wandering']
    },
    {
      id: 3,
      name: 'Rooftop Alleys',
      badge: 'Wall Iguanas',
      subtitle: 'Sunset skylines & wall-climbing iguanas',
      bgTop: '#241B4D',
      bgMid: '#8F3865',
      bgBot: '#F27C52',
      accent: '#FF6E6E',
      tile: { top: '#A8A3B8', main: '#645F78', shade: '#39354A', accent: '#D9D4EB', pattern: 'brick' },
      floor: { top: '#78738A', main: '#4A465C', shade: '#282536', accent: '#9E99B0', pattern: 'stone' },
      backdrop: 'rooftop',
      mechanics: ['cats', 'wandering', 'iguanas']
    },
    {
      id: 4,
      name: 'Neon Arcade',
      badge: 'Spring Pads',
      subtitle: 'Electric synthwave grid & super bounce springs',
      bgTop: '#0E0A29',
      bgMid: '#241154',
      bgBot: '#4A1878',
      accent: '#3DF2FF',
      tile: { top: '#3DF2FF', main: '#25265E', shade: '#111133', accent: '#FF3DB8', pattern: 'neon' },
      floor: { top: '#FF4BC6', main: '#2E1854', shade: '#150A2B', accent: '#3DF2FF', pattern: 'neon' },
      backdrop: 'arcade',
      mechanics: ['cats', 'wandering', 'iguanas', 'springs']
    },
    {
      id: 5,
      name: 'Clockwork Loft',
      badge: 'Moving Lifts',
      subtitle: 'Turning brass gears & drifting mechanical beams',
      bgTop: '#261812',
      bgMid: '#523420',
      bgBot: '#8C5B32',
      accent: '#FFD059',
      tile: { top: '#F0C05A', main: '#9E6E2B', shade: '#573913', accent: '#FFE49E', pattern: 'gear' },
      floor: { top: '#C48E3D', main: '#7A521E', shade: '#452C0E', accent: '#F0C46B', pattern: 'gear' },
      backdrop: 'clockwork',
      mechanics: ['cats', 'wandering', 'iguanas', 'springs', 'moving']
    },
    {
      id: 6,
      name: 'Ice Conservatory',
      badge: 'Slippery Ice',
      subtitle: 'Aurora glasshouse with gleaming low-friction ledges',
      bgTop: '#0E2447',
      bgMid: '#1C5482',
      bgBot: '#61B7D9',
      accent: '#91F2FF',
      tile: { top: '#BDF7FF', main: '#53B4DE', shade: '#246B96', accent: '#E8FCFF', pattern: 'stone' },
      floor: { top: '#8EE4FA', main: '#3B8FBF', shade: '#1B517A', accent: '#D1F8FF', pattern: 'brick' },
      backdrop: 'ice',
      mechanics: ['cats', 'wandering', 'iguanas', 'springs', 'moving', 'ice']
    },
    {
      id: 7,
      name: 'Toy Factory',
      badge: 'Conveyors',
      subtitle: 'Whirring assembly belts & colorful toy blocks',
      bgTop: '#1F2552',
      bgMid: '#374785',
      bgBot: '#5A6FB3',
      accent: '#FF7052',
      tile: { top: '#FF6B6B', main: '#D63E4D', shade: '#851D2B', accent: '#FFE066', pattern: 'gear' },
      floor: { top: '#FFD447', main: '#C98A1C', shade: '#7A4E0A', accent: '#FFF0A6', pattern: 'brick' },
      backdrop: 'factory',
      mechanics: ['cats', 'wandering', 'iguanas', 'springs', 'moving', 'conveyors']
    },
    {
      id: 8,
      name: 'Haunted Attic',
      badge: 'Vertical Shafts',
      subtitle: 'Moonlit rafters, swift foes & tall vertical climbs',
      bgTop: '#100C24',
      bgMid: '#241B42',
      bgBot: '#3E2E61',
      accent: '#B682FF',
      tile: { top: '#8D7BB5', main: '#514275', shade: '#2B2145', accent: '#C6B3F0', pattern: 'wood' },
      floor: { top: '#6D5C94', main: '#3F325E', shade: '#211936', accent: '#9B87C7', pattern: 'wood' },
      backdrop: 'attic',
      mechanics: ['cats', 'wandering', 'iguanas', 'springs', 'moving', 'shafts']
    },
    {
      id: 9,
      name: 'Skyway Towers',
      badge: 'Mixed Hazards',
      subtitle: 'High-altitude cloud spires mixing every gadget',
      bgTop: '#1C57A8',
      bgMid: '#4C9BE8',
      bgBot: '#FFE0B5',
      accent: '#FFE159',
      tile: { top: '#FFF4DB', main: '#C9B99B', shade: '#82735B', accent: '#FFE17D', pattern: 'palace' },
      floor: { top: '#EDE0C5', main: '#A69579', shade: '#665946', accent: '#FFF3D1', pattern: 'stone' },
      backdrop: 'skyway',
      mechanics: ['cats', 'wandering', 'iguanas', 'springs', 'moving', 'ice', 'conveyors']
    },
    {
      id: 10,
      name: 'Grand Palace',
      badge: 'Mastery Gauntlet',
      subtitle: 'Royal golden halls culminating in Level 100!',
      bgTop: '#2E0921',
      bgMid: '#6B133A',
      bgBot: '#AD244B',
      accent: '#FFE052',
      tile: { top: '#FFE26A', main: '#C98A24', shade: '#7A4B0B', accent: '#FFF6BF', pattern: 'palace' },
      floor: { top: '#FFD04D', main: '#8F1E3F', shade: '#4D0C21', accent: '#FFE994', pattern: 'palace' },
      backdrop: 'palace',
      mechanics: ['cats', 'wandering', 'iguanas', 'springs', 'moving', 'ice', 'conveyors']
    }
  ];

  function getWorldForLevel(levelNum) {
    const idx = Math.max(0, Math.min(9, Math.floor((levelNum - 1) / 10)));
    return WORLDS[idx];
  }

  function formatLevelCode(levelNum) {
    const w = Math.floor((levelNum - 1) / 10) + 1;
    const s = ((levelNum - 1) % 10) + 1;
    return `W${w}-${s}`;
  }

  function drawParallaxBackground(ctx, world, cameraX, viewW, viewH, time, isBonus) {
    // Sky gradient
    const grad = ctx.createLinearGradient(0, 0, 0, viewH);
    if (isBonus) {
      grad.addColorStop(0, '#140E42');
      grad.addColorStop(0.55, '#301E7A');
      grad.addColorStop(1, '#6E2B9E');
    } else {
      grad.addColorStop(0, world.bgTop);
      grad.addColorStop(0.55, world.bgMid);
      grad.addColorStop(1, world.bgBot);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, viewW, viewH);

    if (isBonus) {
      // Bonus festive starfield + rainbow spotlights
      ctx.fillStyle = 'rgba(255, 224, 92, 0.35)';
      for (let i = 0; i < 28; i++) {
        const sx = ((i * 73 - cameraX * 0.25 + time * 18) % (viewW + 40) + viewW + 40) % (viewW + 40) - 20;
        const sy = (i * 47) % (viewH - 40);
        const r = (i % 3) + 1.5;
        ctx.fillRect(sx, sy, r, r);
      }
      ctx.fillStyle = 'rgba(92, 230, 255, 0.08)';
      for (let i = 0; i < 4; i++) {
        const bx = ((i * 210 - cameraX * 0.15) % (viewW + 200) + viewW + 200) % (viewW + 200) - 100;
        ctx.beginPath();
        ctx.moveTo(bx, viewH);
        ctx.lineTo(bx - 55, 0);
        ctx.lineTo(bx + 55, 0);
        ctx.closePath();
        ctx.fill();
      }
      return;
    }

    const type = world.backdrop;
    const p1 = -(cameraX * 0.2);
    const p2 = -(cameraX * 0.45);

    if (type === 'living_room') {
      // Retro wallpaper vertical stripes
      const step = 48;
      const off = ((p1 % step) + step) % step;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      for (let x = off - step; x < viewW + step; x += step) {
        ctx.fillRect(x, 0, 20, viewH);
      }
      // Framed retro wall portraits
      const frameStep = 160;
      const fOff = ((p2 % frameStep) + frameStep) % frameStep;
      for (let x = fOff - frameStep; x < viewW + frameStep; x += frameStep) {
        ctx.fillStyle = '#3B2040';
        ctx.fillRect(x + 20, 44, 54, 42);
        ctx.fillStyle = '#D99B4E';
        ctx.fillRect(x + 23, 47, 48, 36);
        ctx.fillStyle = '#4B79B8';
        ctx.fillRect(x + 26, 50, 42, 30);
        ctx.fillStyle = '#FFE066';
        ctx.fillRect(x + 54, 55, 8, 8);
      }
      // Wainscoting along bottom
      ctx.fillStyle = 'rgba(42, 20, 36, 0.45)';
      ctx.fillRect(0, viewH - 72, viewW, 72);
    } else if (type === 'garden') {
      // Fluffy clouds
      const cStep = 180;
      const cOff = (((p1 + time * 8) % cStep) + cStep) % cStep;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      for (let x = cOff - cStep; x < viewW + cStep; x += cStep) {
        ctx.fillRect(x + 12, 34, 52, 16);
        ctx.fillRect(x + 22, 24, 32, 12);
      }
      // Distant hedges & arches
      const hStep = 128;
      const hOff = ((p2 % hStep) + hStep) % hStep;
      ctx.fillStyle = 'rgba(34, 120, 64, 0.48)';
      for (let x = hOff - hStep; x < viewW + hStep; x += hStep) {
        ctx.fillRect(x, viewH - 96, 94, 96);
        ctx.fillRect(x + 16, viewH - 114, 62, 20);
      }
    } else if (type === 'rooftop') {
      // Sunset city skyline
      const bStep = 110;
      const bOff = ((p1 % bStep) + bStep) % bStep;
      for (let i = -1; i < viewW / bStep + 2; i++) {
        const x = bOff + i * bStep;
        const h = 90 + ((Math.abs(i * 37) % 5) * 24);
        ctx.fillStyle = 'rgba(28, 17, 52, 0.65)';
        ctx.fillRect(x, viewH - h, 88, h);
        ctx.fillStyle = 'rgba(255, 214, 102, 0.42)';
        for (let wy = viewH - h + 14; wy < viewH - 20; wy += 18) {
          ctx.fillRect(x + 12, wy, 10, 8);
          ctx.fillRect(x + 34, wy, 10, 8);
          ctx.fillRect(x + 56, wy, 10, 8);
        }
      }
    } else if (type === 'arcade') {
      // Synthwave horizon grid & pulsing neon bars
      ctx.strokeStyle = 'rgba(61, 242, 255, 0.22)';
      ctx.lineWidth = 1;
      for (let y = 40; y < viewH; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(viewW, y);
        ctx.stroke();
      }
      const gStep = 48;
      const gOff = ((p2 % gStep) + gStep) % gStep;
      for (let x = gOff - gStep; x < viewW + gStep; x += gStep) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, viewH);
        ctx.stroke();
      }
      // Neon diamond accents
      const dStep = 160;
      const dOff = ((p1 % dStep) + dStep) % dStep;
      ctx.fillStyle = 'rgba(255, 61, 184, 0.16)';
      for (let x = dOff - dStep; x < viewW + dStep; x += dStep) {
        ctx.fillRect(x + 40, 68, 28, 28);
      }
    } else if (type === 'clockwork') {
      // Rotating silhouettes of brass gears
      const gStep = 170;
      const gOff = ((p1 % gStep) + gStep) % gStep;
      ctx.strokeStyle = 'rgba(255, 208, 89, 0.2)';
      ctx.lineWidth = 6;
      for (let i = -1; i < viewW / gStep + 2; i++) {
        const cx = gOff + i * gStep + 70;
        const cy = i % 2 === 0 ? 110 : 210;
        const r = i % 2 === 0 ? 44 : 32;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        const rot = time * (i % 2 === 0 ? 0.5 : -0.7);
        for (let k = 0; k < 8; k++) {
          const a = rot + (k * Math.PI) / 4;
          ctx.fillStyle = 'rgba(255, 208, 89, 0.2)';
          ctx.fillRect(cx + Math.cos(a) * (r + 4) - 4, cy + Math.sin(a) * (r + 4) - 4, 8, 8);
        }
      }
    } else if (type === 'ice') {
      // Aurora bands + gently drifting snowflakes
      ctx.fillStyle = 'rgba(112, 255, 214, 0.13)';
      ctx.fillRect(0, 32 + Math.sin(time) * 8, viewW, 38);
      ctx.fillStyle = 'rgba(145, 242, 255, 0.12)';
      ctx.fillRect(0, 74 + Math.cos(time * 0.8) * 10, viewW, 28);

      // Conservatory glass arches
      const aStep = 140;
      const aOff = ((p2 % aStep) + aStep) % aStep;
      ctx.strokeStyle = 'rgba(220, 250, 255, 0.22)';
      ctx.lineWidth = 3;
      for (let x = aOff - aStep; x < viewW + aStep; x += aStep) {
        ctx.strokeRect(x + 12, 24, 110, viewH - 24);
      }
      // Snow
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      for (let i = 0; i < 24; i++) {
        const sx = ((i * 59 + time * 14 - cameraX * 0.3) % viewW + viewW) % viewW;
        const sy = ((i * 37 + time * 24) % viewH + viewH) % viewH;
        ctx.fillRect(sx, sy, 2, 2);
      }
    } else if (type === 'factory') {
      // Toy factory stripes & giant pastel toy blocks
      const bStep = 150;
      const bOff = ((p1 % bStep) + bStep) % bStep;
      for (let x = bOff - bStep; x < viewW + bStep; x += bStep) {
        ctx.fillStyle = 'rgba(255, 212, 71, 0.14)';
        ctx.fillRect(x + 14, viewH - 120, 48, 120);
        ctx.fillStyle = 'rgba(255, 107, 107, 0.14)';
        ctx.fillRect(x + 76, viewH - 86, 48, 86);
      }
    } else if (type === 'attic') {
      // Moonlit gothic windows & floating dust motes
      const wStep = 190;
      const wOff = ((p1 % wStep) + wStep) % wStep;
      for (let x = wOff - wStep; x < viewW + wStep; x += wStep) {
        ctx.fillStyle = 'rgba(182, 130, 255, 0.15)';
        ctx.fillRect(x + 48, 42, 54, 88);
        ctx.fillStyle = 'rgba(20, 14, 40, 0.5)';
        ctx.fillRect(x + 73, 42, 4, 88);
        ctx.fillRect(x + 48, 84, 54, 4);
      }
      ctx.fillStyle = 'rgba(218, 191, 255, 0.45)';
      for (let i = 0; i < 18; i++) {
        const sx = ((i * 83 + Math.sin(time + i) * 14 - cameraX * 0.2) % viewW + viewW) % viewW;
        const sy = ((i * 43 + time * 7) % viewH + viewH) % viewH;
        ctx.fillRect(sx, sy, 2, 2);
      }
    } else if (type === 'skyway') {
      // Golden sunlit spires & layered cloud sea
      const sStep = 160;
      const sOff = ((p1 % sStep) + sStep) % sStep;
      ctx.fillStyle = 'rgba(255, 245, 214, 0.25)';
      for (let x = sOff - sStep; x < viewW + sStep; x += sStep) {
        ctx.fillRect(x + 40, 80, 32, viewH - 80);
        ctx.beginPath();
        ctx.moveTo(x + 36, 80);
        ctx.lineTo(x + 56, 36);
        ctx.lineTo(x + 76, 80);
        ctx.closePath();
        ctx.fill();
      }
      const clStep = 140;
      const clOff = (((p2 + time * 12) % clStep) + clStep) % clStep;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      for (let x = clOff - clStep; x < viewW + clStep; x += clStep) {
        ctx.fillRect(x, viewH - 46, 110, 46);
        ctx.fillRect(x + 20, viewH - 60, 66, 20);
      }
    } else if (type === 'palace') {
      // Royal palace columns, velvet drapes & chandeliers
      const cStep = 160;
      const cOff = ((p1 % cStep) + cStep) % cStep;
      for (let x = cOff - cStep; x < viewW + cStep; x += cStep) {
        ctx.fillStyle = 'rgba(255, 224, 82, 0.16)';
        ctx.fillRect(x + 12, 0, 22, viewH);
        // Chandelier silhouette
        ctx.fillStyle = 'rgba(255, 232, 130, 0.24)';
        ctx.fillRect(x + 94, 0, 4, 42);
        ctx.fillRect(x + 74, 42, 44, 6);
        ctx.fillRect(x + 82, 34, 6, 8);
        ctx.fillRect(x + 104, 34, 6, 8);
      }
    }
  }

  CG.Worlds = {
    LIST: WORLDS,
    getWorldForLevel,
    formatLevelCode,
    drawParallaxBackground
  };
})();
