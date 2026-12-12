import * as THREE from 'three';
import { PlacedFurnitureItem } from '../data/friendrTypes';
import { FURNITURE_BY_ID } from '../data/furnitureCatalog';
import { PromenadeMaterials } from './materials';

export interface BuiltFurnitureMesh {
  group: THREE.Group;
  dispose: () => void;
}

export function buildFurnitureGroup(
  catalogId: string,
  mats: PromenadeMaterials,
  options?: { isGhost?: boolean; instanceId?: string; customColor?: string },
): BuiltFurnitureMesh {
  const spec = FURNITURE_BY_ID[catalogId];
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const localMats: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    localMats.push(m);
    return m;
  };

  const ghost = Boolean(options?.isGhost);
  const wrapMat = (colorHex: number | string, roughness = 0.65, metalness = 0.05) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness,
        metalness,
        transparent: ghost,
        opacity: ghost ? 0.52 : 1,
      }),
    );

  const hasCustomColor = Boolean(options?.customColor);
  const ivory = wrapMat('#F6F4EE', 0.85, 0.02);
  const warmWood = wrapMat('#C9A882', 0.58, 0.06);
  const darkMetal = wrapMat('#262B34', 0.3, 0.78);
  const accentMat = wrapMat(options?.customColor || spec?.accentHex || '#F28FB1', 0.55, 0.08);
  const customUpholstery = hasCustomColor ? wrapMat(options!.customColor!, 0.8, 0.03) : ivory;
  const leafGreen = wrapMat('#3F8C5C', 0.62, 0.04);

  if (catalogId === 'boucle-sofa') {
    // Grounded contact shadow + frame + cushions + throw pillow
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.5, 0.22, 1.08)), warmWood);
    base.position.set(0, 0.16, 0);
    base.castShadow = !ghost;
    const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.38, 0.24, 0.96)), customUpholstery);
    seat.position.set(0, 0.38, 0.04);
    seat.castShadow = !ghost;
    const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.44, 0.52, 0.22)), customUpholstery);
    back.position.set(0, 0.68, -0.38);
    back.castShadow = !ghost;
    const armGeo = trackGeo(new THREE.BoxGeometry(0.2, 0.42, 1.0));
    const armL = new THREE.Mesh(armGeo, customUpholstery);
    armL.position.set(-1.14, 0.52, 0);
    const armR = new THREE.Mesh(armGeo, customUpholstery);
    armR.position.set(1.14, 0.52, 0);
    const pillow = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.38, 0.34, 0.14)),
      hasCustomColor ? ivory : accentMat,
    );
    pillow.position.set(-0.78, 0.62, -0.18);
    pillow.rotation.set(-0.22, 0.3, 0.12);
    group.add(base, seat, back, armL, armR, pillow);
  } else if (catalogId === 'accent-chair') {
    const legGeo = trackGeo(new THREE.CylinderGeometry(0.03, 0.025, 0.35, 8));
    for (const [lx, lz] of [
      [-0.38, -0.38],
      [0.38, -0.38],
      [-0.38, 0.38],
      [0.38, 0.38],
    ]) {
      const leg = new THREE.Mesh(legGeo, darkMetal);
      leg.position.set(lx, 0.175, lz);
      group.add(leg);
    }
    const cushion = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.48, 0.46, 0.22, 18)), accentMat);
    cushion.position.set(0, 0.42, 0);
    cushion.castShadow = !ghost;
    const backrest = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.49, 0.49, 0.42, 18, 1, false, Math.PI * 0.65, Math.PI * 0.7)),
      accentMat,
    );
    backrest.position.set(0, 0.68, -0.02);
    backrest.castShadow = !ghost;
    group.add(cushion, backrest);
  } else if (catalogId === 'glass-coffee-table') {
    const plinthGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.2, 0.36, 16));
    const plinthMat = hasCustomColor ? accentMat : ivory;
    const p1 = new THREE.Mesh(plinthGeo, plinthMat);
    p1.position.set(-0.5, 0.18, 0);
    const p2 = new THREE.Mesh(plinthGeo, plinthMat);
    p2.position.set(0.5, 0.18, 0);
    const topGlass = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.75, 0.06, 1.02)),
      ghost ? wrapMat('#7ED0F5', 0.2) : mats.glassPanel,
    );
    topGlass.position.set(0, 0.39, 0);
    group.add(p1, p2, topGlass);
  } else if (catalogId === 'vanity-mirror') {
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 0.08, 0.42)), warmWood);
    base.position.set(0, 0.04, 0);
    const frame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.96, 1.85, 0.07)),
      hasCustomColor ? accentMat : darkMetal,
    );
    frame.position.set(0, 0.98, -0.04);
    frame.castShadow = !ghost;
    const glass = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.86, 1.75, 0.08)),
      wrapMat('#DCECF5', 0.08, 0.85),
    );
    glass.position.set(0, 0.98, -0.035);
    group.add(base, frame, glass);
  } else if (catalogId === 'floor-lamp') {
    const lampMetal = hasCustomColor ? accentMat : darkMetal;
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.26, 0.06, 16)), lampMetal);
    base.position.set(0, 0.03, 0);
    const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.035, 1.75, 10)), lampMetal);
    stem.position.set(0, 0.9, 0);
    stem.castShadow = !ghost;
    const globe = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.2, 16, 14)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xfffaf0,
          emissive: 0xffe8c2,
          emissiveIntensity: ghost ? 0.1 : 0.45,
          roughness: 0.25,
          transparent: ghost,
          opacity: ghost ? 0.55 : 1,
        }),
      ),
    );
    globe.position.set(0, 1.86, 0);
    group.add(base, stem, globe);
  } else if (catalogId === 'monstera-planter') {
    const pot = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.32, 0.24, 0.5, 16)),
      hasCustomColor ? accentMat : ivory,
    );
    pot.position.set(0, 0.25, 0);
    pot.castShadow = !ghost;
    const soil = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.29, 0.29, 0.04, 14)), darkMetal);
    soil.position.set(0, 0.49, 0);
    group.add(pot, soil);
    const leafGeo = trackGeo(new THREE.ConeGeometry(0.22, 0.52, 6));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const leaf = new THREE.Mesh(leafGeo, leafGreen);
      leaf.position.set(Math.cos(a) * 0.22, 0.8 + (i % 2) * 0.14, Math.sin(a) * 0.22);
      leaf.rotation.z = -Math.cos(a) * 0.6;
      leaf.rotation.x = Math.sin(a) * 0.6;
      leaf.castShadow = !ghost;
      group.add(leaf);
    }
  } else if (catalogId === 'woven-rug') {
    const rug = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.35, 0.03, 2.35)), ivory);
    rug.position.set(0, 0.015, 0);
    rug.receiveShadow = true;
    const border = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.0, 0.035, 2.0)), accentMat);
    border.position.set(0, 0.018, 0);
    group.add(rug, border);
  } else {
    // audio-console
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.85, 0.72)), ivory);
    body.position.set(0, 0.45, 0);
    body.castShadow = !ghost;
    const platterGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 16));
    const p1 = new THREE.Mesh(platterGeo, darkMetal);
    p1.position.set(-0.4, 0.9, 0);
    const p2 = new THREE.Mesh(platterGeo, darkMetal);
    p2.position.set(0.4, 0.9, 0);
    const spkGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.36, 0.24));
    const s1 = new THREE.Mesh(spkGeo, accentMat);
    s1.position.set(-0.78, 1.06, -0.18);
    const s2 = new THREE.Mesh(spkGeo, accentMat);
    s2.position.set(0.78, 1.06, -0.18);
    group.add(body, p1, p2, s1, s2);
  }

  if (options?.instanceId && !ghost) {
    const w = spec?.width ?? 1.2;
    const d = spec?.depth ?? 1.2;
    const hitMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w, 1.2, d)),
      trackMat(new THREE.MeshBasicMaterial({ visible: false })),
    );
    hitMesh.position.y = 0.6;
    hitMesh.userData.furnitureInstanceId = options.instanceId;
    hitMesh.layers.enable(1);
    group.add(hitMesh);
  }

  return {
    group,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      localMats.forEach((m) => m.dispose());
    },
  };
}

export function buildPlacedFurnitureSet(
  items: PlacedFurnitureItem[],
  mats: PromenadeMaterials,
): { group: THREE.Group; interactiveMeshes: THREE.Object3D[]; dispose: () => void } {
  const group = new THREE.Group();
  const interactiveMeshes: THREE.Object3D[] = [];
  const disposers: (() => void)[] = [];

  for (const item of items) {
    const built = buildFurnitureGroup(item.catalogId, mats, {
      instanceId: item.instanceId,
      customColor: item.customColor,
    });
    built.group.position.set(item.x, 0, item.z);
    built.group.rotation.y = (item.rotationDeg * Math.PI) / 180;
    const itemScale = typeof item.scale === 'number' && Number.isFinite(item.scale) ? item.scale : 1;
    if (Math.abs(itemScale - 1) > 0.001) {
      built.group.scale.setScalar(itemScale);
    }
    group.add(built.group);
    disposers.push(built.dispose);

    built.group.traverse((child) => {
      if (child.userData.furnitureInstanceId) {
        interactiveMeshes.push(child);
      }
    });
  }

  return {
    group,
    interactiveMeshes,
    dispose: () => disposers.forEach((fn) => fn()),
  };
}
