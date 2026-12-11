import * as THREE from 'three';

export interface PromenadeMaterials {
  // Flooring
  floorSlab: THREE.MeshStandardMaterial;
  wingFloor: THREE.MeshStandardMaterial;
  roofDeck: THREE.MeshStandardMaterial;
  shopFloor: THREE.MeshStandardMaterial;
  loftVacant: THREE.MeshStandardMaterial;
  loftClaimed: THREE.MeshStandardMaterial;
  loftHighlight: THREE.MeshStandardMaterial;
  carFloor: THREE.MeshStandardMaterial;

  // Walls, trim & stone
  wallBody: THREE.MeshStandardMaterial;
  wainscotPanel: THREE.MeshStandardMaterial;
  castStone: THREE.MeshStandardMaterial;
  ceilingSoffit: THREE.MeshStandardMaterial;
  exteriorBrick: THREE.MeshStandardMaterial;
  wallCap: THREE.MeshStandardMaterial;

  // Doors, glass & architectural metalwork
  doorLeaf: THREE.MeshStandardMaterial;
  doorFrame: THREE.MeshPhysicalMaterial;
  facadeGlass: THREE.MeshPhysicalMaterial;
  glassPanel: THREE.MeshPhysicalMaterial;
  shaftGlass: THREE.MeshPhysicalMaterial;
  balustradeGlass: THREE.MeshPhysicalMaterial;
  brushedMetal: THREE.MeshPhysicalMaterial;
  champagneMetal: THREE.MeshPhysicalMaterial;

  // Elevator cabin & controls
  carInterior: THREE.MeshStandardMaterial;
  panelBox: THREE.MeshStandardMaterial;
  elevDisplay: THREE.MeshStandardMaterial;
  elevLuminousCeiling: THREE.MeshStandardMaterial;

  // Lighting fixtures & subtle architectural thresholds
  coveGlow: THREE.MeshStandardMaterial;
  thresholdDoor: THREE.MeshStandardMaterial;
  thresholdElevator: THREE.MeshStandardMaterial;
  accentBlueGlow: THREE.MeshStandardMaterial;
  accentPinkGlow: THREE.MeshStandardMaterial;
  accentPurpleGlow: THREE.MeshStandardMaterial;

  // Entrance mat, utility & shadows
  entranceMat: THREE.MeshStandardMaterial;
  swingLine: THREE.LineBasicMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  dispose: () => void;
}

