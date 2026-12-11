export const UNIT_TO_METERS = 0.475;
export const FLOOR_HEIGHT = 10; // 10 units = 4.75 m floor-to-floor
export const WALL_THICKNESS = 0.5; // ~0.24 m
export const SINGLE_DOOR_WIDTH = 1.9; // 0.90 m
export const SINGLE_DOOR_HEIGHT = 4.4; // 2.10 m
export const DOUBLE_DOOR_WIDTH = 4.0;
export const WING_DOOR_WIDTH = 8.0;
export const MAIN_DOOR_WIDTH = 12.0;

export type FloorId =
  | 'LL'
  | 'L1'
  | 'L2'
  | 'L3'
  | 'L4'
  | 'L5'
  | 'L6'
  | 'L7'
  | 'L8'
  | 'L9'
  | 'R';

export type SpaceKind = 'core' | 'wing' | 'back-hall' | 'shop' | 'loft' | 'elevator';

export interface SpaceFacts {
  label: string;
  value: string;
}

export interface FloorSpec {
  id: FloorId;
  index: number; // 0 (LL) .. 10 (Roof)
  name: string;
  shortName: string;
  width: number;
  depth: number;
  loungeCap: number;
  roomCap: number;
  totalCap: number;
  costG: number;
  summary: string;
  hasWings: boolean;
  hasNorthWing: boolean;
  hasMainDoors: boolean;
  hasShops: boolean;
  hasLofts: boolean;
  elevators: string[]; // Elevator IDs stopping here
  facts: SpaceFacts[];
}

export interface WingSpec {
  id: string;
  floorId: 'L1' | 'L2';
  side: 'west' | 'east' | 'north';
  kind: 'wing' | 'back-hall';
  name: string;
  width: number;
  depth: number;
  centerX: number;
  centerZ: number;
  capacity: number;
  costG: number;
  elevatorId?: 'E9' | 'E10';
  summary: string;
  facts: SpaceFacts[];
}

export interface ShopSpec {
  id: number;
  code: string;
  name: string;
  category: string;
  wall: 'west' | 'north' | 'east' | 'south';
  doorX: number; // In LL core coords (-40..40)
  doorZ: number; // In LL core coords (-40..40)
  roomCenterX: number;
  roomCenterZ: number;
  width: number;
  depth: number;
  isBig: boolean;
  capacity: number;
  doorWidth: number;
}

export interface LoftRoomSpec {
  id: string; // e.g. L3-R1
  floorId: FloorId;
  roomNumber: number; // 1..20
  wall: 'west' | 'east';
  doorX: number;
  doorZ: number;
  roomCenterX: number;
  roomCenterZ: number;
  width: number; // 8 along wall
  depth: number; // 10 behind wall
  capacity: number; // 12
}

export interface ElevatorSpec {
  id: string; // E1..E10
  bank: 'E1-E4' | 'E5-E8' | 'E9' | 'E10';
  wall: 'south' | 'north' | 'west' | 'east';
  doorX: number; // World X of door plane
  doorZ: number; // World Z of door plane
  carCenterX: number;
  carCenterZ: number;
  carWidth: number; // 11
  carDepth: number; // 6
  capacity: number; // 10
  stops: FloorId[];
}

export const FLOOR_ORDER: FloorId[] = [
  'LL',
  'L1',
  'L2',
  'L3',
  'L4',
  'L5',
  'L6',
  'L7',
  'L8',
  'L9',
  'R',
];

