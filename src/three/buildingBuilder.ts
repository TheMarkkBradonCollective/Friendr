import * as THREE from 'three';
import {
  DOUBLE_DOOR_WIDTH,
  ELEVATORS,
  ElevatorSpec,
  FLOOR_HEIGHT,
  FLOORS,
  FloorId,
  LOFT_ROOMS,
  MAIN_DOOR_WIDTH,
  SHOPS,
  SINGLE_DOOR_HEIGHT,
  SINGLE_DOOR_WIDTH,
  WALL_THICKNESS,
  WINGS,
  WING_DOOR_WIDTH,
} from '../data/promenadeSpec';
import { PromenadeMaterials } from './materials';

export type RaycastTargetData =
  | { kind: 'floor'; floorId: FloorId; label: string }
  | { kind: 'wing'; wingId: string; floorId: 'L1' | 'L2'; label: string }
  | { kind: 'shop'; shopId: number; floorId: 'LL'; label: string }
  | { kind: 'loft'; loftId: string; floorId: FloorId; label: string }
  | { kind: 'elevator'; elevatorId: string; label: string };

export interface ElevatorCarRig {
  spec: ElevatorSpec;
  group: THREE.Group;
  leftDoor: THREE.Mesh;
  rightDoor: THREE.Mesh;
  currentY: number;
  targetFloorIndex: number;
  doorOpenAmount: number; // 0..1
  targetDoorOpen: number;
}

export interface BuiltPromenade {
  root: THREE.Group;
  floorGroups: Record<FloorId, THREE.Group>;
  shaftGroups: {
    bank: string;
    minFloorIdx: number;
    maxFloorIdx: number;
    group: THREE.Group;
    baseHeight: number;
    baseY: number;
  }[];
  elevatorCars: Record<string, ElevatorCarRig>;
  loftFloorMeshes: Record<string, THREE.Mesh>;
  shopFloorMeshes: Record<number, THREE.Mesh>;
  raycastTargets: THREE.Object3D[];
  updateExplodedView: (gapPerFloor: number) => void;
  updateLoftVisuals: (claimedLofts: Set<string>, selectedLoftId: string | null) => void;
  updateFloorVisibility: (activeFloor: FloorId | null, cutawayAbove: boolean) => void;
  dispose: () => void;
}

interface WallOpening {
  center: number; // along wall length (-len/2 .. +len/2)
  width: number;
  height: number;
  swing?: 'in' | 'out' | 'double-in' | 'double-out' | 'sliding' | 'none';
}

const WALL_HEIGHT = 9.1;
const CAP_HEIGHT = 0.3;
const SLAB_THICKNESS = 0.6;

