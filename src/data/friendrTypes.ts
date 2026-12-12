import { FloorId } from './promenadeSpec';

export type AppScreen =
  | 'welcome'
  | 'signin'
  | 'signup'
  | 'guest'
  | 'character-create'
  | 'dashboard'
  | 'loading'
  | 'game';

export type SocialSubView =
  | 'overview'
  | 'profile'
  | 'friends'
  | 'messaging'
  | 'notifications'
  | 'settings'
  | 'aura'
  | 'pulse'
  | 'streaks'
  | 'verified'
  | 'achievements'
  | 'wallet'
  | 'marketplace'
  | 'search'
  | 'moderation';

export type CameraViewMode = 'isometric' | 'third-person' | 'overhead';
export type IsoZoomPreset = 'walk' | 'close' | 'fit';
export type VoiceRangeMode = 'whisper' | 'normal' | 'lounge';
export type RoomAccessMode = 'open' | 'friends' | 'locked';

export type HairStyleId = 'waves' | 'bob' | 'ponytail' | 'puff' | 'cropped';
export type OutfitStyleId = 'atelier' | 'blazer' | 'lounge' | 'trench' | 'street';
export type AccessoryId = 'none' | 'beret' | 'shades' | 'tote' | 'headband';
export type ShoeStyleId = 'heels' | 'boots' | 'sneakers';

export type AgeTier = 'Minor' | 'Verified 18+' | 'Verified 21+' | 'Unverified';
export type RoomStatusBadge = 'VACANCIES' | 'OCCUPIED' | 'LOCKED' | 'AVAILABLE';
export type RoomTemplateId =
  | 'studio'
  | 'one-bedroom'
  | 'two-bedroom'
  | 'residence'
  | 'penthouse';

export interface SavedOutfitRecord {
  id: string;
  name: string;
  loadout: Omit<AvatarLoadout, 'displayName' | 'handle'>;
  createdAt: number;
}

export interface RoomTemplateDef {
  id: RoomTemplateId;
  label: string;
  subtitle: string;
  items: { catalogId: string; x: number; z: number; rotationDeg: number; customColor?: string }[];
}

export interface AvatarLoadout {
  displayName: string;
  handle: string;
  skinTone: string;
  hairStyle: HairStyleId;
  hairColor: string;
  outfitStyle: OutfitStyleId;
  topColor: string;
  bottomColor: string;
  accentColor: string;
  shoeStyle: ShoeStyleId;
  shoeColor: string;
  accessory: AccessoryId;
}

export interface AchievementDef {
  id: string;
  title: string;
  category: 'Exploration' | 'Social' | 'Home & Style';
  description: string;
  rewardYuanzi: number;
  rewardTongbao: number;
}

export interface PlayerProgression {
  aura: number; // Blue — social reputation
  pulse: number; // Purple — activity score
  streaks: number; // Pink — social consistency days
  verified: boolean; // Green — verified account status
  yuanzi: number; // Paper currency
  tongbao: number; // Coins
  unlockedAchievements: string[];
  achievementDates: Record<string, number>;
  lastStreakClaimDate: string;
}

export interface AuthAccountRecord {
  id: string;
  username: string;
  handle: string;
  email: string;
  passwordHash: string;
  dob: string;
  isGuest: boolean;
  emailVerified: boolean;
  bio: string;
  createdAt: number;
}

export interface FriendRequestRecord {
  id: string;
  fromId: string;
  fromName: string;
  fromHandle: string;
  toId: string;
  toName: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: number;
}

export interface AppNotification {
  id: string;
  category: 'friend' | 'message' | 'achievement' | 'account' | 'room' | 'social';
  title: string;
  body: string;
  read: boolean;
  timestamp: number;
}

export interface WalletTransaction {
  id: string;
  currency: 'yuanzi' | 'tongbao';
  kind: 'earn' | 'spend';
  amount: number;
  label: string;
  timestamp: number;
}

export interface ActivityLogEntry {
  id: string;
  metric: 'aura' | 'pulse' | 'streaks';
  delta: number;
  reason: string;
  timestamp: number;
}