export const FLOORS: FloorSpec[] = [
  {
    id: 'LL',
    index: 0,
    name: 'Lower Level (LL)',
    shortName: 'LL',
    width: 80,
    depth: 80,
    loungeCap: 250,
    roomCap: 0,
    totalCap: 250,
    costG: 46300,
    summary:
      'One open concourse, 80 x 80 units. 17 shop trigger doors line the four walls with 4 south-wall lift doors (E1–E4).',
    hasWings: false,
    hasNorthWing: false,
    hasMainDoors: false,
    hasShops: true,
    hasLofts: false,
    elevators: ['E1', 'E2', 'E3', 'E4'],
    facts: [
      { label: 'Level', value: 'Lower Level (LL)' },
      { label: 'Size', value: '80 x 80 units (38.0 x 38.0 m)' },
      { label: 'Capacity', value: '250 players (~12 sq units each)' },
      { label: 'Shops', value: '17: 5 north, 5 west, 5 east, 2 south' },
      { label: 'Shop Doors', value: '0.90 x 2.10 m (1.80 m double on 4, 9, 14)' },
      { label: 'Lifts', value: 'E1 to E4 south wall, LL to roof (10/car)' },
      { label: 'Cost', value: '46,300 G' },
    ],
  },
  {
    id: 'L1',
    index: 1,
    name: 'Level 1 — Main Lobby (L1)',
    shortName: 'L1',
    width: 120,
    depth: 80,
    loungeCap: 1450,
    roomCap: 0,
    totalCap: 1450,
    costG: 55100,
    summary:
      'The 120 x 80 grand lobby featuring 12-wide four-leaf main front doors on the north wall and triple double doors into West & East Wings.',
    hasWings: true,
    hasNorthWing: false,
    hasMainDoors: true,
    hasShops: false,
    hasLofts: false,
    elevators: ['E1', 'E2', 'E3', 'E4', 'E9', 'E10'],
    facts: [
      { label: 'Level', value: 'Level 1 (L1)' },
      { label: 'Size', value: '120 x 80 units (440 x 80 w/ wings & halls)' },
      { label: 'Capacity', value: '1,450 lobby · 5,310 full floor w/ wings' },
      { label: 'Front Doors', value: '12 wide, dead centre on north wall (4 leaves)' },
      { label: 'Wing Doors', value: '3 double doors each side, 8 wide, at 20, 40, 60' },
      { label: 'Lifts', value: 'E1–E4 south wall · E9 & E10 in back halls' },
      { label: 'Cost', value: '55,100 G (Lobby)' },
    ],
  },
  {
    id: 'L2',
    index: 2,
    name: 'Level 2 — Upper Promenade (L2)',
    shortName: 'L2',
    width: 120,
    depth: 80,
    loungeCap: 1450,
    roomCap: 0,
    totalCap: 1450,
    costG: 55100,
    summary:
      '120 x 80 central hub accessed exclusively by lifts, opening onto West, East, and an exclusive 120 x 80 North Wing (440 x 160 footprint).',
    hasWings: true,
    hasNorthWing: true,
    hasMainDoors: false,
    hasShops: false,
    hasLofts: false,
    elevators: ['E1', 'E2', 'E3', 'E4', 'E9', 'E10'],
    facts: [
      { label: 'Level', value: 'Level 2 (L2)' },
      { label: 'Size', value: '120 x 80 units (440 x 160 w/ all 3 wings)' },
      { label: 'Capacity', value: '1,450 hub · 6,760 full floor w/ wings' },
      { label: 'Front Doors', value: 'None — accessed via lifts E1–E4, E9, E10' },
      { label: 'Wing Doors', value: '3 north at 20, 60, 100 · 3 each side at 20, 40, 60' },
      { label: 'Lifts', value: 'E1–E4 south wall · E9 & E10 in back halls' },
      { label: 'Cost', value: '55,100 G (Central Hub)' },
    ],
  },
  ...[3, 4, 5, 6, 7, 8, 9].map((lvl): FloorSpec => {
    const id = `L${lvl}` as FloorId;
    return {
      id,
      index: lvl,
      name: `Level ${lvl} — Loft Floor (${id})`,
      shortName: id,
      width: 80,
      depth: 80,
      loungeCap: 969,
      roomCap: 240,
      totalCap: 1209,
      costG: 46300,
      summary: `80 x 80 central lounge (cap 969) flanked by 20 private 8 x 10 loft rooms (${id}-R1 to ${id}-R20, cap 12 each). Served by all 8 tower lifts.`,
      hasWings: false,
      hasNorthWing: false,
      hasMainDoors: false,
      hasShops: false,
      hasLofts: true,
      elevators: ['E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7', 'E8'],
      facts: [
        { label: 'Level', value: `Level ${lvl} (${id})` },
        { label: 'Size', value: '80 x 80 units core (+ 8 x 10 loft wings)' },
        { label: 'Capacity', value: '1,209 players: 969 lounge, 240 in 20 rooms' },
        { label: 'Rooms', value: '20: R1–R10 west wall, R11–R20 east wall' },
        { label: 'Room IDs', value: `${id}-R1 to ${id}-R20 (8 x 10, cap 12 each)` },
        { label: 'Room Doors', value: '0.90 x 2.10 m at 4, 12, 20 ... 76' },
        { label: 'Lifts', value: 'E1–E4 south (LL–R) · E5–E8 north (L3–R)' },
        { label: 'Cost', value: '46,300 G' },
      ],
    };
  }),
  {
    id: 'R',
    index: 10,
    name: 'Roof Deck (R)',
    shortName: 'Roof',
    width: 92,
    depth: 80,
    loungeCap: 140,
    roomCap: 0,
    totalCap: 140,
    costG: 38000,
    summary:
      'Open-air 92 x 80 shared rooftop terrace (capacity 140) spanning over the loft tower. Reached by both tower lift banks E1–E4 and E5–E8.',
    hasWings: false,
    hasNorthWing: false,
    hasMainDoors: false,
    hasShops: false,
    hasLofts: false,
    elevators: ['E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7', 'E8'],
    facts: [
      { label: 'Level', value: 'Roof (R)' },
      { label: 'Size', value: '92 x 80 units (overhangs loft rooms below)' },
      { label: 'Capacity', value: '140 players (shared open roof)' },
      { label: 'Rooms', value: 'None — no shop or loft doors on roof' },
      { label: 'Lifts', value: 'E1–E4 south (LL–R) · E5–E8 north (L3–R)' },
      { label: 'Cost', value: '38,000 G' },
    ],
  },
];

