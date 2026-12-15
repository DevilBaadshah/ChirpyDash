/* Chirpy Dash — Programmatic 16-bit Pixel-Art Sprite & Tileset Engine */
(() => {
  const CG = (window.ChirpyGame = window.ChirpyGame || {});

  function createCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function renderMatrix(matrix, palette, scale = 2, flipX = false) {
    const h = matrix.length;
    const w = matrix[0].length;
    const canvas = createCanvas(w * scale, h * scale);
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    for (let y = 0; y < h; y++) {
      const row = matrix[y];
      for (let x = 0; x < w; x++) {
        const ch = row[x];
        if (ch === '.' || ch === ' ') continue;
        const color = palette[ch];
        if (!color) continue;
        ctx.fillStyle = color;
        const drawX = flipX ? (w - 1 - x) * scale : x * scale;
        ctx.fillRect(drawX, y * scale, scale, scale);
      }
    }
    return canvas;
  }

  function makeDirectional(matrix, palette, scale = 2) {
    return {
      right: renderMatrix(matrix, palette, scale, false),
      left: renderMatrix(matrix, palette, scale, true)
    };
  }

  // Palettes (rich Sega 16-bit arcade saturation)
  const PAL_BIRD = {
    k: '#0D132B', // outline
    d: '#1340A8', // deep blue shadow
    b: '#2274FF', // main cobalt blue
    l: '#63C2FF', // sky highlight
    w: '#FFFFFF', // eye white / belly shine
    y: '#FFD53D', // beak gold
    o: '#F58216', // beak/feet orange
    r: '#FF4B6E'  // rosy cheek / crest tip
  };

  const PAL_CHICK_YELLOW = {
    k: '#2B1B0E',
    y: '#FFE44D',
    g: '#F6B11A',
    l: '#FFF7AE',
    w: '#FFFFFF',
    o: '#FF6B1A'
  };

  const PAL_CHICK_GREEN = {
    k: '#10241A',
    y: '#52EB7A',
    g: '#22B55A',
    l: '#B8FFBF',
    w: '#FFFFFF',
    o: '#FF8A2B',
    s: '#141724', // cool shades frame
    c: '#5CE6FF'  // shades glint
  };

  const PAL_CAT = {
    k: '#231018',
    o: '#FF6B2B', // bright tabby orange
    d: '#C43816', // stripe dark red-orange
    l: '#FFA752', // highlight
    w: '#FFF4E6', // muzzle/paws
    e: '#6CFF57', // sly green eyes
    p: '#FF8AA8'  // nose/inner ear
  };

  const PAL_IGUANA = {
    k: '#0B2118',
    g: '#1DD677', // vivid emerald
    d: '#0D8A56', // deep teal shade
    l: '#84FFAD', // scale highlight
    y: '#FFE047', // dorsal spikes
    w: '#FFFFFF', // eye
    r: '#FF4E5B'  // tongue/stripe
  };

  const PAL_PROPS = {
    k: '#161626',
    w: '#FFFFFF',
    b: '#4EA8FF',
    d: '#2765B8',
    r: '#F2385A',
    m: '#A81C3B',
    y: '#FFD644',
    g: '#38D975',
    e: '#199450',
    t: '#D66B36',
    s: '#8F3E1B',
    p: '#FF70C6',
    c: '#7AF0FF'
  };

  // --- HERO BIRD (16x16) ---
  const BIRD_IDLE = [
    '......kk........',
    '....kkllkk......',
    '...klbbbbkk.....',
    '..kllbbbbbbk....',
    '..kbbwwbbbwk....',
    '..kbwkwbbwkk....',
    '..kbbwwbbyyyk...',
    '.kkbbbbbbbyook..',
    'kllbbbbbbbrbk...',
    'klldbbbbbbbk....',
    'kddbbbbbbbbk....',
    '.kkdbbbbbdk.....',
    '..kkddddkk......',
    '....ko.ok.......',
    '...koo.ook......',
    '................'
  ];

  const BIRD_RUN1 = [
    '.......kk.......',
    '.....kkllkk.....',
    '....klbbbbkk....',
    '...kllbbbbbbk...',
    '...kbbwwbbbwk...',
    '...kbwkwbbwkk...',
    '..kkbbwwbbyyyk..',
    '.kllbbbbbbbyook.',
    'klldbbbbbbbrbk..',
    '.kddbbbbbbbbk...',
    '..kkdbbbbbdk....',
    '...kkddddkk.....',
    '....ko...ok.....',
    '...koo....ook...',
    '................',
    '................'
  ];

  const BIRD_RUN2 = [
    '......kk........',
    '....kkllkk......',
    '...klbbbbkk.....',
    '..kllbbbbbbk....',
    '..kbbwwbbbwk....',
    '..kbwkwbbwkk....',
    '..kbbwwbbyyyk...',
    '.kkbbbbbbbyook..',
    'kdlbbbbbbbrbk...',
    'kddbbbbbbbbk....',
    '.kkdbbbbbdk.....',
    '..kkddddkk......',
    '.....kook.......',
    '....ko..ok......',
    '................',
    '................'
  ];

  const BIRD_JUMP = [
    '......kk........',
    '....kkllkk......',
    '.kk.klbbbbkk....',
    'kllkllbbbbbbk...',
    'kllkbbwwbbbwk...',
    '.kdkbwkwbbwkk...',
    '..kkbbwwbbyyyk..',
    '...kbbbbbbbyook.',
    '...kbbbbbbbrbk..',
    '...kdbbbbbbbk...',
    '....kdbbbbdk....',
    '....kkddddkk....',
    '.....ko..ok.....',
    '....kk....kk....',
    '................',
    '................'
  ];

  const BIRD_FALL = [
    '..kk..kk........',
    '.kllkkllkk......',
    'kllkklbbbbkk....',
    '.kkllbbbbbbbk...',
    '..kbbwwbbbwk....',
    '..kbwkwbbwkk....',
    '..kbbwwbbyyyk...',
    '..kbbbbbbbbyook.',
    '..kdbbbbbbbrbk..',
    '...kdbbbbbbbk...',
    '....kkddddkk....',
    '....ko....ok....',
    '...kk......kk...',
    '................',
    '................',
    '................'
  ];

  const BIRD_HURT = [
    '.....kk.........',
    '...kkrrkk.......',
    '..krbbbbkk......',
    '.kllbbbbbbk.....',
    '.kbbkwbbkwk.....',
    '.kbbwkbbwkk.....',
    '.kbbbbbbbyyyk...',
    'kllbbbbbbbyook..',
    'kddbbbbbbbrbk...',
    '.kkdbbbbbbbk....',
    '..kkdddddkk.....',
    '...ko....ok.....',
    '................',
    '................',
    '................',
    '................'
  ];

  // --- STANDARD CHICK (12x12) ---
  const CHICK_Y_IDLE = [
    '....kk......',
    '...kllk.....',
    '..klyyyk....',
    '.klywkyyk...',
    '.klyyyyoook.',
    '.kgyyyyykk..',
    '.kggyyyyyk..',
    '..kggyygk...',
    '...kgggk....',
    '....k.k.....',
    '...oo.oo....',
    '............'
  ];

  const CHICK_Y_HOP = [
    '...kk.......',
    '..kllk......',
    '.klyyyk.....',
    'klywkyyk....',
    'klyyyyoook..',
    '.kgyyyyykk..',
    '..kggyyyk...',
    '...kgggk....',
    '...o...o....',
    '............',
    '............',
    '............'
  ];

  // --- WANDERING CHICK WITH SUNGLASSES (12x12) ---
  const CHICK_G_IDLE = [
    '...k.kk.....',
    '..klllyk....',
    '.klyyyyyk...',
    '.kssscsscs..',
    '.ksssssssook',
    '.kgyyyyyykk.',
    '.kggyyyyyk..',
    '..kggyygk...',
    '...kgggk....',
    '....k.k.....',
    '...oo.oo....',
    '............'
  ];

  const CHICK_G_RUN = [
    '...k.kk.....',
    '..klllyk....',
    '.klyyyyyk...',
    '.kssscsscs..',
    '.ksssssssook',
    '.kgyyyyyykk.',
    '.kggyyyyyk..',
    '..kggyygk...',
    '...kgggk....',
    '..ko...ok...',
    '.oo.....oo..',
    '............'
  ];

  // --- CAT ENEMY (16x16) ---
  const CAT_WALK1 = [
    '..kk......kk....',
    '.kpok....kpok...',
    '.koodkkkkdook...',
    '.koodooooodok...',
    '.kooewooewoook..',
    '.kooekooekooook.',
    '.koowwppwwook...',
    '..kkwwwwwwkk....',
    'kk.kodddoook....',
    'ko.kooooodok....',
    'kk.kodoooodk....',
    '.kkkooooook.....',
    '...koodoook.....',
    '...kwk..kwk.....',
    '..kwwk..kwwk....',
    '................'
  ];

  const CAT_WALK2 = [
    '..kk......kk....',
    '.kpok....kpok...',
    '.koodkkkkdook...',
    '.koodooooodok...',
    '.kooewooewoook..',
    '.kooekooekooook.',
    '.koowwppwwook...',
    '..kkwwwwwwkk....',
    '...kodddoook....',
    '.kkkooooodok....',
    'ko.kodoooodk....',
    'kk.kooooook.....',
    '...koodoook.....',
    '....kwkkwk......',
    '...kwwkkwwk.....',
    '................'
  ];

  const CAT_LEAP = [
    '..kk......kk....',
    '.kpok....kpok...',
    '.koodkkkkdook...',
    '.koodooooodok...',
    '.kooewooewoook..',
    '.kooekooekooook.',
    '.koowwppwwook...',
    '..kkwwwwwwkk.kk.',
    '.kkkodddoookkwwk',
    'kwwkooooodok.kk.',
    '.kkkodoooodk....',
    '....koodook.....',
    '...kwk...kwk....',
    '..kwwk...kwwk...',
    '................',
    '................'
  ];

  const CAT_KO = [
    '....y....y......',
    '..kk......kk....',
    '.kpok....kpok...',
    '.koodkkkkdook...',
    '.koodooooodok...',
    '.kookwookwook...',
    '.koowkoowkook...',
    '.koowwppwwook...',
    '..kkwwwwwwkk....',
    '...kodddoook....',
    '...kooooodok....',
    '...koodoook.....',
    '..kwwk..kwwk....',
    '................',
    '................',
    '................'
  ];

  // --- IGUANA ENEMY (16x14) ---
  const IGUANA_CRAWL1 = [
    '....y..y..y.....',
    '...kykkykkykk...',
    '..kllggggggglk..',
    '.kggggggggggwkk.',
    'kggggddddgggwkkk',
    'kddggggggggggrrk',
    '.kkddddggggggkk.',
    '..kdgk..kgggk...',
    '.kddk....kddk...',
    '.kkk......kkk...',
    '................',
    '................',
    '................',
    '................'
  ];

  const IGUANA_CRAWL2 = [
    '.....y..y..y....',
    '....kykkykkykk..',
    '..kllggggggglk..',
    '.kggggggggggwkk.',
    'kggggddddgggwkkk',
    'kddggggggggggkk.',
    '.kkddddggggggkk.',
    '...kdgk.kgggk...',
    '...kddk.kddk....',
    '...kkk...kkk....',
    '................',
    '................',
    '................',
    '................'
  ];

  // --- THROWABLE PROPS (12x12) ---
  const PROP_TEACUP = [
    '............',
    '....w..w....',
    '...w....w...',
    '..kkkkkkkk..',
    '.kwwwwwwwwkk',
    '.kwbbwwbbwkw',
    '.kwbbwwbbwkw',
    '.kwddddddwkk',
    '..kwwwwwwk..',
    '.kkkkkkkkkk.',
    '..kddddddk..',
    '............'
  ];

  const PROP_PHONE = [
    '............',
    '..kkkkkkkk..',
    '.krrrrrrrrk.',
    '.krrkkkkrrk.',
    '..kk.rr.kk..',
    '...krrrrk...',
    '..krrwwrrk..',
    '.krrwkkwrrk.',
    '.krrwwwwrrk.',
    '.kmmmmmmmmk.',
    '..kkkkkkkk..',
    '............'
  ];

  const PROP_FLOWERPOT = [
    '....kk.kk...',
    '...kppkppk..',
    '...kppyppk..',
    '....kpppk...',
    '.....kgk....',
    '...kkgggkk..',
    '..ktttttttk.',
    '..ktttttssk.',
    '...ktttssk..',
    '...ktttssk..',
    '....kkkkk...',
    '............'
  ];

  const PROP_BOTTLE = [
    '....kkkk....',
    '....kyyk....',
    '....kggk....',
    '....kcgk....',
    '...kccggk...',
    '..kccggggk..',
    '..kcgggggk..',
    '..kcwwwwwk..',
    '..kcgggeek..',
    '..kgggeeek..',
    '...kkkkkk...',
    '............'
  ];

  function createExitDoor(openGlow) {
    const c = createCanvas(40, 52);
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    // Outer frame
    ctx.fillStyle = '#18142E';
    ctx.fillRect(2, 10, 36, 42);
    ctx.fillStyle = openGlow ? '#FFD94A' : '#B57B45';
    ctx.fillRect(4, 12, 32, 40);
    ctx.fillStyle = openGlow ? '#FFF2A6' : '#E0A463';
    ctx.fillRect(6, 14, 28, 38);

    // Door interior
    ctx.fillStyle = openGlow ? '#281C54' : '#4C2E2B';
    ctx.fillRect(8, 16, 24, 36);

    if (openGlow) {
      // Glowing warm sanctuary inside
      const grad = ctx.createLinearGradient(8, 16, 8, 52);
      grad.addColorStop(0, '#4EE2FF');
      grad.addColorStop(0.5, '#FFE45E');
      grad.addColorStop(1, '#FF8247');
      ctx.fillStyle = grad;
      ctx.fillRect(10, 18, 20, 34);
      // Sparkle pixels
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(14, 24, 3, 3);
      ctx.fillRect(24, 32, 3, 3);
      ctx.fillRect(17, 40, 2, 2);
    } else {
      // Classic wooden door panels & knob
      ctx.fillStyle = '#734438';
      ctx.fillRect(11, 20, 18, 12);
      ctx.fillRect(11, 35, 18, 13);
      ctx.fillStyle = '#FFD54F';
      ctx.fillRect(25, 34, 4, 4);
    }

    // EXIT sign board above door
    ctx.fillStyle = '#121024';
    ctx.fillRect(4, 0, 32, 12);
    ctx.fillStyle = openGlow ? '#21D47E' : '#D93855';
    ctx.fillRect(6, 2, 28, 8);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('EXIT', 20, 6.5);

    return c;
  }

  function createSpawnDoor(warning) {
    const c = createCanvas(30, 38);
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    ctx.fillStyle = '#140F26';
    ctx.beginPath();
    ctx.arc(15, 14, 13, Math.PI, 0);
    ctx.lineTo(28, 38);
    ctx.lineTo(2, 38);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = warning ? '#FF3B5C' : '#3E325C';
    ctx.fillRect(5, 8, 20, 30);

    ctx.fillStyle = warning ? '#FF9E42' : '#1D1533';
    ctx.fillRect(8, 11, 14, 27);

    // Warning cat eyes peering out
    ctx.fillStyle = warning ? '#FFE44D' : '#52EB7A';
    ctx.fillRect(10, 18, 3, 3);
    ctx.fillRect(17, 18, 3, 3);
    return c;
  }

  function createSpring(extended) {
    const c = createCanvas(28, 18);
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    // Base plate
    ctx.fillStyle = '#1A1A2E';
    ctx.fillRect(2, 14, 24, 4);
    ctx.fillStyle = '#7E8AA6';
    ctx.fillRect(4, 15, 20, 2);

    // Coils
    ctx.strokeStyle = '#FFD43B';
    ctx.lineWidth = 2;
    const topY = extended ? 3 : 8;
    ctx.beginPath();
    ctx.moveTo(8, 14);
    ctx.lineTo(20, (14 + topY) / 2);
    ctx.lineTo(8, topY + 2);
    ctx.stroke();

    // Red bouncy pad top
    ctx.fillStyle = '#1A1A2E';
    ctx.fillRect(1, topY - 2, 26, 6);
    ctx.fillStyle = '#FF3864';
    ctx.fillRect(3, topY - 1, 22, 4);
    ctx.fillStyle = '#FF9EB5';
    ctx.fillRect(5, topY - 1, 18, 1);

    return c;
  }

  function createWorldPlatformTile(worldStyle) {
    const c = createCanvas(32, 16);
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const { top, main, shade, accent, pattern } = worldStyle;
    // Base fill
    ctx.fillStyle = main;
    ctx.fillRect(0, 0, 32, 16);
    // Top trim highlight
    ctx.fillStyle = top;
    ctx.fillRect(0, 0, 32, 4);
    ctx.fillStyle = '#FFFFFF';
    ctx.globalAlpha = 0.25;
    ctx.fillRect(0, 0, 32, 1);
    ctx.globalAlpha = 1;
    // Bottom shadow
    ctx.fillStyle = shade;
    ctx.fillRect(0, 13, 32, 3);

    if (pattern === 'brick') {
      ctx.fillStyle = shade;
      ctx.fillRect(0, 8, 32, 1);
      ctx.fillRect(15, 4, 1, 4);
      ctx.fillRect(7, 9, 1, 4);
      ctx.fillRect(23, 9, 1, 4);
    } else if (pattern === 'wood') {
      ctx.fillStyle = shade;
      ctx.fillRect(0, 7, 32, 1);
      ctx.fillRect(11, 4, 1, 9);
      ctx.fillRect(26, 4, 1, 9);
      ctx.fillStyle = accent;
      ctx.fillRect(3, 5, 4, 1);
      ctx.fillRect(17, 10, 6, 1);
    } else if (pattern === 'neon') {
      ctx.fillStyle = accent;
      ctx.fillRect(0, 3, 32, 2);
      ctx.fillRect(6, 7, 6, 4);
      ctx.fillRect(20, 7, 6, 4);
    } else if (pattern === 'gear') {
      ctx.fillStyle = accent;
      ctx.fillRect(3, 6, 4, 4);
      ctx.fillRect(14, 6, 4, 4);
      ctx.fillRect(25, 6, 4, 4);
      ctx.fillStyle = shade;
      ctx.fillRect(4, 7, 2, 2);
      ctx.fillRect(15, 7, 2, 2);
      ctx.fillRect(26, 7, 2, 2);
    } else if (pattern === 'palace') {
      ctx.fillStyle = accent;
      ctx.fillRect(0, 3, 32, 2);
      for (let x = 2; x < 32; x += 8) {
        ctx.fillRect(x, 7, 4, 4);
      }
    } else {
      // Classic beveled arcade stone/blocks
      ctx.fillStyle = accent;
      ctx.fillRect(2, 6, 12, 5);
      ctx.fillRect(18, 6, 12, 5);
      ctx.fillStyle = shade;
      ctx.fillRect(15, 4, 2, 9);
    }

    // Crisp outline bottom & top edge
    ctx.fillStyle = '#0E0D1C';
    ctx.fillRect(0, 15, 32, 1);
    return c;
  }

  function createSpecialTile(kind) {
    const c = createCanvas(32, 16);
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    if (kind === 'ice') {
      ctx.fillStyle = '#5FD8FF';
      ctx.fillRect(0, 0, 32, 14);
      ctx.fillStyle = '#D9FAFF';
      ctx.fillRect(0, 0, 32, 4);
      ctx.fillStyle = '#2C9AD4';
      ctx.fillRect(0, 11, 32, 4);
      // Crystalline diagonal glints & icicles
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(4, 5, 4, 2);
      ctx.fillRect(18, 6, 5, 2);
      ctx.fillStyle = '#8AEBFF';
      ctx.fillRect(4, 14, 3, 2);
      ctx.fillRect(15, 14, 4, 2);
      ctx.fillRect(25, 14, 3, 2);
    } else if (kind === 'moving') {
      ctx.fillStyle = '#D99B38';
      ctx.fillRect(0, 0, 32, 16);
      ctx.fillStyle = '#FFE082';
      ctx.fillRect(0, 0, 32, 3);
      ctx.fillStyle = '#7A4C14';
      ctx.fillRect(0, 13, 32, 3);
      ctx.fillStyle = '#33221A';
      ctx.fillRect(4, 6, 24, 4);
      ctx.fillStyle = '#5CE6FF';
      ctx.fillRect(6, 7, 6, 2);
      ctx.fillRect(20, 7, 6, 2);
    } else if (kind === 'pillar') {
      ctx.fillStyle = '#4B526E';
      ctx.fillRect(0, 0, 32, 16);
      ctx.fillStyle = '#737DA1';
      ctx.fillRect(2, 0, 4, 16);
      ctx.fillStyle = '#292E42';
      ctx.fillRect(26, 0, 4, 16);
      ctx.fillRect(0, 7, 32, 2);
    }
    return c;
  }

  class SpriteBank {
    constructor() {
      this.bird = {
        idle: makeDirectional(BIRD_IDLE, PAL_BIRD, 2),
        run1: makeDirectional(BIRD_RUN1, PAL_BIRD, 2),
        run2: makeDirectional(BIRD_RUN2, PAL_BIRD, 2),
        jump: makeDirectional(BIRD_JUMP, PAL_BIRD, 2),
        fall: makeDirectional(BIRD_FALL, PAL_BIRD, 2),
        hurt: makeDirectional(BIRD_HURT, PAL_BIRD, 2)
      };

      this.chickYellow = {
        idle: makeDirectional(CHICK_Y_IDLE, PAL_CHICK_YELLOW, 2),
        hop: makeDirectional(CHICK_Y_HOP, PAL_CHICK_YELLOW, 2)
      };

      this.chickGreen = {
        idle: makeDirectional(CHICK_G_IDLE, PAL_CHICK_GREEN, 2),
        run: makeDirectional(CHICK_G_RUN, PAL_CHICK_GREEN, 2)
      };

      this.cat = {
        walk1: makeDirectional(CAT_WALK1, PAL_CAT, 2),
        walk2: makeDirectional(CAT_WALK2, PAL_CAT, 2),
        leap: makeDirectional(CAT_LEAP, PAL_CAT, 2),
        ko: makeDirectional(CAT_KO, PAL_CAT, 2)
      };

      this.iguana = {
        crawl1: makeDirectional(IGUANA_CRAWL1, PAL_IGUANA, 2),
        crawl2: makeDirectional(IGUANA_CRAWL2, PAL_IGUANA, 2)
      };

      this.props = {
        teacup: renderMatrix(PROP_TEACUP, PAL_PROPS, 2, false),
        phone: renderMatrix(PROP_PHONE, PAL_PROPS, 2, false),
        flowerpot: renderMatrix(PROP_FLOWERPOT, PAL_PROPS, 2, false),
        bottle: renderMatrix(PROP_BOTTLE, PAL_PROPS, 2, false)
      };
      this.propKeys = ['teacup', 'phone', 'flowerpot', 'bottle'];

      this.exitDoorClosed = createExitDoor(false);
      this.exitDoorOpen = createExitDoor(true);
      this.spawnDoorIdle = createSpawnDoor(false);
      this.spawnDoorWarn = createSpawnDoor(true);
      this.springIdle = createSpring(false);
      this.springBoing = createSpring(true);

      this.specialTiles = {
        ice: createSpecialTile('ice'),
        moving: createSpecialTile('moving'),
        pillar: createSpecialTile('pillar')
      };

      this.worldTiles = {};
    }

    getWorldTile(worldId, tileStyle) {
      if (!this.worldTiles[worldId]) {
        this.worldTiles[worldId] = createWorldPlatformTile(tileStyle);
      }
      return this.worldTiles[worldId];
    }
  }

  CG.Sprites = new SpriteBank();
})();
