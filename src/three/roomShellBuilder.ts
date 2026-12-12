import * as THREE from 'three';
import {
  MAIN_DOOR_WIDTH,
  SINGLE_DOOR_WIDTH,
} from '../data/promenadeSpec';
import { RoomPortal, RoomShellSpec } from '../data/roomShells';
import { PromenadeMaterials, applyWorldBoxBrickUVs } from './materials';

export interface ElevatorDoorRig {
  elevatorId: string;
  leftLeaf: THREE.Group;
  rightLeaf: THREE.Group;
  closedLeftX: number;
  closedRightX: number;
  openSlideDist: number;
  displayMat: THREE.MeshStandardMaterial;
  openAmount: number;
}

export interface SwingDoorLeafRig {
  pivot: THREE.Group;
  openRotationY: number;
}

export interface SwingDoorRig {
  portalId: string;
  wall: 'north' | 'south' | 'west' | 'east';
  x: number;
  z: number;
  width: number;
  leaves: SwingDoorLeafRig[];
  openAmount: number;
}

export interface BuiltRoomShell {
  group: THREE.Group;
  floorMesh: THREE.Mesh;
  portalMeshes: THREE.Object3D[];
  elevatorDoors: ElevatorDoorRig[];
  swingDoors: SwingDoorRig[];
  walls: {
    north: THREE.Group;
    south: THREE.Group;
    west: THREE.Group;
    east: THREE.Group;
  };
  corners: {
    nw: THREE.Group;
    ne: THREE.Group;
    sw: THREE.Group;
    se: THREE.Group;
  };
  setWallOpacity: (side: 'north' | 'south' | 'west' | 'east', alpha: number) => void;
  setCornerOpacity: (corner: 'nw' | 'ne' | 'sw' | 'se', alpha: number) => void;
  dispose: () => void;
}

type WallSide = 'north' | 'south' | 'west' | 'east';