export const WINGS: WingSpec[] = [
  // L1 Wings & Back Halls
  {
    id: 'L1-WEST-WING',
    floorId: 'L1',
    side: 'west',
    kind: 'wing',
    name: 'West Wing — L1',
    width: 140,
    depth: 80,
    centerX: -130, // [-200, -60]
    centerZ: 0,
    capacity: 1690,
    costG: 26200,
    summary: '140 x 80 open concourse connected to L1 Lobby by 3 double doors and West Back Hall by 1 double + 2 single doors.',
    facts: [
      { label: 'Level', value: 'L1' },
      { label: 'Size', value: '140 x 80 units' },
      { label: 'Capacity', value: '1,690 players' },
      { label: 'Lobby Doors', value: '3 double doors (8 wide) east wall at 20, 40, 60' },
      { label: 'Hall Doors', value: 'Double door at 40, single doors at 20 & 60 west' },
      { label: 'Cost', value: '26,200 G' },
    ],
  },
  {
    id: 'L1-EAST-WING',
    floorId: 'L1',
    side: 'east',
    kind: 'wing',
    name: 'East Wing — L1',
    width: 140,
    depth: 80,
    centerX: 130, // [60, 200]
    centerZ: 0,
    capacity: 1690,
    costG: 26200,
    summary: '140 x 80 open concourse connected to L1 Lobby by 3 double doors and East Back Hall by 1 double + 2 single doors.',
    facts: [
      { label: 'Level', value: 'L1' },
      { label: 'Size', value: '140 x 80 units' },
      { label: 'Capacity', value: '1,690 players' },
      { label: 'Lobby Doors', value: '3 double doors (8 wide) west wall at 20, 40, 60' },
      { label: 'Hall Doors', value: 'Double door at 40, single doors at 20 & 60 east' },
      { label: 'Cost', value: '26,200 G' },
    ],
  },
  {
    id: 'L1-WEST-HALL',
    floorId: 'L1',
    side: 'west',
    kind: 'back-hall',
    name: 'West Back Hall — L1',
    width: 20,
    depth: 80,
    centerX: -210, // [-220, -200]
    centerZ: 0,
    capacity: 240,
    costG: 11600,
    elevatorId: 'E9',
    summary: '20 x 80 service & express hall behind West Wing L1, housing Lift E9 directly across from the center double door.',
    facts: [
      { label: 'Level', value: 'L1' },
      { label: 'Size', value: '20 x 80 units' },
      { label: 'Capacity', value: '240 players' },
      { label: 'Lift', value: 'E9 west wall at 40 (L1 ↔ L2 only)' },
      { label: 'Cost', value: '11,600 G' },
    ],
  },
  {
    id: 'L1-EAST-HALL',
    floorId: 'L1',
    side: 'east',
    kind: 'back-hall',
    name: 'East Back Hall — L1',
    width: 20,
    depth: 80,
    centerX: 210, // [200, 220]
    centerZ: 0,
    capacity: 240,
    costG: 11600,
    elevatorId: 'E10',
    summary: '20 x 80 service & express hall behind East Wing L1, housing Lift E10 directly across from the center double door.',
    facts: [
      { label: 'Level', value: 'L1' },
      { label: 'Size', value: '20 x 80 units' },
      { label: 'Capacity', value: '240 players' },
      { label: 'Lift', value: 'E10 east wall at 40 (L1 ↔ L2 only)' },
      { label: 'Cost', value: '11,600 G' },
    ],
  },

  // L2 Wings & Back Halls
  {
    id: 'L2-WEST-WING',
    floorId: 'L2',
    side: 'west',
    kind: 'wing',
    name: 'West Wing — L2',
    width: 140,
    depth: 80,
    centerX: -130,
    centerZ: 0,
    capacity: 1690,
    costG: 26200,
    summary: '140 x 80 upper west wing opening from L2 hub and West Back Hall (Lift E9).',
    facts: [
      { label: 'Level', value: 'L2' },
      { label: 'Size', value: '140 x 80 units' },
      { label: 'Capacity', value: '1,690 players' },
      { label: 'Lobby Doors', value: '3 double doors (8 wide) east wall at 20, 40, 60' },
      { label: 'Hall Doors', value: 'Double door at 40, single doors at 20 & 60 west' },
      { label: 'Cost', value: '26,200 G' },
    ],
  },
  {
    id: 'L2-EAST-WING',
    floorId: 'L2',
    side: 'east',
    kind: 'wing',
    name: 'East Wing — L2',
    width: 140,
    depth: 80,
    centerX: 130,
    centerZ: 0,
    capacity: 1690,
    costG: 26200,
    summary: '140 x 80 upper east wing opening from L2 hub and East Back Hall (Lift E10).',
    facts: [
      { label: 'Level', value: 'L2' },
      { label: 'Size', value: '140 x 80 units' },
      { label: 'Capacity', value: '1,690 players' },
      { label: 'Lobby Doors', value: '3 double doors (8 wide) west wall at 20, 40, 60' },
      { label: 'Hall Doors', value: 'Double door at 40, single doors at 20 & 60 east' },
      { label: 'Cost', value: '26,200 G' },
    ],
  },
  {
    id: 'L2-NORTH-WING',
    floorId: 'L2',
    side: 'north',
    kind: 'wing',
    name: 'North Wing — L2',
    width: 120,
    depth: 80,
    centerX: 0,
    centerZ: -80, // [-120, -40]
    capacity: 1450,
    costG: 23200,
    summary: 'Exclusive 120 x 80 north pavilion on Level 2, extending total L2 footprint to 440 x 160 units.',
    facts: [
      { label: 'Level', value: 'L2' },
      { label: 'Size', value: '120 x 80 units' },
      { label: 'Capacity', value: '1,450 players' },
      { label: 'Doors', value: '3 double doors (8 wide) south wall at 20, 60, 100' },
      { label: 'Cost', value: '23,200 G' },
    ],
  },
  {
    id: 'L2-WEST-HALL',
    floorId: 'L2',
    side: 'west',
    kind: 'back-hall',
    name: 'West Back Hall — L2',
    width: 20,
    depth: 80,
    centerX: -210,
    centerZ: 0,
    capacity: 240,
    costG: 11600,
    elevatorId: 'E9',
    summary: '20 x 80 upper back hall connected to Lift E9 (L1 ↔ L2 express).',
    facts: [
      { label: 'Level', value: 'L2' },
      { label: 'Size', value: '20 x 80 units' },
      { label: 'Capacity', value: '240 players' },
      { label: 'Lift', value: 'E9 west wall at 40 (L1 ↔ L2 only)' },
      { label: 'Cost', value: '11,600 G' },
    ],
  },
  {
    id: 'L2-EAST-HALL',
    floorId: 'L2',
    side: 'east',
    kind: 'back-hall',
    name: 'East Back Hall — L2',
    width: 20,
    depth: 80,
    centerX: 210,
    centerZ: 0,
    capacity: 240,
    costG: 11600,
    elevatorId: 'E10',
    summary: '20 x 80 upper back hall connected to Lift E10 (L1 ↔ L2 express).',
    facts: [
      { label: 'Level', value: 'L2' },
      { label: 'Size', value: '20 x 80 units' },
      { label: 'Capacity', value: '240 players' },
      { label: 'Lift', value: 'E10 east wall at 40 (L1 ↔ L2 only)' },
      { label: 'Cost', value: '11,600 G' },
    ],
  },
];