export interface AppSettingsState {
  privacy: {
    publicProfile: boolean;
    showOnlineStatus: boolean;
    allowDmsFrom: 'everyone' | 'friends' | 'nobody';
    allowRoomJoin: 'everyone' | 'friends' | 'nobody';
  };
  security: {
    twoFactorEnabled: boolean;
  };
  audio: {
    masterVolume: number;
    ambientSfx: boolean;
    uiSounds: boolean;
  };
  voice: {
    micEnabled: boolean;
    defaultRange: VoiceRangeMode;
    noiseSuppression: boolean;
  };
  graphics: {
    shadowsEnabled: boolean;
    qualityPreset: 'high' | 'balanced';
    cutawayWalls: boolean;
  };
  controls: {
    touchMovementMode: 'dpad' | 'tap';
    invertZoom: boolean;
  };
  notifications: {
    friendAlerts: boolean;
    dmAlerts: boolean;
    roomAlerts: boolean;
    achievementAlerts: boolean;
  };
  accessibility: {
    reducedMotion: boolean;
    highContrastHud: boolean;
    largerText: boolean;
  };
  language: 'English' | 'Español' | 'Français' | '中文' | '日本語';
  platform: 'Auto' | 'Desktop' | 'Mobile' | 'Tablet' | 'Windows' | 'Android';
}

export interface PlacedFurnitureItem {
  instanceId: string;
  catalogId: string;
  x: number;
  z: number;
  rotationDeg: number; // 0, 90, 180, 270
  customColor?: string;
  scale?: number; // 0.75..1.4
}

export interface RoomPermissionState {
  ownerId: string;
  ownerName: string;
  accessMode: RoomAccessMode;
  allowlist: string[];
}

export type AvatarEmoteId = 'wave' | 'dance' | 'cheer' | 'clap' | 'bow' | 'spin';

export interface DoorTransitEvent {
  peerId: string;
  roomId: string;
  portalId: string;
  phase: 'exiting' | 'entering';
  wall: 'north' | 'south' | 'west' | 'east';
  doorX: number;
  doorZ: number;
  timestamp: number;
}

export interface PeerAvatarState {
  id: string;
  isBot?: boolean;
  isGuest?: boolean;
  roomId: string;
  x: number;
  z: number;
  yaw: number;
  isMoving: boolean;
  isSitting?: boolean;
  activeEmote?: AvatarEmoteId | null;
  emoteStartedAt?: number;
  isTalking: boolean;
  voiceRange: VoiceRangeMode;
  loadout: AvatarLoadout;
  bio?: string;
  publicProfile?: boolean;
  allowDmsFrom?: 'everyone' | 'friends' | 'nobody';
  unlockedAchievements?: string[];
  aura: number;
  pulse: number;
  streaks: number;
  verified: boolean;
  lastMessage?: string;
  lastMessageAt?: number;
  doorTransit?: DoorTransitEvent;
  updatedAt: number;
}

export interface RoomChatMessage {
  id: string;
  roomId: string;
  channel: 'room' | 'nearby';
  senderId: string;
  senderName: string;
  senderVerified: boolean;
  text: string;
  timestamp: number;
  system?: boolean;
}

export interface DirectMessage {
  id: string;
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  text: string;
  read?: boolean;
  timestamp: number;
}

export interface ModerationReport {
  id: string;
  targetId: string;
  targetName: string;
  roomId: string;
  category: 'player' | 'chat';
  reason: string;
  status: 'Submitted' | 'Under Review';
  createdAt: number;
}

export interface ElevatorTransitState {
  floorId: FloorId;
  targetFloorId: FloorId | null;
  isMoving: boolean;
  doorsOpen: boolean;
  passengerIds: string[];
}

export interface ContextualInteraction {
  id: string;
  kind: 'portal' | 'furniture' | 'peer';
  title: string;
  subtitle: string;
  x: number;
  z: number;
  screenX?: number;
  screenY?: number;
  portalId?: string;
  furnitureInstanceId?: string;
  furnitureCatalogId?: string;
  peerId?: string;
}

export const VOICE_RANGE_RADIUS: Record<VoiceRangeMode, number> = {
  whisper: 6,
  normal: 16,
  lounge: 32,
};

export const VOICE_RANGE_LABELS: Record<VoiceRangeMode, string> = {
  whisper: 'Whisper (6u)',
  normal: 'Normal (16u)',
  lounge: 'Lounge (32u)',
};

