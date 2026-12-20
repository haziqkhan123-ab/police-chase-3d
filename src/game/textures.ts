import * as THREE from 'three';

export interface BuildingTextureSet {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
}

export interface TextureLibrary {
  asphaltV: THREE.CanvasTexture;
  asphaltH: THREE.CanvasTexture;
  intersection: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  glowSprite: THREE.CanvasTexture;
  policeDoorLeft: THREE.CanvasTexture;
  policeDoorRight: THREE.CanvasTexture;
  buildings: BuildingTextureSet[];
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finishTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

function createAsphaltCanvas(vertical: boolean): HTMLCanvasElement {
  const size = 512;
  const [canvas, ctx] = makeCanvas(size, size);

  ctx.fillStyle = '#242931';
  ctx.fillRect(0, 0, size, size);

  // Fine asphalt grain noise
  for (let i = 0; i < 16000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const shade = 28 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle tire tracks
  ctx.fillStyle = 'rgba(10, 13, 18, 0.24)';
  const tracks = [0.16, 0.34, 0.66, 0.84];
  for (const t of tracks) {
    if (vertical) {
      ctx.fillRect(t * size - 16, 0, 32, size);
    } else {
      ctx.fillRect(0, t * size - 16, size, 32);
    }
  }

  // Edge solid white lines
  ctx.fillStyle = 'rgba(232, 236, 240, 0.9)';
  if (vertical) {
    ctx.fillRect(14, 0, 8, size);
    ctx.fillRect(size - 22, 0, 8, size);
  } else {
    ctx.fillRect(0, 14, size, 8);
    ctx.fillRect(0, size - 22, size, 8);
  }

  // Double yellow center line
  ctx.fillStyle = '#e5b22b';
  if (vertical) {
    ctx.fillRect(size / 2 - 11, 0, 7, size);
    ctx.fillRect(size / 2 + 4, 0, 7, size);
  } else {
    ctx.fillRect(0, size / 2 - 11, size, 7);
    ctx.fillRect(0, size / 2 + 4, size, 7);
  }

  // Dashed lane separators (2 lanes each direction)
  ctx.fillStyle = 'rgba(232, 236, 240, 0.82)';
  const dashCount = 4;
  const dashStep = size / dashCount;
  const dashLen = dashStep * 0.45;
  for (let i = 0; i < dashCount; i++) {
    const start = i * dashStep + dashStep * 0.12;
    if (vertical) {
      ctx.fillRect(size * 0.25 - 3, start, 6, dashLen);
      ctx.fillRect(size * 0.75 - 3, start, 6, dashLen);
    } else {
      ctx.fillRect(start, size * 0.25 - 3, dashLen, 6);
      ctx.fillRect(start, size * 0.75 - 3, dashLen, 6);
    }
  }

  return canvas;
}

function createIntersectionCanvas(): HTMLCanvasElement {
  const size = 512;
  const [canvas, ctx] = makeCanvas(size, size);

  ctx.fillStyle = '#242931';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 12000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const shade = 28 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Crisp crosswalks on all 4 sides
  ctx.fillStyle = 'rgba(235, 239, 244, 0.88)';
  const stripeW = 24;
  const stripeGap = 22;
  const margin = 42;
  const crossLen = 58;
  const crossOffset = 10;

  for (let pos = margin; pos < size - margin - stripeW; pos += stripeW + stripeGap) {
    // North & South
    ctx.fillRect(pos, crossOffset, stripeW, crossLen);
    ctx.fillRect(pos, size - crossOffset - crossLen, stripeW, crossLen);
    // West & East
    ctx.fillRect(crossOffset, pos, crossLen, stripeW);
    ctx.fillRect(size - crossOffset - crossLen, pos, crossLen, stripeW);
  }

  // Subtle stop bars
  ctx.fillStyle = 'rgba(235, 239, 244, 0.55)';
  ctx.fillRect(42, 78, size - 84, 5);
  ctx.fillRect(42, size - 83, size - 84, 5);
  ctx.fillRect(78, 42, 5, size - 84);
  ctx.fillRect(size - 83, 42, 5, size - 84);

  return canvas;
}

function createSidewalkCanvas(): HTMLCanvasElement {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#8b929a';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 4000; i++) {
    const shade = 122 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
  }

  // Slab joints
  ctx.strokeStyle = 'rgba(60, 66, 74, 0.45)';
  ctx.lineWidth = 3;
  const step = 64;
  for (let p = 0; p <= size; p += step) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }
  return canvas;
}