// 17 Shops on LL matching img_05, img_27, img_28
const SHOP_CATEGORIES = [
  'Coffee & Pastry',
  'Vinyl & Sound',
  'Apparel Studio',
  'Flagship Emporium',
  'Print & Zines',
  'Botanical Florist',
  'Watchmaker',
  'Ceramic Goods',
  'Grand Gallery',
  'Optical Atelier',
  'Tea House',
  'Retro Arcade',
  'Leather & Bags',
  'Central Market',
  'Fragrance Bar',
  'Bookshop',
  'Late Night Deli',
];

export const SHOPS: ShopSpec[] = [
  // South wall (west and east of E1-E4)
  { id: 1, code: 'SHOP-01', name: 'Shop 1', category: SHOP_CATEGORIES[0], wall: 'south', doorX: -30, doorZ: 40, roomCenterX: -30, roomCenterZ: 45, width: 12, depth: 10, isBig: false, capacity: 18, doorWidth: SINGLE_DOOR_WIDTH },
  // West wall (south to north: 2, 3, 4 [Big], 5, 6)
  { id: 2, code: 'SHOP-02', name: 'Shop 2', category: SHOP_CATEGORIES[1], wall: 'west', doorX: -40, doorZ: 28, roomCenterX: -45, roomCenterZ: 28, width: 12, depth: 10, isBig: false, capacity: 18, doorWidth: SINGLE_DOOR_WIDTH },
  { id: 3, code: 'SHOP-03', name: 'Shop 3', category: SHOP_CATEGORIES[2], wall: 'west', doorX: -40, doorZ: 15, roomCenterX: -45, roomCenterZ: 15, width: 12, depth: 10, isBig: false, capacity: 18, doorWidth: SINGLE_DOOR_WIDTH },
  { id: 4, code: 'SHOP-04', name: 'Shop 4 (Anchor)', category: SHOP_CATEGORIES[3], wall: 'west', doorX: -40, doorZ: 0, roomCenterX: -45, roomCenterZ: 0, width: 16, depth: 10, isBig: true, capacity: 24, doorWidth: DOUBLE_DOOR_WIDTH },
  { id: 5, code: 'SHOP-05', name: 'Shop 5', category: SHOP_CATEGORIES[4], wall: 'west', doorX: -40, doorZ: -15, roomCenterX: -45, roomCenterZ: -15, width: 12, depth: 10, isBig: false, capacity: 18, doorWidth: SINGLE_DOOR_WIDTH },
  { id: 6, code: 'SHOP-06', name: 'Shop 6', category: SHOP_CATEGORIES[5], wall: 'west', doorX: -40, doorZ: -28, roomCenterX: -45, roomCenterZ: -28, width: 12, depth: 10, isBig: false, capacity: 18, doorWidth: SINGLE_DOOR_WIDTH },
  // East wall (south to north: 7, 8, 9 [Big], 10, 11)
  { id: 7, code: 'SHOP-07', name: 'Shop 7', category: SHOP_CATEGORIES[6], wall: 'east', doorX: 40, doorZ: 28, roomCenterX: 45, roomCenterZ: 28, width: 12, depth: 10, isBig: false, capacity: 18, doorWidth: SINGLE_DOOR_WIDTH },
  { id: 8, code: 'SHOP-08', name: 'Shop 8', category: SHOP_CATEGORIES[7], wall: 'east', doorX: 40, doorZ: 15, roomCenterX: 45, roomCenterZ: 15, width: 12, depth: 10, isBig: false, capacity: 18, doorWidth: SINGLE_DOOR_WIDTH },
  { id: 9, code: 'SHOP-09', name: 'Shop 9 (Anchor)', category: SHOP_CATEGORIES[8], wall: 'east', doorX: 40, doorZ: 0, roomCenterX: 45, roomCenterZ: 0, width: 16, depth: 10, isBig: true, capacity: 24, doorWidth: DOUBLE_DOOR_WIDTH },
  { id: 10, code: 'SHOP-10', name: 'Shop 10', category: SHOP_CATEGORIES[9], wall: 'east', doorX: 40, doorZ: -15, roomCenterX: 45, roomCenterZ: -15, width: 12, depth: 10, isBig: false, capacity: 18, doorWidth: SINGLE_DOOR_WIDTH },
  { id: 11, code: 'SHOP-11', name: 'Shop 11', category: SHOP_CATEGORIES[10], wall: 'east', doorX: 40, doorZ: -28, roomCenterX: 45, roomCenterZ: -28, width: 12, depth: 10, isBig: false, capacity: 18, doorWidth: SINGLE_DOOR_WIDTH },
  // North wall (east to west: 12, 13, 14 [Big], 15, 16)
  { id: 12, code: 'SHOP-12', name: 'Shop 12', category: SHOP_CATEGORIES[11], wall: 'north', doorX: 29, doorZ: -40, roomCenterX: 29, roomCenterZ: -45, width: 12, depth: 10, isBig: false, capacity: 18, doorWidth: SINGLE_DOOR_WIDTH },
  { id: 13, code: 'SHOP-13', name: 'Shop 13', category: SHOP_CATEGORIES[12], wall: 'north', doorX: 15, doorZ: -40, roomCenterX: 15, roomCenterZ: -45, width: 12, depth: 10, isBig: false, capacity: 18, doorWidth: SINGLE_DOOR_WIDTH },
  { id: 14, code: 'SHOP-14', name: 'Shop 14 (Anchor)', category: SHOP_CATEGORIES[13], wall: 'north', doorX: 0, doorZ: -40, roomCenterX: 0, roomCenterZ: -45, width: 16, depth: 10, isBig: true, capacity: 24, doorWidth: DOUBLE_DOOR_WIDTH },
  { id: 15, code: 'SHOP-15', name: 'Shop 15', category: SHOP_CATEGORIES[14], wall: 'north', doorX: -15, doorZ: -40, roomCenterX: -15, roomCenterZ: -45, width: 12, depth: 10, isBig: false, capacity: 18, doorWidth: SINGLE_DOOR_WIDTH },
  { id: 16, code: 'SHOP-16', name: 'Shop 16', category: SHOP_CATEGORIES[15], wall: 'north', doorX: -29, doorZ: -40, roomCenterX: -29, roomCenterZ: -45, width: 12, depth: 10, isBig: false, capacity: 18, doorWidth: SINGLE_DOOR_WIDTH },
  // South wall (east of E4)
  { id: 17, code: 'SHOP-17', name: 'Shop 17', category: SHOP_CATEGORIES[16], wall: 'south', doorX: 30, doorZ: 40, roomCenterX: 30, roomCenterZ: 45, width: 12, depth: 10, isBig: false, capacity: 18, doorWidth: SINGLE_DOOR_WIDTH },
];