export const SKIN_TONE_SWATCHES = [
  { id: 'porcelain', label: 'Porcelain', hex: '#F7DFD2' },
  { id: 'sand', label: 'Warm Sand', hex: '#ECC6AA' },
  { id: 'honey', label: 'Golden Honey', hex: '#D9A77F' },
  { id: 'caramel', label: 'Caramel', hex: '#B87D56' },
  { id: 'cocoa', label: 'Rich Cocoa', hex: '#835339' },
  { id: 'espresso', label: 'Deep Espresso', hex: '#523222' },
];

export const HAIR_COLOR_SWATCHES = [
  { id: 'obsidian', label: 'Obsidian', hex: '#1E2028' },
  { id: 'espresso', label: 'Espresso', hex: '#4B3227' },
  { id: 'honey', label: 'Honey', hex: '#D7AE6E' },
  { id: 'platinum', label: 'Platinum', hex: '#EAE5DC' },
  { id: 'rose', label: 'Friendr Pink', hex: '#F28FB1' },
  { id: 'lavender', label: 'Friendr Purple', hex: '#A584F6' },
  { id: 'sky', label: 'Friendr Blue', hex: '#7ED0F5' },
  { id: 'copper', label: 'Copper', hex: '#B45638' },
];

export const OUTFIT_COLOR_SWATCHES = [
  { id: 'white', label: 'Crisp White', hex: '#F9F8F5' },
  { id: 'obsidian', label: 'Obsidian', hex: '#232730' },
  { id: 'pink', label: 'Blossom Pink', hex: '#F28FB1' },
  { id: 'purple', label: 'Iris Purple', hex: '#9D7CF4' },
  { id: 'blue', label: 'Sky Blue', hex: '#7ED0F5' },
  { id: 'slate', label: 'Tailored Slate', hex: '#586274' },
  { id: 'rosewood', label: 'Rosewood', hex: '#C65B7C' },
  { id: 'cream', label: 'Silk Cream', hex: '#EAE4D7' },
];

export const ACHIEVEMENTS_CATALOG: AchievementDef[] = [
  {
    id: 'first-arrival',
    title: 'Grand Entrance',
    category: 'Exploration',
    description: 'Step through the main doors into Level 1 of The Promenade.',
    rewardYuanzi: 200,
    rewardTongbao: 50,
  },
  {
    id: 'loft-owner',
    title: 'Keyholder (L3+)',
    category: 'Home & Style',
    description: 'Receive your server-assigned residential loft on Level 3 or higher.',
    rewardYuanzi: 350,
    rewardTongbao: 80,
  },
  {
    id: 'interior-stylist',
    title: 'First Piece Placed',
    category: 'Home & Style',
    description: 'Customize an empty room by placing your first piece of furniture.',
    rewardYuanzi: 250,
    rewardTongbao: 60,
  },
  {
    id: 'social-voice',
    title: 'In the Mix',
    category: 'Social',
    description: 'Send a room message or use Push-to-Talk proximity voice.',
    rewardYuanzi: 150,
    rewardTongbao: 40,
  },
  {
    id: 'skyline-rider',
    title: 'Penthouse Express',
    category: 'Exploration',
    description: 'Ride a shared elevator up to the Roof Deck.',
    rewardYuanzi: 300,
    rewardTongbao: 75,
  },
  {
    id: 'wardrobe-refresh',
    title: 'Runway Ready',
    category: 'Home & Style',
    description: 'Customize your 3D fashion-doll appearance in Character Creation.',
    rewardYuanzi: 200,
    rewardTongbao: 50,
  },
];

export const DEFAULT_SETTINGS: AppSettingsState = {
  privacy: {
    publicProfile: true,
    showOnlineStatus: true,
    allowDmsFrom: 'everyone',
    allowRoomJoin: 'friends',
  },
  security: {
    twoFactorEnabled: false,
  },
  audio: {
    masterVolume: 85,
    ambientSfx: true,
    uiSounds: true,
  },
  voice: {
    micEnabled: true,
    defaultRange: 'normal',
    noiseSuppression: true,
  },
  graphics: {
    shadowsEnabled: true,
    qualityPreset: 'high',
    cutawayWalls: true,
  },
  controls: {
    touchMovementMode: 'dpad',
    invertZoom: false,
  },
  notifications: {
    friendAlerts: true,
    dmAlerts: true,
    roomAlerts: true,
    achievementAlerts: true,
  },
  accessibility: {
    reducedMotion: false,
    highContrastHud: false,
    largerText: false,
  },
  language: 'English',
  platform: 'Auto',
};