function registerRaycast(obj: THREE.Object3D, data: RaycastTargetData, list: THREE.Object3D[]) {
  obj.userData.target = data;
  obj.layers.enable(1);
  list.push(obj);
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
    // Door leaf line
    pts.push(new THREE.Vector3(hingeX, 0.04, 0));
    pts.push(new THREE.Vector3(hingeX, 0.04, dir * radius));
    // Quarter circle arc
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

function buildWallWithOpenings(
  length: number,
  openings: WallOpening[],
  mats: PromenadeMaterials,
  geometriesToDispose: THREE.BufferGeometry[],
  addWindows = false,
): THREE.Group {
  const group = new THREE.Group();
  const sorted = [...openings].sort((a, b) => a.center - b.center);
  let cursor = -length / 2;

  const addBox = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    castShadow = true,
  ) => {
    if (w <= 0.01 || h <= 0.01) return;
    const geo = new THREE.BoxGeometry(w, h, d);
    geometriesToDispose.push(geo);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    group.add(mesh);
  };

  const addSolidSpan = (segW: number, cx: number) => {
    if (segW <= 0.02) return;
    if (addWindows && segW >= 6.5) {
      // Architectural sill, upper spandrel, recessed curtain-wall glazing, and vertical mullions
      const sillH = 1.8;
      const spandrelH = 1.9;
      const glassH = WALL_HEIGHT - sillH - spandrelH;
      addBox(segW, sillH, WALL_THICKNESS, cx, sillH / 2, 0, mats.wallBody);
      addBox(segW, spandrelH, WALL_THICKNESS, cx, WALL_HEIGHT - spandrelH / 2, 0, mats.wallBody);
      addBox(segW, 0.16, WALL_THICKNESS + 0.14, cx, sillH, 0, mats.doorFrame, false);
      addBox(segW, 0.14, WALL_THICKNESS + 0.08, cx, sillH + glassH, 0, mats.doorFrame, false);
      addBox(segW - 0.15, glassH - 0.2, 0.16, cx, sillH + glassH / 2, 0, mats.facadeGlass, false);

      const bays = Math.max(1, Math.round(segW / 5));
      const bayW = segW / bays;
      const leftX = cx - segW / 2;
      for (let b = 1; b < bays; b++) {
        addBox(0.14, glassH, WALL_THICKNESS + 0.06, leftX + b * bayW, sillH + glassH / 2, 0, mats.doorFrame, false);
      }
    } else {
      addBox(segW, WALL_HEIGHT, WALL_THICKNESS, cx, WALL_HEIGHT / 2, 0, mats.wallBody);
    }
    addBox(segW, CAP_HEIGHT, WALL_THICKNESS + 0.08, cx, WALL_HEIGHT + CAP_HEIGHT / 2, 0, mats.wallCap, false);
  };

  for (const op of sorted) {
    const start = Math.max(-length / 2, op.center - op.width / 2);
    const end = Math.min(length / 2, op.center + op.width / 2);

    // Solid or glazed segment before opening
    if (start > cursor + 0.02) {
      const segW = start - cursor;
      addSolidSpan(segW, cursor + segW / 2);
    }

    // Header lintel above opening
    const lintelH = WALL_HEIGHT - op.height;
    if (lintelH > 0.05) {
      addBox(
        op.width,
        lintelH,
        WALL_THICKNESS,
        op.center,
        op.height + lintelH / 2,
        0,
        mats.wallBody,
      );
      addBox(
        op.width,
        CAP_HEIGHT,
        WALL_THICKNESS + 0.08,
        op.center,
        WALL_HEIGHT + CAP_HEIGHT / 2,
        0,
        mats.wallCap,
        false,
      );
    }

    // Door frame jambs & lintel header bar
    addBox(0.16, op.height, WALL_THICKNESS + 0.14, start + 0.08, op.height / 2, 0, mats.doorFrame, false);
    addBox(0.16, op.height, WALL_THICKNESS + 0.14, end - 0.08, op.height / 2, 0, mats.doorFrame, false);
    addBox(op.width, 0.16, WALL_THICKNESS + 0.14, op.center, op.height - 0.08, 0, mats.doorFrame, false);

    // Door leaves or blueprint swing arcs
    if (op.swing === 'in' || op.swing === 'out') {
      const dir = op.swing === 'in' ? 1 : -1;
      const leafW = Math.min(op.width - 0.2, SINGLE_DOOR_WIDTH);
      const leafGeo = new THREE.BoxGeometry(0.1, op.height - 0.1, leafW);
      geometriesToDispose.push(leafGeo);
      const leaf = new THREE.Mesh(leafGeo, mats.doorLeaf);
      leaf.position.set(start + 0.18, (op.height - 0.1) / 2, dir * (leafW * 0.45));
      leaf.rotation.y = dir * 0.25;
      group.add(leaf);

      const arc = createSwingArcLines(op.width, false, dir, mats.swingLine);
      arc.position.set(op.center, 0, 0);
      group.add(arc);
    } else if (op.swing === 'double-in' || op.swing === 'double-out') {
      const dir = op.swing === 'double-in' ? 1 : -1;
      const arc = createSwingArcLines(op.width, true, dir, mats.swingLine);
      arc.position.set(op.center, 0, 0);
      group.add(arc);

      if (op.width >= MAIN_DOOR_WIDTH - 0.5) {
        // 4 glazed entrance door leaves slightly open
        const leafW = op.width / 4 - 0.2;
        for (let k = 0; k < 4; k++) {
          const lx = start + (k + 0.5) * (op.width / 4);
          const leafGeo = new THREE.BoxGeometry(0.1, op.height - 0.15, leafW);
          geometriesToDispose.push(leafGeo);
          const leaf = new THREE.Mesh(leafGeo, mats.glassPanel);
          leaf.position.set(lx, (op.height - 0.15) / 2, dir * (leafW * 0.48));
          leaf.rotation.y = (k % 2 === 0 ? 1 : -1) * 0.18;
          group.add(leaf);
        }
      } else {
        // Twin double door leaves (wings, back halls, big shops)
        const leafW = Math.min(2.6, (op.width - 0.4) / 2);
        const leafMat = op.width >= 6.0 ? mats.glassPanel : mats.doorLeaf;
        const leafGeo = new THREE.BoxGeometry(leafW, op.height - 0.15, 0.1);
        geometriesToDispose.push(leafGeo);

        const leftPivot = new THREE.Group();
        leftPivot.position.set(start + 0.18, 0, 0);
        leftPivot.rotation.y = -dir * 0.85;
        const lMesh = new THREE.Mesh(leafGeo, leafMat);
        lMesh.position.set(leafW / 2, (op.height - 0.15) / 2, 0);
        leftPivot.add(lMesh);
        group.add(leftPivot);

        const rightPivot = new THREE.Group();
        rightPivot.position.set(end - 0.18, 0, 0);
        rightPivot.rotation.y = dir * 0.85;
        const rMesh = new THREE.Mesh(leafGeo, leafMat);
        rMesh.position.set(-leafW / 2, (op.height - 0.15) / 2, 0);
        rightPivot.add(rMesh);
        group.add(rightPivot);
      }
    } else if (op.swing === 'sliding') {
      // Twin parted sliding lift doors + call panel next to door
      const slideW = (op.width - 0.36) * 0.32;
      addBox(slideW, op.height - 0.15, 0.12, start + 0.2 + slideW / 2, (op.height - 0.15) / 2, 0, mats.brushedMetal, false);
      addBox(slideW, op.height - 0.15, 0.12, end - 0.2 - slideW / 2, (op.height - 0.15) / 2, 0, mats.brushedMetal, false);

      const panelGeo = new THREE.BoxGeometry(0.45, 1.0, 0.18);
      geometriesToDispose.push(panelGeo);
      const panel = new THREE.Mesh(panelGeo, mats.panelBox);
      panel.position.set(end + 0.55, 2.5, -WALL_THICKNESS * 0.5 - 0.05);
      group.add(panel);
    }

    cursor = end;
  }

  // Final solid/glazed segment
  if (cursor < length / 2 - 0.02) {
    const segW = length / 2 - cursor;
    addSolidSpan(segW, cursor + segW / 2);
  }

  // Structural architectural pilasters every 20 units on wide walls
  if (addWindows && length >= 80) {
    for (let pos = -length / 2 + 20; pos < length / 2; pos += 20) {
      const blocked = sorted.some((op) => Math.abs(pos - op.center) < op.width / 2 + 1.5);
      if (!blocked) {
        addBox(1.1, WALL_HEIGHT, WALL_THICKNESS + 0.4, pos, WALL_HEIGHT / 2, 0, mats.wallBody);
      }
    }
  }

  return group;
}

