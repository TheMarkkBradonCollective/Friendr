import * as THREE from 'three';
import {
  MAIN_DOOR_WIDTH,
  SINGLE_DOOR_HEIGHT,
  SINGLE_DOOR_WIDTH,
} from '../data/promenadeSpec';
import { RoomPortal, RoomShellSpec } from '../data/roomShells';
import { PromenadeMaterials, applyWorldBoxBrickUVs } from './materials';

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
  // Human scale calibrated to room capacity tiles (~2.15 units tall, ~0.85 units shoulder width)
  // Makes 8x10 (cap 12), 11x6 (cap 10), and 120x80 (cap 1,450) match true visual occupancy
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
  const shadowGeo = new THREE.CircleGeometry(0.56, 24);
  geos.push(shadowGeo);
  const shadow = new THREE.Mesh(shadowGeo, mats.contactShadow);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  // 2. Legs
  const legGeo = new THREE.CapsuleGeometry(0.12, 0.54, 4, 10);
  legGeo.translate(0, -0.33, 0);
  geos.push(legGeo);

  const leftLeg = new THREE.Mesh(legGeo, trouserMat);
  leftLeg.position.set(-0.15, 0.81, 0);
  leftLeg.castShadow = true;
  group.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, trouserMat);
  rightLeg.position.set(0.15, 0.81, 0);
  rightLeg.castShadow = true;
  group.add(rightLeg);

  // 3. Torso
  const torsoGeo = new THREE.CapsuleGeometry(0.27, 0.43, 6, 14);
  geos.push(torsoGeo);
  const torso = new THREE.Mesh(torsoGeo, bodyMat);
  torso.position.set(0, 1.23, 0);
  torso.castShadow = true;
  group.add(torso);

  // 4. Friendr chest mark
  const emblemGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.04, 16);
  emblemGeo.rotateX(Math.PI / 2);
  geos.push(emblemGeo);
  const e1 = new THREE.Mesh(emblemGeo, accentPink);
  e1.position.set(-0.05, 1.32, 0.26);
  group.add(e1);
  const e2 = new THREE.Mesh(emblemGeo, accentBlue);
  e2.position.set(0.05, 1.32, 0.26);
  group.add(e2);

  // 5. Arms
  const armGeo = new THREE.CapsuleGeometry(0.085, 0.41, 4, 10);
  armGeo.translate(0, -0.24, 0);
  geos.push(armGeo);

  const leftArm = new THREE.Mesh(armGeo, bodyMat);
  leftArm.position.set(-0.36, 1.45, 0);
  leftArm.castShadow = true;
  group.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, bodyMat);
  rightArm.position.set(0.36, 1.45, 0);
  rightArm.castShadow = true;
  group.add(rightArm);

  // 6. Head + hair
  const headGeo = new THREE.SphereGeometry(0.245, 18, 16);
  geos.push(headGeo);
  const head = new THREE.Mesh(headGeo, skinMat);
  head.position.set(0, 1.83, 0);
  head.castShadow = true;
  group.add(head);

  const capGeo = new THREE.SphereGeometry(0.258, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55);
  geos.push(capGeo);
  const hair = new THREE.Mesh(capGeo, bodyMat);
  hair.position.set(0, 1.855, -0.02);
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