function createGrassCanvas(): HTMLCanvasElement {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#3d5e3a';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 5000; i++) {
    const r = 48 + Math.floor(Math.random() * 26);
    const g = 84 + Math.floor(Math.random() * 38);
    const b = 46 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 3, 3);
  }
  return canvas;
}

function createBuildingFacade(
  baseColor: string,
  trimColor: string,
  windowDay: string,
  litColors: string[],
  cols: number,
  rows: number,
  litChance: number,
  style: 'glass' | 'concrete' | 'strip'
): { diffuse: HTMLCanvasElement; emissive: HTMLCanvasElement } {
  const w = 512;
  const h = 512;
  const [diffuse, dCtx] = makeCanvas(w, h);
  const [emissive, eCtx] = makeCanvas(w, h);

  dCtx.fillStyle = baseColor;
  dCtx.fillRect(0, 0, w, h);

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);

  const cellW = w / cols;
  const cellH = h / rows;

  // Floor bands
  dCtx.fillStyle = trimColor;
  for (let r = 0; r < rows; r++) {
    dCtx.fillRect(0, r * cellH, w, style === 'strip' ? cellH * 0.36 : 4);
  }
  if (style === 'glass') {
    for (let c = 0; c < cols; c++) {
      dCtx.fillRect(c * cellW, 0, 3, h);
    }
  }

  for (let r = 0; r < rows; r++) {
    const floorLitBoost = Math.random() < 0.14 ? 0.35 : 0;
    for (let c = 0; c < cols; c++) {
      const padX = style === 'glass' ? 3 : style === 'strip' ? 2 : cellW * 0.16;
      const padY = style === 'strip' ? cellH * 0.4 : cellH * 0.18;
      const wx = c * cellW + padX;
      const wy = r * cellH + padY;
      const ww = cellW - padX * 2;
      const wh = cellH - padY - (style === 'glass' ? 3 : cellH * 0.12);

      // Subtle sky reflection gradient inside day window
      const grad = dCtx.createLinearGradient(wx, wy, wx, wy + wh);
      grad.addColorStop(0, windowDay);
      grad.addColorStop(1, '#121c28');
      dCtx.fillStyle = grad;
      dCtx.fillRect(wx, wy, ww, wh);

      // Night window illumination
      if (Math.random() < litChance + floorLitBoost) {
        const col = litColors[Math.floor(Math.random() * litColors.length)];
        const alpha = 0.55 + Math.random() * 0.45;
        eCtx.globalAlpha = alpha;
        eCtx.fillStyle = col;
        eCtx.fillRect(wx + 1, wy + 1, ww - 2, wh - 2);
        eCtx.globalAlpha = 1;
      }
    }
  }

  return { diffuse, emissive };
}

