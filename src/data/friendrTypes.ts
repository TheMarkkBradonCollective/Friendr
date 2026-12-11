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
}

export interface RoomPermissionState {
  ownerId: string;
  ownerName: string;
  accessMode: RoomAccessMode;
  allowlist: string[];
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

export function formatOccupancy00(current: number, capacity: number): string {
  const curStr = String(Math.max(0, current)).padStart(2, '0');
  const capStr = String(Math.max(0, capacity)).padStart(2, '0');
  return `${curStr}/${capStr}`;
}
