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