function buildElevatorCarRig(
  spec: ElevatorSpec,
  mats: PromenadeMaterials,
  geometriesToDispose: THREE.BufferGeometry[],
): ElevatorCarRig {
  const group = new THREE.Group();
  const isSide = spec.wall === 'west' || spec.wall === 'east';
  const w = spec.carWidth; // 11 along door wall
  const d = spec.carDepth; // 6 deep
  const h = 5.0;

  // 1. Structural chassis base
  const chassisGeo = new THREE.BoxGeometry(w + 0.3, 0.38, d + 0.3);
  geometriesToDispose.push(chassisGeo);
  const chassis = new THREE.Mesh(chassisGeo, mats.doorFrame);
  chassis.position.y = -0.19;
  group.add(chassis);

  // 2. Cabin floor deck
  const floorGeo = new THREE.BoxGeometry(w - 0.3, 0.12, d - 0.3);
  geometriesToDispose.push(floorGeo);
  const floorMesh = new THREE.Mesh(floorGeo, mats.carFloor);
  floorMesh.position.y = 0.06;
  group.add(floorMesh);

  // 3. Back cabin wall + side glass walls
  const backGeo = new THREE.BoxGeometry(w - 0.2, h, 0.18);
  geometriesToDispose.push(backGeo);
  const backWall = new THREE.Mesh(backGeo, mats.carInterior);
  backWall.position.set(0, h / 2, -d / 2 + 0.1);
  group.add(backWall);

  const sideGeo = new THREE.BoxGeometry(0.14, h, d - 0.2);
  geometriesToDispose.push(sideGeo);
  const leftWall = new THREE.Mesh(sideGeo, mats.glassPanel);
  leftWall.position.set(-w / 2 + 0.1, h / 2, 0);
  group.add(leftWall);

  const rightWall = new THREE.Mesh(sideGeo, mats.glassPanel);
  rightWall.position.set(w / 2 - 0.1, h / 2, 0);
  group.add(rightWall);

  // 4. Front wall segments flanking the 4-wide center sliding door
  const flankW = (w - DOUBLE_DOOR_WIDTH) / 2;
  const flankGeo = new THREE.BoxGeometry(flankW, h, 0.18);
  geometriesToDispose.push(flankGeo);
  const frontLeft = new THREE.Mesh(flankGeo, mats.brushedMetal);
  frontLeft.position.set(-w / 2 + flankW / 2, h / 2, d / 2 - 0.1);
  group.add(frontLeft);

  const frontRight = new THREE.Mesh(flankGeo, mats.brushedMetal);
  frontRight.position.set(w / 2 - flankW / 2, h / 2, d / 2 - 0.1);
  group.add(frontRight);

  // 5. Twin animated sliding doors (4 wide total -> 2 units each leaf)
  const leafGeo = new THREE.BoxGeometry(DOUBLE_DOOR_WIDTH / 2 + 0.05, 4.3, 0.12);
  geometriesToDispose.push(leafGeo);
  const leftDoor = new THREE.Mesh(leafGeo, mats.doorLeaf);
  leftDoor.position.set(-DOUBLE_DOOR_WIDTH / 4, 2.15, d / 2 - 0.22);
  group.add(leftDoor);

  const rightDoor = new THREE.Mesh(leafGeo, mats.doorLeaf);
  rightDoor.position.set(DOUBLE_DOOR_WIDTH / 4, 2.15, d / 2 - 0.22);
  group.add(rightDoor);

  // 6. Roof canopy + illuminated overhead trim
  const roofGeo = new THREE.BoxGeometry(w + 0.2, 0.3, d + 0.2);
  geometriesToDispose.push(roofGeo);
  const roofMesh = new THREE.Mesh(roofGeo, mats.brushedMetal);
  roofMesh.position.y = h + 0.15;
  group.add(roofMesh);

  // 7. Interior floor control panel
  const panelGeo = new THREE.BoxGeometry(0.65, 1.1, 0.12);
  geometriesToDispose.push(panelGeo);
  const panel = new THREE.Mesh(panelGeo, mats.panelBox);
  panel.position.set(DOUBLE_DOOR_WIDTH / 2 + 0.85, 2.4, d / 2 - 0.26);
  group.add(panel);

  // Orient car so +Z faces into the floor
  if (spec.wall === 'south') {
    group.rotation.y = Math.PI; // Car at +43.25 faces -Z (into floor)
  } else if (spec.wall === 'north') {
    group.rotation.y = 0; // Car at -43.25 faces +Z (into floor)
  } else if (spec.wall === 'west') {
    group.rotation.y = Math.PI / 2; // Car at -223.25 faces +X (into hall)
  } else if (spec.wall === 'east') {
    group.rotation.y = -Math.PI / 2; // Car at +223.25 faces -X (into hall)
  }
  void isSide;

  const initialFloorIdx = spec.stops[0] === 'LL' ? 0 : spec.stops[0] === 'L1' ? 1 : 3;
  const initialY = initialFloorIdx * FLOOR_HEIGHT;
  group.position.set(spec.carCenterX, initialY, spec.carCenterZ);

  return {
    spec,
    group,
    leftDoor,
    rightDoor,
    currentY: initialY,
    targetFloorIndex: initialFloorIdx,
    doorOpenAmount: 1,
    targetDoorOpen: 1,
  };
}

