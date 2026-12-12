import {
  DOUBLE_DOOR_WIDTH,
  ELEVATORS,
  FLOOR_BY_ID,
  FloorId,
  LOFT_ROOMS,
  MAIN_DOOR_WIDTH,
  SHOPS,
  SINGLE_DOOR_WIDTH,
  WINGS,
  WING_DOOR_WIDTH,
} from './promenadeSpec';
import { BuildingWallSegment, PlayerBuildingRecord } from './friendrTypes';

export type RoomShellKind =
  | 'concourse'
  | 'wing'
  | 'back-hall'
  | 'shop'
  | 'loft'
  | 'elevator'
  | 'roof'
  | 'player-building';

export interface RoomPortal {
  id: string;
  label: string;
  sublabel: string;
  targetRoomId: string;
  wall: 'north' | 'south' | 'west' | 'east';
  x: number; // local room X (-width/2 .. +width/2)
  z: number; // local room Z (-depth/2 .. +depth/2)
  width: number;
  isDouble: boolean;
  isElevator?: boolean;
  isDepartureGateway?: boolean;
  elevatorId?: string;
  spawnX: number; // spawn X inside targetRoomId
  spawnZ: number; // spawn Z inside targetRoomId
}

export interface RoomShellSpec {
  id: string;
  title: string;
  subtitle: string;
  kind: RoomShellKind;
  floorId: FloorId;
  width: number;
  depth: number;
  capacity: number;
  costG?: number;
  hasEntranceMat?: boolean;
  hasFountain?: boolean;
  isBigShop?: boolean;
  elevatorId?: string;
  buildingId?: string;
  spaceId?: string;
  customFloorColor?: string;
  customWallColor?: string;
  customLightingMood?: 'daylight' | 'warm' | 'evening' | 'club';
  customWalls?: BuildingWallSegment[];
  portals: RoomPortal[];
}

