import * as THREE from 'three';
import {
  MAIN_DOOR_WIDTH,
  SINGLE_DOOR_HEIGHT,
  SINGLE_DOOR_WIDTH,
} from '../data/promenadeSpec';
import { RoomPortal, RoomShellSpec } from '../data/roomShells';
import { PromenadeMaterials } from './materials';

export interface ExplorerAvatarRig {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  walkPhase: number;
}

export interface BuiltRoomShell {
  group: THREE.Group;
  floorMesh: THREE.Mesh;
  portalMeshes: THREE.Object3D[];
  dispose: () => void;
}

function createSwingArcLines(
  width: number,
  isDouble: boolean,
  dir: 1 | -1,
  mat: THREE.LineBasicMaterial,
): THREE.Group {
  const g = new THREE.Group();
  const radius = isDouble ? width / 2 : width;
  const segments = 14;

  const buildSingleArc = (hingeX: number, signX: number) => {
    const pts: THREE.Vector3[] = [];
    pts.push(new THREE.Vector3(hingeX, 0.04, 0));
    pts.push(new THREE.Vector3(hingeX, 0.04, dir * radius));
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * (Math.PI / 2);
      const px = hingeX + signX * Math.sin(a) * radius;
      const pz = dir * Math.cos(a) * radius;
      pts.push(new THREE.Vector3(px, 0.04, pz));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    g.add(new THREE.Line(geo, mat));
  };

  if (isDouble) {
    buildSingleArc(-width / 2, 1);
    buildSingleArc(width / 2, -1);
  } else {
    buildSingleArc(-width / 2, 1);
  }
  return g;
}

export function createExplorerAvatar(mats: PromenadeMaterials): ExplorerAvatarRig {
  // Human scale: 1 unit = 0.475 m -> ~1.71 m tall = 3.60 units, ~0.48 m wide = 1.0 unit
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x22262e,
    roughness: 0.48,
    metalness: 0.1,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf4d4be,
    roughness: 0.55,
    metalness: 0.02,
  });
  const trouserMat = new THREE.MeshStandardMaterial({
    color: 0x3b4250,
    roughness: 0.65,
    metalness: 0.05,
  });
  const accentPink = new THREE.MeshStandardMaterial({
    color: 0xf28fb1,
    roughness: 0.35,
    metalness: 0.1,
  });
  const accentBlue = new THREE.MeshStandardMaterial({
    color: 0x7ed0f5,
    roughness: 0.35,
    metalness: 0.1,
  });

  // 1. Contact shadow disc
  const shadowGeo = new THREE.CircleGeometry(0.95, 24);
  geos.push(shadowGeo);
  const shadow = new THREE.Mesh(shadowGeo, mats.contactShadow);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  // 2. Legs
  const legGeo = new THREE.CapsuleGeometry(0.2, 0.9, 4, 10);
  legGeo.translate(0, -0.55, 0);
  geos.push(legGeo);

  const leftLeg = new THREE.Mesh(legGeo, trouserMat);
  leftLeg.position.set(-0.25, 1.35, 0);
  leftLeg.castShadow = true;
  group.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, trouserMat);
  rightLeg.position.set(0.25, 1.35, 0);
  rightLeg.castShadow = true;
  group.add(rightLeg);

  // 3. Torso
  const torsoGeo = new THREE.CapsuleGeometry(0.45, 0.72, 6, 14);
  geos.push(torsoGeo);
  const torso = new THREE.Mesh(torsoGeo, bodyMat);
  torso.position.set(0, 2.05, 0);
  torso.castShadow = true;
  group.add(torso);

  // 4. Friendr chest mark
  const emblemGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.06, 16);
  emblemGeo.rotateX(Math.PI / 2);
  geos.push(emblemGeo);
  const e1 = new THREE.Mesh(emblemGeo, accentPink);
  e1.position.set(-0.08, 2.2, 0.44);
  group.add(e1);
  const e2 = new THREE.Mesh(emblemGeo, accentBlue);
  e2.position.set(0.08, 2.2, 0.44);
  group.add(e2);

  // 5. Arms
  const armGeo = new THREE.CapsuleGeometry(0.14, 0.68, 4, 10);
  armGeo.translate(0, -0.4, 0);
  geos.push(armGeo);

  const leftArm = new THREE.Mesh(armGeo, bodyMat);
  leftArm.position.set(-0.6, 2.42, 0);
  leftArm.castShadow = true;
  group.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, bodyMat);
  rightArm.position.set(0.6, 2.42, 0);
  rightArm.castShadow = true;
  group.add(rightArm);

  // 6. Head + hair
  const headGeo = new THREE.SphereGeometry(0.41, 18, 16);
  geos.push(headGeo);
  const head = new THREE.Mesh(headGeo, skinMat);
  head.position.set(0, 3.05, 0);
  head.castShadow = true;
  group.add(head);

  const capGeo = new THREE.SphereGeometry(0.43, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55);
  geos.push(capGeo);
  const hair = new THREE.Mesh(capGeo, bodyMat);
  hair.position.set(0, 3.09, -0.03);
  group.add(hair);

  return {
    group,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    walkPhase: 0,
  };
}