export const DEFAULT_LOADOUT: AvatarLoadout = {
  displayName: 'Resident',
  handle: 'friendr_resident',
  skinTone: '#ECC6AA',
  hairStyle: 'waves',
  hairColor: '#1E2028',
  outfitStyle: 'blazer',
  topColor: '#F9F8F5',
  bottomColor: '#232730',
  accentColor: '#F28FB1',
  shoeStyle: 'boots',
  shoeColor: '#232730',
  accessory: 'tote',
};

export const FURNITURE_RECOLOR_SWATCHES = [
  { id: 'pink', label: 'Blossom Pink', hex: '#F28FB1' },
  { id: 'purple', label: 'Iris Purple', hex: '#9D7CF4' },
  { id: 'blue', label: 'Sky Blue', hex: '#7ED0F5' },
  { id: 'ivory', label: 'Warm Ivory', hex: '#F6F4EE' },
  { id: 'obsidian', label: 'Obsidian', hex: '#262B34' },
  { id: 'sage', label: 'Studio Sage', hex: '#4B8B66' },
  { id: 'amber', label: 'Honey Brass', hex: '#D9A74A' },
  { id: 'terracotta', label: 'Brick Rose', hex: '#C6675D' },
];

export const ROOM_TEMPLATES: RoomTemplateDef[] = [
  {
    id: 'studio',
    label: 'Studio',
    subtitle: 'Open minimal loft layout',
    items: [
      { catalogId: 'woven-rug', x: 0, z: -1, rotationDeg: 0, customColor: '#F28FB1' },
      { catalogId: 'boucle-sofa', x: 0, z: -3, rotationDeg: 0, customColor: '#F28FB1' },
      { catalogId: 'glass-coffee-table', x: 0, z: -1, rotationDeg: 0 },
      { catalogId: 'floor-lamp', x: -2.5, z: -3.5, rotationDeg: 0 },
    ],
  },
  {
    id: 'one-bedroom',
    label: 'One-Bedroom',
    subtitle: 'Cozy lounge & dressing corner',
    items: [
      { catalogId: 'woven-rug', x: 0, z: -1.5, rotationDeg: 0, customColor: '#7ED0F5' },
      { catalogId: 'boucle-sofa', x: -1, z: -3, rotationDeg: 0, customColor: '#7ED0F5' },
      { catalogId: 'accent-chair', x: 2, z: -1.5, rotationDeg: 270, customColor: '#9D7CF4' },
      { catalogId: 'vanity-mirror', x: 2.5, z: -3.5, rotationDeg: 0 },
      { catalogId: 'monstera-planter', x: -2.5, z: 2.5, rotationDeg: 0 },
    ],
  },
  {
    id: 'two-bedroom',
    label: 'Two-Bedroom',
    subtitle: 'Dual seating & gallery balance',
    items: [
      { catalogId: 'woven-rug', x: 0, z: -0.5, rotationDeg: 0, customColor: '#9D7CF4' },
      { catalogId: 'boucle-sofa', x: 0, z: -3, rotationDeg: 0, customColor: '#9D7CF4' },
      { catalogId: 'accent-chair', x: -2.2, z: 0, rotationDeg: 90, customColor: '#F28FB1' },
      { catalogId: 'accent-chair', x: 2.2, z: 0, rotationDeg: 270, customColor: '#7ED0F5' },
      { catalogId: 'glass-coffee-table', x: 0, z: -0.5, rotationDeg: 0 },
      { catalogId: 'floor-lamp', x: 2.5, z: -3.5, rotationDeg: 0 },
    ],
  },
  {
    id: 'residence',
    label: 'Larger Residence',
    subtitle: 'Hosted social parlor & sound suite',
    items: [
      { catalogId: 'woven-rug', x: 0, z: -1, rotationDeg: 0, customColor: '#D9A74A' },
      { catalogId: 'boucle-sofa', x: 0, z: -3, rotationDeg: 0, customColor: '#F6F4EE' },
      { catalogId: 'glass-coffee-table', x: 0, z: -1, rotationDeg: 0 },
      { catalogId: 'audio-console', x: -2.4, z: -1, rotationDeg: 90, customColor: '#9D7CF4' },
      { catalogId: 'vanity-mirror', x: 2.5, z: -3, rotationDeg: 0 },
      { catalogId: 'monstera-planter', x: -2.5, z: -3.5, rotationDeg: 0 },
      { catalogId: 'floor-lamp', x: 2.5, z: 2, rotationDeg: 0 },
    ],
  },
  {
    id: 'penthouse',
    label: 'Penthouse',
    subtitle: 'Full Promenade signature residence',
    items: [
      { catalogId: 'woven-rug', x: 0, z: -1, rotationDeg: 0, customColor: '#262B34' },
      { catalogId: 'boucle-sofa', x: 0, z: -3, rotationDeg: 0, customColor: '#F28FB1' },
      { catalogId: 'glass-coffee-table', x: 0, z: -1, rotationDeg: 0 },
      { catalogId: 'accent-chair', x: 2.2, z: -0.5, rotationDeg: 270, customColor: '#7ED0F5' },
      { catalogId: 'audio-console', x: -2.4, z: -0.5, rotationDeg: 90, customColor: '#F28FB1' },
      { catalogId: 'vanity-mirror', x: 2.5, z: -3.5, rotationDeg: 0 },
      { catalogId: 'monstera-planter', x: -2.5, z: -3.5, rotationDeg: 0 },
      { catalogId: 'floor-lamp', x: -2.5, z: 2.5, rotationDeg: 0 },
    ],
  },
];