function createContactShadowCanvas(): HTMLCanvasElement {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  ctx.clearRect(0, 0, size, size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 18, size / 2, size / 2, size * 0.48);
  grad.addColorStop(0, 'rgba(0,0,0,0.88)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.5)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

function createGlowSpriteCanvas(): HTMLCanvasElement {
  const size = 128;
  const [canvas, ctx] = makeCanvas(size, size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.25, 'rgba(255,255,255,0.65)');
  grad.addColorStop(0.6, 'rgba(255,255,255,0.16)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

function createPoliceDoorCanvas(mirror: boolean): HTMLCanvasElement {
  const w = 512;
  const h = 256;
  const [canvas, ctx] = makeCanvas(w, h);

  ctx.fillStyle = '#f4f6f8';
  ctx.fillRect(0, 0, w, h);

  // Subtle lower pinstripe
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, h - 30, w, 12);
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(0, h - 18, w, 6);

  ctx.save();
  if (mirror) {
    // Keep text readable on both sides
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  ctx.restore();

  // Golden shield badge
  const bx = mirror ? w - 92 : 92;
  const by = 112;
  ctx.fillStyle = '#eab308';
  ctx.strokeStyle = '#713f12';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(bx, by - 36);
  ctx.lineTo(bx + 32, by - 22);
  ctx.lineTo(bx + 26, by + 18);
  ctx.lineTo(bx, by + 38);
  ctx.lineTo(bx - 26, by + 18);
  ctx.lineTo(bx - 32, by - 22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner shield star dot
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(bx, by, 10, 0, Math.PI * 2);
  ctx.fill();

  // Crisp POLICE lettering
  ctx.fillStyle = '#0b0f17';
  ctx.font = '700 72px "Chakra Petch", sans-serif';
  ctx.textAlign = mirror ? 'right' : 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('POLICE', mirror ? w - 140 : 140, 106);

  // Small unit text
  ctx.fillStyle = '#334155';
  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.fillText('METRO INTERCEPTOR · 911', mirror ? w - 140 : 140, 158);

  return canvas;
}

export function createTextureLibrary(anisotropy: number): TextureLibrary {
  const disposables: THREE.Texture[] = [];

  const track = (t: THREE.CanvasTexture): THREE.CanvasTexture => {
    disposables.push(t);
    return t;
  };

  const asphaltV = track(finishTexture(createAsphaltCanvas(true), anisotropy, true, 1, 5));
  const asphaltH = track(finishTexture(createAsphaltCanvas(false), anisotropy, true, 5, 1));
  const intersection = track(finishTexture(createIntersectionCanvas(), anisotropy, true, 1, 1));
  intersection.wrapS = THREE.ClampToEdgeWrapping;
  intersection.wrapT = THREE.ClampToEdgeWrapping;

  const sidewalk = track(finishTexture(createSidewalkCanvas(), anisotropy, true, 4, 4));
  const grass = track(finishTexture(createGrassCanvas(), anisotropy, true, 3, 3));

  const contactShadow = track(finishTexture(createContactShadowCanvas(), anisotropy, true, 1, 1));
  contactShadow.wrapS = THREE.ClampToEdgeWrapping;
  contactShadow.wrapT = THREE.ClampToEdgeWrapping;

  const glowSprite = track(finishTexture(createGlowSpriteCanvas(), anisotropy, true, 1, 1));
  glowSprite.wrapS = THREE.ClampToEdgeWrapping;
  glowSprite.wrapT = THREE.ClampToEdgeWrapping;

  const policeDoorLeft = track(finishTexture(createPoliceDoorCanvas(false), anisotropy, true, 1, 1));
  policeDoorLeft.wrapS = THREE.ClampToEdgeWrapping;
  policeDoorLeft.wrapT = THREE.ClampToEdgeWrapping;

  const policeDoorRight = track(finishTexture(createPoliceDoorCanvas(true), anisotropy, true, 1, 1));
  policeDoorRight.wrapS = THREE.ClampToEdgeWrapping;
  policeDoorRight.wrapT = THREE.ClampToEdgeWrapping;

  const facadeDefs: Array<{
    base: string;
    trim: string;
    day: string;
    lit: string[];
    cols: number;
    rows: number;
    chance: number;
    style: 'glass' | 'concrete' | 'strip';
  }> = [
    {
      base: '#1f2b38',
      trim: '#324255',
      day: '#4d7399',
      lit: ['#fff2cc', '#ffd98e', '#bae6fd'],
      cols: 12,
      rows: 16,
      chance: 0.38,
      style: 'glass',
    },
    {
      base: '#5c5a57',
      trim: '#7b7872',
      day: '#2c4154',
      lit: ['#fde68a', '#fef3c7', '#fed7aa'],
      cols: 8,
      rows: 12,
      chance: 0.32,
      style: 'concrete',
    },
    {
      base: '#2e3742',
      trim: '#4f5d6e',
      day: '#5c7c96',
      lit: ['#e0f2fe', '#fef08a', '#cbd5e1'],
      cols: 10,
      rows: 14,
      chance: 0.42,
      style: 'strip',
    },
    {
      base: '#7a6856',
      trim: '#917d68',
      day: '#273a4c',
      lit: ['#fde68a', '#fed7aa', '#fffbeb'],
      cols: 7,
      rows: 10,
      chance: 0.28,
      style: 'concrete',
    },
    {
      base: '#1b2430',
      trim: '#2c3d52',
      day: '#3f688d',
      lit: ['#93c5fd', '#fde68a', '#f8fafc'],
      cols: 14,
      rows: 20,
      chance: 0.44,
      style: 'glass',
    },
  ];

  const buildings: BuildingTextureSet[] = facadeDefs.map((def) => {
    const { diffuse, emissive } = createBuildingFacade(
      def.base,
      def.trim,
      def.day,
      def.lit,
      def.cols,
      def.rows,
      def.chance,
      def.style
    );
    const map = track(finishTexture(diffuse, anisotropy, true, 1, 1));
    const emissiveMap = track(finishTexture(emissive, anisotropy, true, 1, 1));
    return { map, emissiveMap };
  });

  return {
    asphaltV,
    asphaltH,
    intersection,
    sidewalk,
    grass,
    contactShadow,
    glowSprite,
    policeDoorLeft,
    policeDoorRight,
    buildings,
    dispose: () => {
      disposables.forEach((t) => t.dispose());
    },
  };
}
