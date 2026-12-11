import * as THREE from 'three';

export interface PromenadeMaterials {
  floorSlab: THREE.MeshStandardMaterial;
  wingFloor: THREE.MeshStandardMaterial;
  roofDeck: THREE.MeshStandardMaterial;
  wallBody: THREE.MeshStandardMaterial;
  wallCap: THREE.MeshStandardMaterial;
  facadeGlass: THREE.MeshPhysicalMaterial;
  doorLeaf: THREE.MeshStandardMaterial;
  doorFrame: THREE.MeshPhysicalMaterial;
  glassPanel: THREE.MeshPhysicalMaterial;
  shaftGlass: THREE.MeshPhysicalMaterial;
  brushedMetal: THREE.MeshPhysicalMaterial;
  carInterior: THREE.MeshStandardMaterial;
  carFloor: THREE.MeshStandardMaterial;
  panelBox: THREE.MeshStandardMaterial;
  entranceMat: THREE.MeshStandardMaterial;
  shopFloor: THREE.MeshStandardMaterial;
  loftVacant: THREE.MeshStandardMaterial;
  loftClaimed: THREE.MeshStandardMaterial;
  loftHighlight: THREE.MeshStandardMaterial;
  swingLine: THREE.LineBasicMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  dispose: () => void;
}