export function computeAgeTier(
  dob?: string,
  isGuest?: boolean,
  emailVerified?: boolean,
): AgeTier {
  if (isGuest || !dob || !emailVerified) return 'Unverified';
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return 'Unverified';
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age -= 1;
  if (age < 18) return 'Minor';
  if (age < 21) return 'Verified 18+';
  return 'Verified 21+';
}

export function formatOccupancy00(current: number, capacity: number): string {
  const curStr = String(Math.max(0, current)).padStart(2, '0');
  const capStr = String(Math.max(0, capacity)).padStart(2, '0');
  return `${curStr}/${capStr}`;
}

// ==================== SECTION 21: SURVIVAL METERS & GIFT OFFERS ====================

export interface SurvivalMeters {
  hunger: number; // 0..100, starts at 100, -1 every 1.8 min (108s)
  thirst: number; // 0..100, starts at 100, -1 every 54s
  intox: number; // 0..100, starts at 0, -1 every 3 min (180s)
  lastTickAt: number;
}

export const DEFAULT_SURVIVAL_METERS = (): SurvivalMeters => ({
  hunger: 100,
  thirst: 100,
  intox: 0,
  lastTickAt: Date.now(),
});

export interface PendingGiftOffer {
  id: string;
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  catalogId: string;
  itemName: string;
  timestamp: number;
}

// ==================== SECTIONS 36 & 37: PLAYER-OWNED BUILDINGS & STANDARDIZED SIZE PRESETS ====================

export type BuildingCategory =
  | 'Coffee shop'
  | 'Restaurant'
  | 'Retail store'
  | 'Boutique'
  | 'Bar or lounge'
  | 'Nightclub'
  | 'Entertainment venue'
  | 'Gaming venue'
  | 'Event space'
  | 'Beauty and lifestyle'
  | 'Private residence'
  | 'Custom building';

export const BUILDING_CATEGORIES: BuildingCategory[] = [
  'Coffee shop',
  'Restaurant',
  'Retail store',
  'Boutique',
  'Bar or lounge',
  'Nightclub',
  'Entertainment venue',
  'Gaming venue',
  'Event space',
  'Beauty and lifestyle',
  'Private residence',
  'Custom building',
];

export type BuildingStatus = 'BUILDING' | 'SAVED' | 'LIVE' | 'OFFLINE';
export type BuildingVisibility = 'PUBLIC' | 'PRIVATE';

export type MainBuildingPresetId = 'small' | 'medium' | 'large' | 'extra-large';
export type ConnectedRoomPresetId = 'compact' | 'small' | 'medium' | 'large' | 'extra-large';
export type RoomShapeConfig = 'square' | 'rectangular' | 'wide' | 'deep' | 'custom';
export type BuildingFirstConfig =
  | 'single-open'
  | 'connected-spaces'
  | 'open-concept'
  | 'multi-floor'
  | 'custom';