// 140 Loft Rooms across L3..L9 (20 per floor: R1-R10 west, R11-R20 east)
export const LOFT_ROOMS: LoftRoomSpec[] = (() => {
  const rooms: LoftRoomSpec[] = [];
  const offsets = [4, 12, 20, 28, 36, 44, 52, 60, 68, 76];
  for (let lvl = 3; lvl <= 9; lvl++) {
    const floorId = `L${lvl}` as FloorId;
    for (let i = 0; i < 10; i++) {
      const z = -40 + offsets[i];
      rooms.push({
        id: `${floorId}-R${i + 1}`,
        floorId,
        roomNumber: i + 1,
        wall: 'west',
        doorX: -40,
        doorZ: z,
        roomCenterX: -45,
        roomCenterZ: z,
        width: 8,
        depth: 10,
        capacity: 12,
      });
    }
    for (let i = 0; i < 10; i++) {
      const z = -40 + offsets[i];
      rooms.push({
        id: `${floorId}-R${i + 11}`,
        floorId,
        roomNumber: i + 11,
        wall: 'east',
        doorX: 40,
        doorZ: z,
        roomCenterX: 45,
        roomCenterZ: z,
        width: 8,
        depth: 10,
        capacity: 12,
      });
    }
  }
  return rooms;
})();