function createFloorGridTexture(
  bgHex: string,
  subLineHex: string,
  majorLineHex: string,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle architectural concrete/stone grain
  for (let i = 0; i < 550; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const px = Math.abs(x) * size;
    const py = Math.abs(y) * size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(24,26,31,0.02)' : 'rgba(255,255,255,0.22)';
    ctx.fillRect(px, py, 2, 2);
  }

  // 4x4 subdivisions per 10-unit tile (~2.5 units each, matching ~6.25 sq units per player capacity cell)
  ctx.strokeStyle = subLineHex;
  ctx.lineWidth = 1;
  const step = size / 4;
  for (let i = 1; i < 4; i++) {
    const p = Math.round(i * step) + 0.5;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Major 10-unit architectural bay grid border
  ctx.strokeStyle = majorLineHex;
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createEntranceMatTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#2A2F38';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = '#363C47';
  for (let y = 12; y < 244; y += 10) {
    ctx.fillRect(14, y, 484, 4);
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 496, 240);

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
    size * 0.1,
    size / 2,
    size / 2,
    size * 0.5,
  );
  grad.addColorStop(0, 'rgba(20, 24, 31, 0.34)');
  grad.addColorStop(0.6, 'rgba(20, 24, 31, 0.12)');
  grad.addColorStop(1, 'rgba(20, 24, 31, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPromenadeMaterials(
  isSoftwareGl: boolean,
  maxAnisotropy: number,
): PromenadeMaterials {
  const textures: THREE.Texture[] = [];

  // 10-unit major grid tiles across 80x80 core (8x8 repeats)
  const coreTex = createFloorGridTexture(
    '#F4F3ED',
    'rgba(24, 26, 31, 0.045)',
    'rgba(24, 26, 31, 0.13)',
    8,
    8,
    maxAnisotropy,
  );
  textures.push(coreTex);

  const wingTex = createFloorGridTexture(
    '#F0EFE8',
    'rgba(24, 26, 31, 0.04)',
    'rgba(24, 26, 31, 0.12)',
    14,
    8,
    maxAnisotropy,
  );
  textures.push(wingTex);

  const roofTex = createFloorGridTexture(
    '#E8E7E0',
    'rgba(24, 26, 31, 0.05)',
    'rgba(24, 26, 31, 0.14)',
    9,
    8,
    maxAnisotropy,
  );
  textures.push(roofTex);

  const matTex = createEntranceMatTexture(maxAnisotropy);
  textures.push(matTex);

  const shadowTex = createContactShadowTexture();
  textures.push(shadowTex);

  const floorSlab = new THREE.MeshStandardMaterial({
    map: coreTex,
    roughness: 0.74,
    metalness: 0.03,
  });

  const wingFloor = new THREE.MeshStandardMaterial({
    map: wingTex,
    roughness: 0.76,
    metalness: 0.03,
  });

  const roofDeck = new THREE.MeshStandardMaterial({
    map: roofTex,
    roughness: 0.82,
    metalness: 0.02,
  });

  const wallBody = new THREE.MeshStandardMaterial({
    color: 0xf7f6f1,
    roughness: 0.64,
    metalness: 0.04,
  });

  const wallCap = new THREE.MeshStandardMaterial({
    color: 0x242931,
    roughness: 0.48,
    metalness: 0.25,
  });

  const facadeGlass = new THREE.MeshPhysicalMaterial({
    color: 0xdcebf4,
    roughness: 0.14,
    metalness: 0.12,
    transmission: isSoftwareGl ? 0 : 0.45,
    transparent: true,
    opacity: isSoftwareGl ? 0.34 : 0.65,
    ior: 1.5,
    depthWrite: false,
  });

  const doorLeaf = new THREE.MeshStandardMaterial({
    color: 0x3b424d,
    roughness: 0.38,
    metalness: 0.35,
  });

  const doorFrame = new THREE.MeshPhysicalMaterial({
    color: 0x1e2229,
    roughness: 0.28,
    metalness: 0.78,
    clearcoat: 0.25,
  });

  const glassPanel = new THREE.MeshPhysicalMaterial({
    color: 0xe6f4fb,
    roughness: 0.1,
    metalness: 0.05,
    transmission: isSoftwareGl ? 0 : 0.65,
    transparent: true,
    opacity: isSoftwareGl ? 0.36 : 0.82,
    ior: 1.5,
    thickness: 0.4,
    depthWrite: false,
  });

  const shaftGlass = new THREE.MeshPhysicalMaterial({
    color: 0xdff1fa,
    roughness: 0.12,
    metalness: 0.08,
    transmission: isSoftwareGl ? 0 : 0.55,
    transparent: true,
    opacity: isSoftwareGl ? 0.28 : 0.55,
    ior: 1.48,
    depthWrite: false,
  });

  const brushedMetal = new THREE.MeshPhysicalMaterial({
    color: 0xb7c0cb,
    roughness: 0.26,
    metalness: 0.9,
    anisotropy: 0.75,
  });

  const carInterior = new THREE.MeshStandardMaterial({
    color: 0xfcfbf7,
    roughness: 0.45,
    metalness: 0.12,
  });

  const carFloor = new THREE.MeshStandardMaterial({
    color: 0xd9e8f0,
    roughness: 0.55,
    metalness: 0.08,
  });

  const panelBox = new THREE.MeshStandardMaterial({
    color: 0x7ed0f5,
    emissive: 0x2176a3,
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.5,
  });

  const entranceMat = new THREE.MeshStandardMaterial({
    map: matTex,
    roughness: 0.92,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const shopFloor = new THREE.MeshStandardMaterial({
    color: 0xf0ece2,
    roughness: 0.68,
    metalness: 0.04,
  });

  const loftVacant = new THREE.MeshStandardMaterial({
    color: 0xeeece4,
    roughness: 0.68,
    metalness: 0.03,
  });

  const loftClaimed = new THREE.MeshStandardMaterial({
    color: 0xf7dce7,
    emissive: 0xe682a8,
    emissiveIntensity: 0.18,
    roughness: 0.55,
    metalness: 0.05,
  });

  const loftHighlight = new THREE.MeshStandardMaterial({
    color: 0xd4eefb,
    emissive: 0x5ab7e6,
    emissiveIntensity: 0.28,
    roughness: 0.45,
    metalness: 0.08,
  });

  const swingLine = new THREE.LineBasicMaterial({
    color: 0x58606d,
    transparent: true,
    opacity: 0.5,
  });

  const contactShadow = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
  });

  const allMaterials = [
    floorSlab,
    wingFloor,
    roofDeck,
    wallBody,
    wallCap,
    facadeGlass,
    doorLeaf,
    doorFrame,
    glassPanel,
    shaftGlass,
    brushedMetal,
    carInterior,
    carFloor,
    panelBox,
    entranceMat,
    shopFloor,
    loftVacant,
    loftClaimed,
    loftHighlight,
    swingLine,
    contactShadow,
  ];

  return {
    floorSlab,
    wingFloor,
    roofDeck,
    wallBody,
    wallCap,
    facadeGlass,
    doorLeaf,
    doorFrame,
    glassPanel,
    shaftGlass,
    brushedMetal,
    carInterior,
    carFloor,
    panelBox,
    entranceMat,
    shopFloor,
    loftVacant,
    loftClaimed,
    loftHighlight,
    swingLine,
    contactShadow,
    dispose: () => {
      textures.forEach((t) => t.dispose());
      allMaterials.forEach((m) => m.dispose());
    },
  };
}