export interface MainBuildingPresetSpec {
  id: MainBuildingPresetId;
  label: string;
  width: number;
  depth: number;
  areaSqm: number;
  bestFor: string;
  defaultBuildingCapacity: number;
  maxTotalSqm: number;
  maxConnectedSpaces: number;
  maxWallsAndColumns: number;
  maxFurnitureBudget: number;
}

export const MAIN_BUILDING_PRESETS: MainBuildingPresetSpec[] = [
  {
    id: 'small',
    label: 'Small',
    width: 12,
    depth: 12,
    areaSqm: 144,
    bestFor: 'Small shops, coffee shops, private spaces',
    defaultBuildingCapacity: 24,
    maxTotalSqm: 360,
    maxConnectedSpaces: 4,
    maxWallsAndColumns: 18,
    maxFurnitureBudget: 45,
  },
  {
    id: 'medium',
    label: 'Medium',
    width: 20,
    depth: 20,
    areaSqm: 400,
    bestFor: 'Restaurants, boutiques, lounges',
    defaultBuildingCapacity: 48,
    maxTotalSqm: 800,
    maxConnectedSpaces: 6,
    maxWallsAndColumns: 32,
    maxFurnitureBudget: 85,
  },
  {
    id: 'large',
    label: 'Large',
    width: 30,
    depth: 30,
    areaSqm: 900,
    bestFor: 'Nightclubs, entertainment venues',
    defaultBuildingCapacity: 80,
    maxTotalSqm: 1500,
    maxConnectedSpaces: 8,
    maxWallsAndColumns: 48,
    maxFurnitureBudget: 140,
  },
  {
    id: 'extra-large',
    label: 'Extra large',
    width: 40,
    depth: 40,
    areaSqm: 1600,
    bestFor: 'Large establishments, event venues',
    defaultBuildingCapacity: 120,
    maxTotalSqm: 2500,
    maxConnectedSpaces: 10,
    maxWallsAndColumns: 64,
    maxFurnitureBudget: 200,
  },
];

export interface ConnectedRoomPresetSpec {
  id: ConnectedRoomPresetId;
  label: string;
  width: number;
  depth: number;
  areaSqm: number;
  bestFor: string;
  defaultCapacity: number;
}

export const CONNECTED_ROOM_PRESETS: ConnectedRoomPresetSpec[] = [
  {
    id: 'compact',
    label: 'Compact',
    width: 4,
    depth: 4,
    areaSqm: 16,
    bestFor: 'Offices, storage, small private spaces',
    defaultCapacity: 6,
  },
  {
    id: 'small',
    label: 'Small',
    width: 6,
    depth: 6,
    areaSqm: 36,
    bestFor: 'Private rooms, small lounges',
    defaultCapacity: 10,
  },
  {
    id: 'medium',
    label: 'Medium',
    width: 8,
    depth: 8,
    areaSqm: 64,
    bestFor: 'Dining rooms, meeting spaces',
    defaultCapacity: 16,
  },
  {
    id: 'large',
    label: 'Large',
    width: 12,
    depth: 12,
    areaSqm: 144,
    bestFor: 'Dance floors, larger lounges',
    defaultCapacity: 28,
  },
  {
    id: 'extra-large',
    label: 'Extra large',
    width: 16,
    depth: 16,
    areaSqm: 256,
    bestFor: 'Event rooms, large entertainment spaces',
    defaultCapacity: 44,
  },
];

export function computeShapedDimensions(
  baseWidth: number,
  baseDepth: number,
  shape: RoomShapeConfig,
): { width: number; depth: number } {
  const area = baseWidth * baseDepth;
  if (shape === 'wide') {
    const w = Math.max(4, Math.round(baseWidth * 1.25));
    const d = Math.max(4, Math.round(area / w));
    return { width: w, depth: d };
  }
  if (shape === 'deep') {
    const d = Math.max(4, Math.round(baseDepth * 1.25));
    const w = Math.max(4, Math.round(area / d));
    return { width: w, depth: d };
  }
  if (shape === 'rectangular') {
    const w = Math.max(4, Math.round(baseWidth * 1.15));
    const d = Math.max(4, Math.round(area / w));
    return { width: w, depth: d };
  }
  return { width: baseWidth, depth: baseDepth };
}