export function getRoomShell(
  roomId: string,
  elevatorFloorMap: Record<string, FloorId>,
  playerBuildings?: Record<string, PlayerBuildingRecord>,
): RoomShellSpec {
  // 0. Player-Owned Building Spaces (roomId = space.id, e.g. "BLDG-xxx-MAIN" or "BLDG-xxx-SP-2")
  if (roomId.startsWith('BLDG-') && playerBuildings) {
    for (const bldg of Object.values(playerBuildings)) {
      const space = bldg.spaces.find((s) => s.id === roomId);
      if (space) {
        const portals: RoomPortal[] = space.doors.map((d) => ({
          id: d.id,
          label: d.label,
          sublabel: d.sublabel,
          targetRoomId: d.targetRoomId,
          wall: d.wall,
          x: d.wall === 'west' ? -space.width / 2 : d.wall === 'east' ? space.width / 2 : d.offset,
          z: d.wall === 'north' ? -space.depth / 2 : d.wall === 'south' ? space.depth / 2 : d.offset,
          width: d.isDouble ? DOUBLE_DOOR_WIDTH : SINGLE_DOOR_WIDTH,
          isDouble: d.isDouble,
          spawnX: d.spawnX,
          spawnZ: d.spawnZ,
        }));

        return {
          id: space.id,
          title: space.isMainSpace ? bldg.name : `${bldg.name} · ${space.name}`,
          subtitle: `${bldg.category} · ${bldg.ownerName} · ${space.width}m × ${space.depth}m`,
          kind: 'player-building',
          floorId: 'L1',
          width: space.width,
          depth: space.depth,
          capacity: space.capacity,
          buildingId: bldg.id,
          spaceId: space.id,
          customFloorColor: space.floorColor,
          customWallColor: space.wallColor,
          customLightingMood: space.lightingMood,
          customWalls: space.walls,
          portals,
        };
      }
    }
  }
  // 1. Elevator Car Rooms (E1..E10: 11 x 6, Cap 10)
  if (roomId.startsWith('ELEV-')) {
    const elevId = roomId.replace('ELEV-', '');
    const el = ELEVATORS.find((e) => e.id === elevId) || ELEVATORS[0];
    const currentFloor = elevatorFloorMap[el.id] || el.stops[0];

    // Determine exit portal target room & spawn coordinates on currentFloor
    let targetRoomId: string = currentFloor;
    let spawnX = el.doorX;
    let spawnZ = el.wall === 'south' ? 35 : -35;

    if (el.id === 'E9') {
      targetRoomId = currentFloor === 'L1' ? 'L1-WEST-HALL' : 'L2-WEST-HALL';
      spawnX = -6;
      spawnZ = 0;
    } else if (el.id === 'E10') {
      targetRoomId = currentFloor === 'L1' ? 'L1-EAST-HALL' : 'L2-EAST-HALL';
      spawnX = 6;
      spawnZ = 0;
    }

    return {
      id: roomId,
      title: `Lift Car ${el.id}`,
      subtitle: `Floor ${currentFloor} · Cap ${el.capacity}`,
      kind: 'elevator',
      floorId: currentFloor,
      width: el.carWidth, // 11
      depth: el.carDepth, // 6
      capacity: el.capacity, // 10
      elevatorId: el.id,
      portals: [
        {
          id: `EXIT-${el.id}`,
          label: `Exit to ${currentFloor}`,
          sublabel:
            el.id === 'E9'
              ? `West Back Hall (${currentFloor})`
              : el.id === 'E10'
                ? `East Back Hall (${currentFloor})`
                : FLOOR_BY_ID[currentFloor].name,
          targetRoomId,
          wall: 'south',
          x: 0,
          z: el.carDepth / 2,
          width: DOUBLE_DOOR_WIDTH,
          isDouble: true,
          isElevator: true,
          elevatorId: el.id,
          spawnX,
          spawnZ,
        },
      ],
    };
  }

  // 2. Shop Rooms (SHOP-1..SHOP-17: 12 x 10 cap 18, or 16 x 10 cap 24)
  if (roomId.startsWith('SHOP-')) {
    const shopNum = Number(roomId.replace('SHOP-', ''));
    const shop = SHOPS.find((s) => s.id === shopNum) || SHOPS[0];
    const spawnOffset = 4.2;
    const spawnX =
      shop.wall === 'west'
        ? -40 + spawnOffset
        : shop.wall === 'east'
          ? 40 - spawnOffset
          : shop.doorX;
    const spawnZ =
      shop.wall === 'north'
        ? -40 + spawnOffset
        : shop.wall === 'south'
          ? 40 - spawnOffset
          : shop.doorZ;

    return {
      id: roomId,
      title: `${shop.name} — ${shop.category}`,
      subtitle: shop.isBig ? 'Lower Level · Flagship Store' : 'Lower Level · Boutique',
      kind: 'shop',
      floorId: 'LL',
      width: shop.width,
      depth: shop.depth,
      capacity: shop.capacity,
      isBigShop: shop.isBig,
      portals: [
        {
          id: `SHOP-EXIT-${shop.id}`,
          label: 'Return to Lower Level (LL)',
          sublabel: 'Mall Door · One way in & out',
          targetRoomId: 'LL',
          wall: 'south',
          x: 0,
          z: shop.depth / 2,
          width: shop.doorWidth,
          isDouble: shop.isBig,
          spawnX,
          spawnZ,
        },
      ],
    };
  }

  // 3. Loft Rooms (L3-R1..L9-R20: 8 x 10, Cap 12)
  const loft = LOFT_ROOMS.find((r) => r.id === roomId);
  if (loft) {
    const spawnX = loft.wall === 'west' ? -35.5 : 35.5;
    return {
      id: loft.id,
      title: `Loft ${loft.id}`,
      subtitle: `${loft.floorId} · Private Loft #${loft.roomNumber}`,
      kind: 'loft',
      floorId: loft.floorId,
      width: loft.width, // 8
      depth: loft.depth, // 10
      capacity: loft.capacity, // 12
      portals: [
        {
          id: `LOFT-EXIT-${loft.id}`,
          label: `Exit to ${loft.floorId} Lounge`,
          sublabel: `To ${loft.floorId} Lounge`,
          targetRoomId: loft.floorId,
          wall: 'south',
          x: 0,
          z: loft.depth / 2,
          width: SINGLE_DOOR_WIDTH,
          isDouble: false,
          spawnX,
          spawnZ: loft.doorZ,
        },
      ],
    };
  }

  // 4. Wings & Back Halls (L1/L2)
  const wing = WINGS.find((w) => w.id === roomId);
  if (wing) {
    const portals: RoomPortal[] = [];

    if (wing.kind === 'wing' && (wing.side === 'west' || wing.side === 'east')) {
      const lobbyWall = wing.side === 'west' ? 'east' : 'west';
      const lobbyWallX = wing.side === 'west' ? wing.width / 2 : -wing.width / 2;
      const lobbySpawnX = wing.side === 'west' ? -54 : 54;

      for (const z of [-20, 0, 20]) {
        portals.push({
          id: `${wing.id}-TO-LOBBY-${z}`,
          label: `To ${wing.floorId} Lobby`,
          sublabel: '8-wide Double Door',
          targetRoomId: wing.floorId,
          wall: lobbyWall,
          x: lobbyWallX,
          z,
          width: WING_DOOR_WIDTH,
          isDouble: true,
          spawnX: lobbySpawnX,
          spawnZ: z,
        });
      }

      const hallId =
        wing.floorId === 'L1'
          ? wing.side === 'west'
            ? 'L1-WEST-HALL'
            : 'L1-EAST-HALL'
          : wing.side === 'west'
            ? 'L2-WEST-HALL'
            : 'L2-EAST-HALL';
      const hallWall = wing.side === 'west' ? 'west' : 'east';
      const hallWallX = wing.side === 'west' ? -wing.width / 2 : wing.width / 2;
      const hallSpawnX = wing.side === 'west' ? 6 : -6;

      portals.push(
        {
          id: `${wing.id}-TO-HALL-N`,
          label: `To ${wing.side === 'west' ? 'West' : 'East'} Back Hall`,
          sublabel: 'Single Door (20)',
          targetRoomId: hallId,
          wall: hallWall,
          x: hallWallX,
          z: -20,
          width: SINGLE_DOOR_WIDTH,
          isDouble: false,
          spawnX: hallSpawnX,
          spawnZ: -20,
        },
        {
          id: `${wing.id}-TO-HALL-C`,
          label: `To ${wing.side === 'west' ? 'West' : 'East'} Back Hall`,
          sublabel: 'Double Door (40)',
          targetRoomId: hallId,
          wall: hallWall,
          x: hallWallX,
          z: 0,
          width: DOUBLE_DOOR_WIDTH,
          isDouble: true,
          spawnX: hallSpawnX,
          spawnZ: 0,
        },
        {
          id: `${wing.id}-TO-HALL-S`,
          label: `To ${wing.side === 'west' ? 'West' : 'East'} Back Hall`,
          sublabel: 'Single Door (60)',
          targetRoomId: hallId,
          wall: hallWall,
          x: hallWallX,
          z: 20,
          width: SINGLE_DOOR_WIDTH,
          isDouble: false,
          spawnX: hallSpawnX,
          spawnZ: 20,
        },
      );
    } else if (wing.kind === 'wing' && wing.side === 'north') {
      for (const x of [-40, 0, 40]) {
        portals.push({
          id: `${wing.id}-TO-L2-${x}`,
          label: 'To L2 Central Hub',
          sublabel: '8-wide Double Door',
          targetRoomId: 'L2',
          wall: 'south',
          x,
          z: wing.depth / 2,
          width: WING_DOOR_WIDTH,
          isDouble: true,
          spawnX: x,
          spawnZ: -34,
        });
      }
    } else if (wing.kind === 'back-hall') {
      const wingId = wing.id.replace('-HALL', '-WING');
      const wingWall = wing.side === 'west' ? 'east' : 'west';
      const wingWallX = wing.side === 'west' ? wing.width / 2 : -wing.width / 2;
      const wingSpawnX = wing.side === 'west' ? -64 : 64;

      portals.push(
        {
          id: `${wing.id}-TO-WING-N`,
          label: `To ${wing.side === 'west' ? 'West' : 'East'} Wing`,
          sublabel: 'Single Door (20)',
          targetRoomId: wingId,
          wall: wingWall,
          x: wingWallX,
          z: -20,
          width: SINGLE_DOOR_WIDTH,
          isDouble: false,
          spawnX: wingSpawnX,
          spawnZ: -20,
        },
        {
          id: `${wing.id}-TO-WING-C`,
          label: `To ${wing.side === 'west' ? 'West' : 'East'} Wing`,
          sublabel: 'Double Door (40)',
          targetRoomId: wingId,
          wall: wingWall,
          x: wingWallX,
          z: 0,
          width: DOUBLE_DOOR_WIDTH,
          isDouble: true,
          spawnX: wingSpawnX,
          spawnZ: 0,
        },
        {
          id: `${wing.id}-TO-WING-S`,
          label: `To ${wing.side === 'west' ? 'West' : 'East'} Wing`,
          sublabel: 'Single Door (60)',
          targetRoomId: wingId,
          wall: wingWall,
          x: wingWallX,
          z: 20,
          width: SINGLE_DOOR_WIDTH,
          isDouble: false,
          spawnX: wingSpawnX,
          spawnZ: 20,
        },
      );

      if (wing.elevatorId) {
        const liftWall = wing.side === 'west' ? 'west' : 'east';
        portals.push({
          id: `${wing.id}-LIFT-${wing.elevatorId}`,
          label: `Enter Lift ${wing.elevatorId}`,
          sublabel: 'L1 ↔ L2 Express · Cap 10',
          targetRoomId: `ELEV-${wing.elevatorId}`,
          wall: liftWall,
          x: wing.side === 'west' ? -wing.width / 2 : wing.width / 2,
          z: 0,
          width: DOUBLE_DOOR_WIDTH,
          isDouble: true,
          isElevator: true,
          elevatorId: wing.elevatorId,
          spawnX: 0,
          spawnZ: 0,
        });
      }
    }

    return {
      id: wing.id,
      title: wing.name,
      subtitle: `${wing.floorId} · ${wing.kind === 'back-hall' ? 'Back Hall' : 'Wing'}`,
      kind: wing.kind === 'back-hall' ? 'back-hall' : 'wing',
      floorId: wing.floorId,
      width: wing.width,
      depth: wing.depth,
      capacity: wing.capacity,
      costG: wing.costG,
      portals,
    };
  }

  // 5. Core Floors (LL, L1, L2, L3..L9, Roof)
  const floor = FLOOR_BY_ID[roomId as FloorId] || FLOOR_BY_ID.L1;
  const portals: RoomPortal[] = [];

  // South bank E1-E4 (all floors)
  const coreElevXs = [-17.5, -5.833, 5.833, 17.5];
  coreElevXs.forEach((x, idx) => {
    const elevId = `E${idx + 1}`;
    portals.push({
      id: `${floor.id}-LIFT-${elevId}`,
      label: `Enter Lift ${elevId}`,
      sublabel: 'LL to Roof · Cap 10',
      targetRoomId: `ELEV-${elevId}`,
      wall: 'south',
      x,
      z: floor.depth / 2,
      width: DOUBLE_DOOR_WIDTH,
      isDouble: true,
      isElevator: true,
      elevatorId: elevId,
      spawnX: 0,
      spawnZ: 0,
    });
  });

  // North bank E5-E8 (L3..L9 & Roof)
  if (floor.index >= 3) {
    coreElevXs.forEach((x, idx) => {
      const elevId = `E${idx + 5}`;
      portals.push({
        id: `${floor.id}-LIFT-${elevId}`,
        label: `Enter Lift ${elevId}`,
        sublabel: 'L3 to Roof · Cap 10',
        targetRoomId: `ELEV-${elevId}`,
        wall: 'north',
        x,
        z: -floor.depth / 2,
        width: DOUBLE_DOOR_WIDTH,
        isDouble: true,
        isElevator: true,
        elevatorId: elevId,
        spawnX: 0,
        spawnZ: 0,
      });
    });
  }

  if (floor.id === 'LL') {
    for (const s of SHOPS) {
      portals.push({
        id: `LL-TO-SHOP-${s.id}`,
        label: `${s.name} · ${s.category}`,
        sublabel: `${s.width} x ${s.depth} · Cap ${s.capacity}`,
        targetRoomId: `SHOP-${s.id}`,
        wall: s.wall,
        x: s.doorX,
        z: s.doorZ,
        width: s.doorWidth,
        isDouble: s.isBig,
        spawnX: 0,
        spawnZ: s.depth / 2 - 2.2,
      });
    }
  }

  if (floor.id === 'L1' || floor.id === 'L2') {
    for (const z of [-20, 0, 20]) {
      portals.push({
        id: `${floor.id}-TO-WEST-${z}`,
        label: `West Wing (${floor.id})`,
        sublabel: '140 x 80 · Cap 1,690',
        targetRoomId: `${floor.id}-WEST-WING`,
        wall: 'west',
        x: -floor.width / 2,
        z,
        width: WING_DOOR_WIDTH,
        isDouble: true,
        spawnX: 64,
        spawnZ: z,
      });
      portals.push({
        id: `${floor.id}-TO-EAST-${z}`,
        label: `East Wing (${floor.id})`,
        sublabel: '140 x 80 · Cap 1,690',
        targetRoomId: `${floor.id}-EAST-WING`,
        wall: 'east',
        x: floor.width / 2,
        z,
        width: WING_DOOR_WIDTH,
        isDouble: true,
        spawnX: -64,
        spawnZ: z,
      });
    }
    if (floor.id === 'L1') {
      portals.push({
        id: 'L1-MAIN-FRONT-DOORS',
        label: 'Main Front Doors',
        sublabel: 'Departure · Public, Private & My Locations',
        targetRoomId: 'DEPARTURE-MENU',
        wall: 'north',
        x: 0,
        z: -floor.depth / 2,
        width: MAIN_DOOR_WIDTH,
        isDouble: true,
        isDepartureGateway: true,
        spawnX: 0,
        spawnZ: -32,
      });
    }
    if (floor.id === 'L2') {
      for (const x of [-40, 0, 40]) {
        portals.push({
          id: `L2-TO-NORTH-${x}`,
          label: 'North Wing (L2)',
          sublabel: '120 x 80 · Cap 1,450',
          targetRoomId: 'L2-NORTH-WING',
          wall: 'north',
          x,
          z: -floor.depth / 2,
          width: WING_DOOR_WIDTH,
          isDouble: true,
          spawnX: x,
          spawnZ: 34,
        });
      }
    }
  }

  if (floor.hasLofts) {
    for (const r of LOFT_ROOMS) {
      if (r.floorId !== floor.id) continue;
      portals.push({
        id: `TO-${r.id}`,
        label: `Loft ${r.id}`,
        sublabel: '8 x 10 · Cap 12',
        targetRoomId: r.id,
        wall: r.wall,
        x: r.doorX,
        z: r.doorZ,
        width: SINGLE_DOOR_WIDTH,
        isDouble: false,
        spawnX: 0,
        spawnZ: r.depth / 2 - 2.2,
      });
    }
  }

  return {
    id: floor.id,
    title: floor.name,
    subtitle:
      floor.id === 'R'
        ? 'Open Rooftop Terrace'
        : floor.hasLofts
          ? 'Residential Lounge · 20 Lofts'
          : 'Main Concourse',
    kind: floor.id === 'R' ? 'roof' : 'concourse',
    floorId: floor.id,
    width: floor.width,
    depth: floor.depth,
    capacity: floor.loungeCap,
    costG: floor.costG,
    hasEntranceMat: floor.id === 'L1',
    hasFountain: floor.id === 'LL',
    portals,
  };
}

export const ALL_CORE_ROOM_IDS: string[] = [
  'LL',
  'L1',
  'L1-WEST-WING',
  'L1-WEST-HALL',
  'L1-EAST-WING',
  'L1-EAST-HALL',
  'L2',
  'L2-WEST-WING',
  'L2-WEST-HALL',
  'L2-EAST-WING',
  'L2-EAST-HALL',
  'L2-NORTH-WING',
  'L3',
  'L4',
  'L5',
  'L6',
  'L7',
  'L8',
  'L9',
  'R',
];