function detHash(a: number, b: number): number {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * Honed travertine / marble architectural stone slab tiles with subtle mineral veining
 * and matching bump relief for concourses, wings, boutiques, and elevator floors.
 */
function createArchitecturalStoneTextures(
  opts: {
    baseColors: string[];
    groutHex: string;
    veinColor: string;
    tilesPerAxis: number;
    groutWidth: number;
    inlayColor?: string;
    speckleCount?: number;
  },
  maxAnisotropy: number,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Grout background
  cCtx.fillStyle = opts.groutHex;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#525252';
  bCtx.fillRect(0, 0, size, size);

  const tiles = opts.tilesPerAxis;
  const step = size / tiles;
  const g = opts.groutWidth;

  for (let ty = 0; ty < tiles; ty++) {
    for (let tx = 0; tx < tiles; tx++) {
      const h = detHash(tx + 3, ty + 7);
      const col = opts.baseColors[Math.floor(h * opts.baseColors.length) % opts.baseColors.length];
      const x0 = tx * step + g * 0.5;
      const y0 = ty * step + g * 0.5;
      const w = step - g;
      const ht = step - g;

      cCtx.fillStyle = col;
      cCtx.fillRect(x0, y0, w, ht);

      // Subtle directional sheen gradient per slab
      const grad = cCtx.createLinearGradient(x0, y0, x0 + w, y0 + ht);
      grad.addColorStop(0, 'rgba(255,255,255,0.06)');
      grad.addColorStop(0.5, 'rgba(255,255,255,0.0)');
      grad.addColorStop(1, 'rgba(25,22,18,0.045)');
      cCtx.fillStyle = grad;
      cCtx.fillRect(x0, y0, w, ht);

      // Soft natural mineral veining inside each tile
      cCtx.save();
      cCtx.beginPath();
      cCtx.rect(x0, y0, w, ht);
      cCtx.clip();
      cCtx.strokeStyle = opts.veinColor;
      cCtx.lineWidth = 1.2 + h * 1.4;
      for (let v = 0; v < 3; v++) {
        const vh = detHash(tx * 11 + v, ty * 17 + v);
        cCtx.beginPath();
        cCtx.moveTo(x0 - 8, y0 + vh * ht);
        cCtx.bezierCurveTo(
          x0 + w * 0.33,
          y0 + ((vh + 0.22) % 1) * ht,
          x0 + w * 0.66,
          y0 + ((vh + 0.74) % 1) * ht,
          x0 + w + 8,
          y0 + ((vh + 0.45) % 1) * ht,
        );
        cCtx.stroke();
      }
      cCtx.restore();

      // Raised tile height in bump map
      const lum = Math.round(215 + h * 22);
      bCtx.fillStyle = `rgb(${lum},${lum},${lum})`;
      bCtx.fillRect(x0, y0, w, ht);
    }
  }

  // Fine stone/terrazzo mineral micro-speckle
  const speckles = opts.speckleCount ?? 650;
  for (let i = 0; i < speckles; i++) {
    const px = detHash(i, 19) * size;
    const py = detHash(i, 43) * size;
    const r = 1 + detHash(i, 71) * 1.6;
    cCtx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(65,58,50,0.05)';
    cCtx.fillRect(px, py, r, r);
  }

  // Optional subtle champagne architectural bay hairline border
  if (opts.inlayColor) {
    cCtx.strokeStyle = opts.inlayColor;
    cCtx.lineWidth = 2;
    cCtx.strokeRect(1, 1, size - 2, size - 2);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

/**
 * Wide-plank architectural oak / walnut wood flooring & door texture with subtle wood grain.
 */
function createWoodPlankTextures(
  opts: {
    palette: string[];
    seamHex: string;
    grainAlpha: number;
    plankRows: number;
    plankCols: number;
  },
  maxAnisotropy: number,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  cCtx.fillStyle = opts.seamHex;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#505050';
  bCtx.fillRect(0, 0, size, size);

  const rowH = size / opts.plankRows;
  const colW = size / opts.plankCols;
  const seam = 2;

  for (let r = 0; r < opts.plankRows; r++) {
    const stagger = (r % 3) * (colW * 0.35);
    for (let c = -1; c <= opts.plankCols + 1; c++) {
      const h = detHash(r * 13 + 5, (c + 10) * 19);
      const base = opts.palette[Math.floor(h * opts.palette.length) % opts.palette.length];
      const px = c * colW + stagger + seam * 0.5;
      const py = r * rowH + seam * 0.5;
      const pw = colW - seam;
      const ph = rowH - seam;

      cCtx.fillStyle = base;
      cCtx.fillRect(px, py, pw, ph);

      // Horizontal wood grain streaks
      cCtx.save();
      cCtx.beginPath();
      cCtx.rect(px, py, pw, ph);
      cCtx.clip();
      for (let g = 0; g < 16; g++) {
        const gh = detHash(r * 31 + g, c * 17 + g);
        const gy = py + gh * ph;
        cCtx.strokeStyle =
          g % 2 === 0
            ? `rgba(60, 38, 22, ${opts.grainAlpha})`
            : `rgba(255, 244, 228, ${opts.grainAlpha * 0.7})`;
        cCtx.lineWidth = 0.8 + gh * 1.4;
        cCtx.beginPath();
        cCtx.moveTo(px, gy);
        cCtx.quadraticCurveTo(px + pw * 0.5, gy + (gh - 0.5) * 4, px + pw, gy + (gh - 0.5) * 2);
        cCtx.stroke();
      }
      cCtx.restore();

      const lum = Math.round(205 + h * 30);
      bCtx.fillStyle = `rgb(${lum},${lum},${lum})`;
      bCtx.fillRect(px, py, pw, ph);
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

/**
 * Vertical fluted architectural oak paneling for luxury elevator interiors.
 */
function createFlutedWoodTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const slats = 24;
  const slatW = size / slats;

  for (let i = 0; i < slats; i++) {
    const x = i * slatW;
    const h = detHash(i, 91);
    const grad = cCtx.createLinearGradient(x, 0, x + slatW, 0);
    grad.addColorStop(0, '#5B4634');
    grad.addColorStop(0.14, '#A98A68');
    grad.addColorStop(0.5, h > 0.5 ? '#C4A582' : '#BC9B77');
    grad.addColorStop(0.86, '#9B7D5D');
    grad.addColorStop(1, '#4C392A');
    cCtx.fillStyle = grad;
    cCtx.fillRect(x, 0, slatW, size);

    const bGrad = bCtx.createLinearGradient(x, 0, x + slatW, 0);
    bGrad.addColorStop(0, '#2A2A2A');
    bGrad.addColorStop(0.18, '#CFCFCF');
    bGrad.addColorStop(0.5, '#F5F5F5');
    bGrad.addColorStop(0.82, '#CFCFCF');
    bGrad.addColorStop(1, '#2A2A2A');
    bCtx.fillStyle = bGrad;
    bCtx.fillRect(x, 0, slatW, size);
  }

  // Subtle vertical wood fibers
  for (let i = 0; i < 420; i++) {
    const px = detHash(i, 11) * size;
    const py = detHash(i, 29) * size;
    cCtx.fillStyle = i % 2 === 0 ? 'rgba(45,28,16,0.08)' : 'rgba(255,244,225,0.06)';
    cCtx.fillRect(px, py, 1.5, 22);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

/**
 * Fine Venetian / gallery lime plaster micro-grain for interior walls & cast limestone.
 */
function createPlasterTextures(
  baseHex: string,
  grainStrength: number,
  maxAnisotropy: number,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  cCtx.fillStyle = baseHex;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Soft troweled cloud variation
  for (let i = 0; i < 65; i++) {
    const cx = detHash(i, 3) * size;
    const cy = detHash(i, 9) * size;
    const r = 36 + detHash(i, 21) * 70;
    const g = cCtx.createRadialGradient(cx, cy, 4, cx, cy, r);
    const bright = i % 2 === 0;
    g.addColorStop(
      0,
      bright ? `rgba(255,255,255,${grainStrength * 0.55})` : `rgba(80,72,62,${grainStrength * 0.4})`,
    );
    g.addColorStop(1, 'rgba(0,0,0,0)');
    cCtx.fillStyle = g;
    cCtx.fillRect(cx - r, cy - r, r * 2, r * 2);

    const bg = bCtx.createRadialGradient(cx, cy, 4, cx, cy, r);
    bg.addColorStop(0, bright ? 'rgba(210,210,210,0.18)' : 'rgba(65,65,65,0.18)');
    bg.addColorStop(1, 'rgba(128,128,128,0)');
    bCtx.fillStyle = bg;
    bCtx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }

  for (let i = 0; i < 700; i++) {
    const px = detHash(i, 37) * size;
    const py = detHash(i, 53) * size;
    cCtx.fillStyle =
      i % 2 === 0
        ? `rgba(45,40,34,${grainStrength * 0.45})`
        : `rgba(255,255,255,${grainStrength * 0.6})`;
    cCtx.fillRect(px, py, 2, 2);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

/**
 * Brushed vertical stainless steel texture for elevator doors & architectural surrounds.
 */
function createBrushedMetalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#C7CED6';
  ctx.fillRect(0, 0, size, size);

  for (let x = 0; x < size; x++) {
    const h = detHash(x, 15);
    ctx.fillStyle =
      h > 0.5
        ? `rgba(255,255,255,${(h - 0.5) * 0.22})`
        : `rgba(50,60,72,${(0.5 - h) * 0.2})`;
    ctx.fillRect(x, 0, 1, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Refined ribbed architectural entrance vestibule mat with champagne aluminum perimeter trim.
 */
function createEntranceMatTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Brushed champagne outer frame
  ctx.fillStyle = '#CBBDA4';
  ctx.fillRect(0, 0, 512, 256);

  // Dark charcoal recessed architectural carpet
  ctx.fillStyle = '#252931';
  ctx.fillRect(10, 10, 492, 236);

  // Fine woven ribs
  for (let y = 18; y < 238; y += 7) {
    ctx.fillStyle = '#313742';
    ctx.fillRect(18, y, 476, 3);
    ctx.fillStyle = '#1D2027';
    ctx.fillRect(18, y + 3, 476, 1.5);
  }

  // Subtle Friendr double-line architectural inlay inset
  ctx.strokeStyle = 'rgba(203, 189, 164, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, 472, 216);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.5,
  );
  grad.addColorStop(0, 'rgba(20, 22, 28, 0.30)');
  grad.addColorStop(0.55, 'rgba(20, 22, 28, 0.11)');
  grad.addColorStop(1, 'rgba(20, 22, 28, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Kiln-fired architectural heritage brick exterior with crisp recessed mortar joints,
 * beveled top/bottom kiln lighting, mineral speckling, and relief bump map.
 */
function createBrickTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Warm architectural lime-sand mortar bed
  cCtx.fillStyle = '#D7CFC3';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#3E3E3E';
  bCtx.fillRect(0, 0, size, size);

  const rows = 16;
  const cols = 8;
  const rowH = size / rows;
  const colW = size / cols;
  const mortar = 3.2;

  const palette = [
    '#9E4B3C',
    '#AA5544',
    '#8E4033',
    '#B25E4C',
    '#843C30',
    '#A45141',
    '#79382E',
    '#96483A',
    '#AC5948',
  ];

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 1 ? colW * 0.5 : 0;
    for (let c = -1; c <= cols; c++) {
      const h = detHash(r, (c + cols) % cols);
      const baseHex = palette[Math.floor(h * palette.length) % palette.length];
      const bx = c * colW + offset + mortar * 0.5;
      const by = r * rowH + mortar * 0.5;
      const bw = colW - mortar;
      const bh = rowH - mortar;

      cCtx.fillStyle = baseHex;
      cCtx.fillRect(bx, by, bw, bh);

      // Subtle beveled top sunlit edge & bottom kiln shadow
      cCtx.fillStyle = 'rgba(255, 236, 220, 0.11)';
      cCtx.fillRect(bx, by, bw, 3);
      cCtx.fillStyle = 'rgba(26, 12, 10, 0.18)';
      cCtx.fillRect(bx, by + bh - 3, bw, 3);
      cCtx.fillStyle = 'rgba(26, 12, 10, 0.08)';
      cCtx.fillRect(bx, by, 2, bh);

      // Fine clay mineral speckle inside brick
      for (let s = 0; s < 6; s++) {
        const sh = detHash(r * 7 + s, c * 13 + s);
        cCtx.fillStyle = s % 2 === 0 ? 'rgba(32,14,10,0.13)' : 'rgba(244,218,198,0.09)';
        cCtx.fillRect(bx + sh * (bw - 4), by + ((sh * 9.7) % 1) * (bh - 3), 3, 2);
      }

      const lum = Math.round(188 + h * 46);
      bCtx.fillStyle = `rgb(${lum},${lum},${lum})`;
      bCtx.fillRect(bx, by, bw, bh);
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

export function applyWorldBoxBrickUVs(
  geo: THREE.BoxGeometry,
  w: number,
  h: number,
  d: number,
  tileWorldSize = 5.5,
): THREE.BoxGeometry {
  const uv = geo.attributes.uv;
  if (!uv) return geo;
  // BoxGeometry face order: +X (d,h), -X (d,h), +Y (w,d), -Y (w,d), +Z (w,h), -Z (w,h)
  const faceDims: [number, number][] = [
    [d, h],
    [d, h],
    [w, d],
    [w, d],
    [w, h],
    [w, h],
  ];
  for (let f = 0; f < 6; f++) {
    const [fw, fh] = faceDims[f];
    const su = Math.max(0.15, fw / tileWorldSize);
    const sv = Math.max(0.15, fh / tileWorldSize);
    const base = f * 4;
    for (let v = 0; v < 4; v++) {
      const idx = base + v;
      uv.setXY(idx, uv.getX(idx) * su, uv.getY(idx) * sv);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

export function createPromenadeMaterials(
  isSoftwareGl: boolean,
  maxAnisotropy: number,
): PromenadeMaterials {
  const textures: THREE.Texture[] = [];

  // 1. Grand Concourse Honed Travertine & Marble
  const concourseTex = createArchitecturalStoneTextures(
    {
      baseColors: ['#F4F1EA', '#EFECE4', '#F6F4EE', '#ECE8DF'],
      groutHex: '#D8D2C6',
      veinColor: 'rgba(162, 150, 134, 0.18)',
      tilesPerAxis: 4,
      groutWidth: 2.2,
      inlayColor: 'rgba(196, 178, 146, 0.32)',
      speckleCount: 500,
    },
    maxAnisotropy,
  );
  textures.push(concourseTex.map, concourseTex.bumpMap);

  // 2. Wing & Residential Gallery Limestone
  const wingTex = createArchitecturalStoneTextures(
    {
      baseColors: ['#F2F0EB', '#ECEAE3', '#F5F3EE', '#EAE7DF'],
      groutHex: '#D5D1C8',
      veinColor: 'rgba(155, 148, 140, 0.14)',
      tilesPerAxis: 4,
      groutWidth: 2.0,
      inlayColor: 'rgba(182, 174, 162, 0.24)',
      speckleCount: 420,
    },
    maxAnisotropy,
  );
  textures.push(wingTex.map, wingTex.bumpMap);

  // 3. Boutique Polished Terrazzo Stone
  const shopTex = createArchitecturalStoneTextures(
    {
      baseColors: ['#F7F4EE', '#F3EFE8', '#FAF8F3'],
      groutHex: '#DDD7CC',
      veinColor: 'rgba(176, 164, 148, 0.14)',
      tilesPerAxis: 4,
      groutWidth: 1.8,
      speckleCount: 900,
    },
    maxAnisotropy,
  );
  shopTex.map.repeat.set(2.4, 2.0);
  shopTex.bumpMap.repeat.set(2.4, 2.0);
  textures.push(shopTex.map, shopTex.bumpMap);

  // 4. Exterior Rooftop Architectural Porcelain Pavers
  const roofTex = createArchitecturalStoneTextures(
    {
      baseColors: ['#DAD7D0', '#D3D0C8', '#DFDCD5', '#CFCBC3'],
      groutHex: '#ACA79E',
      veinColor: 'rgba(110, 106, 98, 0.12)',
      tilesPerAxis: 4,
      groutWidth: 3.0,
      speckleCount: 720,
    },
    maxAnisotropy,
  );
  textures.push(roofTex.map, roofTex.bumpMap);

  // 5. Residential Loft Wide-Plank European White Oak
  const oakVacantTex = createWoodPlankTextures(
    {
      palette: ['#DEC8AC', '#D7BF9F', '#E2CEB4', '#D1B897', '#DBC4A7'],
      seamHex: '#9E8568',
      grainAlpha: 0.12,
      plankRows: 8,
      plankCols: 2,
    },
    maxAnisotropy,
  );
  oakVacantTex.map.repeat.set(2.2, 2.8);
  oakVacantTex.bumpMap.repeat.set(2.2, 2.8);
  textures.push(oakVacantTex.map, oakVacantTex.bumpMap);

  const oakClaimedTex = createWoodPlankTextures(
    {
      palette: ['#E2C9B2', '#DCBFAA', '#E7D1BC', '#D6B7A0', '#E0C6B0'],
      seamHex: '#9B7D69',
      grainAlpha: 0.12,
      plankRows: 8,
      plankCols: 2,
    },
    maxAnisotropy,
  );
  oakClaimedTex.map.repeat.set(2.2, 2.8);
  oakClaimedTex.bumpMap.repeat.set(2.2, 2.8);
  textures.push(oakClaimedTex.map, oakClaimedTex.bumpMap);

  // 6. Architectural Smoked Walnut Doors
  const walnutDoorTex = createWoodPlankTextures(
    {
      palette: ['#534339', '#4A3B32', '#5B4A3F', '#45372E'],
      seamHex: '#312620',
      grainAlpha: 0.18,
      plankRows: 6,
      plankCols: 1,
    },
    maxAnisotropy,
  );
  textures.push(walnutDoorTex.map, walnutDoorTex.bumpMap);

  // 7. Elevator Cabin Dark Architectural Slate / Marble Floor
  const elevFloorTex = createArchitecturalStoneTextures(
    {
      baseColors: ['#2F343D', '#353B45', '#2B3039'],
      groutHex: '#505764',
      veinColor: 'rgba(210, 218, 230, 0.14)',
      tilesPerAxis: 3,
      groutWidth: 2.0,
      inlayColor: 'rgba(207, 194, 168, 0.55)',
      speckleCount: 240,
    },
    maxAnisotropy,
  );
  elevFloorTex.map.repeat.set(2, 1.2);
  elevFloorTex.bumpMap.repeat.set(2, 1.2);
  textures.push(elevFloorTex.map, elevFloorTex.bumpMap);

  // 8. Elevator Fluted Warm Oak Cabin Walls
  const flutedTex = createFlutedWoodTextures(maxAnisotropy);
  flutedTex.map.repeat.set(2.5, 1);
  flutedTex.bumpMap.repeat.set(2.5, 1);
  textures.push(flutedTex.map, flutedTex.bumpMap);

  // 9. Venetian Lime Plaster Interior Walls & Honed Cast Limestone
  const plasterTex = createPlasterTextures('#F6F4EF', 0.09, maxAnisotropy);
  textures.push(plasterTex.map, plasterTex.bumpMap);

  const castStoneTex = createPlasterTextures('#DDD7CC', 0.14, maxAnisotropy);
  textures.push(castStoneTex.map, castStoneTex.bumpMap);

  // 10. Brushed Stainless Steel
  const brushedSteelTex = createBrushedMetalTexture(maxAnisotropy);
  textures.push(brushedSteelTex);

  // 11. Entrance Mat, Contact Shadow & Heritage Exterior Brick
  const matTex = createEntranceMatTexture(maxAnisotropy);
  textures.push(matTex);

  const shadowTex = createContactShadowTexture();
  textures.push(shadowTex);

  const brickTex = createBrickTextures(maxAnisotropy);
  textures.push(brickTex.map, brickTex.bumpMap);

  // ── Materials ──────────────────────────────────────────────────────────────

  const floorSlab = new THREE.MeshStandardMaterial({
    map: concourseTex.map,
    bumpMap: concourseTex.bumpMap,
    bumpScale: 0.025,
    roughness: 0.36,
    metalness: 0.04,
  });

  const wingFloor = new THREE.MeshStandardMaterial({
    map: wingTex.map,
    bumpMap: wingTex.bumpMap,
    bumpScale: 0.024,
    roughness: 0.38,
    metalness: 0.04,
  });

  const shopFloor = new THREE.MeshStandardMaterial({
    map: shopTex.map,
    bumpMap: shopTex.bumpMap,
    bumpScale: 0.02,
    roughness: 0.32,
    metalness: 0.05,
  });

  const roofDeck = new THREE.MeshStandardMaterial({
    map: roofTex.map,
    bumpMap: roofTex.bumpMap,
    bumpScale: 0.045,
    roughness: 0.72,
    metalness: 0.02,
  });

  const loftVacant = new THREE.MeshStandardMaterial({
    map: oakVacantTex.map,
    bumpMap: oakVacantTex.bumpMap,
    bumpScale: 0.028,
    roughness: 0.44,
    metalness: 0.02,
  });

  const loftClaimed = new THREE.MeshStandardMaterial({
    map: oakClaimedTex.map,
    bumpMap: oakClaimedTex.bumpMap,
    bumpScale: 0.028,
    roughness: 0.42,
    metalness: 0.03,
  });

  const loftHighlight = new THREE.MeshStandardMaterial({
    color: 0xd4eefb,
    emissive: 0x5ab7e6,
    emissiveIntensity: 0.25,
    roughness: 0.45,
    metalness: 0.08,
  });

  const carFloor = new THREE.MeshStandardMaterial({
    map: elevFloorTex.map,
    bumpMap: elevFloorTex.bumpMap,
    bumpScale: 0.025,
    roughness: 0.28,
    metalness: 0.08,
  });

  const wallBody = new THREE.MeshStandardMaterial({
    map: plasterTex.map,
    bumpMap: plasterTex.bumpMap,
    bumpScale: 0.015,
    roughness: 0.78,
    metalness: 0.02,
  });

  const wainscotPanel = new THREE.MeshStandardMaterial({
    color: 0xefece5,
    roughness: 0.54,
    metalness: 0.03,
  });

  const castStone = new THREE.MeshStandardMaterial({
    map: castStoneTex.map,
    bumpMap: castStoneTex.bumpMap,
    bumpScale: 0.035,
    roughness: 0.68,
    metalness: 0.02,
  });

  const ceilingSoffit = new THREE.MeshStandardMaterial({
    color: 0xfaf9f5,
    roughness: 0.86,
    metalness: 0.0,
  });

  const exteriorBrick = new THREE.MeshStandardMaterial({
    map: brickTex.map,
    bumpMap: brickTex.bumpMap,
    bumpScale: 0.095,
    roughness: 0.86,
    metalness: 0.02,
  });

  const wallCap = new THREE.MeshStandardMaterial({
    color: 0x252932,
    roughness: 0.44,
    metalness: 0.24,
  });

  const doorLeaf = new THREE.MeshStandardMaterial({
    map: walnutDoorTex.map,
    bumpMap: walnutDoorTex.bumpMap,
    bumpScale: 0.025,
    roughness: 0.44,
    metalness: 0.04,
  });

  const doorFrame = new THREE.MeshPhysicalMaterial({
    color: 0x25272e,
    roughness: 0.3,
    metalness: 0.78,
    clearcoat: 0.22,
  });

  const facadeGlass = new THREE.MeshPhysicalMaterial({
    color: 0xdcebf4,
    roughness: 0.1,
    metalness: 0.12,
    transmission: isSoftwareGl ? 0 : 0.48,
    transparent: true,
    opacity: isSoftwareGl ? 0.34 : 0.62,
    ior: 1.5,
    depthWrite: false,
  });

  const glassPanel = new THREE.MeshPhysicalMaterial({
    color: 0xe6f4fb,
    roughness: 0.08,
    metalness: 0.06,
    transmission: isSoftwareGl ? 0 : 0.65,
    transparent: true,
    opacity: isSoftwareGl ? 0.36 : 0.78,
    ior: 1.5,
    thickness: 0.35,
    depthWrite: false,
  });

  const shaftGlass = new THREE.MeshPhysicalMaterial({
    color: 0xdff1fa,
    roughness: 0.1,
    metalness: 0.08,
    transmission: isSoftwareGl ? 0 : 0.55,
    transparent: true,
    opacity: isSoftwareGl ? 0.28 : 0.55,
    ior: 1.48,
    depthWrite: false,
  });

  const balustradeGlass = new THREE.MeshPhysicalMaterial({
    color: 0xdff0fa,
    roughness: 0.08,
    metalness: 0.1,
    transmission: isSoftwareGl ? 0 : 0.62,
    transparent: true,
    opacity: isSoftwareGl ? 0.32 : 0.54,
    ior: 1.5,
    depthWrite: false,
  });

  const brushedMetal = new THREE.MeshPhysicalMaterial({
    map: brushedSteelTex,
    color: 0xd6dce4,
    roughness: 0.24,
    metalness: 0.88,
    anisotropy: 0.75,
  });

  const champagneMetal = new THREE.MeshPhysicalMaterial({
    color: 0xd2c4a8,
    roughness: 0.26,
    metalness: 0.86,
    clearcoat: 0.15,
  });

  const carInterior = new THREE.MeshStandardMaterial({
    map: flutedTex.map,
    bumpMap: flutedTex.bumpMap,
    bumpScale: 0.06,
    roughness: 0.46,
    metalness: 0.05,
  });

  const panelBox = new THREE.MeshStandardMaterial({
    color: 0x1d2129,
    roughness: 0.22,
    metalness: 0.72,
  });

  const elevDisplay = new THREE.MeshStandardMaterial({
    color: 0x79ccf7,
    emissive: 0x3b9ed6,
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.2,
  });

  const elevLuminousCeiling = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xf4f8ff,
    emissiveIntensity: 0.9,
    roughness: 0.3,
    metalness: 0.0,
  });

  const coveGlow = new THREE.MeshStandardMaterial({
    color: 0xfffaf0,
    emissive: 0xffeacc,
    emissiveIntensity: 1.05,
    roughness: 0.25,
    metalness: 0.0,
  });

  const thresholdDoor = new THREE.MeshStandardMaterial({
    color: 0xe4dfd5,
    roughness: 0.32,
    metalness: 0.24,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const thresholdElevator = new THREE.MeshStandardMaterial({
    color: 0xc5ccd6,
    roughness: 0.26,
    metalness: 0.76,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const accentBlueGlow = new THREE.MeshStandardMaterial({
    color: 0x7fd2f7,
    emissive: 0x4caee0,
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.15,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const accentPinkGlow = new THREE.MeshStandardMaterial({
    color: 0xf494b8,
    emissive: 0xe36b9a,
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.15,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const accentPurpleGlow = new THREE.MeshStandardMaterial({
    color: 0xb79af7,
    emissive: 0x8d6de6,
    emissiveIntensity: 0.6,
    roughness: 0.25,
    metalness: 0.15,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const entranceMat = new THREE.MeshStandardMaterial({
    map: matTex,
    roughness: 0.9,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const swingLine = new THREE.LineBasicMaterial({
    color: 0x58606d,
    transparent: true,
    opacity: 0.4,
  });

  const contactShadow = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.6,
  });

  const allMaterials = [
    floorSlab,
    wingFloor,
    roofDeck,
    shopFloor,
    loftVacant,
    loftClaimed,
    loftHighlight,
    carFloor,
    wallBody,
    wainscotPanel,
    castStone,
    ceilingSoffit,
    exteriorBrick,
    wallCap,
    doorLeaf,
    doorFrame,
    facadeGlass,
    glassPanel,
    shaftGlass,
    balustradeGlass,
    brushedMetal,
    champagneMetal,
    carInterior,
    panelBox,
    elevDisplay,
    elevLuminousCeiling,
    coveGlow,
    thresholdDoor,
    thresholdElevator,
    accentBlueGlow,
    accentPinkGlow,
    accentPurpleGlow,
    entranceMat,
    swingLine,
    contactShadow,
  ];

  return {
    floorSlab,
    wingFloor,
    roofDeck,
    shopFloor,
    loftVacant,
    loftClaimed,
    loftHighlight,
    carFloor,
    wallBody,
    wainscotPanel,
    castStone,
    ceilingSoffit,
    exteriorBrick,
    wallCap,
    doorLeaf,
    doorFrame,
    facadeGlass,
    glassPanel,
    shaftGlass,
    balustradeGlass,
    brushedMetal,
    champagneMetal,
    carInterior,
    panelBox,
    elevDisplay,
    elevLuminousCeiling,
    coveGlow,
    thresholdDoor,
    thresholdElevator,
    accentBlueGlow,
    accentPinkGlow,
    accentPurpleGlow,
    entranceMat,
    swingLine,
    contactShadow,
    dispose: () => {
      textures.forEach((t) => t.dispose());
      allMaterials.forEach((m) => m.dispose());
    },
  };
}
