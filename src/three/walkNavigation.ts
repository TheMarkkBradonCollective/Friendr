import {
  ELEVATORS,
  FLOOR_BY_ID,
  FloorId,
  LOFT_ROOMS,
  SHOPS,
  WINGS,
} from '../data/promenadeSpec';

export interface WalkBoundsBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface NearbyTrigger {
  kind: 'elevator' | 'shop' | 'loft';
  id: string;
  label: string;
  sublabel: string;
  x: number;
  z: number;
  shopId?: number;
  loftId?: string;
  elevatorId?: string;
}

const MARGIN = 1.15;

export function getWalkableRectsForFloor(floorId: FloorId): WalkBoundsBox[] {
  const floor = FLOOR_BY_ID[floorId];
  const hw = floor.width / 2 - MARGIN;
  const hd = floor.depth / 2 - MARGIN;
  const rects: WalkBoundsBox[] = [{ minX: -hw, maxX: hw, minZ: -hd, maxZ: hd }];

  if (floorId === 'L1') {
    // Allow stepping slightly outside North Main Front Doors onto plaza threshold
    rects.push({ minX: -5.2, maxX: 5.2, minZ: -48, maxZ: -38 });
  }

  if (floorId === 'L1' || floorId === 'L2') {
    // West Wing [-200, -60] x [-40, 40] + 3 doorways at x=-60 (z=-20, 0, +20)
    rects.push({ minX: -200 + MARGIN, maxX: -60 - MARGIN, minZ: -40 + MARGIN, maxZ: 40 - MARGIN });
    for (const dz of [-20, 0, 20]) {
      rects.push({ minX: -62, maxX: -58, minZ: dz - 3.2, maxZ: dz + 3.2 });
    }
    // East Wing [60, 200] x [-40, 40] + 3 doorways at x=+60
    rects.push({ minX: 60 + MARGIN, maxX: 200 - MARGIN, minZ: -40 + MARGIN, maxZ: 40 - MARGIN });
    for (const dz of [-20, 0, 20]) {
      rects.push({ minX: 58, maxX: 62, minZ: dz - 3.2, maxZ: dz + 3.2 });
    }
    // West Back Hall [-220, -200] + doorways at x=-200
    rects.push({ minX: -220 + MARGIN, maxX: -200 - MARGIN, minZ: -40 + MARGIN, maxZ: 40 - MARGIN });
    rects.push({ minX: -202, maxX: -198, minZ: -1.4, maxZ: 1.4 });
    rects.push({ minX: -202, maxX: -198, minZ: -20.6, maxZ: -19.4 });
    rects.push({ minX: -202, maxX: -198, minZ: 19.4, maxZ: 20.6 });

    // East Back Hall [200, 220] + doorways at x=+200
    rects.push({ minX: 200 + MARGIN, maxX: 220 - MARGIN, minZ: -40 + MARGIN, maxZ: 40 - MARGIN });
    rects.push({ minX: 198, maxX: 202, minZ: -1.4, maxZ: 1.4 });
    rects.push({ minX: 198, maxX: 202, minZ: -20.6, maxZ: -19.4 });
    rects.push({ minX: 198, maxX: 202, minZ: 19.4, maxZ: 20.6 });
  }

  if (floorId === 'L2') {
    // North Wing [-60, 60] x [-120, -40] + 3 doorways at z=-40 (x=-40, 0, +40)
    rects.push({ minX: -60 + MARGIN, maxX: 60 - MARGIN, minZ: -120 + MARGIN, maxZ: -40 - MARGIN });
    for (const dx of [-40, 0, 40]) {
      rects.push({ minX: dx - 3.2, maxX: dx + 3.2, minZ: -42, maxZ: -38 });
    }
  }

  return rects;
}

export function isInsideAnyRect(x: number, z: number, rects: WalkBoundsBox[]): boolean {
  for (const r of rects) {
    if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
      return true;
    }
  }
  return false;
}

export function moveWithCollision(
  floorId: FloorId,
  curX: number,
  curZ: number,
  nextX: number,
  nextZ: number,
): { x: number; z: number } {
  const rects = getWalkableRectsForFloor(floorId);
  if (isInsideAnyRect(nextX, nextZ, rects)) {
    return { x: nextX, z: nextZ };
  }
  // Slide along X or Z axis independently
  if (isInsideAnyRect(nextX, curZ, rects)) {
    return { x: nextX, z: curZ };
  }
  if (isInsideAnyRect(curX, nextZ, rects)) {
    return { x: curX, z: nextZ };
  }
  return { x: curX, z: curZ };
}

export function getWalkZoneLabel(floorId: FloorId, x: number, z: number): string {
  const floor = FLOOR_BY_ID[floorId];
  if (floorId === 'L1' || floorId === 'L2') {
    if (z < -40 && floorId === 'L2') return 'North Wing — L2';
    if (x < -200) return `West Back Hall — ${floorId}`;
    if (x < -60) return `West Wing — ${floorId}`;
    if (x > 200) return `East Back Hall — ${floorId}`;
    if (x > 60) return `East Wing — ${floorId}`;
  }
  const wing = WINGS.find(
    (w) =>
      w.floorId === floorId &&
      Math.abs(x - w.centerX) < w.width / 2 &&
      Math.abs(z - w.centerZ) < w.depth / 2,
  );
  if (wing) return wing.name;
  return floor.name;
}

export function findNearestTrigger(
  floorId: FloorId,
  x: number,
  z: number,
  claimedLofts: Set<string>,
): NearbyTrigger | null {
  let best: NearbyTrigger | null = null;
  let bestDistSq = 49; // 7-unit proximity radius (~3.3 m)

  // Check elevators stopping on this floor
  for (const el of ELEVATORS) {
    if (!el.stops.includes(floorId)) continue;
    const dx = x - el.doorX;
    const dz = z - el.doorZ;
    const d2 = dx * dx + dz * dz;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      best = {
        kind: 'elevator',
        id: el.id,
        elevatorId: el.id,
        label: `Lift ${el.id}`,
        sublabel: `${el.stops[0]}–${el.stops[el.stops.length - 1]} · Cap 10`,
        x: el.doorX,
        z: el.doorZ,
      };
    }
  }

  // Check LL Shops
  if (floorId === 'LL') {
    for (const s of SHOPS) {
      const dx = x - s.doorX;
      const dz = z - s.doorZ;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        best = {
          kind: 'shop',
          id: s.code,
          shopId: s.id,
          label: `${s.name} · ${s.category}`,
          sublabel: `${s.width} x ${s.depth} · Cap ${s.capacity}`,
          x: s.doorX,
          z: s.doorZ,
        };
      }
    }
  }

  // Check L3–L9 Loft Rooms
  if (FLOOR_BY_ID[floorId].hasLofts) {
    for (const r of LOFT_ROOMS) {
      if (r.floorId !== floorId) continue;
      const dx = x - r.doorX;
      const dz = z - r.doorZ;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        const isClaimed = claimedLofts.has(r.id);
        best = {
          kind: 'loft',
          id: r.id,
          loftId: r.id,
          label: `Loft ${r.id}`,
          sublabel: isClaimed ? 'Occupied · Cap 12' : 'Vacant · Claim & Enter',
          x: r.doorX,
          z: r.doorZ,
        };
      }
    }
  }

  return best;
}