function isExteriorShellWall(
  spec: RoomShellSpec,
  wallSide: 'north' | 'south' | 'west' | 'east',
): boolean {
  if (spec.kind === 'roof') return true;
  if (spec.kind === 'elevator') return false;
  if (spec.kind === 'shop' || spec.kind === 'loft') {
    return wallSide === 'north';
  }
  if (spec.kind === 'wing') {
    if (spec.id === 'L2-NORTH-WING') {
      return wallSide === 'north' || wallSide === 'west' || wallSide === 'east';
    }
    return wallSide === 'north' || wallSide === 'south';
  }
  if (spec.kind === 'back-hall') {
    if (spec.id.includes('WEST')) return wallSide !== 'east';
    return wallSide !== 'west';
  }
  // Core concourse floors
  if (spec.floorId === 'L1') return wallSide === 'north' || wallSide === 'south';
  if (spec.floorId === 'L2') return wallSide === 'south';
  return wallSide === 'north' || wallSide === 'south';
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

  // 2. Architectural Room Plinth / Floor Slab scaled cleanly to 10-unit bays (4x4 capacity grid per bay)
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

  // Empty building shell wall builder with structural bays, mullioned windows & real doors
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
    const insideSign: 1 | -1 = wallSide === 'north' || wallSide === 'west' ? 1 : -1;
    const isExtWall = isExteriorShellWall(spec, wallSide);
    const dualWallMat: THREE.Material | THREE.Material[] = isExtWall
      ? [
          mats.exteriorBrick,
          mats.exteriorBrick,
          mats.wallBody,
          mats.wallBody,
          insideSign === 1 ? mats.wallBody : mats.exteriorBrick,
          insideSign === 1 ? mats.exteriorBrick : mats.wallBody,
        ]
      : mats.wallBody;

    const addSeg = (
      segLen: number,
      centerPos: number,
      segH: number,
      yBase: number,
      mat: THREE.Material | THREE.Material[],
      thick = wallThick,
      castShadow = !isCutawayFront,
    ) => {
      if (segLen <= 0.04 || segH <= 0.04) return;
      const g = new THREE.BoxGeometry(segLen, segH, thick);
      if (Array.isArray(mat)) {
        applyWorldBoxBrickUVs(g, segLen, segH, thick);
      }
      geos.push(g);
      const m = new THREE.Mesh(g, mat);
      m.position.set(centerPos, yBase + segH / 2, 0);
      m.castShadow = castShadow;
      m.receiveShadow = true;
      wg.add(m);
    };

    const addWallSpan = (segW: number, cx: number) => {
      if (segW <= 0.05) return;
      // Add framed, mullioned architectural windows on back walls (both large halls & smaller shop/loft walls)
      const minWinW = height >= 6.0 ? 5.5 : 3.2;
      if (!isCutawayFront && spec.kind !== 'roof' && spec.kind !== 'elevator' && segW >= minWinW) {
        const sillH = height >= 6.0 ? 1.35 : 1.35;
        const headerH = height >= 6.0 ? 1.15 : 0.85;
        const winH = Math.max(1.2, height - sillH - headerH);
        const spanLeft = cx - segW / 2;

        // Wall below & above window
        addSeg(segW, cx, sillH, 0, dualWallMat);
        addSeg(segW, cx, headerH, sillH + winH, dualWallMat);
        // Sill & head trim frame
        addSeg(segW, cx, 0.14, sillH, mats.doorFrame, wallThick + 0.14, false);
        addSeg(segW, cx, 0.12, sillH + winH - 0.12, mats.doorFrame, wallThick + 0.08, false);
        // Glass pane
        addSeg(segW - 0.2, cx, winH - 0.24, sillH + 0.14, mats.facadeGlass, 0.14, false);

        // Vertical window mullions every ~4.5 units
        const bays = Math.max(1, Math.round(segW / 4.5));
        const bayW = segW / bays;
        for (let b = 0; b <= bays; b++) {
          const mx = spanLeft + b * bayW;
          addSeg(0.14, mx, winH, sillH, mats.doorFrame, wallThick + 0.06, false);
        }

        // Wall top cap
        addSeg(segW, cx, 0.24, height, mats.wallCap);
      } else {
        addSeg(segW, cx, height, 0, dualWallMat);
        addSeg(segW, cx, 0.24, height, mats.wallCap);
      }
    };

    const addDoorLeaf = (
      hingeX: number,
      leafW: number,
      leafH: number,
      swingSignX: 1 | -1,
      openAngle: number,
      mat: THREE.Material,
    ) => {
      if (leafW <= 0.1 || leafH <= 0.1) return;
      const pivot = new THREE.Group();
      pivot.position.set(hingeX, 0, 0);
      pivot.rotation.y = -insideSign * swingSignX * openAngle;

      const leafGeo = new THREE.BoxGeometry(leafW, leafH, 0.1);
      geos.push(leafGeo);
      const leafMesh = new THREE.Mesh(leafGeo, mat);
      leafMesh.position.set(swingSignX * (leafW / 2), leafH / 2, 0);
      leafMesh.castShadow = !isCutawayFront;
      pivot.add(leafMesh);

      // Door handle bar
      const handleGeo = new THREE.BoxGeometry(0.06, 0.32, 0.18);
      geos.push(handleGeo);
      const handle = new THREE.Mesh(handleGeo, mats.brushedMetal);
      handle.position.set(swingSignX * (leafW - 0.22), Math.min(1.1, leafH * 0.48), 0);
      pivot.add(handle);

      wg.add(pivot);
    };

    for (const p of sorted) {
      const center = isNS ? p.x : p.z;
      const start = Math.max(-length / 2, center - p.width / 2);
      const end = Math.min(length / 2, center + p.width / 2);

      if (start > cursor + 0.02) {
        const segW = start - cursor;
        addWallSpan(segW, cursor + segW / 2);
      }

      // Door height proportional to 2.15-unit avatar: 3.15 standard (1.46x), 4.45 grand lobby/wing doors
      const doorH = p.width >= 6.0 ? Math.min(height - 0.5, 4.45) : Math.min(height - 0.5, 3.15);
      const frameH = isCutawayFront ? Math.min(height + 1.2, doorH) : doorH;
      addSeg(0.18, start + 0.09, frameH, 0, mats.doorFrame, wallThick + 0.1);
      addSeg(0.18, end - 0.09, frameH, 0, mats.doorFrame, wallThick + 0.1);
      if (!isCutawayFront) {
        addSeg(p.width, center, 0.16, frameH - 0.16, mats.doorFrame, wallThick + 0.1, false);
        addSeg(p.width, center, Math.max(0.2, height - doorH), doorH, dualWallMat);
        addSeg(p.width, center, 0.24, height, mats.wallCap);
      }

      const leafRenderH = isCutawayFront ? Math.max(0.95, frameH * 0.72) : doorH - 0.14;

      if (p.isElevator) {
        // Twin sliding brushed-metal elevator doors parted to show lift entry
        const slideW = (p.width - 0.36) * 0.32;
        addSeg(slideW, start + 0.2 + slideW / 2, leafRenderH, 0, mats.brushedMetal, 0.12, false);
        addSeg(slideW, end - 0.2 - slideW / 2, leafRenderH, 0, mats.brushedMetal, 0.12, false);

        // Lift call panel next to door
        const panelG = new THREE.BoxGeometry(0.42, 0.85, 0.18);
        geos.push(panelG);
        const panel = new THREE.Mesh(panelG, mats.panelBox);
        panel.position.set(end + 0.55, Math.min(1.55, height * 0.8), insideSign * 0.35);
        wg.add(panel);
      } else {
        // Blueprint floor swing arc
        const arc = createSwingArcLines(p.width, p.isDouble, insideSign, mats.swingLine);
        arc.position.set(center, 0, 0);
        wg.add(arc);

        if (p.width >= MAIN_DOOR_WIDTH - 0.5) {
          // 4 glazed entrance door leaves (L1 North Main Front Doors)
          const leafW = p.width / 4 - 0.18;
          for (let k = 0; k < 4; k++) {
            const lx = start + (k + 0.5) * (p.width / 4);
            const leafGeo = new THREE.BoxGeometry(0.1, leafRenderH, leafW);
            geos.push(leafGeo);
            const leaf = new THREE.Mesh(leafGeo, mats.glassPanel);
            leaf.position.set(lx, leafRenderH / 2, insideSign * leafW * 0.48);
            leaf.rotation.y = (k % 2 === 0 ? 1 : -1) * 0.22;
            wg.add(leaf);
          }
        } else if (p.isDouble) {
          // Twin open architectural doors (wings, big shops, back halls)
          const leafW = Math.min(2.6, (p.width - 0.4) / 2);
          const leafMat = p.width >= 6.0 ? mats.glassPanel : mats.doorLeaf;
          addDoorLeaf(start + 0.18, leafW, leafRenderH, 1, 0.95, leafMat);
          addDoorLeaf(end - 0.18, leafW, leafRenderH, -1, 0.95, leafMat);
        } else {
          // Single hinged door swung open into room
          const leafW = Math.max(0.8, p.width - 0.24);
          addDoorLeaf(start + 0.16, leafW, leafRenderH, 1, 0.95, mats.doorLeaf);
        }
      }

      cursor = end;
    }

    if (cursor < length / 2 - 0.02) {
      const segW = length / 2 - cursor;
      addWallSpan(segW, cursor + segW / 2);
    }

    // Structural architectural wall pilasters every 20 units on tall halls (>= 40 units)
    if (!isCutawayFront && length >= 40 && spec.kind !== 'roof') {
      for (let pos = -length / 2 + 20; pos < length / 2; pos += 20) {
        const blockedByDoor = sorted.some((p) => {
          const c = isNS ? p.x : p.z;
          return Math.abs(pos - c) < p.width / 2 + 1.5;
        });
        if (!blockedByDoor) {
          addSeg(1.15, pos, height, 0, dualWallMat, wallThick + 0.45, true);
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

  // Back walls (North & West) scaled to empty building ceiling height; Front walls (South & East) isometric cutaway
  const isSmallRoom = spec.kind === 'shop' || spec.kind === 'loft' || spec.kind === 'elevator';
  const backH = spec.kind === 'roof' ? 2.0 : isSmallRoom ? 4.6 : 7.4;
  const frontH = spec.kind === 'roof' ? 1.0 : 1.15;

  // NW corner structural column on full-height shells
  if (spec.kind !== 'roof') {
    const colGeo = applyWorldBoxBrickUVs(
      new THREE.BoxGeometry(1.1, backH + 0.24, 1.1),
      1.1,
      backH + 0.24,
      1.1,
    );
    geos.push(colGeo);
    const hasExtNW =
      isExteriorShellWall(spec, 'north') || isExteriorShellWall(spec, 'west');
    const colMat: THREE.Material | THREE.Material[] = hasExtNW
      ? [
          mats.wallBody,
          mats.exteriorBrick,
          mats.wallCap,
          mats.wallBody,
          mats.wallBody,
          mats.exteriorBrick,
        ]
      : mats.wallBody;
    const col = new THREE.Mesh(colGeo, colMat);
    col.position.set(-w / 2, (backH + 0.24) / 2, -d / 2);
    col.castShadow = true;
    col.receiveShadow = true;
    group.add(col);
  }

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
    const padW = Math.max(Math.max(SINGLE_DOOR_WIDTH, 2.0), Math.min(portal.width, 6.0));
    const padD = 1.9;
    const isNS = portal.wall === 'north' || portal.wall === 'south';
    const padGeo = new THREE.BoxGeometry(isNS ? padW : padD, 0.08, isNS ? padD : padW);
    geos.push(padGeo);

    const pad = new THREE.Mesh(
      padGeo,
      portal.isElevator ? portalPadMatElev : portalPadMatNormal,
    );

    const inset = 1.15;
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