export type BuildingRole = 'owner' | 'co-owner' | 'builder' | 'member' | 'visitor';

export type BuildingPermissionKey =
  | 'buildingAccess'
  | 'roomAccess'
  | 'construction'
  | 'furnitureEditing'
  | 'structuralEditing'
  | 'doorPlacement'
  | 'expansion'
  | 'saving'
  | 'publishing'
  | 'visibilityManagement'
  | 'capacityManagement'
  | 'communicationManagement'
  | 'memberManagement'
  | 'builderManagement'
  | 'visitorManagement'
  | 'buildingSettings'
  | 'ownershipAdmin';

export const BUILDING_PERMISSION_LABELS: Record<BuildingPermissionKey, string> = {
  buildingAccess: 'Enter building',
  roomAccess: 'Enter restricted rooms',
  construction: 'Build & construct',
  furnitureEditing: 'Edit furniture & decor',
  structuralEditing: 'Edit walls & structure',
  doorPlacement: 'Place & edit doors',
  expansion: 'Add connected spaces',
  saving: 'Save building changes',
  publishing: 'Go Live / Take Offline',
  visibilityManagement: 'Manage Public / Private',
  capacityManagement: 'Manage room capacities',
  communicationManagement: 'Moderate voice & text',
  memberManagement: 'Manage members & invites',
  builderManagement: 'Manage builders',
  visitorManagement: 'Kick / manage visitors',
  buildingSettings: 'Edit building info',
  ownershipAdmin: 'Ownership administration',
};

export type BuildingPermissionsMap = Record<BuildingPermissionKey, boolean>;

export function getDefaultRolePermissions(role: BuildingRole): BuildingPermissionsMap {
  const allFalse: BuildingPermissionsMap = {
    buildingAccess: false,
    roomAccess: false,
    construction: false,
    furnitureEditing: false,
    structuralEditing: false,
    doorPlacement: false,
    expansion: false,
    saving: false,
    publishing: false,
    visibilityManagement: false,
    capacityManagement: false,
    communicationManagement: false,
    memberManagement: false,
    builderManagement: false,
    visitorManagement: false,
    buildingSettings: false,
    ownershipAdmin: false,
  };
  if (role === 'owner') {
    return Object.keys(allFalse).reduce((acc, k) => {
      acc[k as BuildingPermissionKey] = true;
      return acc;
    }, {} as BuildingPermissionsMap);
  }
  if (role === 'co-owner') {
    return {
      ...allFalse,
      buildingAccess: true,
      roomAccess: true,
      construction: true,
      furnitureEditing: true,
      structuralEditing: true,
      doorPlacement: true,
      expansion: true,
      saving: true,
      publishing: true,
      visibilityManagement: true,
      capacityManagement: true,
      communicationManagement: true,
      memberManagement: true,
      builderManagement: true,
      visitorManagement: true,
      buildingSettings: true,
      ownershipAdmin: false,
    };
  }
  if (role === 'builder') {
    return {
      ...allFalse,
      buildingAccess: true,
      roomAccess: true,
      construction: true,
      furnitureEditing: true,
      structuralEditing: true,
      doorPlacement: true,
      expansion: true,
      saving: true,
    };
  }
  if (role === 'member') {
    return {
      ...allFalse,
      buildingAccess: true,
      roomAccess: true,
    };
  }
  return {
    ...allFalse,
    buildingAccess: true,
  };
}

export interface BuildingMemberRecord {
  userId: string;
  displayName: string;
  handle: string;
  role: BuildingRole;
  isCommModerator?: boolean;
  overrides?: Partial<BuildingPermissionsMap>;
  addedAt: number;
}

export interface BuildingAccessRequest {
  id: string;
  userId: string;
  displayName: string;
  handle: string;
  status: 'pending' | 'approved' | 'declined';
  createdAt: number;
}

export type RoomVoiceMode =
  | 'everyone'
  | 'approved_members'
  | 'owner_management'
  | 'host_controlled'
  | 'no_voice';

export type RoomTextMode =
  | 'everyone'
  | 'members_only'
  | 'approved_only'
  | 'management_only'
  | 'read_only'
  | 'off';