export function buildPromenadeBuilding(mats: PromenadeMaterials): BuiltPromenade {
  const root = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const raycastTargets: THREE.Object3D[] = [];
  const floorGroups = {} as Record<FloorId, THREE.Group>;
  const loftFloorMeshes: Record<string, THREE.Mesh> = {};
  const shopFloorMeshes: Record<number, THREE.Mesh> = {};

  // Ground contact shadow beneath core + wings
  const groundShadowGeo = new THREE.PlaneGeometry(520, 220);
  geometries.push(groundShadowGeo);
  const groundShadow = new THREE.Mesh(groundShadowGeo, mats.contactShadow);
  groundShadow.rotation.x = -Math.PI / 2;
  groundShadow.position.set(0, -0.6, -15);
  root.add(groundShadow);

  // Architectural ground plaza reference ring under the Promenade
  const plazaGeo = new THREE.BoxGeometry(470, 0.2, 200);
  geometries.push(plazaGeo);
  const plazaMat = new THREE.MeshStandardMaterial({
    color: 0xe7e6df,
    roughness: 0.9,
    metalness: 0.0,
  });
  const plaza = new THREE.Mesh(plazaGeo, plazaMat);
  plaza.position.set(0, -0.68, -20);
  plaza.receiveShadow = true;
  root.add(plaza);

  const coreElevXs = [-17.5, -5.833, 5.833, 17.5];

  for (const floor of FLOORS) {
    const fg = new THREE.Group();
    fg.position.y = floor.index * FLOOR_HEIGHT;
    floorGroups[floor.id] = fg;
    root.add(fg);

    // Core floor slab
    const slabGeo = new THREE.BoxGeometry(floor.width, SLAB_THICKNESS, floor.depth);
    geometries.push(slabGeo);
    const slabMat = floor.id === 'R' ? mats.roofDeck : mats.floorSlab;
    const slab = new THREE.Mesh(slabGeo, slabMat);
    slab.position.set(0, -SLAB_THICKNESS / 2, 0);
    slab.receiveShadow = true;
    slab.castShadow = floor.index > 0;
    registerRaycast(slab, { kind: 'floor', floorId: floor.id, label: floor.name }, raycastTargets);
    fg.add(slab);

    if (floor.id === 'LL') {
      // Build LL walls with 17 shop openings & 4 south lift openings (empty shell)
      const southOpenings: WallOpening[] = [
        { center: -30, width: SINGLE_DOOR_WIDTH, height: SINGLE_DOOR_HEIGHT, swing: 'out' }, // Shop 1
        ...coreElevXs.map((x) => ({
          center: x,
          width: DOUBLE_DOOR_WIDTH,
          height: SINGLE_DOOR_HEIGHT,
          swing: 'sliding' as const,
        })),
        { center: 30, width: SINGLE_DOOR_WIDTH, height: SINGLE_DOOR_HEIGHT, swing: 'out' }, // Shop 17
      ];
      const southWall = buildWallWithOpenings(80, southOpenings, mats, geometries);
      southWall.position.set(0, 0, 40);
      fg.add(southWall);

      const northOpenings: WallOpening[] = SHOPS.filter((s) => s.wall === 'north').map((s) => ({
        center: s.doorX,
        width: s.doorWidth,
        height: SINGLE_DOOR_HEIGHT,
        swing: s.isBig ? 'double-out' : 'out',
      }));
      const northWall = buildWallWithOpenings(80, northOpenings, mats, geometries);
      northWall.position.set(0, 0, -40);
      fg.add(northWall);

      const westOpenings: WallOpening[] = SHOPS.filter((s) => s.wall === 'west').map((s) => ({
        center: s.doorZ,
        width: s.doorWidth,
        height: SINGLE_DOOR_HEIGHT,
        swing: s.isBig ? 'double-in' : 'in',
      }));
      const westWall = buildWallWithOpenings(80, westOpenings, mats, geometries);
      westWall.rotation.y = Math.PI / 2;
      westWall.position.set(-40, 0, 0);
      fg.add(westWall);

      const eastOpenings: WallOpening[] = SHOPS.filter((s) => s.wall === 'east').map((s) => ({
        center: s.doorZ,
        width: s.doorWidth,
        height: SINGLE_DOOR_HEIGHT,
        swing: s.isBig ? 'double-out' : 'out',
      }));
      const eastWall = buildWallWithOpenings(80, eastOpenings, mats, geometries);
      eastWall.rotation.y = Math.PI / 2;
      eastWall.position.set(40, 0, 0);
      fg.add(eastWall);

      // 17 Shop Room trigger enclosures outside LL walls
      for (const shop of SHOPS) {
        const isNS = shop.wall === 'north' || shop.wall === 'south';
        const boxW = isNS ? shop.width : shop.depth;
        const boxD = isNS ? shop.depth : shop.width;
        const shopGroup = new THREE.Group();
        shopGroup.position.set(shop.roomCenterX, 0, shop.roomCenterZ);

        // Shop floor plate
        const sFloorGeo = new THREE.BoxGeometry(boxW, 0.35, boxD);
        geometries.push(sFloorGeo);
        const sFloorMat = mats.shopFloor.clone();
        const sFloor = new THREE.Mesh(sFloorGeo, sFloorMat);
        sFloor.position.y = -0.175;
        sFloor.receiveShadow = true;
        registerRaycast(
          sFloor,
          { kind: 'shop', shopId: shop.id, floorId: 'LL', label: `${shop.name} · ${shop.category}` },
          raycastTargets,
        );
        shopFloorMeshes[shop.id] = sFloor;
        shopGroup.add(sFloor);

        // Outer 3 walls of empty shop room with storefront exterior windows
        const outerH = WALL_HEIGHT;
        const buildSide = (w: number, d: number, x: number, z: number, glazed = false) => {
          if (glazed) {
            const sillH = 1.8;
            const headH = 1.9;
            const winH = outerH - sillH - headH;
            const sg1 = new THREE.BoxGeometry(w, sillH, d);
            const sg2 = new THREE.BoxGeometry(w, headH, d);
            const wg1 = new THREE.BoxGeometry(Math.max(0.14, w - 0.4), winH, Math.max(0.14, d - 0.4));
            geometries.push(sg1, sg2, wg1);
            const m1 = new THREE.Mesh(sg1, mats.wallBody);
            m1.position.set(x, sillH / 2, z);
            const m2 = new THREE.Mesh(sg2, mats.wallBody);
            m2.position.set(x, outerH - headH / 2, z);
            const mw = new THREE.Mesh(wg1, mats.facadeGlass);
            mw.position.set(x, sillH + winH / 2, z);
            shopGroup.add(m1, m2, mw);
            return;
          }
          const g = new THREE.BoxGeometry(w, outerH, d);
          geometries.push(g);
          const m = new THREE.Mesh(g, mats.wallBody);
          m.position.set(x, outerH / 2, z);
          m.castShadow = true;
          m.receiveShadow = true;
          registerRaycast(
            m,
            { kind: 'shop', shopId: shop.id, floorId: 'LL', label: `${shop.name} · ${shop.category}` },
            raycastTargets,
          );
          shopGroup.add(m);
        };

        if (shop.wall === 'north') {
          buildSide(boxW, 0.35, 0, -boxD / 2, true);
          buildSide(0.35, boxD, -boxW / 2, 0);
          buildSide(0.35, boxD, boxW / 2, 0);
        } else if (shop.wall === 'south') {
          buildSide(boxW, 0.35, 0, boxD / 2, true);
          buildSide(0.35, boxD, -boxW / 2, 0);
          buildSide(0.35, boxD, boxW / 2, 0);
        } else if (shop.wall === 'west') {
          buildSide(0.35, boxD, -boxW / 2, 0, true);
          buildSide(boxW, 0.35, 0, -boxD / 2);
          buildSide(boxW, 0.35, 0, boxD / 2);
        } else {
          buildSide(0.35, boxD, boxW / 2, 0, true);
          buildSide(boxW, 0.35, 0, -boxD / 2);
          buildSide(boxW, 0.35, 0, boxD / 2);
        }

        fg.add(shopGroup);
      }
    } else if (floor.id === 'L1' || floor.id === 'L2') {
      // L1 & L2 Core (120 x 80)
      const southOpenings: WallOpening[] = coreElevXs.map((x) => ({
        center: x,
        width: DOUBLE_DOOR_WIDTH,
        height: SINGLE_DOOR_HEIGHT,
        swing: 'sliding',
      }));
      const southWall = buildWallWithOpenings(120, southOpenings, mats, geometries, true);
      southWall.position.set(0, 0, 40);
      fg.add(southWall);

      if (floor.id === 'L1') {
        // L1 North wall: 12-wide dead-centre main front doors + architectural curtain glazing + interior mat
        const northWall = buildWallWithOpenings(
          120,
          [{ center: 0, width: MAIN_DOOR_WIDTH, height: 5.0, swing: 'double-in' }],
          mats,
          geometries,
          true,
        );
        northWall.position.set(0, 0, -40);
        fg.add(northWall);

        // Welcome mat inside L1 front doors
        const matGeo = new THREE.PlaneGeometry(13.5, 6.5);
        geometries.push(matGeo);
        const matMesh = new THREE.Mesh(matGeo, mats.entranceMat);
        matMesh.rotation.x = -Math.PI / 2;
        matMesh.position.set(0, 0.03, -34.5);
        fg.add(matMesh);
      } else {
        // L2 North wall: 3 double doors at 20, 60, 100 (-40, 0, +40) into North Wing
        const northWall = buildWallWithOpenings(
          120,
          [
            { center: -40, width: WING_DOOR_WIDTH, height: 4.8, swing: 'double-out' },
            { center: 0, width: WING_DOOR_WIDTH, height: 4.8, swing: 'double-out' },
            { center: 40, width: WING_DOOR_WIDTH, height: 4.8, swing: 'double-out' },
          ],
          mats,
          geometries,
        );
        northWall.position.set(0, 0, -40);
        fg.add(northWall);
      }

      // L1 & L2 Side walls into West & East Wings (3 double doors at -20, 0, +20)
      const wingDoorOpenings: WallOpening[] = [
        { center: -20, width: WING_DOOR_WIDTH, height: 4.8, swing: 'double-out' },
        { center: 0, width: WING_DOOR_WIDTH, height: 4.8, swing: 'double-out' },
        { center: 20, width: WING_DOOR_WIDTH, height: 4.8, swing: 'double-out' },
      ];
      const westLobbyWall = buildWallWithOpenings(80, wingDoorOpenings, mats, geometries);
      westLobbyWall.rotation.y = Math.PI / 2;
      westLobbyWall.position.set(-60, 0, 0);
      fg.add(westLobbyWall);

      const eastLobbyWall = buildWallWithOpenings(80, wingDoorOpenings, mats, geometries);
      eastLobbyWall.rotation.y = Math.PI / 2;
      eastLobbyWall.position.set(60, 0, 0);
      fg.add(eastLobbyWall);

      // Build Wings & Back Halls belonging to this floor
      const floorWings = WINGS.filter((w) => w.floorId === floor.id);
      for (const wing of floorWings) {
        const wg = new THREE.Group();
        wg.position.set(wing.centerX, 0, wing.centerZ);

        const wSlabGeo = new THREE.BoxGeometry(wing.width, SLAB_THICKNESS, wing.depth);
        geometries.push(wSlabGeo);
        const wSlab = new THREE.Mesh(wSlabGeo, mats.wingFloor);
        wSlab.position.y = -SLAB_THICKNESS / 2;
        wSlab.receiveShadow = true;
        wSlab.castShadow = floor.index > 1;
        registerRaycast(
          wSlab,
          { kind: 'wing', wingId: wing.id, floorId: wing.floorId, label: wing.name },
          raycastTargets,
        );
        wg.add(wSlab);

        if (wing.kind === 'wing' && (wing.side === 'west' || wing.side === 'east')) {
          // North & South exterior facade walls (140 wide) with window bays & pilasters
          const nWall = buildWallWithOpenings(wing.width, [], mats, geometries, true);
          nWall.position.set(0, 0, -40);
          wg.add(nWall);

          const sWall = buildWallWithOpenings(wing.width, [], mats, geometries, true);
          sWall.position.set(0, 0, 40);
          wg.add(sWall);

          // Outer wall into Back Hall: double door at 0, single doors at -20 & +20
          const hallOpenings: WallOpening[] = [
            { center: -20, width: SINGLE_DOOR_WIDTH, height: SINGLE_DOOR_HEIGHT, swing: 'in' },
            { center: 0, width: DOUBLE_DOOR_WIDTH, height: SINGLE_DOOR_HEIGHT, swing: 'double-in' },
            { center: 20, width: SINGLE_DOOR_WIDTH, height: SINGLE_DOOR_HEIGHT, swing: 'in' },
          ];
          const outerWall = buildWallWithOpenings(80, hallOpenings, mats, geometries);
          outerWall.rotation.y = Math.PI / 2;
          outerWall.position.set(wing.side === 'west' ? -70 : 70, 0, 0);
          wg.add(outerWall);
        } else if (wing.kind === 'wing' && wing.side === 'north') {
          // North Wing L2: North, West, East glazed exterior walls
          const nWall = buildWallWithOpenings(120, [], mats, geometries, true);
          nWall.position.set(0, 0, -40);
          wg.add(nWall);

          const wWall = buildWallWithOpenings(80, [], mats, geometries, true);
          wWall.rotation.y = Math.PI / 2;
          wWall.position.set(-60, 0, 0);
          wg.add(wWall);

          const eWall = buildWallWithOpenings(80, [], mats, geometries, true);
          eWall.rotation.y = Math.PI / 2;
          eWall.position.set(60, 0, 0);
          wg.add(eWall);
        } else if (wing.kind === 'back-hall') {
          // North & South short walls (20 wide) with glazed end windows
          const nWall = buildWallWithOpenings(20, [], mats, geometries, true);
          nWall.position.set(0, 0, -40);
          wg.add(nWall);

          const sWall = buildWallWithOpenings(20, [], mats, geometries, true);
          sWall.position.set(0, 0, 40);
          wg.add(sWall);

          // Outer wall with Lift E9 (west) or E10 (east) at center
          const liftWall = buildWallWithOpenings(
            80,
            [{ center: 0, width: DOUBLE_DOOR_WIDTH, height: SINGLE_DOOR_HEIGHT, swing: 'sliding' }],
            mats,
            geometries,
            true,
          );
          liftWall.rotation.y = Math.PI / 2;
          liftWall.position.set(wing.side === 'west' ? -10 : 10, 0, 0);
          wg.add(liftWall);
        }

        fg.add(wg);
      }
    } else if (floor.hasLofts) {
      // L3 to L9 (80 x 80 core + 20 Loft Rooms)
      const southOpenings: WallOpening[] = coreElevXs.map((x) => ({
        center: x,
        width: DOUBLE_DOOR_WIDTH,
        height: SINGLE_DOOR_HEIGHT,
        swing: 'sliding',
      }));
      const southWall = buildWallWithOpenings(80, southOpenings, mats, geometries, true);
      southWall.position.set(0, 0, 40);
      fg.add(southWall);

      const northOpenings: WallOpening[] = coreElevXs.map((x) => ({
        center: x,
        width: DOUBLE_DOOR_WIDTH,
        height: SINGLE_DOOR_HEIGHT,
        swing: 'sliding',
      }));
      const northWall = buildWallWithOpenings(80, northOpenings, mats, geometries, true);
      northWall.position.set(0, 0, -40);
      fg.add(northWall);

      const floorLofts = LOFT_ROOMS.filter((r) => r.floorId === floor.id);
      const westOpenings: WallOpening[] = floorLofts
        .filter((r) => r.wall === 'west')
        .map((r) => ({
          center: r.doorZ,
          width: SINGLE_DOOR_WIDTH,
          height: SINGLE_DOOR_HEIGHT,
          swing: 'out',
        }));
      const westWall = buildWallWithOpenings(80, westOpenings, mats, geometries);
      westWall.rotation.y = Math.PI / 2;
      westWall.position.set(-40, 0, 0);
      fg.add(westWall);

      const eastOpenings: WallOpening[] = floorLofts
        .filter((r) => r.wall === 'east')
        .map((r) => ({
          center: r.doorZ,
          width: SINGLE_DOOR_WIDTH,
          height: SINGLE_DOOR_HEIGHT,
          swing: 'in',
        }));
      const eastWall = buildWallWithOpenings(80, eastOpenings, mats, geometries);
      eastWall.rotation.y = Math.PI / 2;
      eastWall.position.set(40, 0, 0);
      fg.add(eastWall);

      // 20 Loft Room 8 x 10 enclosures per floor with exterior windows
      for (const loft of floorLofts) {
        const lg = new THREE.Group();
        lg.position.set(loft.roomCenterX, 0, loft.roomCenterZ);

        const lSlabGeo = new THREE.BoxGeometry(loft.depth, 0.35, loft.width);
        geometries.push(lSlabGeo);
        const lSlab = new THREE.Mesh(lSlabGeo, mats.loftVacant);
        lSlab.position.y = -0.175;
        lSlab.receiveShadow = true;
        registerRaycast(
          lSlab,
          { kind: 'loft', loftId: loft.id, floorId: loft.floorId, label: `${loft.id} · Loft Room (Cap 12)` },
          raycastTargets,
        );
        loftFloorMeshes[loft.id] = lSlab;
        lg.add(lSlab);

        // Empty loft outer glazed facade wall (full story height)
        const lh = WALL_HEIGHT;
        const ox = loft.wall === 'west' ? -loft.depth / 2 : loft.depth / 2;
        const sillH = 1.8;
        const headH = 1.9;
        const winH = lh - sillH - headH;

        const sillGeo = new THREE.BoxGeometry(0.32, sillH, loft.width);
        const headGeo = new THREE.BoxGeometry(0.32, headH, loft.width);
        const winGeo = new THREE.BoxGeometry(0.14, winH, loft.width - 0.6);
        const mulGeo = new THREE.BoxGeometry(0.36, winH, 0.14);
        geometries.push(sillGeo, headGeo, winGeo, mulGeo);

        const sillM = new THREE.Mesh(sillGeo, mats.wallBody);
        sillM.position.set(ox, sillH / 2, 0);
        const headM = new THREE.Mesh(headGeo, mats.wallBody);
        headM.position.set(ox, lh - headH / 2, 0);
        const winM = new THREE.Mesh(winGeo, mats.facadeGlass);
        winM.position.set(ox, sillH + winH / 2, 0);
        const mulM = new THREE.Mesh(mulGeo, mats.doorFrame);
        mulM.position.set(ox, sillH + winH / 2, 0);

        registerRaycast(
          sillM,
          { kind: 'loft', loftId: loft.id, floorId: loft.floorId, label: `${loft.id} · Loft Room (Cap 12)` },
          raycastTargets,
        );
        lg.add(sillM, headM, winM, mulM);

        const partGeo = new THREE.BoxGeometry(loft.depth, lh, 0.25);
        geometries.push(partGeo);
        const nPart = new THREE.Mesh(partGeo, mats.wallBody);
        nPart.position.set(0, lh / 2, -loft.width / 2);
        lg.add(nPart);

        if (loft.roomNumber === 10 || loft.roomNumber === 20) {
          const sPart = new THREE.Mesh(partGeo, mats.wallBody);
          sPart.position.set(0, lh / 2, loft.width / 2);
          lg.add(sPart);
        }

        fg.add(lg);
      }
    } else if (floor.id === 'R') {
      // Roof (92 x 80): low architectural parapet + E1-E4 & E5-E8 penthouse portals
      const parapetH = 2.0;
      const buildParapet = (w: number, d: number, x: number, z: number) => {
        const g = new THREE.BoxGeometry(w, parapetH, d);
        geometries.push(g);
        const m = new THREE.Mesh(g, mats.wallBody);
        m.position.set(x, parapetH / 2, z);
        m.castShadow = true;
        fg.add(m);

        const cg = new THREE.BoxGeometry(w + 0.1, 0.25, d + 0.1);
        geometries.push(cg);
        const c = new THREE.Mesh(cg, mats.wallCap);
        c.position.set(x, parapetH + 0.125, z);
        fg.add(c);
      };

      buildParapet(0.45, 80, -46, 0);
      buildParapet(0.45, 80, 46, 0);
      // South & North walls with E1-E4 and E5-E8 lift openings
      const roofSouth = buildWallWithOpenings(
        92,
        coreElevXs.map((x) => ({
          center: x,
          width: DOUBLE_DOOR_WIDTH,
          height: SINGLE_DOOR_HEIGHT,
          swing: 'sliding',
        })),
        mats,
        geometries,
      );
      roofSouth.position.set(0, 0, 40);
      fg.add(roofSouth);

      const roofNorth = buildWallWithOpenings(
        92,
        coreElevXs.map((x) => ({
          center: x,
          width: DOUBLE_DOOR_WIDTH,
          height: SINGLE_DOOR_HEIGHT,
          swing: 'sliding',
        })),
        mats,
        geometries,
      );
      roofNorth.position.set(0, 0, -40);
      fg.add(roofNorth);
    }
  }

  // Build Vertical Glazed Elevator Shafts (3 banks) & 10 Animated Composite Elevator Cars
  const shaftGroups: BuiltPromenade['shaftGroups'] = [];
  const elevatorCars: Record<string, ElevatorCarRig> = {};

  for (const spec of ELEVATORS) {
    const minIdx = spec.stops[0] === 'LL' ? 0 : spec.stops[0] === 'L1' ? 1 : 3;
    const maxIdx = spec.stops[spec.stops.length - 1] === 'R' ? 10 : 2;
    const spanFloors = maxIdx - minIdx;
    const shaftH = spanFloors * FLOOR_HEIGHT + 7.5;
    const baseY = minIdx * FLOOR_HEIGHT;

    const sg = new THREE.Group();
    sg.position.set(spec.carCenterX, baseY, spec.carCenterZ);

    const isSide = spec.wall === 'west' || spec.wall === 'east';
    const sw = isSide ? spec.carDepth + 0.8 : spec.carWidth + 0.6;
    const sd = isSide ? spec.carWidth + 0.6 : spec.carDepth + 0.8;

    const shaftGeo = new THREE.BoxGeometry(sw, shaftH, sd);
    geometries.push(shaftGeo);
    const shaftMesh = new THREE.Mesh(shaftGeo, mats.shaftGlass);
    shaftMesh.position.y = shaftH / 2 - 0.5;
    shaftMesh.renderOrder = 2;
    registerRaycast(
      shaftMesh,
      { kind: 'elevator', elevatorId: spec.id, label: `Lift ${spec.id} (${spec.bank})` },
      raycastTargets,
    );
    sg.add(shaftMesh);

    // Corner mullions for crisp architectural silhouette
    const mulGeo = new THREE.BoxGeometry(0.28, shaftH, 0.28);
    geometries.push(mulGeo);
    const corners = [
      [-sw / 2, -sd / 2],
      [sw / 2, -sd / 2],
      [-sw / 2, sd / 2],
      [sw / 2, sd / 2],
    ];
    for (const [cx, cz] of corners) {
      const m = new THREE.Mesh(mulGeo, mats.brushedMetal);
      m.position.set(cx, shaftH / 2 - 0.5, cz);
      sg.add(m);
    }

    root.add(sg);
    shaftGroups.push({
      bank: spec.bank,
      minFloorIdx: minIdx,
      maxFloorIdx: maxIdx,
      group: sg,
      baseHeight: shaftH,
      baseY,
    });

    // Build animated composite car
    const carRig = buildElevatorCarRig(spec, mats, geometries);
    registerRaycast(
      carRig.group,
      { kind: 'elevator', elevatorId: spec.id, label: `Lift ${spec.id} (11 x 6 · Cap 10)` },
      raycastTargets,
    );
    root.add(carRig.group);
    elevatorCars[spec.id] = carRig;
  }

  let currentGap = 0;

  const updateExplodedView = (gapPerFloor: number) => {
    currentGap = gapPerFloor;
    for (const floor of FLOORS) {
      floorGroups[floor.id].position.y = floor.index * (FLOOR_HEIGHT + gapPerFloor);
    }
    for (const sg of shaftGroups) {
      const baseFloorY = sg.minFloorIdx * (FLOOR_HEIGHT + gapPerFloor);
      const span = sg.maxFloorIdx - sg.minFloorIdx;
      const targetH = span * (FLOOR_HEIGHT + gapPerFloor) + 7.5;
      sg.group.position.y = baseFloorY;
      sg.group.scale.y = targetH / sg.baseHeight;
    }
  };

  const updateLoftVisuals = (claimedLofts: Set<string>, selectedLoftId: string | null) => {
    for (const [id, mesh] of Object.entries(loftFloorMeshes)) {
      if (id === selectedLoftId) {
        mesh.material = mats.loftHighlight;
      } else if (claimedLofts.has(id)) {
        mesh.material = mats.loftClaimed;
      } else {
        mesh.material = mats.loftVacant;
      }
    }
  };

  const updateFloorVisibility = (activeFloor: FloorId | null, cutawayAbove: boolean) => {
    if (!activeFloor || !cutawayAbove) {
      for (const f of FLOORS) {
        floorGroups[f.id].visible = true;
      }
      return;
    }
    const maxVisibleIdx = FLOORS.find((f) => f.id === activeFloor)?.index ?? 10;
    for (const f of FLOORS) {
      floorGroups[f.id].visible = f.index <= maxVisibleIdx;
    }
  };

  void currentGap;

  return {
    root,
    floorGroups,
    shaftGroups,
    elevatorCars,
    loftFloorMeshes,
    shopFloorMeshes,
    raycastTargets,
    updateExplodedView,
    updateLoftVisuals,
    updateFloorVisibility,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      plazaMat.dispose();
    },
  };
}