function isExteriorShellWall(spec: RoomShellSpec, wallSide: WallSide): boolean {
  if (spec.kind === 'roof' || spec.kind === 'player-building') return true;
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
  const localTextures: THREE.Texture[] = [];
  const portalMeshes: THREE.Object3D[] = [];
  const elevatorDoors: ElevatorDoorRig[] = [];
  const swingDoors: SwingDoorRig[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  const cloneScaledFloorMat = (
    base: THREE.MeshStandardMaterial,
    repeatX: number,
    repeatY: number,
  ): THREE.MeshStandardMaterial => {
    const cloned = base.clone();
    if (cloned.map) {
      const m = cloned.map.clone();
      m.repeat.set(repeatX, repeatY);
      m.needsUpdate = true;
      cloned.map = m;
      localTextures.push(m);
    }
    if (cloned.bumpMap) {
      const b = cloned.bumpMap.clone();
      b.repeat.set(repeatX, repeatY);
      b.needsUpdate = true;
      cloned.bumpMap = b;
      localTextures.push(b);
    }
    localMats.push(cloned);
    return cloned;
  };

  const w = spec.width;
  const d = spec.depth;
  const slabH = 1.6;
  const wallThick = 0.6;
  const isSmallRoom =
    spec.kind === 'shop' || spec.kind === 'loft' || spec.kind === 'elevator';
  const fullH =
    spec.kind === 'roof'
      ? 1.15
      : spec.kind === 'elevator'
        ? 4.2
        : isSmallRoom
          ? 4.8
          : 7.6;

  // ── 1. Soft Grounding Contact Shadow ───────────────────────────────────────
  const shadowGeo = trackGeo(new THREE.PlaneGeometry(w * 1.38, d * 1.38));
  const shadow = new THREE.Mesh(shadowGeo, mats.contactShadow);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, -slabH - 0.72, 0);
  group.add(shadow);

  // ── 2. Precision Floor Slab with World-Scaled Architectural Textures ───────
  let floorMat: THREE.Material;
  if (spec.kind === 'roof') {
    floorMat = cloneScaledFloorMat(mats.roofDeck, w / 10, d / 10);
  } else if (spec.kind === 'elevator') {
    floorMat = cloneScaledFloorMat(mats.carFloor, w / 5.5, d / 5.5);
  } else if (spec.kind === 'loft') {
    floorMat = cloneScaledFloorMat(
      isLoftClaimed ? mats.loftClaimed : mats.loftVacant,
      w / 4.2,
      d / 4.2,
    );
  } else if (spec.kind === 'shop') {
    floorMat = cloneScaledFloorMat(mats.shopFloor, w / 6, d / 6);
  } else if (spec.kind === 'wing' || (spec.kind === 'concourse' && spec.floorId.startsWith('L') && Number(spec.floorId.slice(1)) >= 3)) {
    floorMat = cloneScaledFloorMat(mats.wingFloor, w / 10, d / 10);
  } else if (spec.kind === 'player-building') {
    const customFloor = cloneScaledFloorMat(mats.wingFloor, Math.max(2, w / 6), Math.max(2, d / 6));
    if (spec.customFloorColor) {
      customFloor.color.set(spec.customFloorColor);
    }
    floorMat = customFloor;
  } else {
    floorMat = cloneScaledFloorMat(mats.floorSlab, w / 10, d / 10);
  }

  const slabGeo = trackGeo(new THREE.BoxGeometry(w, slabH, d));
  const floorMesh = new THREE.Mesh(slabGeo, floorMat);
  floorMesh.position.y = -slabH / 2;
  floorMesh.receiveShadow = true;
  floorMesh.layers.enable(1);
  group.add(floorMesh);

  // Stepped architectural plinth belt & recessed shadow reveal under floor slab
  const stoneBeltGeo = trackGeo(new THREE.BoxGeometry(w + 0.78, 0.28, d + 0.78));
  const stoneBelt = new THREE.Mesh(stoneBeltGeo, mats.castStone);
  stoneBelt.position.y = -0.14;
  stoneBelt.receiveShadow = true;
  group.add(stoneBelt);

  const plinthBodyGeo = trackGeo(new THREE.BoxGeometry(w + 0.54, slabH - 0.56, d + 0.54));
  const plinthBody = new THREE.Mesh(plinthBodyGeo, mats.wallCap);
  plinthBody.position.y = -0.28 - (slabH - 0.56) / 2;
  group.add(plinthBody);

  const baseTrimGeo = trackGeo(new THREE.BoxGeometry(w + 0.88, 0.28, d + 0.88));
  const baseTrim = new THREE.Mesh(baseTrimGeo, mats.castStone);
  baseTrim.position.y = -slabH + 0.14;
  group.add(baseTrim);

  // ── 3. Flush Architectural Floor Inlays (Walkable & Collision-Safe) ────────
  const addFloorInlayStrip = (
    sx: number,
    sz: number,
    cx: number,
    cz: number,
    mat: THREE.Material,
    y = 0.01,
  ) => {
    const g = trackGeo(new THREE.PlaneGeometry(sx, sz));
    const m = new THREE.Mesh(g, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(cx, y, cz);
    m.receiveShadow = true;
    group.add(m);
  };

  if (spec.kind === 'elevator') {
    // Luxury champagne metal border framing the dark slate elevator floor
    const inset = 0.85;
    const bw = 0.09;
    addFloorInlayStrip(w - inset * 2, bw, 0, -d / 2 + inset, mats.champagneMetal, 0.012);
    addFloorInlayStrip(w - inset * 2, bw, 0, d / 2 - inset, mats.champagneMetal, 0.012);
    addFloorInlayStrip(bw, d - inset * 2, -w / 2 + inset, 0, mats.champagneMetal, 0.012);
    addFloorInlayStrip(bw, d - inset * 2, w / 2 - inset, 0, mats.champagneMetal, 0.012);
  } else if (spec.kind === 'concourse' || spec.kind === 'wing') {
    // Perimeter champagne gallery floor border inset cleanly from walls
    const inset = 2.6;
    const bw = 0.14;
    if (w > inset * 2 + 4 && d > inset * 2 + 4) {
      addFloorInlayStrip(w - inset * 2, bw, 0, -d / 2 + inset, mats.champagneMetal, 0.008);
      addFloorInlayStrip(w - inset * 2, bw, 0, d / 2 - inset, mats.champagneMetal, 0.008);
      addFloorInlayStrip(bw, d - inset * 2, -w / 2 + inset, 0, mats.champagneMetal, 0.008);
      addFloorInlayStrip(bw, d - inset * 2, w / 2 - inset, 0, mats.champagneMetal, 0.008);
    }

    // L1 Main Lobby: refined axial promenade runner leading from Main Front Doors to E1-E4
    if (spec.hasEntranceMat) {
      addFloorInlayStrip(0.16, d - 16, -6.2, 2, mats.champagneMetal, 0.01);
      addFloorInlayStrip(0.16, d - 16, 6.2, 2, mats.champagneMetal, 0.01);
      addFloorInlayStrip(12.24, 0.16, 0, d / 2 - 6, mats.champagneMetal, 0.01);
    }

    // LL Atrium: flush circular architectural stone & champagne compass medallion (100% walkable)
    if (spec.hasFountain) {
      const outerDisc = trackGeo(new THREE.CircleGeometry(9.6, 48));
      const outerMesh = new THREE.Mesh(outerDisc, mats.castStone);
      outerMesh.rotation.x = -Math.PI / 2;
      outerMesh.position.set(0, 0.009, 0);
      outerMesh.receiveShadow = true;
      group.add(outerMesh);

      const brassRing = trackGeo(new THREE.RingGeometry(9.35, 9.65, 48));
      const brassMesh = new THREE.Mesh(brassRing, mats.champagneMetal);
      brassMesh.rotation.x = -Math.PI / 2;
      brassMesh.position.set(0, 0.013, 0);
      group.add(brassMesh);

      const innerDisc = trackGeo(new THREE.CircleGeometry(6.8, 48));
      const innerMesh = new THREE.Mesh(innerDisc, mats.floorSlab);
      innerMesh.rotation.x = -Math.PI / 2;
      innerMesh.position.set(0, 0.012, 0);
      innerMesh.receiveShadow = true;
      group.add(innerMesh);

      const innerRing = trackGeo(new THREE.RingGeometry(6.62, 6.82, 48));
      const innerRingMesh = new THREE.Mesh(innerRing, mats.champagneMetal);
      innerRingMesh.rotation.x = -Math.PI / 2;
      innerRingMesh.position.set(0, 0.015, 0);
      group.add(innerRingMesh);

      const accentRing = trackGeo(new THREE.RingGeometry(2.35, 2.52, 40));
      const accentRingMesh = new THREE.Mesh(accentRing, mats.accentPurpleGlow);
      accentRingMesh.rotation.x = -Math.PI / 2;
      accentRingMesh.position.set(0, 0.016, 0);
      group.add(accentRingMesh);
    }
  } else if (spec.kind === 'loft' && isLoftClaimed) {
    // Subtle champagne perimeter trim inlay inside claimed personal loft
    const inset = 0.55;
    const bw = 0.06;
    addFloorInlayStrip(w - inset * 2, bw, 0, -d / 2 + inset, mats.champagneMetal, 0.01);
    addFloorInlayStrip(w - inset * 2, bw, 0, d / 2 - inset, mats.champagneMetal, 0.01);
    addFloorInlayStrip(bw, d - inset * 2, -w / 2 + inset, 0, mats.champagneMetal, 0.01);
    addFloorInlayStrip(bw, d - inset * 2, w / 2 - inset, 0, mats.champagneMetal, 0.01);
  }

  // ── 4. Precision Architectural Wall Builder ────────────────────────────────
  // Coordinate convention (100% aligned with world coordinates, zero mirroring):
  //   north: z = -d/2, rotY =  0,         local +X = +worldX, local +Z = +worldZ (INSIDE -> insideSign = +1)
  //   south: z = +d/2, rotY =  0,         local +X = +worldX, local -Z = -worldZ (INSIDE -> insideSign = -1)
  //   west:  x = -w/2, rotY = -Math.PI/2, local +X = +worldZ, local -Z = +worldX (INSIDE -> insideSign = -1)
  //   east:  x = +w/2, rotY = -Math.PI/2, local +X = +worldZ, local +Z = -worldX (INSIDE -> insideSign = +1)
  const buildRoomWall = (
    wallSide: WallSide,
    length: number,
    height: number,
    portalsOnWall: RoomPortal[],
  ): THREE.Group => {
    const wg = new THREE.Group();
    const isNS = wallSide === 'north' || wallSide === 'south';
    const sorted = [...portalsOnWall].sort((a, b) => (isNS ? a.x - b.x : a.z - b.z));
    const insideSign: 1 | -1 = wallSide === 'north' || wallSide === 'east' ? 1 : -1;
    const isExtWall = isExteriorShellWall(spec, wallSide);
    const interiorMat =
      spec.kind === 'elevator' ? mats.carInterior : mats.wallBody;
    const isCutawayFront = false;
    const windowRanges: Array<[number, number]> = [];

    // BoxGeometry faces: 0:+X, 1:-X, 2:+Y, 3:-Y, 4:+Z, 5:-Z
    const dualWallMat: THREE.Material | THREE.Material[] = isExtWall
      ? [
          mats.exteriorBrick,
          mats.exteriorBrick,
          mats.castStone,
          mats.wallBody,
          insideSign === 1 ? interiorMat : mats.exteriorBrick,
          insideSign === 1 ? mats.exteriorBrick : interiorMat,
        ]
      : interiorMat;

    const addBox = (
      sx: number,
      sy: number,
      sz: number,
      cx: number,
      yBase: number,
      cz: number,
      mat: THREE.Material | THREE.Material[],
      castShadow = !isCutawayFront,
      receiveShadow = true,
    ) => {
      if (sx <= 0.02 || sy <= 0.02 || sz <= 0.02) return;
      const g = trackGeo(new THREE.BoxGeometry(sx, sy, sz));
      if (Array.isArray(mat) || mat === mats.exteriorBrick) {
        applyWorldBoxBrickUVs(g, sx, sy, sz);
      }
      const m = new THREE.Mesh(g, mat);
      m.position.set(cx, yBase + sy / 2, cz);
      m.castShadow = castShadow;
      m.receiveShadow = receiveShadow;
      wg.add(m);
    };

    // Interior baseboard, wainscot trim & elevator handrail along a solid span
    const addInteriorTrimForSpan = (segW: number, cx: number, hasWindow: boolean) => {
      if (segW <= 0.25 || spec.kind === 'roof') return;
      const inFace = insideSign * (wallThick / 2);

      if (spec.kind === 'elevator') {
        // Dark metallic base kickplate
        addBox(segW, 0.22, 0.05, cx, 0, inFace + insideSign * 0.025, mats.doorFrame, false, true);
        // Brushed champagne wrap-around cabin handrail (on full-height walls)
        if (!isCutawayFront) {
          addBox(segW - 0.16, 0.07, 0.09, cx, 1.08, inFace + insideSign * 0.13, mats.champagneMetal, false, true);
          const posts = Math.max(2, Math.round(segW / 3.2));
          for (let i = 0; i < posts; i++) {
            const px = cx - segW / 2 + 0.4 + (i / Math.max(1, posts - 1)) * Math.max(0.1, segW - 0.8);
            addBox(0.05, 0.05, 0.11, px, 1.09, inFace + insideSign * 0.055, mats.champagneMetal, false, false);
          }
          // Upper champagne cove reveal trim + luminous recessed cabin ceiling strip
          addBox(segW, 0.1, 0.08, cx, height - 0.32, inFace + insideSign * 0.04, mats.champagneMetal, false, false);
          addBox(segW, 0.22, 0.56, cx, height - 0.22, inFace + insideSign * 0.28, mats.ceilingSoffit, false, false);
          addBox(segW - 0.16, 0.06, 0.34, cx, height - 0.26, inFace + insideSign * 0.26, mats.elevLuminousCeiling, false, false);
        }
        return;
      }

      // Standard architectural interior baseboard skirting (all rooms)
      addBox(segW, 0.24, 0.07, cx, 0, inFace + insideSign * 0.035, mats.wainscotPanel, false, true);

      if (!isCutawayFront) {
        // Architectural dado / wainscot lower paneling & chair rail on solid spans
        if (!hasWindow) {
          addBox(segW, 0.96, 0.035, cx, 0.24, inFace + insideSign * 0.018, mats.wainscotPanel, false, true);
          addBox(segW, 0.08, 0.075, cx, 1.2, inFace + insideSign * 0.038, mats.wainscotPanel, false, true);
        }

        // Architectural perimeter ceiling soffit fascia + warm recessed cove light strip
        const soffitDepth = isSmallRoom ? 0.42 : 0.62;
        const soffitH = isSmallRoom ? 0.32 : 0.44;
        addBox(
          segW,
          soffitH,
          soffitDepth,
          cx,
          height - soffitH,
          inFace + insideSign * (soffitDepth / 2),
          mats.ceilingSoffit,
          false,
          true,
        );
        // Subtle champagne reveal molding along soffit underside
        addBox(
          segW,
          0.04,
          0.06,
          cx,
          height - soffitH - 0.02,
          inFace + insideSign * (soffitDepth - 0.04),
          mats.champagneMetal,
          false,
          false,
        );
        // Warm recessed architectural cove LED strip
        addBox(
          segW,
          0.055,
          0.1,
          cx,
          height - soffitH - 0.03,
          inFace + insideSign * 0.09,
          mats.coveGlow,
          false,
          false,
        );
      }
    };

    // Exterior cast-stone base water-table & top cornice molding on brick walls
    const addExteriorBrickTrim = (segW: number, cx: number, segH: number) => {
      if (!isExtWall || segW <= 0.15) return;
      const outFace = -insideSign * (wallThick / 2);
      // Cast-stone water table at wall base
      addBox(segW, 0.36, 0.09, cx, 0, outFace - insideSign * 0.045, mats.castStone, false, true);
      // Cast-stone cornice belt along top of full-height exterior walls
      if (!isCutawayFront && segH >= 4.0) {
        addBox(segW, 0.28, 0.14, cx, segH - 0.28, outFace - insideSign * 0.07, mats.castStone, false, true);
      }
    };

    // Rooftop glass balustrade & brushed-champagne top rail above parapet spans
    const addRoofBalustradeSpan = (segW: number, cx: number) => {
      if (spec.kind !== 'roof' || segW <= 0.5) return;
      const railH = isCutawayFront ? 0.55 : 1.18;
      // Cast-stone parapet coping
      addBox(segW, 0.16, wallThick + 0.18, cx, height, 0, mats.castStone, false, true);
      // Laminated architectural glass panel
      addBox(segW - 0.12, railH - 0.14, 0.08, cx, height + 0.16, 0, mats.balustradeGlass, false, false);
      // Brushed champagne top handrail
      addBox(segW, 0.08, 0.12, cx, height + railH, 0, mats.champagneMetal, false, true);
      // Evenly spaced brushed-metal stanchion posts
      const bays = Math.max(1, Math.round(segW / 4.8));
      const bayW = segW / bays;
      const left = cx - segW / 2;
      for (let b = 0; b <= bays; b++) {
        const px = left + b * bayW;
        addBox(0.1, railH, 0.14, px, height + 0.16, 0, mats.doorFrame, false, true);
      }
    };

    // Wall span builder with properly recessed mullioned windows
    const addWallSpan = (segW: number, cx: number) => {
      if (segW <= 0.04) return;

      if (spec.kind === 'roof') {
        addBox(segW, height, wallThick, cx, 0, 0, dualWallMat, !isCutawayFront, true);
        addExteriorBrickTrim(segW, cx, height);
        addRoofBalustradeSpan(segW, cx);
        return;
      }

      const minWinW = height >= 6.0 ? 5.0 : 3.2;
      // Only install exterior glazed windows on exterior building faces (never on interior party/corridor walls)
      const allowWindow =
        isExtWall &&
        spec.kind !== 'elevator' &&
        segW >= minWinW;

      if (allowWindow) {
        const sillH = height >= 6.0 ? 1.45 : 1.35;
        const headerH = height >= 6.0 ? 1.25 : 0.92;
        const winH = Math.max(1.3, height - sillH - headerH);
        const margin = Math.min(0.85, segW * 0.12);
        const openingW = segW - margin * 2;
        const spanLeft = cx - segW / 2;
        const openLeft = cx - openingW / 2;
        const openRight = cx + openingW / 2;
        windowRanges.push([openLeft - 0.35, openRight + 0.35]);

        // Flanking solid masonry piers around window opening
        addBox(margin, height, wallThick, spanLeft + margin / 2, 0, 0, dualWallMat);
        addBox(margin, height, wallThick, cx + segW / 2 - margin / 2, 0, 0, dualWallMat);

        // Masonry spandrel below & header above opening
        addBox(openingW, sillH, wallThick, cx, 0, 0, dualWallMat);
        addBox(openingW, headerH, wallThick, cx, sillH + winH, 0, dualWallMat);

        // Architectural cast-stone exterior sill & lintel + interior stone sill ledge
        addBox(openingW + 0.24, 0.16, wallThick + 0.24, cx, sillH - 0.04, 0, mats.castStone, false, true);
        addBox(openingW + 0.22, 0.18, wallThick + 0.16, cx, sillH + winH, 0, mats.castStone, false, true);

        // Recessed dark anodized bronze window perimeter frame
        const frameDepth = wallThick - 0.16;
        addBox(openingW, 0.1, frameDepth, cx, sillH + 0.12, 0, mats.doorFrame, false, true);
        addBox(openingW, 0.1, frameDepth, cx, sillH + winH - 0.1, 0, mats.doorFrame, false, true);
        addBox(0.11, winH - 0.12, frameDepth, openLeft + 0.055, sillH + 0.12, 0, mats.doorFrame, false, true);
        addBox(0.11, winH - 0.12, frameDepth, openRight - 0.055, sillH + 0.12, 0, mats.doorFrame, false, true);

        // Horizontal architectural transom bar (~72% up the glass height)
        const transomY = sillH + 0.12 + (winH - 0.22) * 0.72;
        addBox(openingW - 0.12, 0.09, frameDepth - 0.04, cx, transomY, 0, mats.doorFrame, false, false);

        // Evenly spaced vertical mullions
        const bays = Math.max(2, Math.round(openingW / 4.2));
        const bayW = openingW / bays;
        for (let b = 1; b < bays; b++) {
          const mx = openLeft + b * bayW;
          addBox(0.1, winH - 0.22, frameDepth - 0.04, mx, sillH + 0.12, 0, mats.doorFrame, false, false);
        }

        // Recessed low-iron architectural glass pane
        addBox(openingW - 0.18, winH - 0.28, 0.08, cx, sillH + 0.18, 0, mats.facadeGlass, false, false);

        // Continuous wall cap & trims
        addBox(segW, 0.22, wallThick + 0.08, cx, height, 0, mats.wallCap, false, true);
        addInteriorTrimForSpan(segW, cx, true);
        addExteriorBrickTrim(segW, cx, height);
      } else {
        addBox(segW, height, wallThick, cx, 0, 0, dualWallMat);
        addBox(segW, 0.22, wallThick + 0.08, cx, height, 0, mats.wallCap, false, true);
        addInteriorTrimForSpan(segW, cx, false);
        addExteriorBrickTrim(segW, cx, height);
      }
    };

    // Multi-part architectural door leaf builder (wood paneled OR glazed storefront)
    // All non-elevator doors start CLOSED (rotation.y = 0) and swing open dynamically when a player walks through
    const addArchitecturalDoorLeaf = (
      hingeX: number,
      leafW: number,
      leafH: number,
      swingSignX: 1 | -1,
      maxOpenAngle: number,
      style: 'wood' | 'glazed',
      portalRef?: RoomPortal,
      leafRigList?: SwingDoorLeafRig[],
    ) => {
      if (leafW <= 0.15 || leafH <= 0.15) return;
      const pivot = new THREE.Group();
      pivot.position.set(hingeX, 0, 0);
      pivot.rotation.y = 0; // Start completely closed

      const openRotationY = -insideSign * swingSignX * maxOpenAngle;
      if (leafRigList) {
        leafRigList.push({ pivot, openRotationY });
      }

      const tagInteractive = (mesh: THREE.Mesh) => {
        if (portalRef && portalRef.targetRoomId !== spec.id) {
          mesh.userData.portal = portalRef;
          mesh.layers.enable(1);
          portalMeshes.push(mesh);
        }
      };

      const midX = swingSignX * (leafW / 2);
      const leafThick = 0.11;

      if (style === 'glazed') {
        // Architectural dark bronze framed glass door (rails + stiles + kickplate + glass)
        const stileW = Math.min(0.16, leafW * 0.14);
        const kickH = Math.min(0.32, leafH * 0.14);
        const topRailH = Math.min(0.16, leafH * 0.08);
        const glassW = Math.max(0.1, leafW - stileW * 2);
        const glassH = Math.max(0.1, leafH - kickH - topRailH);

        const addPart = (sx: number, sy: number, sz: number, px: number, py: number, mat: THREE.Material) => {
          const g = trackGeo(new THREE.BoxGeometry(sx, sy, sz));
          const mesh = new THREE.Mesh(g, mat);
          mesh.position.set(px, py, 0);
          mesh.castShadow = !isCutawayFront;
          tagInteractive(mesh);
          pivot.add(mesh);
        };

        addPart(stileW, leafH, leafThick, swingSignX * (stileW / 2), leafH / 2, mats.doorFrame);
        addPart(stileW, leafH, leafThick, swingSignX * (leafW - stileW / 2), leafH / 2, mats.doorFrame);
        addPart(glassW, kickH, leafThick, midX, kickH / 2, mats.doorFrame);
        addPart(glassW, topRailH, leafThick, midX, leafH - topRailH / 2, mats.doorFrame);
        addPart(glassW, glassH, 0.05, midX, kickH + glassH / 2, mats.glassPanel);

        // Vertical brushed champagne architectural pull bar on both faces
        const barH = Math.min(0.85, leafH * 0.35);
        const barY = Math.min(1.22, leafH * 0.48);
        const barX = swingSignX * (leafW - stileW - 0.12);
        const barGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, barH, 10));
        for (const side of [-1, 1]) {
          const bar = new THREE.Mesh(barGeo, mats.champagneMetal);
          bar.position.set(barX, barY, side * (leafThick / 2 + 0.065));
          tagInteractive(bar);
          pivot.add(bar);
        }
      } else {
        // Architectural smoked walnut paneled door with bronze trim, kickplate & champagne lever
        const bodyGeo = trackGeo(new THREE.BoxGeometry(leafW, leafH, leafThick));
        const body = new THREE.Mesh(bodyGeo, mats.doorLeaf);
        body.position.set(midX, leafH / 2, 0);
        body.castShadow = !isCutawayFront;
        body.receiveShadow = true;
        tagInteractive(body);
        pivot.add(body);

        // Recessed architectural molding reveal frame on both sides
        if (leafH > 1.8 && leafW > 0.7) {
          const insetG = trackGeo(new THREE.BoxGeometry(leafW - 0.3, leafH - 0.65, leafThick + 0.025));
          const insetM = new THREE.Mesh(insetG, mats.doorFrame);
          insetM.position.set(midX, leafH / 2 + 0.08, 0);
          tagInteractive(insetM);
          pivot.add(insetM);

          const innerG = trackGeo(new THREE.BoxGeometry(leafW - 0.4, leafH - 0.75, leafThick + 0.035));
          const innerM = new THREE.Mesh(innerG, mats.doorLeaf);
          innerM.position.set(midX, leafH / 2 + 0.08, 0);
          tagInteractive(innerM);
          pivot.add(innerM);
        }

        // Brushed champagne kickplate
        const kickH = Math.min(0.22, leafH * 0.12);
        const kickGeo = trackGeo(new THREE.BoxGeometry(leafW - 0.06, kickH, leafThick + 0.015));
        const kick = new THREE.Mesh(kickGeo, mats.champagneMetal);
        kick.position.set(midX, kickH / 2, 0);
        tagInteractive(kick);
        pivot.add(kick);

        // Champagne lever handle & backplate
        const hY = Math.min(1.08, leafH * 0.46);
        const hX = swingSignX * (leafW - 0.22);
        const plateGeo = trackGeo(new THREE.BoxGeometry(0.07, 0.24, leafThick + 0.03));
        const plate = new THREE.Mesh(plateGeo, mats.champagneMetal);
        plate.position.set(hX, hY, 0);
        tagInteractive(plate);
        pivot.add(plate);

        const leverGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.035, 0.22));
        const lever = new THREE.Mesh(leverGeo, mats.champagneMetal);
        lever.position.set(hX - swingSignX * 0.06, hY, 0);
        tagInteractive(lever);
        pivot.add(lever);
      }

      wg.add(pivot);
    };

    // Elevator call-button assembly safely bounded within an adjacent wall pier
    const addElevatorCallPanel = (
      xPos: number,
      yBase: number,
      isInteriorCOP: boolean,
      portalRef?: RoomPortal,
    ) => {
      const inFace = insideSign * (wallThick / 2);
      const plateW = isInteriorCOP ? 0.46 : 0.34;
      const plateH = isInteriorCOP ? 1.15 : 0.78;
      // Brushed metal housing & front controls (all clickable when wall is visible)
      const addPanelPart = (
        sx: number,
        sy: number,
        sz: number,
        px: number,
        py: number,
        pz: number,
        mat: THREE.Material,
      ) => {
        const g = trackGeo(new THREE.BoxGeometry(sx, sy, sz));
        const m = new THREE.Mesh(g, mat);
        m.position.set(px, py, pz);
        if (portalRef) {
          m.userData.portal = portalRef;
          m.layers.enable(1);
          portalMeshes.push(m);
        }
        wg.add(m);
      };
      addPanelPart(plateW, plateH, 0.06, xPos, yBase + plateH / 2, inFace + insideSign * 0.03, mats.brushedMetal);
      // Sleek dark glass control screen
      addPanelPart(plateW - 0.08, plateH - 0.1, 0.07, xPos, yBase + 0.05 + (plateH - 0.1) / 2, inFace + insideSign * 0.04, mats.panelBox);
      // Glowing Friendr blue floor-indicator readout bar
      addPanelPart(plateW - 0.14, 0.16, 0.08, xPos, yBase + plateH - 0.26 + 0.08, inFace + insideSign * 0.045, mats.elevDisplay);
      // Illuminated call buttons
      addPanelPart(0.08, 0.08, 0.08, xPos, yBase + 0.24 + 0.04, inFace + insideSign * 0.045, mats.accentPinkGlow);
      addPanelPart(0.08, 0.08, 0.08, xPos, yBase + 0.11 + 0.04, inFace + insideSign * 0.045, mats.accentBlueGlow);
    };

    let cursor = -length / 2;

    for (let idx = 0; idx < sorted.length; idx++) {
      const p = sorted[idx];
      const center = isNS ? p.x : p.z;
      const start = Math.max(-length / 2, center - p.width / 2);
      const end = Math.min(length / 2, center + p.width / 2);
      const isRoofElevator = spec.kind === 'roof' && Boolean(p.isElevator);
      const roofPierW = isRoofElevator ? 0.72 : 0;
      const spanEnd = Math.max(-length / 2, start - roofPierW);
      const nextPortal = sorted[idx + 1];
      const nextRoofPierW =
        spec.kind === 'roof' && Boolean(nextPortal?.isElevator) ? 0.72 : 0;
      const nextStart = nextPortal
        ? Math.max(
            -length / 2,
            (isNS ? nextPortal.x : nextPortal.z) - nextPortal.width / 2 - nextRoofPierW,
          )
        : length / 2;

      if (spanEnd > cursor + 0.03) {
        const segW = spanEnd - cursor;
        addWallSpan(segW, cursor + segW / 2);
      }

      // Rooftop elevator openings rise as full-height architectural penthouse bulkheads
      const effectiveWallH = isRoofElevator ? 5.0 : height;

      const isMainEntrance = p.width >= MAIN_DOOR_WIDTH - 0.5;
      const isWingDoor = !isMainEntrance && p.width >= 6.0;
      const doorH = isMainEntrance
        ? Math.min(effectiveWallH - 0.75, 5.1)
        : isWingDoor
          ? Math.min(effectiveWallH - 0.75, 4.65)
          : p.isElevator
            ? Math.min(effectiveWallH - 0.65, 3.55)
            : p.isDouble
              ? Math.min(effectiveWallH - 0.65, 3.45)
              : Math.min(effectiveWallH - 0.65, 3.25);

      const frameH = Math.min(effectiveWallH - 0.35, doorH);

      if (p.isElevator) {
        const inFace = insideSign * (wallThick / 2);

        if (isRoofElevator) {
          // Flanking solid masonry piers so the balustrade terminates cleanly & call plate mounts solidly
          const totalBulkW = p.width + roofPierW * 2;
          const shaftDepth = 2.8;
          const outDir = -insideSign;

          addBox(roofPierW, effectiveWallH, wallThick, start - roofPierW / 2, 0, 0, dualWallMat, true, true);
          addBox(roofPierW, effectiveWallH, wallThick, end + roofPierW / 2, 0, 0, dualWallMat, true, true);
          // Cast-stone architectural plinth base on flanking piers
          addBox(roofPierW + 0.06, 0.32, wallThick + 0.14, start - roofPierW / 2, 0, 0, mats.castStone, false, true);
          addBox(roofPierW + 0.06, 0.32, wallThick + 0.14, end + roofPierW / 2, 0, 0, mats.castStone, false, true);

          // 3D Brick Penthouse Shaft Enclosure behind the parapet (outward side, never obstructing roof deck)
          const shaftCenterZ = outDir * (wallThick / 2 + shaftDepth / 2);
          const backWallZ = outDir * (wallThick / 2 + shaftDepth - 0.22);
          addBox(0.45, effectiveWallH, shaftDepth, start - roofPierW + 0.225, 0, shaftCenterZ, mats.exteriorBrick, true, true);
          addBox(0.45, effectiveWallH, shaftDepth, end + roofPierW - 0.225, 0, shaftCenterZ, mats.exteriorBrick, true, true);
          addBox(totalBulkW, effectiveWallH, 0.45, center, 0, backWallZ, mats.exteriorBrick, true, true);

          // Dark recessed interior lift shaft backdrop behind parted stainless sliding doors (directly tappable when open!)
          const roofShaftGeo = trackGeo(new THREE.BoxGeometry(p.width - 0.5, frameH + 0.1, 0.12));
          const roofShaftMesh = new THREE.Mesh(roofShaftGeo, mats.panelBox);
          roofShaftMesh.position.set(center, (frameH + 0.1) / 2, outDir * (wallThick / 2 + 0.35));
          roofShaftMesh.userData.portal = p;
          roofShaftMesh.layers.enable(1);
          portalMeshes.push(roofShaftMesh);
          wg.add(roofShaftMesh);

          // Cantilevered cast-stone penthouse roof slab + dark parapet fascia + warm entry downlight
          const canopyOverhang = 0.52;
          const canopyDepth = wallThick + shaftDepth + canopyOverhang;
          const canopyCenterZ = outDir * ((shaftDepth - canopyOverhang) / 2);
          addBox(totalBulkW + 0.44, 0.28, canopyDepth, center, effectiveWallH, canopyCenterZ, mats.castStone, true, true);
          addBox(totalBulkW + 0.5, 0.14, canopyDepth + 0.08, center, effectiveWallH + 0.28, canopyCenterZ, mats.wallCap, false, true);
          addBox(p.width - 0.4, 0.055, 0.12, center, effectiveWallH - 0.04, inFace + insideSign * 0.28, mats.coveGlow, false, false);
        }

        // ── Coordinated Luxury Elevator Portal Surround ──
        // Recessed brushed stainless outer jambs + chamfered stone reveal
        addBox(0.28, frameH, wallThick + 0.18, start + 0.14, 0, 0, mats.brushedMetal, !isCutawayFront, true);
        addBox(0.28, frameH, wallThick + 0.18, end - 0.14, 0, 0, mats.brushedMetal, !isCutawayFront, true);

        // Dark architectural inner door track frame
        addBox(0.1, frameH, wallThick + 0.06, start + 0.31, 0, 0, mats.doorFrame, false, true);
        addBox(0.1, frameH, wallThick + 0.06, end - 0.31, 0, 0, mats.doorFrame, false, true);

        // Brushed stainless lintel header + dark glass floor-indicator bar
        addBox(p.width, 0.24, wallThick + 0.18, center, frameH, 0, mats.brushedMetal, false, true);
        const headerH = Math.max(0.25, effectiveWallH - (frameH + 0.24));
        addBox(p.width, headerH, wallThick, center, frameH + 0.24, 0, dualWallMat);
        if (!isRoofElevator) {
          addBox(p.width, 0.22, wallThick + 0.08, center, effectiveWallH, 0, mats.wallCap, false, true);
        }

        // Centered overhead digital floor indicator above lift entrance (live status color per elevator)
        const displayMat = mats.elevDisplay.clone();
        localMats.push(displayMat);
        addBox(1.45, 0.34, 0.09, center, frameH + 0.38, inFace + insideSign * 0.045, mats.panelBox, false, false);
        addBox(1.12, 0.12, 0.1, center, frameH + 0.49, inFace + insideSign * 0.05, displayMat, false, false);

        // Dark recessed elevator shaft backdrop behind doors on every floor (directly tappable when open!)
        if (!isRoofElevator) {
          const shaftBackGeo = trackGeo(new THREE.BoxGeometry(p.width - 0.46, frameH + 0.04, 0.1));
          const shaftBackMesh = new THREE.Mesh(shaftBackGeo, mats.panelBox);
          shaftBackMesh.position.set(
            center,
            (frameH + 0.04) / 2,
            -insideSign * (wallThick / 2 - 0.04),
          );
          shaftBackMesh.userData.portal = p;
          shaftBackMesh.layers.enable(1);
          portalMeshes.push(shaftBackMesh);
          wg.add(shaftBackMesh);
          const soffitDepth = isSmallRoom ? 0.42 : 0.62;
          const soffitH = isSmallRoom ? 0.32 : 0.44;
          addBox(
            p.width,
            soffitH,
            soffitDepth,
            center,
            effectiveWallH - soffitH,
            inFace + insideSign * (soffitDepth / 2),
            mats.ceilingSoffit,
            false,
            true,
          );
          addBox(
            p.width,
            0.04,
            0.06,
            center,
            effectiveWallH - soffitH - 0.02,
            inFace + insideSign * (soffitDepth - 0.04),
            mats.champagneMetal,
            false,
            false,
          );
          addBox(
            p.width,
            0.055,
            0.1,
            center,
            effectiveWallH - soffitH - 0.03,
            inFace + insideSign * 0.09,
            mats.coveGlow,
            false,
            false,
          );
        }

        // Animated twin brushed-stainless sliding elevator doors (tightly closed when away, slide open on arrival)
        const doorLeafH = frameH - 0.04;
        const innerClearW = p.width - 0.72;
        const leafW = innerClearW * 0.5 - 0.015;
        const closedLeftX = center - leafW / 2 - 0.015;
        const closedRightX = center + leafW / 2 + 0.015;
        const openSlideDist = leafW * 0.86;

        const leftLeaf = new THREE.Group();
        leftLeaf.position.set(closedLeftX, 0, 0);
        const leftPanelGeo = trackGeo(new THREE.BoxGeometry(leafW, doorLeafH, 0.11));
        const leftPanel = new THREE.Mesh(leftPanelGeo, mats.brushedMetal);
        leftPanel.position.set(0, doorLeafH / 2, 0);
        leftPanel.receiveShadow = true;
        leftPanel.userData.portal = p;
        leftPanel.layers.enable(1);
        portalMeshes.push(leftPanel);
        leftLeaf.add(leftPanel);
        const leftEdgeGeo = trackGeo(new THREE.BoxGeometry(0.05, doorLeafH, 0.13));
        const leftEdge = new THREE.Mesh(leftEdgeGeo, mats.doorFrame);
        leftEdge.position.set(leafW / 2 - 0.025, doorLeafH / 2, 0);
        leftEdge.userData.portal = p;
        leftEdge.layers.enable(1);
        portalMeshes.push(leftEdge);
        leftLeaf.add(leftEdge);
        wg.add(leftLeaf);

        const rightLeaf = new THREE.Group();
        rightLeaf.position.set(closedRightX, 0, 0);
        const rightPanelGeo = trackGeo(new THREE.BoxGeometry(leafW, doorLeafH, 0.11));
        const rightPanel = new THREE.Mesh(rightPanelGeo, mats.brushedMetal);
        rightPanel.position.set(0, doorLeafH / 2, 0);
        rightPanel.receiveShadow = true;
        rightPanel.userData.portal = p;
        rightPanel.layers.enable(1);
        portalMeshes.push(rightPanel);
        rightLeaf.add(rightPanel);
        const rightEdgeGeo = trackGeo(new THREE.BoxGeometry(0.05, doorLeafH, 0.13));
        const rightEdge = new THREE.Mesh(rightEdgeGeo, mats.doorFrame);
        rightEdge.position.set(-leafW / 2 + 0.025, doorLeafH / 2, 0);
        rightEdge.userData.portal = p;
        rightEdge.layers.enable(1);
        portalMeshes.push(rightEdge);
        rightLeaf.add(rightEdge);
        wg.add(rightLeaf);

        if (p.elevatorId) {
          elevatorDoors.push({
            elevatorId: p.elevatorId,
            leftLeaf,
            rightLeaf,
            closedLeftX,
            closedRightX,
            openSlideDist,
            displayMat,
            openAmount: 0,
          });
        }

        // Safely bounded hall call-button plate (or interior COP inside elevator car)
        const callY = 1.05;
        if (isRoofElevator) {
          // Mounted cleanly on the solid right masonry pier of the rooftop penthouse bulkhead
          addElevatorCallPanel(end + roofPierW * 0.5, callY, false, p);
        } else {
          const rightGap = nextStart - end;
          const leftGap = start - cursor;
          if (rightGap >= 0.95) {
            addElevatorCallPanel(end + 0.48, callY, spec.kind === 'elevator', p);
          } else if (leftGap >= 0.95) {
            addElevatorCallPanel(start - 0.48, callY, spec.kind === 'elevator', p);
          }
        }
      } else {
        // ── Precision Architectural Doorway Frame & Header ──
        const jambW = isMainEntrance ? 0.34 : isWingDoor ? 0.26 : 0.18;
        const frameMat = isMainEntrance ? mats.castStone : mats.doorFrame;
        addBox(jambW, frameH, wallThick + 0.14, start + jambW / 2, 0, 0, frameMat, !isCutawayFront, true);
        addBox(jambW, frameH, wallThick + 0.14, end - jambW / 2, 0, 0, frameMat, !isCutawayFront, true);

        if (isMainEntrance) {
          // Inner dark bronze frame inside flanking stone piers
          addBox(0.14, frameH, wallThick + 0.08, start + jambW + 0.07, 0, 0, mats.doorFrame, false, true);
          addBox(0.14, frameH, wallThick + 0.08, end - jambW - 0.07, 0, 0, mats.doorFrame, false, true);
        }

        if (!isCutawayFront) {
          // Architectural transom bar + glazed transom on Main Entrance & Grand Wing Doors
          const hasTransom = isMainEntrance || isWingDoor;
          const transomH = isMainEntrance ? 1.15 : isWingDoor ? 0.95 : 0;
          const leafTopH = frameH - transomH;

          addBox(p.width, 0.18, wallThick + 0.14, center, leafTopH - 0.18, 0, mats.doorFrame, false, true);
          if (hasTransom) {
            addBox(p.width, 0.18, wallThick + 0.16, center, frameH - 0.18, 0, mats.doorFrame, false, true);
            addBox(p.width - jambW * 2, transomH - 0.18, 0.08, center, leafTopH, 0, mats.glassPanel, false, false);
            const transomBays = isMainEntrance ? 4 : 3;
            const innerW = p.width - jambW * 2;
            for (let t = 1; t < transomBays; t++) {
              const tx = start + jambW + (t / transomBays) * innerW;
              addBox(0.1, transomH - 0.18, wallThick - 0.12, tx, leafTopH, 0, mats.doorFrame, false, false);
            }
          }

          // Wall header above door frame + continuous wall cap + soffit
          const topWallH = Math.max(0.25, height - frameH);
          addBox(p.width, topWallH, wallThick, center, frameH, 0, dualWallMat);
          addBox(p.width, 0.22, wallThick + 0.08, center, height, 0, mats.wallCap, false, true);
          addExteriorBrickTrim(p.width, center, height);

          // Subtle architectural canopy & Friendr tri-accent light signature on L1 Main Entrance
          if (isMainEntrance) {
            const inFace = insideSign * (wallThick / 2);
            addBox(p.width + 0.9, 0.26, 0.85, center, frameH + 0.04, inFace + insideSign * 0.42, mats.castStone, false, true);
            addBox(p.width + 0.9, 0.06, 0.1, center, frameH + 0.14, inFace + insideSign * 0.86, mats.champagneMetal, false, false);
            // Restrained tri-band Friendr brand accent hairline (pink / purple / blue)
            const seg = (p.width - 1.2) / 3;
            addBox(seg - 0.08, 0.055, 0.08, center - seg, frameH + 0.01, inFace + insideSign * 0.78, mats.accentPinkGlow, false, false);
            addBox(seg - 0.08, 0.055, 0.08, center, frameH + 0.01, inFace + insideSign * 0.78, mats.accentPurpleGlow, false, false);
            addBox(seg - 0.08, 0.055, 0.08, center + seg, frameH + 0.01, inFace + insideSign * 0.78, mats.accentBlueGlow, false, false);
          }

          // Top perimeter ceiling soffit continues cleanly over every doorway
          const soffitDepth = isSmallRoom ? 0.42 : 0.62;
          const soffitH = isSmallRoom ? 0.32 : 0.44;
          const inFace = insideSign * (wallThick / 2);
          addBox(
            p.width,
            soffitH,
            soffitDepth,
            center,
            height - soffitH,
            inFace + insideSign * (soffitDepth / 2),
            mats.ceilingSoffit,
            false,
            true,
          );
          addBox(
            p.width,
            0.055,
            0.1,
            center,
            height - soffitH - 0.03,
            inFace + insideSign * 0.09,
            mats.coveGlow,
            false,
            false,
          );
        }

        // Architectural door leaves
        const transomH = !isCutawayFront && (isMainEntrance || isWingDoor) ? (isMainEntrance ? 1.15 : 0.95) : 0;
        const leafRenderH = isCutawayFront
          ? Math.max(0.95, frameH * 0.85)
          : Math.max(2.0, frameH - transomH - 0.18);

        // Dark recessed open doorway space behind parted door leaves (directly tappable to enter/exit)
        if (p.targetRoomId !== spec.id) {
          const openW = Math.max(0.9, p.width - jambW * 2);
          const openGeo = trackGeo(new THREE.BoxGeometry(openW, leafRenderH, 0.08));
          const doorOpenMesh = new THREE.Mesh(openGeo, mats.panelBox);
          doorOpenMesh.position.set(
            center,
            leafRenderH / 2,
            -insideSign * (wallThick / 2 - 0.04),
          );
          doorOpenMesh.userData.portal = p;
          doorOpenMesh.layers.enable(1);
          portalMeshes.push(doorOpenMesh);
          wg.add(doorOpenMesh);
        }

        const doorLeaves: SwingDoorLeafRig[] = [];
        if (isMainEntrance) {
          // 4 monumental glazed vestibule doors (L1 North) seated cleanly closed
          const clearW = p.width - (jambW + 0.14) * 2;
          const leafW = clearW / 4 - 0.03;
          addArchitecturalDoorLeaf(start + jambW + 0.14 + 0.015, leafW, leafRenderH, 1, 1.32, 'glazed', p, doorLeaves);
          addArchitecturalDoorLeaf(start + jambW + 0.14 + clearW * 0.5 - 0.015, leafW, leafRenderH, -1, 1.32, 'glazed', p, doorLeaves);
          addArchitecturalDoorLeaf(start + jambW + 0.14 + clearW * 0.5 + 0.015, leafW, leafRenderH, 1, 1.32, 'glazed', p, doorLeaves);
          addArchitecturalDoorLeaf(end - jambW - 0.14 - 0.015, leafW, leafRenderH, -1, 1.32, 'glazed', p, doorLeaves);
        } else if (p.isDouble) {
          // Exact twin flush leaves meeting cleanly at center when closed
          const leafW = Math.max(0.75, (p.width - jambW * 2 - 0.06) / 2);
          const style: 'wood' | 'glazed' =
            isWingDoor || spec.kind === 'shop' || spec.floorId === 'LL' ? 'glazed' : 'wood';
          addArchitecturalDoorLeaf(start + jambW + 0.02, leafW, leafRenderH, 1, 1.32, style, p, doorLeaves);
          addArchitecturalDoorLeaf(end - jambW - 0.02, leafW, leafRenderH, -1, 1.32, style, p, doorLeaves);
        } else {
          const leafW = Math.max(0.85, p.width - jambW * 2 - 0.04);
          const style: 'wood' | 'glazed' = spec.kind === 'shop' || spec.floorId === 'LL' ? 'glazed' : 'wood';
          addArchitecturalDoorLeaf(start + jambW + 0.02, leafW, leafRenderH, 1, 1.32, style, p, doorLeaves);
        }

        if (doorLeaves.length > 0) {
          swingDoors.push({
            portalId: p.id,
            wall: wallSide,
            x: p.x,
            z: p.z,
            width: p.width,
            leaves: doorLeaves,
            openAmount: 0,
          });
        }
      }

      cursor = Math.min(length / 2, end + roofPierW);
    }

    if (cursor < length / 2 - 0.03) {
      const segW = length / 2 - cursor;
      addWallSpan(segW, cursor + segW / 2);
    }

    // ── Rhythmic Structural Architectural Pilasters & Warm Wall Sconces ──
    if (!isCutawayFront && spec.kind !== 'roof' && spec.kind !== 'elevator') {
      const inFace = insideSign * (wallThick / 2);
      const spacing = length >= 40 ? 20 : length >= 16 ? 8 : Math.max(5, length / 2);
      const pilasterPositions: number[] = [];

      if (length >= 24) {
        const count = Math.floor(length / spacing);
        const step = length / count;
        for (let i = 1; i < count; i++) {
          pilasterPositions.push(-length / 2 + i * step);
        }
      } else if (length >= 7.5) {
        // Symmetrical pair of refined architectural sconces on loft / shop back walls
        pilasterPositions.push(-length * 0.28, length * 0.28);
      }

      for (const pos of pilasterPositions) {
        const blockedByDoor = sorted.some((p) => {
          const c = isNS ? p.x : p.z;
          return Math.abs(pos - c) < p.width / 2 + 1.65;
        });
        const blockedByWindow = windowRanges.some(
          ([wl, wr]) => pos >= wl && pos <= wr,
        );
        if (blockedByDoor || blockedByWindow) continue;

        if (length >= 24) {
          // Full-height stepped structural pilaster with stone plinth & capital
          addBox(1.16, height, wallThick + 0.42, pos, 0, 0, dualWallMat, true, true);
          addBox(1.32, 0.34, 0.24, pos, 0, inFace + insideSign * 0.24, mats.wainscotPanel, false, true);
          addBox(1.32, 0.28, 0.28, pos, height - 0.68, inFace + insideSign * 0.26, mats.wainscotPanel, false, true);
          addBox(1.16, 0.22, wallThick + 0.5, pos, height, 0, mats.wallCap, false, true);
        }

        // Sleek vertical brushed-champagne & warm-LED architectural wall sconce
        const sconceZ = length >= 24 ? inFace + insideSign * 0.28 : inFace + insideSign * 0.06;
        const sconceY = isSmallRoom ? 2.65 : 3.45;
        const sconceH = isSmallRoom ? 0.72 : 1.05;
        addBox(0.16, sconceH, 0.08, pos, sconceY, sconceZ, mats.champagneMetal, false, false);
        addBox(0.09, sconceH - 0.14, 0.1, pos, sconceY + 0.07, sconceZ + insideSign * 0.03, mats.coveGlow, false, false);
      }
    }

    if (wallSide === 'north') {
      wg.position.set(0, 0, -d / 2);
    } else if (wallSide === 'south') {
      wg.position.set(0, 0, d / 2);
    } else if (wallSide === 'west') {
      wg.rotation.y = -Math.PI / 2;
      wg.position.set(-w / 2, 0, 0);
    } else {
      wg.rotation.y = -Math.PI / 2;
      wg.position.set(w / 2, 0, 0);
    }
    group.add(wg);
    return wg;
  };

  // ── 5. Four Full-Height Mitered Architectural Corner Piers ─────────────────
  const addCornerPier = (
    cx: number,
    cz: number,
    pierH: number,
    size: number,
    extNorth: boolean,
    extSouth: boolean,
    extWest: boolean,
    extEast: boolean,
  ): THREE.Group => {
    const cg = new THREE.Group();
    const g = trackGeo(new THREE.BoxGeometry(size, pierH, size));
    applyWorldBoxBrickUVs(g, size, pierH, size);
    const intMat = spec.kind === 'elevator' ? mats.carInterior : mats.wallBody;
    // Box faces: +X (east), -X (west), +Y (top), -Y (bottom), +Z (south), -Z (north)
    const matArr: THREE.Material[] = [
      extEast ? mats.exteriorBrick : intMat,
      extWest ? mats.exteriorBrick : intMat,
      mats.wallCap,
      intMat,
      extSouth ? mats.exteriorBrick : intMat,
      extNorth ? mats.exteriorBrick : intMat,
    ];
    const pier = new THREE.Mesh(g, matArr);
    pier.position.set(cx, pierH / 2, cz);
    pier.castShadow = pierH > 2.0;
    pier.receiveShadow = true;
    cg.add(pier);

    // Top cap stone / coping
    const capH = spec.kind === 'roof' ? 0.18 : 0.22;
    const capMat = spec.kind === 'roof' ? mats.castStone : mats.wallCap;
    const capGeo = trackGeo(new THREE.BoxGeometry(size + 0.12, capH, size + 0.12));
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.set(cx, pierH + capH / 2, cz);
    cap.receiveShadow = true;
    cg.add(cap);

    // Subtle rooftop corner architectural bollard lantern atop roof parapet corners
    if (spec.kind === 'roof') {
      const postGeo = trackGeo(new THREE.BoxGeometry(0.18, 1.24, 0.18));
      const post = new THREE.Mesh(postGeo, mats.doorFrame);
      post.position.set(cx, pierH + capH + 0.62, cz);
      cg.add(post);

      const lampGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.14, 0.22));
      const lamp = new THREE.Mesh(lampGeo, mats.coveGlow);
      lamp.position.set(cx, pierH + capH + 1.28, cz);
      cg.add(lamp);
    }

    group.add(cg);
    return cg;
  };

  const extN = isExteriorShellWall(spec, 'north');
  const extS = isExteriorShellWall(spec, 'south');
  const extW = isExteriorShellWall(spec, 'west');
  const extE = isExteriorShellWall(spec, 'east');

  const cornerSize = isSmallRoom ? 0.78 : 1.05;
  const corners = {
    nw: addCornerPier(-w / 2, -d / 2, fullH, cornerSize, extN, false, extW, false),
    ne: addCornerPier(w / 2, -d / 2, fullH, cornerSize, extN, false, false, extE),
    sw: addCornerPier(-w / 2, d / 2, fullH, cornerSize, false, extS, extW, false),
    se: addCornerPier(w / 2, d / 2, fullH, cornerSize, false, extS, false, extE),
  };

  // ── 6. Build All 4 Whole Full-Height Perimeter Walls ───────────────────────
  const northPortals = spec.portals.filter((p) => p.wall === 'north');
  let northWall: THREE.Group;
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
    northWall = buildRoomWall('north', w, fullH, [...northPortals, mainFrontPortal]);

    // Flush recessed architectural vestibule mat inside L1 Main Front Doors
    const matGeo = trackGeo(new THREE.PlaneGeometry(13.2, 5.8));
    const matMesh = new THREE.Mesh(matGeo, mats.entranceMat);
    matMesh.rotation.x = -Math.PI / 2;
    matMesh.position.set(0, 0.016, -d / 2 + 3.6);
    matMesh.receiveShadow = true;
    group.add(matMesh);
  } else {
    northWall = buildRoomWall('north', w, fullH, northPortals);
  }

  const southWall = buildRoomWall(
    'south',
    w,
    fullH,
    spec.portals.filter((p) => p.wall === 'south'),
  );
  const westWall = buildRoomWall(
    'west',
    d,
    fullH,
    spec.portals.filter((p) => p.wall === 'west'),
  );
  const eastWall = buildRoomWall(
    'east',
    d,
    fullH,
    spec.portals.filter((p) => p.wall === 'east'),
  );

  const walls = {
    north: northWall,
    south: southWall,
    west: westWall,
    east: eastWall,
  };

  // ── 7. Flush Architectural Doorway Threshold Plates (Interactive Portals) ──
  // Replaces blocky glowing prototype pads with sleek stone/brushed-metal threshold plates
  // accented with a crisp Friendr hairline indicator strip — 100% compatible with click/proximity triggers.
  for (const portal of spec.portals) {
    const padW = Math.max(Math.max(SINGLE_DOOR_WIDTH, 1.9), Math.min(portal.width, 6.2));
    const padD = 1.65;
    const isNS = portal.wall === 'north' || portal.wall === 'south';
    const sx = isNS ? padW : padD;
    const sz = isNS ? padD : padW;

    const padGeo = trackGeo(new THREE.BoxGeometry(sx, 0.026, sz));
    const padMat = portal.isElevator ? mats.thresholdElevator : mats.thresholdDoor;
    const pad = new THREE.Mesh(padGeo, padMat);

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

    pad.position.set(px, 0.013, pz);
    pad.receiveShadow = true;
    // Purely visual architectural threshold plate — only visible doorways/open spaces on walls are clickable
    group.add(pad);

    // Crisp recessed metallic bevel edge + subtle Friendr architectural hairline accent
    const accentMat = portal.isElevator
      ? mats.accentPinkGlow
      : portal.width >= 6.0
        ? mats.accentPurpleGlow
        : mats.accentBlueGlow;
    const lineLen = Math.max(0.9, padW - 0.36);
    const lineGeo = trackGeo(
      new THREE.BoxGeometry(isNS ? lineLen : 0.09, 0.014, isNS ? 0.09 : lineLen),
    );
    const lineMesh = new THREE.Mesh(lineGeo, accentMat);
    // Sit hairline cleanly along the inner threshold edge facing into the room
    const edgeOffset = padD / 2 - 0.16;
    const lx =
      portal.wall === 'west'
        ? px + edgeOffset
        : portal.wall === 'east'
          ? px - edgeOffset
          : px;
    const lz =
      portal.wall === 'north'
        ? pz + edgeOffset
        : portal.wall === 'south'
          ? pz - edgeOffset
          : pz;
    lineMesh.position.set(lx, 0.027, lz);
    group.add(lineMesh);
  }

  // ── 7b. Player-Building Custom Wall Tint & Interior Partition Walls/Columns ──
  if (spec.kind === 'player-building' && spec.customWallColor) {
    const customWallMat = mats.wallBody.clone();
    customWallMat.color.set(spec.customWallColor);
    localMats.push(customWallMat);
    const applyTint = (wallGrp: THREE.Group) => {
      wallGrp.traverse((child) => {
        if (child instanceof THREE.Mesh && child.material === mats.wallBody) {
          child.material = customWallMat;
        }
      });
    };
    applyTint(walls.north);
    applyTint(walls.south);
    applyTint(walls.west);
    applyTint(walls.east);
  }

  if (spec.customWalls && spec.customWalls.length > 0) {
    for (const seg of spec.customWalls) {
      const segMat = mats.wallBody.clone();
      segMat.color.set(seg.color || spec.customWallColor || '#F4F1EC');
      localMats.push(segMat);
      if (seg.kind === 'column') {
        const colGeo = trackGeo(new THREE.BoxGeometry(0.68, fullH, 0.68));
        const colMesh = new THREE.Mesh(colGeo, segMat);
        colMesh.position.set(seg.x, fullH / 2, seg.z);
        colMesh.castShadow = true;
        colMesh.receiveShadow = true;
        group.add(colMesh);

        const capGeo = trackGeo(new THREE.BoxGeometry(0.76, 0.14, 0.76));
        const capMesh = new THREE.Mesh(capGeo, mats.champagneMetal);
        capMesh.position.set(seg.x, 0.07, seg.z);
        group.add(capMesh);
      } else {
        const len = Math.max(1, Math.min(18, seg.length || 4));
        const wallH = fullH;
        const partGeo = trackGeo(new THREE.BoxGeometry(len, wallH, 0.32));
        const partMesh = new THREE.Mesh(partGeo, segMat);
        partMesh.position.set(seg.x, wallH / 2, seg.z);
        partMesh.rotation.y = ((seg.rotationDeg || 0) * Math.PI) / 180;
        partMesh.castShadow = true;
        partMesh.receiveShadow = true;
        group.add(partMesh);

        const trimGeo = trackGeo(new THREE.BoxGeometry(len + 0.04, 0.14, 0.38));
        const trimMesh = new THREE.Mesh(trimGeo, mats.wallCap);
        trimMesh.position.set(seg.x, 0.07, seg.z);
        trimMesh.rotation.y = ((seg.rotationDeg || 0) * Math.PI) / 180;
        group.add(trimMesh);
      }
    }
  }

  // ── 8. Per-Wall & Per-Corner Smooth Fade Isolation ──
  // Clone shared materials once per wall/corner group so smooth cutaway fades
  // never leak across opposite walls and dispose cleanly on room exit.
  const preserveInstanceMats = new Set<THREE.Material>(
    elevatorDoors.map((e) => e.displayMat),
  );

  interface FadeEntry {
    mat: THREE.Material;
    baseOpacity: number;
    baseTransparent: boolean;
    baseDepthWrite: boolean;
  }

  const prepareFadeGroup = (targetGroup: THREE.Group) => {
    const cloneMap = new Map<THREE.Material, THREE.Material>();
    const entries: FadeEntry[] = [];
    const seen = new Set<THREE.Material>();

    const mapSingle = (src: THREE.Material): THREE.Material => {
      if (preserveInstanceMats.has(src)) {
        if (!seen.has(src)) {
          seen.add(src);
          entries.push({
            mat: src,
            baseOpacity: src.opacity,
            baseTransparent: src.transparent,
            baseDepthWrite: src.depthWrite,
          });
        }
        return src;
      }
      let cloned = cloneMap.get(src);
      if (!cloned) {
        cloned = src.clone();
        cloneMap.set(src, cloned);
        localMats.push(cloned);
        entries.push({
          mat: cloned,
          baseOpacity: cloned.opacity,
          baseTransparent: cloned.transparent,
          baseDepthWrite: cloned.depthWrite,
        });
      }
      return cloned;
    };

    targetGroup.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      if (!obj.visible) return;
      if (Array.isArray(obj.material)) {
        obj.material = obj.material.map(mapSingle);
      } else if (obj.material) {
        if (obj.material.visible === false) return;
        obj.material = mapSingle(obj.material);
      }
    });

    let lastAlpha = 1;
    return (rawAlpha: number) => {
      const alpha = THREE.MathUtils.clamp(rawAlpha, 0, 1);
      targetGroup.visible = alpha > 0.04;
      if (Math.abs(alpha - lastAlpha) < 0.002) return;
      lastAlpha = alpha;
      const isOpaque = alpha >= 0.992;
      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        const nextTransparent = isOpaque ? entry.baseTransparent : true;
        if (entry.mat.transparent !== nextTransparent) {
          entry.mat.transparent = nextTransparent;
          entry.mat.needsUpdate = true;
        }
        entry.mat.opacity = isOpaque ? entry.baseOpacity : entry.baseOpacity * alpha;
        entry.mat.depthWrite = isOpaque
          ? entry.baseDepthWrite
          : alpha > 0.72
            ? entry.baseDepthWrite
            : false;
      }
    };
  };

  const wallFaders = {
    north: prepareFadeGroup(walls.north),
    south: prepareFadeGroup(walls.south),
    west: prepareFadeGroup(walls.west),
    east: prepareFadeGroup(walls.east),
  };
  const cornerFaders = {
    nw: prepareFadeGroup(corners.nw),
    ne: prepareFadeGroup(corners.ne),
    sw: prepareFadeGroup(corners.sw),
    se: prepareFadeGroup(corners.se),
  };

  return {
    group,
    floorMesh,
    portalMeshes,
    elevatorDoors,
    swingDoors,
    walls,
    corners,
    setWallOpacity: (side, alpha) => wallFaders[side](alpha),
    setCornerOpacity: (corner, alpha) => cornerFaders[corner](alpha),
    dispose: () => {
      geos.forEach((g) => g.dispose());
      localMats.forEach((m) => m.dispose());
      localTextures.forEach((t) => t.dispose());
    },
  };
}