export const ROOM_VOICE_MODE_LABELS: Record<RoomVoiceMode, string> = {
  everyone: 'Everyone can speak',
  approved_members: 'Approved members only',
  owner_management: 'Owner and management only',
  host_controlled: 'Host-controlled speaking',
  no_voice: 'No voice chat',
};

export const ROOM_TEXT_MODE_LABELS: Record<RoomTextMode, string> = {
  everyone: 'Everyone can send messages',
  members_only: 'Members only',
  approved_only: 'Approved players only',
  management_only: 'Owner and management only',
  read_only: 'Read-only (no player messages)',
  off: 'Text chat off',
};

export interface SpeakingRequestRecord {
  id: string;
  userId: string;
  displayName: string;
  spaceId: string;
  createdAt: number;
}

export interface TempSpeakingGrant {
  userId: string;
  displayName: string;
  spaceId: string;
  grantedBy: string;
  grantedAt: number;
  expiresAt: number | null; // null = until revoked
}

export interface RoomCommSettings {
  voiceMode: RoomVoiceMode;
  textMode: RoomTextMode;
  approvedSpeakers: string[]; // permanent approved speaker userIds
  approvedTexters: string[];
  mutedVoiceUsers: string[];
  mutedTextUsers: string[];
  tempSpeakingGrants: TempSpeakingGrant[];
  speakingRequests: SpeakingRequestRecord[];
}

export const DEFAULT_ROOM_COMM_SETTINGS = (): RoomCommSettings => ({
  voiceMode: 'everyone',
  textMode: 'everyone',
  approvedSpeakers: [],
  approvedTexters: [],
  mutedVoiceUsers: [],
  mutedTextUsers: [],
  tempSpeakingGrants: [],
  speakingRequests: [],
});

export interface BuildingModerationLog {
  id: string;
  actorId: string;
  actorName: string;
  targetId: string;
  targetName: string;
  buildingId: string;
  spaceId: string;
  spaceName: string;
  action: string;
  temporary: boolean;
  timestamp: number;
}

export interface BuildingWallSegment {
  id: string;
  kind: 'wall' | 'column';
  x: number;
  z: number;
  length: number;
  rotationDeg: number; // 0 or 90
  color: string;
}

export interface BuildingDoorConnection {
  id: string;
  label: string;
  sublabel: string;
  wall: 'north' | 'south' | 'west' | 'east';
  offset: number; // local X for N/S walls, local Z for E/W walls
  isDouble: boolean;
  targetRoomId: string; // 'L1' for main exit, or connected space id
  spawnX: number;
  spawnZ: number;
}

export interface BuildingSpaceRecord {
  id: string; // e.g., BLDG-xxxx-MAIN or BLDG-xxxx-SP2
  name: string;
  isMainSpace: boolean;
  presetId: MainBuildingPresetId | ConnectedRoomPresetId;
  shape: RoomShapeConfig;
  width: number;
  depth: number;
  capacity: number;
  floorColor: string;
  wallColor: string;
  lightingMood: 'daylight' | 'warm' | 'evening' | 'club';
  walls: BuildingWallSegment[];
  doors: BuildingDoorConnection[];
  commSettings: RoomCommSettings;
}

export interface BuildingVersionSnapshot {
  id: string;
  label: string;
  savedAt: number;
  savedBy: string;
  spaces: BuildingSpaceRecord[];
  furnitureBySpace: Record<string, PlacedFurnitureItem[]>;
}

export interface PlayerBuildingRecord {
  id: string;
  name: string;
  description: string;
  category: BuildingCategory;
  accentColor: string;
  ownerId: string;
  ownerName: string;
  ownerHandle: string;
  status: BuildingStatus;
  visibility: BuildingVisibility;
  mainPresetId: MainBuildingPresetId;
  shape: RoomShapeConfig;
  firstConfig: BuildingFirstConfig;
  totalCapacity: number;
  featured?: boolean;
  visitCount: number;
  createdAt: number;
  updatedAt: number;
  publishedAt?: number;
  spaces: BuildingSpaceRecord[];
  members: BuildingMemberRecord[];
  accessRequests: BuildingAccessRequest[];
  moderationLogs: BuildingModerationLog[];
  versions: BuildingVersionSnapshot[];
}