export function buildIsoRoomShell(
  spec: RoomShellSpec,
  mats: PromenadeMaterials,
  isLoftClaimed: boolean,
): BuiltRoomShell {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const localMats: THREE.Material[] = [];
  const portalMeshes: THREE.Object3D[] = [];

  const w = spec.width;
  const d = spec.depth;
  const slabH = 1.6;
  const wallThick = 0.55;

  // 1. Contact shadow beneath empty room shell
  const shadowGeo = new THREE.PlaneGeometry(w * 1.4, d * 1.4);
  geos.push(shadowGeo);
  const shadow = new THREE.Mesh(shadowGeo, mats.contactShadow);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, -slabH - 0.8, 0);
  group.add(shadow);

  // 2. Architectural Room Plinth / Floor Slab scaled cleanly to 10-unit bays
  const slabGeo = new THREE.BoxGeometry(w, slabH, d);
  geos.push(slabGeo);

  let floorMat: THREE.Material = mats.floorSlab;
  if (spec.kind === 'roof') {
    const cloned = mats.roofDeck.clone();
    if (cloned.map) {
      cloned.map = cloned.map.clone();
      cloned.map.repeat.set(w / 10, d / 10);
      cloned.map.needsUpdate = true;
    }
    localMats.push(cloned);
    floorMat = cloned;
  } else if (spec.kind === 'elevator') {
    floorMat = mats.carFloor;
  } else if (spec.kind === 'loft') {
    floorMat = isLoftClaimed ? mats.loftClaimed : mats.loftVacant;
  } else if (spec.kind === 'shop') {
    floorMat = mats.shopFloor;
  } else {
    const cloned = mats.floorSlab.clone();
    if (cloned.map) {
      cloned.map = cloned.map.clone();
      cloned.map.repeat.set(w / 10, d / 10);
      cloned.map.needsUpdate = true;
    }
    localMats.push(cloned);
    floorMat = cloned;
  }

  const floorMesh = new THREE.Mesh(slabGeo, floorMat);
  floorMesh.position.y = -slabH / 2;
  floorMesh.receiveShadow = true;
  floorMesh.layers.enable(1);
  group.add(floorMesh);

  // Dark plinth base trim
  const trimGeo = new THREE.BoxGeometry(w + 0.6, 0.36, d + 0.6);
  geos.push(trimGeo);
  const trim = new THREE.Mesh(trimGeo, mats.wallCap);
  trim.position.y = -slabH + 0.18;
  group.add(trim);

  // Empty building shell wall builder (grand 9.5-unit ceiling height on concourses/wings, 6.5 on small rooms)
  const buildRoomWall = (
    wallSide: 'north' | 'south' | 'west' | 'east',
    length: number,
    height: number,
    portalsOnWall: RoomPortal[],
    isCutawayFront: boolean,
  ) => {
    const wg = new THREE.Group();
    const isNS = wallSide === 'north' || wallSide === 'south';
    const sorted = [...portalsOnWall].sort((a, b) => (isNS ? a.x - b.x : a.z - b.z));
    let cursor = -length / 2;

    const addSeg = (segLen: number, centerPos: number, segH: number, yBase: number, mat: THREE.Material) => {
      if (segLen <= 0.05 || segH <= 0.05) return;
      const g = new THREE.BoxGeometry(segLen, segH, wallThick);
      geos.push(g);
      const m = new THREE.Mesh(g, mat);
      m.position.set(centerPos, yBase + segH / 2, 0);
      m.castShadow = !isCutawayFront;
      m.receiveShadow = true;
      wg.add(m);
    };

    for (const p of sorted) {
      const center = isNS ? p.x : p.z;
      const start = Math.max(-length / 2, center - p.width / 2);
      const end = Math.min(length / 2, center + p.width / 2);

      if (start > cursor + 0.02) {
        const segW = start - cursor;
        const cx = cursor + segW / 2;
        addSeg(segW, cx, height, 0, mats.wallBody);
        addSeg(segW, cx, 0.28, height, mats.wallCap);
      }

      // Door jambs at exact 0.90x2.10m / double / wing scale
      const frameH = isCutawayFront ? Math.min(height + 1.4, SINGLE_DOOR_HEIGHT) : SINGLE_DOOR_HEIGHT;
      addSeg(0.22, start + 0.11, frameH, 0, mats.doorFrame);
      addSeg(0.22, end - 0.11, frameH, 0, mats.doorFrame);

      if (!isCutawayFront) {
        addSeg(p.width, center, height - SINGLE_DOOR_HEIGHT, SINGLE_DOOR_HEIGHT, mats.wallBody);
        addSeg(p.width, center, 0.28, height, mats.wallCap);
      }

      // Blueprint floor swing arc
      if (!p.isElevator) {
        const arcDir: 1 | -1 = wallSide === 'north' || wallSide === 'west' ? 1 : -1;
        const arc = createSwingArcLines(p.width, p.isDouble, arcDir, mats.swingLine);
        arc.position.set(center, 0, 0);
        wg.add(arc);
      } else {
        // Lift call panel next to door
        const panelG = new THREE.BoxGeometry(0.55, 1.1, 0.22);
        geos.push(panelG);
        const panel = new THREE.Mesh(panelG, mats.panelBox);
        panel.position.set(end + 0.65, 2.3, wallSide === 'north' || wallSide === 'west' ? 0.35 : -0.35);
        wg.add(panel);
      }

      cursor = end;
    }

    if (cursor < length / 2 - 0.02) {
      const segW = length / 2 - cursor;
      const cx = cursor + segW / 2;
      addSeg(segW, cx, height, 0, mats.wallBody);
      addSeg(segW, cx, 0.28, height, mats.wallCap);
    }

    // Subtle structural wall pilasters every 20 units on long empty halls (>= 80 units)
    if (!isCutawayFront && length >= 80 && spec.kind !== 'roof') {
      for (let pos = -length / 2 + 20; pos < length / 2; pos += 20) {
        const blockedByDoor = sorted.some((p) => {
          const c = isNS ? p.x : p.z;
          return Math.abs(pos - c) < p.width / 2 + 1.5;
        });
        if (!blockedByDoor) {
          const pilGeo = new THREE.BoxGeometry(1.1, height, wallThick + 0.35);
          geos.push(pilGeo);
          const pil = new THREE.Mesh(pilGeo, mats.wallBody);
          pil.position.set(pos, height / 2, 0);
          pil.castShadow = true;
          pil.receiveShadow = true;
          wg.add(pil);
        }
      }
    }

    if (wallSide === 'north') {
      wg.position.set(0, 0, -d / 2);
    } else if (wallSide === 'south') {
      wg.position.set(0, 0, d / 2);
    } else if (wallSide === 'west') {
      wg.rotation.y = Math.PI / 2;
      wg.position.set(-w / 2, 0, 0);
    } else {
      wg.rotation.y = Math.PI / 2;
      wg.position.set(w / 2, 0, 0);
    }
    group.add(wg);
  };

  // Back walls (North & West) full architectural story height; Front walls (South & East) isometric cutaway
  const isSmallRoom = spec.kind === 'shop' || spec.kind === 'loft' || spec.kind === 'elevator';
  const backH = spec.kind === 'roof' ? 2.4 : isSmallRoom ? 6.5 : 9.4;
  const frontH = spec.kind === 'roof' ? 1.2 : 1.4;

  // L1 has the 12-wide North Main Front Doors + welcome mat inside (directly per blueprint)
  const northPortals = spec.portals.filter((p) => p.wall === 'north');
  if (spec.hasEntranceMat) {
    const mainFrontPortal: RoomPortal = {
      id: 'L1-MAIN-FRONT',
      label: 'Main Front Doors',
      sublabel: '12 wide · 4 leaves',
      targetRoomId: 'L1',
      wall: 'north',
      x: 0,
      z: -d / 2,
      width: MAIN_DOOR_WIDTH,
      isDouble: true,
      spawnX: 0,
      spawnZ: -34,
    };
    buildRoomWall('north', w, backH, [...northPortals, mainFrontPortal], false);

    const matGeo = new THREE.PlaneGeometry(13.5, 6.2);
    geos.push(matGeo);
    const matMesh = new THREE.Mesh(matGeo, mats.entranceMat);
    matMesh.rotation.x = -Math.PI / 2;
    matMesh.position.set(0, 0.03, -d / 2 + 4.0);
    group.add(matMesh);
  } else {
    buildRoomWall('north', w, backH, northPortals, false);
  }

  buildRoomWall(
    'south',
    w,
    frontH,
    spec.portals.filter((p) => p.wall === 'south'),
    true,
  );
  buildRoomWall(
    'west',
    d,
    backH,
    spec.portals.filter((p) => p.wall === 'west'),
    false,
  );
  buildRoomWall(
    'east',
    d,
    frontH,
    spec.portals.filter((p) => p.wall === 'east'),
    true,
  );

  // Interactive Floor Portal Trigger Pads in front of every door / lift
  const portalPadMatNormal = new THREE.MeshStandardMaterial({
    color: 0xdbeeff,
    emissive: 0x4ba7d8,
    emissiveIntensity: 0.25,
    roughness: 0.4,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const portalPadMatElev = new THREE.MeshStandardMaterial({
    color: 0xfadce7,
    emissive: 0xe67da4,
    emissiveIntensity: 0.3,
    roughness: 0.4,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  localMats.push(portalPadMatNormal, portalPadMatElev);

  for (const portal of spec.portals) {
    const padW = Math.max(Math.max(SINGLE_DOOR_WIDTH, 2.2), Math.min(portal.width, 6.5));
    const padD = 2.4;
    const isNS = portal.wall === 'north' || portal.wall === 'south';
    const padGeo = new THREE.BoxGeometry(isNS ? padW : padD, 0.08, isNS ? padD : padW);
    geos.push(padGeo);

    const pad = new THREE.Mesh(
      padGeo,
      portal.isElevator ? portalPadMatElev : portalPadMatNormal,
    );

    const inset = 1.45;
    const px =
      portal.wall === 'west'
        ? portal.x + inset
        : portal.wall === 'east'
          ? portal.x - inset
          : portal.x;
    const pz =
      portal.wall === 'north'
        ? portal.z + inset
        : portal.wall === 'south'
          ? portal.z - inset
          : portal.z;

    pad.position.set(px, 0.04, pz);
    pad.userData.portal = portal;
    pad.userData.triggerX = px;
    pad.userData.triggerZ = pz;
    pad.layers.enable(1);
    portalMeshes.push(pad);
    group.add(pad);
  }

  return {
    group,
    floorMesh,
    portalMeshes,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      localMats.forEach((m) => m.dispose());
    },
  };
}