const CORE_ELEVATOR_XS = [-17.5, -5.833, 5.833, 17.5];
const ALL_STOPS: FloorId[] = ['LL', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9', 'R'];
const UPPER_STOPS: FloorId[] = ['L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9', 'R'];

export const ELEVATORS: ElevatorSpec[] = [
  ...CORE_ELEVATOR_XS.map((x, idx): ElevatorSpec => ({
    id: `E${idx + 1}`,
    bank: 'E1-E4',
    wall: 'south',
    doorX: x,
    doorZ: 40,
    carCenterX: x,
    carCenterZ: 43.25,
    carWidth: 11,
    carDepth: 6,
    capacity: 10,
    stops: ALL_STOPS,
  })),
  ...CORE_ELEVATOR_XS.map((x, idx): ElevatorSpec => ({
    id: `E${idx + 5}`,
    bank: 'E5-E8',
    wall: 'north',
    doorX: x,
    doorZ: -40,
    carCenterX: x,
    carCenterZ: -43.25,
    carWidth: 11,
    carDepth: 6,
    capacity: 10,
    stops: UPPER_STOPS,
  })),
  {
    id: 'E9',
    bank: 'E9',
    wall: 'west',
    doorX: -220,
    doorZ: 0,
    carCenterX: -223.25,
    carCenterZ: 0,
    carWidth: 11,
    carDepth: 6,
    capacity: 10,
    stops: ['L1', 'L2'],
  },
  {
    id: 'E10',
    bank: 'E10',
    wall: 'east',
    doorX: 220,
    doorZ: 0,
    carCenterX: 223.25,
    carCenterZ: 0,
    carWidth: 11,
    carDepth: 6,
    capacity: 10,
    stops: ['L1', 'L2'],
  },
];

export const FLOOR_BY_ID: Record<FloorId, FloorSpec> = FLOORS.reduce(
  (acc, f) => {
    acc[f.id] = f;
    return acc;
  },
  {} as Record<FloorId, FloorSpec>,
);

export const BUILDING_TOTALS = {
  floorsCount: FLOORS.length, // 11
  wingsCount: WINGS.filter((w) => w.kind === 'wing').length, // 5
  backHallsCount: WINGS.filter((w) => w.kind === 'back-hall').length, // 4
  shopsCount: SHOPS.length, // 17
  loftRoomsCount: LOFT_ROOMS.length, // 140
  elevatorsCount: ELEVATORS.length, // 10
  elevatorTotalCapacity: ELEVATORS.length * 10, // 100
  totalCapacity:
    FLOORS.reduce((s, f) => s + f.totalCap, 0) +
    WINGS.reduce((s, w) => s + w.capacity, 0), // 22,523 players across floors & wings
  totalCostG:
    FLOORS.reduce((s, f) => s + f.costG, 0) +
    WINGS.reduce((s, w) => s + w.costG, 0), // 691,800 G
};

export function unitsToMeters(units: number): string {
  return (units * UNIT_TO_METERS).toFixed(1);
}

export function formatGold(g: number): string {
  return `${g.toLocaleString('en-US')} G`;
}
