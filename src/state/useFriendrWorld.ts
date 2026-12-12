import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ACHIEVEMENTS_CATALOG,
  ActivityLogEntry,
  AgeTier,
  AppNotification,
  AppSettingsState,
  AuthAccountRecord,
  AvatarEmoteId,
  AvatarLoadout,
  BuildingCategory,
  BuildingFirstConfig,
  BuildingModerationLog,
  BuildingPermissionKey,
  BuildingRole,
  BuildingSpaceRecord,
  BuildingVisibility,
  BuildingWallSegment,
  ConnectedRoomPresetId,
  DEFAULT_LOADOUT,
  DEFAULT_ROOM_COMM_SETTINGS,
  DEFAULT_SETTINGS,
  DEFAULT_SURVIVAL_METERS,
  DirectMessage,
  DoorTransitEvent,
  ElevatorTransitState,
  FriendRequestRecord,
  MainBuildingPresetId,
  ModerationReport,
  PeerAvatarState,
  PendingGiftOffer,
  PlacedFurnitureItem,
  PlayerBuildingRecord,
  PlayerProgression,
  ROOM_TEMPLATES,
  RoomAccessMode,
  RoomChatMessage,
  RoomPermissionState,
  RoomShapeConfig,
  RoomTemplateId,
  RoomTextMode,
  RoomVoiceMode,
  SavedOutfitRecord,
  SurvivalMeters,
  VoiceRangeMode,
  WalletTransaction,
  computeAgeTier,
} from '../data/friendrTypes';
import {
  canAccessPrivateBuilding,
  canManageBuildingComm,
  computeBuildingFootprintStats,
  createNewPlayerBuilding,
  evaluateRoomCommunicationRights,
  hasBuildingPermission,
  oppositeWall,
  validateConnectedSpaceExpansion,
} from '../data/buildingEngine';
import { FURNITURE_BY_ID, GUEST_STARTER_INVENTORY } from '../data/furnitureCatalog';
import { ELEVATORS, FLOOR_ORDER, FloorId, LOFT_ROOMS } from '../data/promenadeSpec';
import { getRoomShell } from '../data/roomShells';

const CHANNEL_NAME = 'friendr_local_world_v1';
const SHARED_WORLD_KEY = 'friendr_shared_world_v1';
const ACCOUNTS_KEY = 'friendr_accounts_v1';
const CLIENT_PROFILE_KEY_PREFIX = 'friendr_client_profile_v2_';
const SESSION_TAB_KEY = 'friendr_tab_session_id';
const ACTIVE_AUTH_KEY = 'friendr_tab_auth_session_v1';

export interface ActiveSessionAuth {
  accountId: string;
  isGuest: boolean;
  email: string;
  dob?: string;
  emailVerified: boolean;
  authenticated: boolean;
}

interface SharedWorldSnapshot {
  roomPermissions: Record<string, RoomPermissionState>;
  roomFurniture: Record<string, PlacedFurnitureItem[]>;
  elevatorFloorMap: Record<string, FloorId>;
  playerBuildings: Record<string, PlayerBuildingRecord>;
}

interface ClientProfileSnapshot {
  loadout: AvatarLoadout;
  bio: string;
  progression: PlayerProgression;
  survivalMeters: SurvivalMeters;
  assignedLoftId: string | null;
  savedLoftLayout: PlacedFurnitureItem[];
  savedRoomTemplate: RoomTemplateId | null;
  savedOutfits: SavedOutfitRecord[];
  ownedFurnitureIds: string[];
  friends: string[];
  friendRequests: FriendRequestRecord[];
  blockedIds: string[];
  mutedIds: string[];
  directMessages: DirectMessage[];
  notifications: AppNotification[];
  transactions: WalletTransaction[];
  activityLogs: ActivityLogEntry[];
  reports: ModerationReport[];
  settings: AppSettingsState;
  lastLocation?: { roomId: string; floorId?: FloorId; x: number; z: number };
}

function getOrCreateTabId(): string {
  try {
    const existing = sessionStorage.getItem(SESSION_TAB_KEY);
    if (existing) return existing;
    const id = `tab_${Math.random().toString(36).slice(2, 9)}`;
    sessionStorage.setItem(SESSION_TAB_KEY, id);
    return id;
  } catch {
    return `tab_${Math.random().toString(36).slice(2, 9)}`;
  }
}

function loadSavedAuthSession(): ActiveSessionAuth | null {
  try {
    const raw = sessionStorage.getItem(ACTIVE_AUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ActiveSessionAuth;
    return parsed?.authenticated ? parsed : null;
  } catch {
    return null;
  }
}

function loadAccounts(): AuthAccountRecord[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    return (JSON.parse(raw) as AuthAccountRecord[]) || [];
  } catch {
    return [];
  }
}

function saveAccounts(list: AuthAccountRecord[]) {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage error
  }
}

function createInitialSharedWorld(): SharedWorldSnapshot {
  const elevMap: Record<string, FloorId> = {};
  for (const el of ELEVATORS) {
    elevMap[el.id] = el.stops[0];
  }
  return {
    roomPermissions: {},
    roomFurniture: {},
    elevatorFloorMap: elevMap,
    playerBuildings: {},
  };
}

function loadSharedWorld(): SharedWorldSnapshot {
  try {
    const raw = localStorage.getItem(SHARED_WORLD_KEY);
    if (!raw) {
      const init = createInitialSharedWorld();
      localStorage.setItem(SHARED_WORLD_KEY, JSON.stringify(init));
      return init;
    }
    const parsed = JSON.parse(raw) as Partial<SharedWorldSnapshot>;
    const fallback = createInitialSharedWorld();
    const cleanedPerms: Record<string, RoomPermissionState> = {};
    for (const [roomId, perm] of Object.entries(parsed.roomPermissions || {})) {
      if (perm && !perm.ownerId.startsWith('npc_')) {
        cleanedPerms[roomId] = perm;
      }
    }
    return {
      roomPermissions: cleanedPerms,
      roomFurniture: parsed.roomFurniture || {},
      elevatorFloorMap: { ...fallback.elevatorFloorMap, ...(parsed.elevatorFloorMap || {}) },
      playerBuildings: parsed.playerBuildings || {},
    };
  } catch {
    return createInitialSharedWorld();
  }
}

function createInitialClientProfile(
  sessionId: string,
  displayName?: string,
  handle?: string,
  isGuest = false,
  ageTier: AgeTier = isGuest ? 'Unverified' : 'Verified 18+',
): ClientProfileSnapshot {
  const shortTag = sessionId.slice(-4).toUpperCase();
  const restrictive = ageTier === 'Unverified' || ageTier === 'Minor';
  return {
    loadout: {
      ...DEFAULT_LOADOUT,
      displayName: displayName || (isGuest ? `Guest ${shortTag}` : `Resident ${shortTag}`),
      handle: handle || `friendr_${sessionId.slice(-4).toLowerCase()}`,
    },
    bio: 'Exploring The Promenade in Friendr.',
    progression: {
      aura: 100,
      pulse: 25,
      streaks: 1,
      verified: false,
      yuanzi: 1200,
      tongbao: 180,
      unlockedAchievements: [],
      achievementDates: {},
      lastStreakClaimDate: '',
    },
    survivalMeters: DEFAULT_SURVIVAL_METERS(),
    assignedLoftId: null,
    savedLoftLayout: [],
    savedRoomTemplate: null,
    savedOutfits: [],
    ownedFurnitureIds: isGuest ? [...GUEST_STARTER_INVENTORY] : [],
    friends: [],
    friendRequests: [],
    blockedIds: [],
    mutedIds: [],
    directMessages: [],
    notifications: [],
    transactions: [
      {
        id: `tx_init_yz_${sessionId}`,
        currency: 'yuanzi',
        kind: 'earn',
        amount: 1200,
        label: 'Welcome Resident Stipend',
        timestamp: Date.now(),
      },
      {
        id: `tx_init_tb_${sessionId}`,
        currency: 'tongbao',
        kind: 'earn',
        amount: 180,
        label: 'Starter Coin Pouch',
        timestamp: Date.now(),
      },
    ],
    activityLogs: [
      {
        id: `act_init_${sessionId}`,
        metric: 'aura',
        delta: 100,
        reason: 'Account created in good standing',
        timestamp: Date.now(),
      },
    ],
    reports: [],
    settings: {
      ...DEFAULT_SETTINGS,
      privacy: {
        ...DEFAULT_SETTINGS.privacy,
        allowDmsFrom: restrictive ? 'friends' : DEFAULT_SETTINGS.privacy.allowDmsFrom,
        allowRoomJoin: restrictive ? 'friends' : DEFAULT_SETTINGS.privacy.allowRoomJoin,
      },
    },
  };
}

function loadClientProfile(
  sessionId: string,
  displayName?: string,
  handle?: string,
  isGuest = false,
): ClientProfileSnapshot {
  if (isGuest) {
    return createInitialClientProfile(sessionId, displayName, handle, true, 'Unverified');
  }
  try {
    const raw = localStorage.getItem(`${CLIENT_PROFILE_KEY_PREFIX}${sessionId}`);
    if (!raw) return createInitialClientProfile(sessionId, displayName, handle, isGuest);
    const parsed = JSON.parse(raw) as Partial<ClientProfileSnapshot>;
    const base = createInitialClientProfile(sessionId, displayName, handle, isGuest);
    return {
      loadout: { ...base.loadout, ...(parsed.loadout || {}) },
      bio: parsed.bio ?? base.bio,
      progression: { ...base.progression, ...(parsed.progression || {}) },
      survivalMeters: parsed.survivalMeters
        ? { ...DEFAULT_SURVIVAL_METERS(), ...parsed.survivalMeters }
        : DEFAULT_SURVIVAL_METERS(),
      assignedLoftId: null, // Fresh room is assigned on every load-in
      savedLoftLayout: Array.isArray(parsed.savedLoftLayout) ? parsed.savedLoftLayout : [],
      savedRoomTemplate: parsed.savedRoomTemplate ?? null,
      savedOutfits: Array.isArray(parsed.savedOutfits) ? parsed.savedOutfits : [],
      ownedFurnitureIds: parsed.ownedFurnitureIds || base.ownedFurnitureIds,
      friends: (parsed.friends || []).filter((id) => !id.startsWith('npc_')),
      friendRequests: parsed.friendRequests || [],
      blockedIds: (parsed.blockedIds || []).filter((id) => !id.startsWith('npc_')),
      mutedIds: (parsed.mutedIds || []).filter((id) => !id.startsWith('npc_')),
      directMessages: (parsed.directMessages || []).filter(
        (m) => !m.fromId.startsWith('npc_') && !m.toId.startsWith('npc_'),
      ),
      notifications: parsed.notifications || [],
      transactions: parsed.transactions || base.transactions,
      activityLogs: parsed.activityLogs || base.activityLogs,
      reports: parsed.reports || [],
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings || {}),
        privacy: { ...DEFAULT_SETTINGS.privacy, ...(parsed.settings?.privacy || {}) },
        security: { ...DEFAULT_SETTINGS.security, ...(parsed.settings?.security || {}) },
        audio: { ...DEFAULT_SETTINGS.audio, ...(parsed.settings?.audio || {}) },
        voice: { ...DEFAULT_SETTINGS.voice, ...(parsed.settings?.voice || {}) },
        graphics: { ...DEFAULT_SETTINGS.graphics, ...(parsed.settings?.graphics || {}) },
        controls: { ...DEFAULT_SETTINGS.controls, ...(parsed.settings?.controls || {}) },
        notifications: {
          ...DEFAULT_SETTINGS.notifications,
          ...(parsed.settings?.notifications || {}),
        },
        accessibility: {
          ...DEFAULT_SETTINGS.accessibility,
          ...(parsed.settings?.accessibility || {}),
        },
      },
      lastLocation: parsed.lastLocation,
    };
  } catch {
    return createInitialClientProfile(sessionId, displayName, handle, isGuest);
  }
}

export function useFriendrWorld(currentRoomId: string, isWorldActive = true) {
  const tabId = useMemo(() => getOrCreateTabId(), []);
  const [authSession, setAuthSession] = useState<ActiveSessionAuth | null>(() =>
    loadSavedAuthSession(),
  );
  const [accounts, setAccounts] = useState<AuthAccountRecord[]>(() => loadAccounts());

  const sessionId = authSession?.accountId || tabId;

  const [sharedWorld, setSharedWorld] = useState<SharedWorldSnapshot>(() => loadSharedWorld());
  const [profile, setProfile] = useState<ClientProfileSnapshot>(() =>
    loadClientProfile(
      sessionId,
      undefined,
      undefined,
      authSession?.isGuest ?? false,
    ),
  );

  // Reload profile when sessionId switches (skip when guest upgrades in-place)
  const skipNextProfileReloadRef = useRef(false);
  useEffect(() => {
    if (skipNextProfileReloadRef.current) {
      skipNextProfileReloadRef.current = false;
      return;
    }
    setProfile(
      loadClientProfile(sessionId, undefined, undefined, authSession?.isGuest ?? false),
    );
  }, [sessionId, authSession?.isGuest]);

  const [remotePeers, setRemotePeers] = useState<Record<string, PeerAvatarState>>({});
  const [doorTransitEvents, setDoorTransitEvents] = useState<DoorTransitEvent[]>([]);
  const [incomingGiftOffers, setIncomingGiftOffers] = useState<PendingGiftOffer[]>([]);
  const [evacuationSignal, setEvacuationSignal] = useState<{
    buildingId: string;
    buildingName: string;
    reason: string;
    timestamp: number;
  } | null>(null);
  const [roomMessages, setRoomMessages] = useState<RoomChatMessage[]>([]);
  const [toastQueue, setToastQueue] = useState<
    { id: string; title: string; subtitle: string; tone: 'pink' | 'blue' | 'yellow' | 'red' }[]
  >([]);
  const [elevatorTransit, setElevatorTransit] = useState<Record<string, ElevatorTransitState>>(() => {
    const initWorld = loadSharedWorld();
    const out: Record<string, ElevatorTransitState> = {};
    for (const el of ELEVATORS) {
      out[el.id] = {
        floorId: initWorld.elevatorFloorMap[el.id] || el.stops[0],
        targetFloorId: null,
        isMoving: false,
        doorsOpen: false,
        passengerIds: [],
      };
    }
    return out;
  });

  // Build Mode Undo/Redo history per room
  const [furnitureHistory, setFurnitureHistory] = useState<{
    past: PlacedFurnitureItem[][];
    future: PlacedFurnitureItem[][];
  }>({ past: [], future: [] });

  useEffect(() => {
    setFurnitureHistory({ past: [], future: [] });
  }, [currentRoomId]);

  const channelRef = useRef<BroadcastChannel | null>(null);
  const localCoordsRef = useRef<{
    x: number;
    z: number;
    yaw: number;
    isMoving: boolean;
    isSitting: boolean;
  }>({
    x: 0,
    z: -30,
    yaw: 0,
    isMoving: false,
    isSitting: false,
  });
  const localVoiceRef = useRef<{ isTalking: boolean; voiceRange: VoiceRangeMode }>({
    isTalking: false,
    voiceRange: 'normal',
  });
  const localEmoteRef = useRef<{ emote: AvatarEmoteId | null; startedAt: number }>({
    emote: null,
    startedAt: 0,
  });

  const pushToast = useCallback(
    (title: string, subtitle: string, tone: 'pink' | 'blue' | 'yellow' | 'red' = 'blue') => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToastQueue((prev) => [...prev.slice(-2), { id, title, subtitle, tone }]);
      window.setTimeout(() => {
        setToastQueue((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    [],
  );

  const pushNotification = useCallback(
    (category: AppNotification['category'], title: string, body: string) => {
      const note: AppNotification = {
        id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        category,
        title,
        body,
        read: false,
        timestamp: Date.now(),
      };
      setProfile((prev) => ({
        ...prev,
        notifications: [note, ...prev.notifications].slice(0, 60),
      }));
    },
    [],
  );

  const updateSharedWorld = useCallback(
    (updater: (prev: SharedWorldSnapshot) => SharedWorldSnapshot) => {
      setSharedWorld((prev) => {
        const next = updater(prev);
        try {
          localStorage.setItem(SHARED_WORLD_KEY, JSON.stringify(next));
        } catch {
          // Ignore quota errors
        }
        channelRef.current?.postMessage({ type: 'world_sync', payload: next });
        return next;
      });
    },
    [],
  );

  // Persist registered user profile (never persist temporary guest profiles across logout)
  useEffect(() => {
    if (!authSession?.authenticated || authSession.isGuest) return;
    try {
      localStorage.setItem(`${CLIENT_PROFILE_KEY_PREFIX}${sessionId}`, JSON.stringify(profile));
    } catch {
      // Ignore storage error
    }
  }, [authSession?.authenticated, authSession?.isGuest, profile, sessionId]);

  const releaseOwnedRoomsForOwner = useCallback(
    (ownerId: string) => {
      updateSharedWorld((prev) => {
        let changed = false;
        const nextPerms = { ...prev.roomPermissions };
        const nextFurn = { ...prev.roomFurniture };
        for (const [roomId, perm] of Object.entries(prev.roomPermissions)) {
          if (perm?.ownerId === ownerId) {
            delete nextPerms[roomId];
            nextFurn[roomId] = [];
            changed = true;
          }
        }
        if (!changed) return prev;
        return {
          ...prev,
          roomPermissions: nextPerms,
          roomFurniture: nextFurn,
        };
      });
    },
    [updateSharedWorld],
  );

  // Sync account-level saved loft layout whenever furniture in the player's assigned room changes
  const syncSavedLoftLayout = useCallback((roomId: string, items: PlacedFurnitureItem[]) => {
    setProfile((prev) => {
      if (prev.assignedLoftId !== roomId) return prev;
      return {
        ...prev,
        savedLoftLayout: items,
      };
    });
  }, []);

  const checkUsernameAvailable = useCallback(
    (username: string): boolean => {
      const clean = username.trim().toLowerCase();
      if (clean.length < 3) return false;
      const takenAccount = accounts.some(
        (a) => a.handle.toLowerCase() === clean || a.username.toLowerCase() === clean,
      );
      const takenOnline = Object.values(remotePeers).some(
        (p) => p.loadout.handle.toLowerCase() === clean,
      );
      return !takenAccount && !takenOnline;
    },
    [accounts, remotePeers],
  );

  const signInAccount = useCallback(
    (identifier: string, password: string): { ok: boolean; error?: string } => {
      const clean = identifier.trim().toLowerCase();
      const latestAccounts = loadAccounts();
      const match = latestAccounts.find(
        (a) =>
          a.email.toLowerCase() === clean ||
          a.username.toLowerCase() === clean ||
          a.handle.toLowerCase() === clean,
      );
      if (!match) {
        return { ok: false, error: 'No account found with that email or username.' };
      }
      if (match.passwordHash !== password) {
        return { ok: false, error: 'Incorrect password. Please try again.' };
      }
      const nextAuth: ActiveSessionAuth = {
        accountId: match.id,
        isGuest: false,
        email: match.email,
        dob: match.dob,
        emailVerified: match.emailVerified,
        authenticated: true,
      };
      try {
        sessionStorage.setItem(ACTIVE_AUTH_KEY, JSON.stringify(nextAuth));
      } catch {
        // Ignore
      }
      setAuthSession(nextAuth);
      const loaded = loadClientProfile(match.id, match.username, match.handle, false);
      loaded.loadout.displayName = match.username;
      loaded.loadout.handle = match.handle;
      loaded.assignedLoftId = null; // Assign first free room fresh on every load-in
      // PDF Section 21: Hunger and thirst return to 100 and intox returns to 0 on fresh sign-in
      loaded.survivalMeters = DEFAULT_SURVIVAL_METERS();
      setProfile(loaded);
      return { ok: true };
    },
    [],
  );

  const createNewAccount = useCallback(
    (params: {
      username: string;
      email: string;
      password: string;
      dob: string;
      starterLoadout?: Partial<AvatarLoadout>;
    }): { ok: boolean; error?: string; accountId?: string } => {
      const cleanUser = params.username.trim();
      const cleanHandle = cleanUser.toLowerCase().replace(/[^a-z0-9_]/g, '_');
      const cleanEmail = params.email.trim().toLowerCase();
      const latestAccounts = loadAccounts();

      if (
        latestAccounts.some(
          (a) => a.handle.toLowerCase() === cleanHandle || a.email.toLowerCase() === cleanEmail,
        )
      ) {
        return { ok: false, error: 'Username or email is already registered.' };
      }

      const accId = `usr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const record: AuthAccountRecord = {
        id: accId,
        username: cleanUser,
        handle: cleanHandle,
        email: cleanEmail,
        passwordHash: params.password,
        dob: params.dob,
        isGuest: false,
        emailVerified: true,
        bio: 'Living at The Promenade.',
        createdAt: Date.now(),
      };
      const updated = [...latestAccounts, record];
      saveAccounts(updated);
      setAccounts(updated);

      const nextAuth: ActiveSessionAuth = {
        accountId: accId,
        isGuest: false,
        email: cleanEmail,
        dob: params.dob,
        emailVerified: true,
        authenticated: true,
      };
      try {
        sessionStorage.setItem(ACTIVE_AUTH_KEY, JSON.stringify(nextAuth));
      } catch {
        // Ignore
      }
      setAuthSession(nextAuth);

      const tier = computeAgeTier(params.dob, false, true);
      const initProfile = createInitialClientProfile(accId, cleanUser, cleanHandle, false, tier);
      if (params.starterLoadout) {
        initProfile.loadout = {
          ...initProfile.loadout,
          ...params.starterLoadout,
          displayName: cleanUser,
          handle: cleanHandle,
        };
      }
      initProfile.notifications.unshift({
        id: `notif_welcome_${Date.now()}`,
        category: 'account',
        title: 'Account & Email Verified',
        body: `Welcome to friendr, ${cleanUser}. Your first free Level 3+ loft is ready.`,
        read: false,
        timestamp: Date.now(),
      });
      setProfile(initProfile);
      try {
        localStorage.setItem(`${CLIENT_PROFILE_KEY_PREFIX}${accId}`, JSON.stringify(initProfile));
      } catch {
        // Ignore
      }
      return { ok: true, accountId: accId };
    },
    [],
  );

  // Convert active Guest session to a permanent account while keeping their assigned room & furniture layout!
  const upgradeGuestToAccount = useCallback(
    (params: {
      username: string;
      email: string;
      password: string;
      dob: string;
    }): { ok: boolean; error?: string; accountId?: string } => {
      const cleanUser = params.username.trim();
      const cleanHandle = cleanUser.toLowerCase().replace(/[^a-z0-9_]/g, '_');
      const cleanEmail = params.email.trim().toLowerCase();
      const latestAccounts = loadAccounts();

      if (
        latestAccounts.some(
          (a) => a.handle.toLowerCase() === cleanHandle || a.email.toLowerCase() === cleanEmail,
        )
      ) {
        return { ok: false, error: 'Username or email is already registered.' };
      }

      const oldGuestId = sessionId;
      const accId = `usr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const record: AuthAccountRecord = {
        id: accId,
        username: cleanUser,
        handle: cleanHandle,
        email: cleanEmail,
        passwordHash: params.password,
        dob: params.dob,
        isGuest: false,
        emailVerified: true,
        bio: profile.bio || 'Living at The Promenade.',
        createdAt: Date.now(),
      };
      const updated = [...latestAccounts, record];
      saveAccounts(updated);
      setAccounts(updated);

      // Preserve current room ownership & furniture layout under the new permanent account ID
      const activeLoftId = profile.assignedLoftId;
      const currentLoftFurniture = activeLoftId
        ? sharedWorld.roomFurniture[activeLoftId] || profile.savedLoftLayout
        : profile.savedLoftLayout;

      if (activeLoftId) {
        updateSharedWorld((prev) => {
          const existingPerm = prev.roomPermissions[activeLoftId];
          if (!existingPerm || existingPerm.ownerId !== oldGuestId) return prev;
          return {
            ...prev,
            roomPermissions: {
              ...prev.roomPermissions,
              [activeLoftId]: {
                ...existingPerm,
                ownerId: accId,
                ownerName: cleanUser,
              },
            },
          };
        });
      }

      const nextAuth: ActiveSessionAuth = {
        accountId: accId,
        isGuest: false,
        email: cleanEmail,
        dob: params.dob,
        emailVerified: true,
        authenticated: true,
      };
      try {
        sessionStorage.setItem(ACTIVE_AUTH_KEY, JSON.stringify(nextAuth));
      } catch {
        // Ignore
      }

      const upgradedProfile: ClientProfileSnapshot = {
        ...profile,
        loadout: {
          ...profile.loadout,
          displayName: cleanUser,
          handle: cleanHandle,
        },
        savedLoftLayout: currentLoftFurniture,
        notifications: [
          {
            id: `notif_upgrade_${Date.now()}`,
            category: 'account' as const,
            title: 'Guest Account Upgraded',
            body: activeLoftId
              ? `Your room (${activeLoftId}) and ${currentLoftFurniture.length} furniture piece(s) are now saved permanently to @${cleanHandle}.`
              : `Your profile is now saved permanently to @${cleanHandle}.`,
            read: false,
            timestamp: Date.now(),
          },
          ...profile.notifications,
        ].slice(0, 60),
      };

      skipNextProfileReloadRef.current = true;
      setAuthSession(nextAuth);
      setProfile(upgradedProfile);
      try {
        localStorage.setItem(
          `${CLIENT_PROFILE_KEY_PREFIX}${accId}`,
          JSON.stringify(upgradedProfile),
        );
      } catch {
        // Ignore
      }
      pushToast(
        'Permanent Account Created',
        activeLoftId
          ? `Loft ${activeLoftId} and your layout were preserved.`
          : 'Your guest progress is now saved.',
        'blue',
      );
      return { ok: true, accountId: accId };
    },
    [profile, pushToast, sessionId, sharedWorld.roomFurniture, updateSharedWorld],
  );

  const enterAsGuest = useCallback(
    (displayName: string, starterLoadout?: Partial<AvatarLoadout>) => {
      const guestId = `guest_${tabId.replace('tab_', '')}_${Date.now().toString(36).slice(-3)}`;
      const cleanName = displayName.trim() || `Guest ${guestId.slice(-3).toUpperCase()}`;
      const cleanHandle = `guest_${guestId.slice(-4).toLowerCase()}`;
      const nextAuth: ActiveSessionAuth = {
        accountId: guestId,
        isGuest: true,
        email: '',
        dob: undefined,
        emailVerified: false,
        authenticated: true,
      };
      try {
        sessionStorage.setItem(ACTIVE_AUTH_KEY, JSON.stringify(nextAuth));
      } catch {
        // Ignore
      }
      setAuthSession(nextAuth);
      const guestProfile = createInitialClientProfile(
        guestId,
        cleanName,
        cleanHandle,
        true,
        'Unverified',
      );
      if (starterLoadout) {
        guestProfile.loadout = {
          ...guestProfile.loadout,
          ...starterLoadout,
          displayName: cleanName,
          handle: cleanHandle,
        };
      }
      setProfile(guestProfile);
    },
    [tabId],
  );

  const signOut = useCallback(() => {
    // Release the player's room back to the free list and clear its furniture on logout
    releaseOwnedRoomsForOwner(sessionId);
    channelRef.current?.postMessage({ type: 'peer_bye', id: sessionId });
    try {
      sessionStorage.removeItem(ACTIVE_AUTH_KEY);
    } catch {
      // Ignore
    }
    setProfile((prev) => ({ ...prev, assignedLoftId: null }));
    setAuthSession(null);
  }, [releaseOwnedRoomsForOwner, sessionId]);

  const requestAccountDeletion = useCallback(() => {
    releaseOwnedRoomsForOwner(sessionId);
    if (authSession && !authSession.isGuest) {
      const latest = loadAccounts().filter((a) => a.id !== authSession.accountId);
      saveAccounts(latest);
      setAccounts(latest);
    }
    try {
      localStorage.removeItem(`${CLIENT_PROFILE_KEY_PREFIX}${sessionId}`);
    } catch {
      // Ignore
    }
    signOut();
  }, [authSession, releaseOwnedRoomsForOwner, sessionId, signOut]);

  const unlockAchievement = useCallback(
    (achievementId: string) => {
      const def = ACHIEVEMENTS_CATALOG.find((a) => a.id === achievementId);
      if (!def) return;
      setProfile((prev) => {
        if (prev.progression.unlockedAchievements.includes(achievementId)) return prev;
        const now = Date.now();
        pushToast(
          `Achievement: ${def.title}`,
          `+${def.rewardYuanzi} Yuanzi · +${def.rewardTongbao} Tongbao`,
          'yellow',
        );
        const newNotes: AppNotification[] = prev.settings.notifications.achievementAlerts
          ? (
              [
                {
                  id: `notif_ach_${now}`,
                  category: 'achievement',
                  title: `Unlocked: ${def.title}`,
                  body: `Earned +${def.rewardYuanzi} Yuanzi and +${def.rewardTongbao} Tongbao.`,
                  read: false,
                  timestamp: now,
                },
                ...prev.notifications,
              ] as AppNotification[]
            ).slice(0, 60)
          : prev.notifications;
        return {
          ...prev,
          progression: {
            ...prev.progression,
            pulse: prev.progression.pulse + 25,
            aura: prev.progression.aura + 15,
            yuanzi: prev.progression.yuanzi + def.rewardYuanzi,
            tongbao: prev.progression.tongbao + def.rewardTongbao,
            unlockedAchievements: [...prev.progression.unlockedAchievements, achievementId],
            achievementDates: { ...prev.progression.achievementDates, [achievementId]: now },
          },
          notifications: newNotes,
          transactions: (
            [
              {
                id: `tx_ach_yz_${now}`,
                currency: 'yuanzi',
                kind: 'earn',
                amount: def.rewardYuanzi,
                label: `Achievement: ${def.title}`,
                timestamp: now,
              },
              {
                id: `tx_ach_tb_${now}`,
                currency: 'tongbao',
                kind: 'earn',
                amount: def.rewardTongbao,
                label: `Achievement: ${def.title}`,
                timestamp: now,
              },
              ...prev.transactions,
            ] as WalletTransaction[]
          ).slice(0, 80),
          activityLogs: (
            [
              {
                id: `act_ach_p_${now}`,
                metric: 'pulse',
                delta: 25,
                reason: `Achievement unlocked: ${def.title}`,
                timestamp: now,
              },
              {
                id: `act_ach_a_${now}`,
                metric: 'aura',
                delta: 15,
                reason: `Reputation bonus: ${def.title}`,
                timestamp: now,
              },
              ...prev.activityLogs,
            ] as ActivityLogEntry[]
          ).slice(0, 80),
        };
      });
    },
    [pushToast],
  );

  // Fresh room assignment on every load-in: picks first free room of 140 (L3-R1 .. L9-R20)
  // Hydrates registered user's account-saved layout into their assigned room; guests start empty.
  const ensureAssignedLoft = useCallback((): string | null => {
    if (!authSession?.authenticated) return null;
    if (
      profile.assignedLoftId &&
      sharedWorld.roomPermissions[profile.assignedLoftId]?.ownerId === sessionId
    ) {
      return profile.assignedLoftId;
    }

    const latestWorld = loadSharedWorld();
    const firstFree = LOFT_ROOMS.find((loft) => {
      const perm = latestWorld.roomPermissions[loft.id];
      return !perm || perm.ownerId === sessionId;
    });
    if (!firstFree) return null;

    // Registered users restore their account-saved layout into whichever free room they received
    const hydratedLayout: PlacedFurnitureItem[] = !authSession.isGuest
      ? (profile.savedLoftLayout || []).map((item, idx) => ({
          ...item,
          instanceId: item.instanceId || `furn_saved_${Date.now()}_${idx}`,
        }))
      : [];

    setProfile((prev) => ({
      ...prev,
      assignedLoftId: firstFree.id,
    }));
    updateSharedWorld((prev) => {
      const nextPerms = { ...prev.roomPermissions };
      const nextFurn = { ...prev.roomFurniture };
      // Release any stale loft previously held by this sessionId
      for (const [rid, perm] of Object.entries(prev.roomPermissions)) {
        if (perm?.ownerId === sessionId && rid !== firstFree.id) {
          delete nextPerms[rid];
          nextFurn[rid] = [];
        }
      }
      nextPerms[firstFree.id] = {
        ownerId: sessionId,
        ownerName: profile.loadout.displayName,
        accessMode: 'open',
        allowlist: [],
      };
      nextFurn[firstFree.id] = hydratedLayout;
      return {
        ...prev,
        roomPermissions: nextPerms,
        roomFurniture: nextFurn,
      };
    });
    pushNotification(
      'room',
      `Loft ${firstFree.id} Assigned`,
      !authSession.isGuest && hydratedLayout.length > 0
        ? `Assigned fresh room ${firstFree.id} and restored your ${hydratedLayout.length} saved furniture piece(s).`
        : `Assigned first free room ${firstFree.id} on ${firstFree.floorId}. Starts empty until you decorate.`,
    );
    unlockAchievement('loft-owner');
    return firstFree.id;
  }, [
    authSession?.authenticated,
    authSession?.isGuest,
    profile.assignedLoftId,
    profile.loadout.displayName,
    profile.savedLoftLayout,
    pushNotification,
    sessionId,
    sharedWorld.roomPermissions,
    unlockAchievement,
    updateSharedWorld,
  ]);

  useEffect(() => {
    if (authSession?.authenticated && !profile.assignedLoftId) {
      ensureAssignedLoft();
    }
  }, [authSession?.authenticated, ensureAssignedLoft, profile.assignedLoftId]);

  useEffect(() => {
    if (isWorldActive && currentRoomId === 'L1') {
      unlockAchievement('first-arrival');
    }
  }, [currentRoomId, isWorldActive, unlockAchievement]);

  // Multi-client BroadcastChannel + localStorage sync
  useEffect(() => {
    const ch = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CHANNEL_NAME) : null;
    channelRef.current = ch;

    if (ch) {
      ch.onmessage = (ev) => {
        const msg = ev.data;
        if (!msg || typeof msg !== 'object') return;
        if (msg.type === 'peer_state' && msg.payload?.id !== sessionId) {
          const peer = msg.payload as PeerAvatarState;
          setRemotePeers((prev) => ({ ...prev, [peer.id]: peer }));
        } else if (msg.type === 'peer_bye' && msg.id) {
          setRemotePeers((prev) => {
            const next = { ...prev };
            delete next[msg.id];
            return next;
          });
        } else if (msg.type === 'room_chat' && msg.payload) {
          const chat = msg.payload as RoomChatMessage;
          setRoomMessages((prev) => [...prev.slice(-80), chat]);
        } else if (msg.type === 'direct_message' && msg.payload) {
          const dm = msg.payload as DirectMessage;
          if (dm.toId === sessionId || dm.fromId === sessionId) {
            setProfile((prev) => {
              if (prev.directMessages.some((d) => d.id === dm.id)) return prev;
              const addNotif: AppNotification[] =
                dm.toId === sessionId && prev.settings.notifications.dmAlerts
                  ? (
                      [
                        {
                          id: `notif_dm_${dm.id}`,
                          category: 'message',
                          title: `Message from ${dm.fromName}`,
                          body: dm.text,
                          read: false,
                          timestamp: dm.timestamp,
                        },
                        ...prev.notifications,
                      ] as AppNotification[]
                    ).slice(0, 60)
                  : prev.notifications;
              return {
                ...prev,
                directMessages: [...prev.directMessages, dm],
                notifications: addNotif,
              };
            });
            if (dm.toId === sessionId) {
              pushToast(`DM from ${dm.fromName}`, dm.text, 'pink');
            }
          }
        } else if (msg.type === 'friend_request' && msg.payload) {
          const req = msg.payload as FriendRequestRecord;
          if (req.toId === sessionId) {
            setProfile((prev) => {
              if (prev.friendRequests.some((r) => r.id === req.id)) return prev;
              return {
                ...prev,
                friendRequests: [req, ...prev.friendRequests],
                notifications: prev.settings.notifications.friendAlerts
                  ? (
                      [
                        {
                          id: `notif_fr_${req.id}`,
                          category: 'friend',
                          title: 'New Friend Request',
                          body: `${req.fromName} (@${req.fromHandle}) wants to connect.`,
                          read: false,
                          timestamp: Date.now(),
                        },
                        ...prev.notifications,
                      ] as AppNotification[]
                    ).slice(0, 60)
                  : prev.notifications,
              };
            });
            pushToast('Friend Request', `${req.fromName} sent you a friend request.`, 'pink');
          }
        } else if (msg.type === 'friend_response' && msg.payload) {
          const { requestId, fromId, toId, accepted, responderName } = msg.payload;
          if (fromId === sessionId || toId === sessionId) {
            setProfile((prev) => ({
              ...prev,
              friendRequests: prev.friendRequests.map((r) =>
                r.id === requestId ? { ...r, status: accepted ? 'accepted' : 'declined' } : r,
              ),
              friends: accepted
                ? Array.from(new Set([...prev.friends, fromId === sessionId ? toId : fromId]))
                : prev.friends,
            }));
            if (accepted && fromId === sessionId) {
              pushToast('Friend Added', `${responderName} accepted your friend request.`, 'blue');
            }
          }
        } else if (msg.type === 'peer_door_transit' && msg.payload?.peerId !== sessionId) {
          const evData = msg.payload as DoorTransitEvent;
          const cutoff = Date.now() - 3500;
          setDoorTransitEvents((prev) => [
            ...prev.filter((d) => d.timestamp > cutoff && !(d.peerId === evData.peerId && d.roomId === evData.roomId)),
            evData,
          ]);
          setRemotePeers((prev) => {
            const existing = prev[evData.peerId];
            if (!existing) return prev;
            return {
              ...prev,
              [evData.peerId]: { ...existing, doorTransit: evData },
            };
          });
        } else if (msg.type === 'item_gift_offer' && msg.payload) {
          const offer = msg.payload as PendingGiftOffer;
          if (offer.toId === sessionId) {
            setIncomingGiftOffers((prev) => {
              if (prev.some((o) => o.id === offer.id)) return prev;
              return [...prev, offer];
            });
            pushToast('Item Offered', `${offer.fromName} offers you ${offer.itemName}.`, 'pink');
          }
        } else if (msg.type === 'item_gift_response' && msg.payload) {
          const res = msg.payload as {
            offerId: string;
            fromId: string;
            toId: string;
            toName: string;
            catalogId: string;
            itemName: string;
            accepted: boolean;
          };
          if (res.fromId === sessionId) {
            if (res.accepted) {
              const now = Date.now();
              setProfile((prev) => {
                const idx = prev.ownedFurnitureIds.indexOf(res.catalogId);
                if (idx < 0) return prev;
                const nextOwned = [...prev.ownedFurnitureIds];
                nextOwned.splice(idx, 1);
                return {
                  ...prev,
                  ownedFurnitureIds: nextOwned,
                  progression: {
                    ...prev.progression,
                    aura: prev.progression.aura + 5,
                  },
                  activityLogs: (
                    [
                      {
                        id: `act_give_${now}`,
                        metric: 'aura',
                        delta: 5,
                        reason: `Gave ${res.itemName} to ${res.toName}`,
                        timestamp: now,
                      },
                      ...prev.activityLogs,
                    ] as ActivityLogEntry[]
                  ).slice(0, 80),
                };
              });
              pushToast('Gift Accepted', `${res.toName} accepted your ${res.itemName} (+5 Aura).`, 'pink');
            } else {
              pushToast('Offer Declined', `${res.toName} refused ${res.itemName}. Item stayed with you.`, 'blue');
            }
          }
        } else if (msg.type === 'building_evacuate' && msg.payload) {
          const ev = msg.payload as {
            buildingId: string;
            buildingName: string;
            actorId: string;
            reason: string;
          };
          if (ev.actorId !== sessionId) {
            setEvacuationSignal({
              buildingId: ev.buildingId,
              buildingName: ev.buildingName,
              reason: ev.reason,
              timestamp: Date.now(),
            });
          }
        } else if (msg.type === 'world_sync' && msg.payload) {
          setSharedWorld(msg.payload as SharedWorldSnapshot);
        }
      };
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key === SHARED_WORLD_KEY && e.newValue) {
        try {
          setSharedWorld(JSON.parse(e.newValue));
        } catch {
          // Ignore malformed JSON
        }
      } else if (e.key === ACCOUNTS_KEY) {
        setAccounts(loadAccounts());
      }
    };
    const onUnload = () => {
      ch?.postMessage({ type: 'peer_bye', id: sessionId });
      // Release held room & clear its furniture when the player closes/unloads the session
      try {
        const latest = loadSharedWorld();
        let changed = false;
        for (const [rid, perm] of Object.entries(latest.roomPermissions)) {
          if (perm?.ownerId === sessionId) {
            delete latest.roomPermissions[rid];
            latest.roomFurniture[rid] = [];
            changed = true;
          }
        }
        if (changed) {
          localStorage.setItem(SHARED_WORLD_KEY, JSON.stringify(latest));
          ch?.postMessage({ type: 'world_sync', payload: latest });
        }
      } catch {
        // Ignore unload storage errors
      }
    };

    window.addEventListener('storage', onStorage);
    window.addEventListener('beforeunload', onUnload);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('beforeunload', onUnload);
      ch?.close();
      channelRef.current = null;
    };
  }, [pushToast, sessionId]);

  useEffect(() => {
    if (!authSession?.authenticated) return;

    const publish = () => {
      const c = localCoordsRef.current;
      const v = localVoiceRef.current;
      const em = localEmoteRef.current;
      const state: PeerAvatarState = {
        id: sessionId,
        isGuest: authSession.isGuest,
        roomId: isWorldActive ? currentRoomId : 'OFF-WORLD',
        x: c.x,
        z: c.z,
        yaw: c.yaw,
        isMoving: c.isMoving,
        isSitting: c.isSitting,
        activeEmote: em.emote,
        emoteStartedAt: em.startedAt,
        isTalking: v.isTalking,
        voiceRange: v.voiceRange,
        loadout: profile.loadout,
        bio: profile.bio,
        publicProfile: profile.settings.privacy.publicProfile,
        allowDmsFrom: profile.settings.privacy.allowDmsFrom,
        unlockedAchievements: profile.progression.unlockedAchievements,
        aura: profile.progression.aura,
        pulse: profile.progression.pulse,
        streaks: profile.progression.streaks,
        verified: profile.progression.verified,
        updatedAt: Date.now(),
      };
      channelRef.current?.postMessage({ type: 'peer_state', payload: state });
    };

    publish();
    const timer = window.setInterval(() => {
      publish();
      const cutoff = Date.now() - 4000;
      setRemotePeers((prev) => {
        let changed = false;
        const next: Record<string, PeerAvatarState> = {};
        for (const [id, peer] of Object.entries(prev)) {
          if (peer.updatedAt > cutoff) next[id] = peer;
          else changed = true;
        }
        return changed ? next : prev;
      });
    }, 240);

    return () => window.clearInterval(timer);
  }, [
    authSession?.authenticated,
    authSession?.isGuest,
    currentRoomId,
    isWorldActive,
    profile.bio,
    profile.loadout,
    profile.progression,
    profile.settings.privacy.allowDmsFrom,
    profile.settings.privacy.publicProfile,
    sessionId,
  ]);

  const allOtherPeers = useMemo(() => {
    const blocked = new Set(profile.blockedIds);
    return Object.values(remotePeers).filter((p) => !blocked.has(p.id));
  }, [profile.blockedIds, remotePeers]);

  const peersInCurrentRoom = useMemo(
    () => allOtherPeers.filter((p) => p.roomId === currentRoomId),
    [allOtherPeers, currentRoomId],
  );

  // Directory of real accounts + live online tabs for Player Search (VIEW 33)
  const searchablePlayers = useMemo(() => {
    const map = new Map<
      string,
      {
        id: string;
        displayName: string;
        handle: string;
        online: boolean;
        roomId?: string;
        verified: boolean;
        accentColor: string;
        peer?: PeerAvatarState;
      }
    >();
    for (const acc of accounts) {
      if (acc.id === sessionId || profile.blockedIds.includes(acc.id)) continue;
      map.set(acc.id, {
        id: acc.id,
        displayName: acc.username,
        handle: acc.handle,
        online: false,
        verified: acc.emailVerified,
        accentColor: '#9D7CF4',
      });
    }
    for (const peer of allOtherPeers) {
      map.set(peer.id, {
        id: peer.id,
        displayName: peer.loadout.displayName,
        handle: peer.loadout.handle,
        online: true,
        roomId: peer.roomId !== 'OFF-WORLD' ? peer.roomId : undefined,
        verified: peer.verified,
        accentColor: peer.loadout.accentColor,
        peer,
      });
    }
    return Array.from(map.values());
  }, [accounts, allOtherPeers, profile.blockedIds, sessionId]);

  const getRoomOccupancy = useCallback(
    (roomId: string): number => {
      let count = isWorldActive && currentRoomId === roomId ? 1 : 0;
      for (const p of allOtherPeers) {
        if (p.roomId === roomId) count += 1;
      }
      return count;
    },
    [allOtherPeers, currentRoomId, isWorldActive],
  );

  const ageTier: AgeTier = useMemo(
    () => computeAgeTier(authSession?.dob, authSession?.isGuest, authSession?.emailVerified),
    [authSession?.dob, authSession?.emailVerified, authSession?.isGuest],
  );

  // PDF Section 21: Hunger (-1/108s), Thirst (-1/54s), Intox (-1/180s) live tick while in world
  useEffect(() => {
    if (!authSession?.authenticated || !isWorldActive) return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      setProfile((prev) => {
        const m = prev.survivalMeters || DEFAULT_SURVIVAL_METERS();
        const dtSec = Math.max(0, Math.min(30, (now - m.lastTickAt) / 1000));
        if (dtSec < 0.5) return prev;
        const nextHunger = Math.max(0, m.hunger - dtSec / 108);
        const nextThirst = Math.max(0, m.thirst - dtSec / 54);
        const nextIntox = Math.max(0, m.intox - dtSec / 180);
        return {
          ...prev,
          survivalMeters: {
            hunger: nextHunger,
            thirst: nextThirst,
            intox: nextIntox,
            lastTickAt: now,
          },
        };
      });
    }, 3000);
    return () => window.clearInterval(timer);
  }, [authSession?.authenticated, isWorldActive]);

  // Periodically prune expired temporary speaking grants in the current player building
  useEffect(() => {
    if (!currentRoomId.startsWith('BLDG-')) return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      let needsPrune = false;
      for (const b of Object.values(sharedWorld.playerBuildings)) {
        for (const sp of b.spaces) {
          if (
            sp.commSettings.tempSpeakingGrants.some(
              (g) => g.expiresAt !== null && g.expiresAt <= now,
            )
          ) {
            needsPrune = true;
            break;
          }
        }
        if (needsPrune) break;
      }
      if (!needsPrune) return;
      updateSharedWorld((prev) => {
        const nextBuildings: Record<string, PlayerBuildingRecord> = { ...prev.playerBuildings };
        for (const [bid, b] of Object.entries(prev.playerBuildings)) {
          let bChanged = false;
          const nextSpaces = b.spaces.map((sp) => {
            const filtered = sp.commSettings.tempSpeakingGrants.filter(
              (g) => g.expiresAt === null || g.expiresAt > now,
            );
            if (filtered.length !== sp.commSettings.tempSpeakingGrants.length) {
              bChanged = true;
              return {
                ...sp,
                commSettings: { ...sp.commSettings, tempSpeakingGrants: filtered },
              };
            }
            return sp;
          });
          if (bChanged) {
            nextBuildings[bid] = { ...b, spaces: nextSpaces };
          }
        }
        return { ...prev, playerBuildings: nextBuildings };
      });
    }, 5000);
    return () => window.clearInterval(timer);
  }, [currentRoomId, sharedWorld.playerBuildings, updateSharedWorld]);

  const getBuildingOccupancy = useCallback(
    (buildingId: string): number => {
      const bldg = sharedWorld.playerBuildings[buildingId];
      if (!bldg) return 0;
      const spaceIds = new Set(bldg.spaces.map((s) => s.id));
      let count = isWorldActive && spaceIds.has(currentRoomId) ? 1 : 0;
      for (const p of allOtherPeers) {
        if (spaceIds.has(p.roomId)) count += 1;
      }
      return count;
    },
    [allOtherPeers, currentRoomId, isWorldActive, sharedWorld.playerBuildings],
  );

  const canEnterRoom = useCallback(
    (roomId: string): { allowed: boolean; reason?: string } => {
      // Enforce Age & Safety gate on Level 2 North Wing (Casino / 21+ VIP Entertainment Lounge)
      if (roomId === 'L2-NORTH-WING' && ageTier !== 'Verified 21+') {
        return {
          allowed: false,
          reason: `L2 North Wing Entertainment & Casino Lounge requires Verified 21+ status (your status: ${ageTier}).`,
        };
      }

      // Player-owned building checks (Sections 36 & 37)
      if (roomId.startsWith('BLDG-')) {
        const bldg = Object.values(sharedWorld.playerBuildings).find((b) =>
          b.spaces.some((s) => s.id === roomId),
        );
        if (!bldg) {
          return { allowed: false, reason: 'This building is no longer available.' };
        }
        const space = bldg.spaces.find((s) => s.id === roomId)!;
        const canBuildOrManage =
          bldg.ownerId === sessionId ||
          hasBuildingPermission(bldg, sessionId, 'construction') ||
          hasBuildingPermission(bldg, sessionId, 'buildingSettings');

        if (bldg.status !== 'LIVE' && !canBuildOrManage) {
          return {
            allowed: false,
            reason: `${bldg.name} is currently ${bldg.status.toLowerCase()} and closed to visitors.`,
          };
        }
        if (bldg.visibility === 'PRIVATE' && !canAccessPrivateBuilding(bldg, sessionId)) {
          return {
            allowed: false,
            reason: `${bldg.name} is a private location. Request access or wait for an invite.`,
          };
        }

        // Check building-wide total capacity if entering from outside the building
        const alreadyInBuilding = bldg.spaces.some((s) => s.id === currentRoomId);
        if (!alreadyInBuilding) {
          const bldgOcc = getBuildingOccupancy(bldg.id);
          if (bldgOcc >= bldg.totalCapacity) {
            return {
              allowed: false,
              reason: 'THIS ROOM IS CURRENTLY FULL.',
            };
          }
        }

        // Check individual room capacity (exact PDF Section 36 message!)
        const spaceOcc = getRoomOccupancy(space.id);
        if (currentRoomId !== space.id && spaceOcc >= space.capacity) {
          return {
            allowed: false,
            reason: 'THIS ROOM IS CURRENTLY FULL.',
          };
        }
        return { allowed: true };
      }

      // Enforce real elevator rule: can only board an elevator car when it is on your current floor and doors are open
      if (roomId.startsWith('ELEV-') && !currentRoomId.startsWith('ELEV-')) {
        const elevId = roomId.replace('ELEV-', '');
        const currentSpec = getRoomShell(
          currentRoomId,
          sharedWorld.elevatorFloorMap,
          sharedWorld.playerBuildings,
        );
        const liftFloor = sharedWorld.elevatorFloorMap[elevId];
        const tr = elevatorTransit[elevId];
        if (tr?.isMoving) {
          return {
            allowed: false,
            reason: `Lift ${elevId} is in transit (currently at ${liftFloor || tr.floorId}). Wait for doors to open.`,
          };
        }
        if (liftFloor && liftFloor !== currentSpec.floorId) {
          return {
            allowed: false,
            reason: `Lift ${elevId} is currently on ${liftFloor}. Double-tap the door to call it first.`,
          };
        }
        if (!tr?.doorsOpen) {
          return {
            allowed: false,
            reason: `Lift ${elevId} doors are closed. Double-tap the door to open.`,
          };
        }
      }

      const spec = getRoomShell(
        roomId,
        sharedWorld.elevatorFloorMap,
        sharedWorld.playerBuildings,
      );
      const occupancy = getRoomOccupancy(roomId);
      if (currentRoomId !== roomId && occupancy >= spec.capacity) {
        return {
          allowed: false,
          reason: 'THIS ROOM IS CURRENTLY FULL.',
        };
      }

      const perm = sharedWorld.roomPermissions[roomId];
      if (!perm || perm.ownerId === sessionId) return { allowed: true };

      if (perm.accessMode === 'locked') {
        return {
          allowed: false,
          reason: `${roomId} is locked by ${perm.ownerName}.`,
        };
      }
      if (perm.accessMode === 'friends') {
        const isAllowed =
          profile.friends.includes(perm.ownerId) || perm.allowlist.includes(sessionId);
        if (!isAllowed) {
          return {
            allowed: false,
            reason: `${roomId} is Friends Only (${perm.ownerName}).`,
          };
        }
      }
      return { allowed: true };
    },
    [
      ageTier,
      currentRoomId,
      elevatorTransit,
      getBuildingOccupancy,
      getRoomOccupancy,
      profile.friends,
      sessionId,
      sharedWorld.elevatorFloorMap,
      sharedWorld.playerBuildings,
      sharedWorld.roomPermissions,
    ],
  );

  const transitTimersRef = useRef<Record<string, number>>({});
  const doorAutoCloseTimersRef = useRef<Record<string, number>>({});
  const ELEVATOR_DOOR_AUTO_CLOSE_MS = 6500;

  const clearElevatorAutoClose = useCallback((elevatorId: string) => {
    const existing = doorAutoCloseTimersRef.current[elevatorId];
    if (existing) {
      window.clearTimeout(existing);
      delete doorAutoCloseTimersRef.current[elevatorId];
    }
  }, []);

  const scheduleElevatorAutoClose = useCallback(
    (elevatorId: string, delayMs = ELEVATOR_DOOR_AUTO_CLOSE_MS) => {
      clearElevatorAutoClose(elevatorId);
      doorAutoCloseTimersRef.current[elevatorId] = window.setTimeout(() => {
        delete doorAutoCloseTimersRef.current[elevatorId];
        setElevatorTransit((prev) => {
          const cur = prev[elevatorId];
          if (!cur || cur.isMoving || !cur.doorsOpen) return prev;
          return {
            ...prev,
            [elevatorId]: {
              ...cur,
              doorsOpen: false,
            },
          };
        });
      }, delayMs);
    },
    [clearElevatorAutoClose],
  );

  const openElevatorDoors = useCallback(
    (elevatorId: string) => {
      const el = ELEVATORS.find((e) => e.id === elevatorId);
      if (!el) return;
      const currentFloor = sharedWorld.elevatorFloorMap[elevatorId] || el.stops[0];
      setElevatorTransit((prev) => {
        const cur = prev[elevatorId];
        if (cur?.isMoving) return prev;
        return {
          ...prev,
          [elevatorId]: {
            floorId: currentFloor,
            targetFloorId: null,
            isMoving: false,
            doorsOpen: true,
            passengerIds: cur?.passengerIds?.length ? cur.passengerIds : [sessionId],
          },
        };
      });
      scheduleElevatorAutoClose(elevatorId);
    },
    [scheduleElevatorAutoClose, sessionId, sharedWorld.elevatorFloorMap],
  );

  // Ensure elevator doors also auto-close after stepping inside the car
  useEffect(() => {
    if (!currentRoomId.startsWith('ELEV-')) return;
    const elevId = currentRoomId.replace('ELEV-', '');
    const tr = elevatorTransit[elevId];
    if (tr && !tr.isMoving && tr.doorsOpen && !doorAutoCloseTimersRef.current[elevId]) {
      scheduleElevatorAutoClose(elevId, ELEVATOR_DOOR_AUTO_CLOSE_MS);
    }
  }, [currentRoomId, elevatorTransit, scheduleElevatorAutoClose]);

  const dispatchElevator = useCallback(
    (elevatorId: string, destination: FloorId) => {
      const el = ELEVATORS.find((e) => e.id === elevatorId);
      if (!el || !el.stops.includes(destination)) return;

      const currentFloor = sharedWorld.elevatorFloorMap[elevatorId] || el.stops[0];
      if (currentFloor === destination) {
        openElevatorDoors(elevatorId);
        return;
      }

      clearElevatorAutoClose(elevatorId);
      if (transitTimersRef.current[elevatorId]) {
        window.clearInterval(transitTimersRef.current[elevatorId]);
      }

      const startIdx = FLOOR_ORDER.indexOf(currentFloor);
      const endIdx = FLOOR_ORDER.indexOf(destination);
      const dir = endIdx > startIdx ? 1 : -1;
      let cursorIdx = startIdx;

      setElevatorTransit((prev) => ({
        ...prev,
        [elevatorId]: {
          floorId: currentFloor,
          targetFloorId: destination,
          isMoving: true,
          doorsOpen: false,
          passengerIds: [sessionId],
        },
      }));

      transitTimersRef.current[elevatorId] = window.setInterval(() => {
        cursorIdx += dir;
        const stepFloor = FLOOR_ORDER[cursorIdx];
        updateSharedWorld((prev) => ({
          ...prev,
          elevatorFloorMap: {
            ...prev.elevatorFloorMap,
            [elevatorId]: stepFloor,
          },
        }));

        const arrived = cursorIdx === endIdx;
        setElevatorTransit((prev) => ({
          ...prev,
          [elevatorId]: {
            floorId: stepFloor,
            targetFloorId: arrived ? null : destination,
            isMoving: !arrived,
            doorsOpen: arrived,
            passengerIds: [sessionId],
          },
        }));

        if (arrived) {
          window.clearInterval(transitTimersRef.current[elevatorId]);
          delete transitTimersRef.current[elevatorId];
          scheduleElevatorAutoClose(elevatorId);
          if (destination === 'R') {
            unlockAchievement('skyline-rider');
          }
        }
      }, 480);
    },
    [
      clearElevatorAutoClose,
      openElevatorDoors,
      scheduleElevatorAutoClose,
      sessionId,
      sharedWorld.elevatorFloorMap,
      unlockAchievement,
      updateSharedWorld,
    ],
  );

  useEffect(() => {
    const timers = transitTimersRef.current;
    const doorTimers = doorAutoCloseTimersRef.current;
    return () => {
      Object.values(timers).forEach((t) => window.clearInterval(t));
      Object.values(doorTimers).forEach((t) => window.clearTimeout(t));
    };
  }, []);

  // Save player floor & location, NEVER restoring inside a closed elevator car (Section 9)
  const savePlayerLocation = useCallback(
    (roomId: string, x: number, z: number) => {
      if (roomId.startsWith('ELEV-')) return;
      const spec = getRoomShell(
        roomId,
        sharedWorld.elevatorFloorMap,
        sharedWorld.playerBuildings,
      );
      setProfile((prev) => {
        const prevLoc = prev.lastLocation;
        if (
          prevLoc &&
          prevLoc.roomId === roomId &&
          Math.abs(prevLoc.x - x) < 0.4 &&
          Math.abs(prevLoc.z - z) < 0.4
        ) {
          return prev;
        }
        return {
          ...prev,
          lastLocation: {
            roomId,
            floorId: spec.floorId,
            x: Math.round(x * 100) / 100,
            z: Math.round(z * 100) / 100,
          },
        };
      });
    },
    [sharedWorld.elevatorFloorMap, sharedWorld.playerBuildings],
  );

  // Resolve valid restore room on entry: never restores inside a closed lift or locked/stale room
  const resolveEntryLocation = useCallback(
    (preferredRoomId?: string): { roomId: string; x: number; z: number } => {
      const assigned = profile.assignedLoftId;
      const fallbackRoom = assigned || 'L1';
      const fallbackCoords = assigned ? { x: 0, z: 1.5 } : { x: 0, z: -24 };

      const candidate = preferredRoomId || profile.lastLocation?.roomId;
      if (!candidate || candidate.startsWith('ELEV-')) {
        return { roomId: fallbackRoom, ...fallbackCoords };
      }

      // If candidate is a residential loft that is NOT the player's currently assigned room, check permissions
      const isLoft = LOFT_ROOMS.some((l) => l.id === candidate);
      if (isLoft && candidate !== assigned) {
        const perm = sharedWorld.roomPermissions[candidate];
        if (!perm || perm.accessMode !== 'open') {
          return { roomId: fallbackRoom, ...fallbackCoords };
        }
      }

      const access = canEnterRoom(candidate);
      if (!access.allowed) {
        return { roomId: fallbackRoom, ...fallbackCoords };
      }

      if (profile.lastLocation && profile.lastLocation.roomId === candidate) {
        return {
          roomId: candidate,
          x: profile.lastLocation.x,
          z: profile.lastLocation.z,
        };
      }
      return {
        roomId: candidate,
        x: 0,
        z: isLoft ? 1.5 : -24,
      };
    },
    [canEnterRoom, profile.assignedLoftId, profile.lastLocation, sharedWorld.roomPermissions],
  );

  const updateLocalTransform = useCallback(
    (x: number, z: number, yaw: number, isMoving: boolean, isSitting = false) => {
      localCoordsRef.current = { x, z, yaw, isMoving, isSitting };
    },
    [],
  );

  const notifyDoorTransit = useCallback(
    (event: Omit<DoorTransitEvent, 'peerId' | 'timestamp'>) => {
      const payload: DoorTransitEvent = {
        ...event,
        peerId: sessionId,
        timestamp: Date.now(),
      };
      channelRef.current?.postMessage({ type: 'peer_door_transit', payload });
    },
    [sessionId],
  );

  const updateLocalVoice = useCallback(
    (isTalking: boolean, voiceRange: VoiceRangeMode) => {
      localVoiceRef.current = { isTalking, voiceRange };
      if (isTalking) unlockAchievement('social-voice');
    },
    [unlockAchievement],
  );

  const updateLocalEmote = useCallback((emote: AvatarEmoteId | null, startedAt: number) => {
    localEmoteRef.current = { emote, startedAt };
  }, []);

  const updateLoadout = useCallback(
    (patch: Partial<AvatarLoadout>) => {
      setProfile((prev) => ({
        ...prev,
        loadout: { ...prev.loadout, ...patch },
      }));
      unlockAchievement('wardrobe-refresh');
    },
    [unlockAchievement],
  );

  const saveCurrentOutfit = useCallback(
    (name: string) => {
      const cleanName = name.trim() || `Look ${profile.savedOutfits.length + 1}`;
      const { displayName: _dn, handle: _h, ...outfitOnly } = profile.loadout;
      const record: SavedOutfitRecord = {
        id: `outfit_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        name: cleanName,
        loadout: outfitOnly,
        createdAt: Date.now(),
      };
      setProfile((prev) => ({
        ...prev,
        savedOutfits: [record, ...prev.savedOutfits].slice(0, 16),
      }));
      pushToast('Outfit Saved', `Saved "${cleanName}" to your Wardrobe.`, 'pink');
    },
    [profile.loadout, profile.savedOutfits.length, pushToast],
  );

  const applySavedOutfit = useCallback(
    (outfitId: string) => {
      const found = profile.savedOutfits.find((o) => o.id === outfitId);
      if (!found) return;
      setProfile((prev) => ({
        ...prev,
        loadout: {
          ...prev.loadout,
          ...found.loadout,
        },
      }));
      pushToast('Outfit Applied', `Wearing "${found.name}".`, 'blue');
    },
    [profile.savedOutfits, pushToast],
  );

  const deleteSavedOutfit = useCallback((outfitId: string) => {
    setProfile((prev) => ({
      ...prev,
      savedOutfits: prev.savedOutfits.filter((o) => o.id !== outfitId),
    }));
  }, []);

  const updateBio = useCallback((bio: string) => {
    setProfile((prev) => ({ ...prev, bio }));
  }, []);

  const updateSettings = useCallback((updater: (prev: AppSettingsState) => AppSettingsState) => {
    setProfile((prev) => ({ ...prev, settings: updater(prev.settings) }));
  }, []);

  const setRoomAccessMode = useCallback(
    (roomId: string, accessMode: RoomAccessMode) => {
      if (authSession?.isGuest && accessMode === 'locked') {
        pushToast(
          'Guest Restriction',
          'Create a full account to lock your personal loft.',
          'red',
        );
        return;
      }
      updateSharedWorld((prev) => {
        const cur = prev.roomPermissions[roomId] || {
          ownerId: sessionId,
          ownerName: profile.loadout.displayName,
          accessMode: 'open',
          allowlist: [],
        };
        if (cur.ownerId !== sessionId) return prev;
        return {
          ...prev,
          roomPermissions: {
            ...prev.roomPermissions,
            [roomId]: { ...cur, accessMode },
          },
        };
      });
    },
    [authSession?.isGuest, profile.loadout.displayName, pushToast, sessionId, updateSharedWorld],
  );

  const canPlaceFurnitureInRoom = useCallback(
    (roomId: string): boolean => {
      if (roomId.startsWith('ELEV-')) return false;
      if (roomId.startsWith('BLDG-')) {
        const bldg = Object.values(sharedWorld.playerBuildings).find((b) =>
          b.spaces.some((s) => s.id === roomId),
        );
        if (!bldg) return false;
        // PDF Section 36: Cannot edit structural/building layout while LIVE; take offline first
        if (bldg.status === 'LIVE') return false;
        return hasBuildingPermission(bldg, sessionId, 'furnitureEditing');
      }
      const perm = sharedWorld.roomPermissions[roomId];
      if (!perm) return roomId === profile.assignedLoftId || !roomId.includes('-R');
      return perm.ownerId === sessionId;
    },
    [profile.assignedLoftId, sessionId, sharedWorld.playerBuildings, sharedWorld.roomPermissions],
  );

  const buyFurnitureItem = useCallback(
    (catalogId: string): boolean => {
      const item = FURNITURE_BY_ID[catalogId];
      if (!item) return false;
      if (
        profile.progression.yuanzi < item.yuanziPrice ||
        profile.progression.tongbao < item.tongbaoPrice
      ) {
        pushToast(
          'Insufficient Funds',
          `Need ${item.yuanziPrice} Yuanzi / ${item.tongbaoPrice} Tongbao.`,
          'red',
        );
        return false;
      }
      const now = Date.now();
      setProfile((prev) => {
        const txs: WalletTransaction[] = [];
        if (item.yuanziPrice > 0) {
          txs.push({
            id: `tx_buy_yz_${now}`,
            currency: 'yuanzi',
            kind: 'spend',
            amount: item.yuanziPrice,
            label: `Purchased ${item.name}`,
            timestamp: now,
          });
        }
        if (item.tongbaoPrice > 0) {
          txs.push({
            id: `tx_buy_tb_${now}`,
            currency: 'tongbao',
            kind: 'spend',
            amount: item.tongbaoPrice,
            label: `Purchased ${item.name}`,
            timestamp: now,
          });
        }
        return {
          ...prev,
          progression: {
            ...prev.progression,
            yuanzi: prev.progression.yuanzi - item.yuanziPrice,
            tongbao: prev.progression.tongbao - item.tongbaoPrice,
            pulse: prev.progression.pulse + 10,
          },
          ownedFurnitureIds: [...prev.ownedFurnitureIds, catalogId],
          transactions: [...txs, ...prev.transactions].slice(0, 80),
          activityLogs: (
            [
              {
                id: `act_buy_${now}`,
                metric: 'pulse',
                delta: 10,
                reason: `Purchased ${item.name} in Marketplace`,
                timestamp: now,
              },
              ...prev.activityLogs,
            ] as ActivityLogEntry[]
          ).slice(0, 80),
        };
      });
      pushToast('Purchased', `${item.name} added to inventory.`, 'blue');
      return true;
    },
    [profile.progression.tongbao, profile.progression.yuanzi, pushToast],
  );

  // PDF Section 21 #7: Give shows the item to nearest player; stays with owner until recipient accepts!
  const giveFurnitureItem = useCallback(
    (catalogId: string, recipient: PeerAvatarState): boolean => {
      const item = FURNITURE_BY_ID[catalogId];
      if (!item) return false;
      if (!profile.ownedFurnitureIds.includes(catalogId)) {
        pushToast('Not in Inventory', `You do not have ${item.name} to give.`, 'red');
        return false;
      }

      const now = Date.now();
      const offer: PendingGiftOffer = {
        id: `offer_${now}_${Math.random().toString(36).slice(2, 6)}`,
        fromId: sessionId,
        fromName: profile.loadout.displayName,
        toId: recipient.id,
        toName: recipient.loadout.displayName,
        catalogId,
        itemName: item.name,
        timestamp: now,
      };

      channelRef.current?.postMessage({
        type: 'item_gift_offer',
        payload: offer,
      });

      pushToast(
        'Offer Sent',
        `Offered ${item.name} to ${recipient.loadout.displayName}. Waiting for acceptance.`,
        'pink',
      );
      return true;
    },
    [profile.loadout.displayName, profile.ownedFurnitureIds, pushToast, sessionId],
  );

  const respondToGiftOffer = useCallback(
    (offerId: string, accepted: boolean) => {
      const offer = incomingGiftOffers.find((o) => o.id === offerId);
      if (!offer) return;
      setIncomingGiftOffers((prev) => prev.filter((o) => o.id !== offerId));

      if (accepted) {
        setProfile((prev) => ({
          ...prev,
          ownedFurnitureIds: [...prev.ownedFurnitureIds, offer.catalogId],
          notifications: (
            [
              {
                id: `notif_gift_${offer.id}`,
                category: 'social',
                title: `Gift from ${offer.fromName}`,
                body: `You accepted ${offer.itemName} from ${offer.fromName}.`,
                read: false,
                timestamp: Date.now(),
              },
              ...prev.notifications,
            ] as AppNotification[]
          ).slice(0, 60),
        }));
        pushToast('Gift Accepted', `Received ${offer.itemName} from ${offer.fromName}.`, 'pink');
      } else {
        pushToast('Gift Refused', `Declined ${offer.itemName} from ${offer.fromName}.`, 'blue');
      }

      channelRef.current?.postMessage({
        type: 'item_gift_response',
        payload: {
          offerId: offer.id,
          fromId: offer.fromId,
          toId: sessionId,
          toName: profile.loadout.displayName,
          catalogId: offer.catalogId,
          itemName: offer.itemName,
          accepted,
        },
      });
    },
    [incomingGiftOffers, profile.loadout.displayName, pushToast, sessionId],
  );

  const useConsumableItem = useCallback(
    (catalogId: string): boolean => {
      const item = FURNITURE_BY_ID[catalogId];
      if (!item || !item.consumable) return false;
      if (!profile.ownedFurnitureIds.includes(catalogId)) {
        pushToast('Not in Inventory', `You do not have ${item.name} left.`, 'red');
        return false;
      }

      const now = Date.now();
      const verb = item.consumeVerb || 'Used';
      const hungerAdd = item.hungerBoost || 0;
      const thirstAdd = item.thirstBoost || 0;
      const intoxAdd = item.intoxBoost || 0;

      setProfile((prev) => {
        const idx = prev.ownedFurnitureIds.indexOf(catalogId);
        if (idx < 0) return prev;
        const nextOwned = [...prev.ownedFurnitureIds];
        nextOwned.splice(idx, 1);
        const curMeters = prev.survivalMeters || DEFAULT_SURVIVAL_METERS();
        return {
          ...prev,
          ownedFurnitureIds: nextOwned,
          survivalMeters: {
            hunger: Math.min(100, curMeters.hunger + hungerAdd),
            thirst: Math.min(100, curMeters.thirst + thirstAdd),
            intox: Math.min(100, curMeters.intox + intoxAdd),
            lastTickAt: now,
          },
          progression: {
            ...prev.progression,
            pulse: prev.progression.pulse + 5,
          },
          activityLogs: (
            [
              {
                id: `act_use_${now}`,
                metric: 'pulse',
                delta: 5,
                reason: `${verb} ${item.name}`,
                timestamp: now,
              },
              ...prev.activityLogs,
            ] as ActivityLogEntry[]
          ).slice(0, 80),
        };
      });

      const effects: string[] = [];
      if (hungerAdd > 0) effects.push(`+${hungerAdd} Hunger`);
      if (thirstAdd > 0) effects.push(`+${thirstAdd} Thirst`);
      if (intoxAdd > 0) effects.push(`+${intoxAdd} Intox`);
      pushToast(
        item.name,
        `${verb} ${item.name}${effects.length ? ` (${effects.join(' · ')})` : ''}.`,
        'blue',
      );
      return true;
    },
    [profile.ownedFurnitureIds, pushToast],
  );

  const pushHistorySnapshot = useCallback((snapshot: PlacedFurnitureItem[]) => {
    setFurnitureHistory((prev) => ({
      past: [...prev.past.slice(-19), snapshot],
      future: [],
    }));
  }, []);

  const placeFurnitureInRoom = useCallback(
    (roomId: string, catalogId: string, x: number, z: number, rotationDeg: number): boolean => {
      const spec = getRoomShell(
        roomId,
        sharedWorld.elevatorFloorMap,
        sharedWorld.playerBuildings,
      );
      const item = FURNITURE_BY_ID[catalogId];
      if (!item) return false;

      if (roomId.startsWith('BLDG-')) {
        const bldg = Object.values(sharedWorld.playerBuildings).find((b) =>
          b.spaces.some((s) => s.id === roomId),
        );
        if (bldg) {
          const stats = computeBuildingFootprintStats(bldg, sharedWorld.roomFurniture);
          if (stats.furnitureUsed >= stats.maxFurnitureBudget) {
            pushToast(
              'Asset Limit Reached',
              `Max furniture budget (${stats.furnitureUsed}/${stats.maxFurnitureBudget}) reached for this ${stats.mainPresetLabel} building. Remove an item before placing more.`,
              'red',
            );
            return false;
          }
        }
      }

      for (const p of spec.portals) {
        const d = Math.hypot(x - p.x, z - p.z);
        if (d < 2.1) {
          pushToast('Door Clearance', 'Keep doorways clear so players can pass.', 'red');
          return false;
        }
      }

      const prevItems = sharedWorld.roomFurniture[roomId] || [];
      pushHistorySnapshot(prevItems);

      const placed: PlacedFurnitureItem = {
        instanceId: `furn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        catalogId,
        x,
        z,
        rotationDeg,
        scale: 1,
      };
      const nextRoomItems = [...prevItems, placed];

      updateSharedWorld((prev) => ({
        ...prev,
        roomFurniture: {
          ...prev.roomFurniture,
          [roomId]: nextRoomItems,
        },
      }));
      syncSavedLoftLayout(roomId, nextRoomItems);
      const now = Date.now();
      setProfile((prev) => {
        const idx = prev.ownedFurnitureIds.indexOf(catalogId);
        const nextOwned = [...prev.ownedFurnitureIds];
        if (idx >= 0) nextOwned.splice(idx, 1);
        return {
          ...prev,
          ownedFurnitureIds: nextOwned,
          progression: { ...prev.progression, pulse: prev.progression.pulse + 8 },
          activityLogs: (
            [
              {
                id: `act_place_${now}`,
                metric: 'pulse',
                delta: 8,
                reason: `Decorated ${roomId} with ${item.name}`,
                timestamp: now,
              },
              ...prev.activityLogs,
            ] as ActivityLogEntry[]
          ).slice(0, 80),
        };
      });
      unlockAchievement('interior-stylist');
      return true;
    },
    [
      pushHistorySnapshot,
      pushToast,
      sharedWorld.elevatorFloorMap,
      sharedWorld.playerBuildings,
      sharedWorld.roomFurniture,
      syncSavedLoftLayout,
      unlockAchievement,
      updateSharedWorld,
    ],
  );

  const moveFurnitureInRoom = useCallback(
    (roomId: string, instanceId: string, x: number, z: number): boolean => {
      const spec = getRoomShell(
        roomId,
        sharedWorld.elevatorFloorMap,
        sharedWorld.playerBuildings,
      );
      for (const p of spec.portals) {
        if (Math.hypot(x - p.x, z - p.z) < 2.1) {
          pushToast('Door Clearance', 'Keep doorways clear so players can pass.', 'red');
          return false;
        }
      }
      const prevItems = sharedWorld.roomFurniture[roomId] || [];
      pushHistorySnapshot(prevItems);
      const nextItems = prevItems.map((f) => (f.instanceId === instanceId ? { ...f, x, z } : f));
      updateSharedWorld((prev) => ({
        ...prev,
        roomFurniture: {
          ...prev.roomFurniture,
          [roomId]: nextItems,
        },
      }));
      syncSavedLoftLayout(roomId, nextItems);
      return true;
    },
    [
      pushHistorySnapshot,
      pushToast,
      sharedWorld.elevatorFloorMap,
      sharedWorld.roomFurniture,
      syncSavedLoftLayout,
      updateSharedWorld,
    ],
  );

  const rotatePlacedFurniture = useCallback(
    (roomId: string, instanceId: string) => {
      const prevItems = sharedWorld.roomFurniture[roomId] || [];
      pushHistorySnapshot(prevItems);
      const nextItems = prevItems.map((f) =>
        f.instanceId === instanceId ? { ...f, rotationDeg: (f.rotationDeg + 90) % 360 } : f,
      );
      updateSharedWorld((prev) => ({
        ...prev,
        roomFurniture: {
          ...prev.roomFurniture,
          [roomId]: nextItems,
        },
      }));
      syncSavedLoftLayout(roomId, nextItems);
    },
    [pushHistorySnapshot, sharedWorld.roomFurniture, syncSavedLoftLayout, updateSharedWorld],
  );

  const recolorPlacedFurniture = useCallback(
    (roomId: string, instanceId: string, colorHex: string) => {
      const prevItems = sharedWorld.roomFurniture[roomId] || [];
      pushHistorySnapshot(prevItems);
      const nextItems = prevItems.map((f) =>
        f.instanceId === instanceId ? { ...f, customColor: colorHex } : f,
      );
      updateSharedWorld((prev) => ({
        ...prev,
        roomFurniture: {
          ...prev.roomFurniture,
          [roomId]: nextItems,
        },
      }));
      syncSavedLoftLayout(roomId, nextItems);
    },
    [pushHistorySnapshot, sharedWorld.roomFurniture, syncSavedLoftLayout, updateSharedWorld],
  );

  const resizePlacedFurniture = useCallback(
    (roomId: string, instanceId: string, scale: number) => {
      const clamped = Math.max(0.75, Math.min(1.4, Math.round(scale * 20) / 20));
      const prevItems = sharedWorld.roomFurniture[roomId] || [];
      pushHistorySnapshot(prevItems);
      const nextItems = prevItems.map((f) =>
        f.instanceId === instanceId ? { ...f, scale: clamped } : f,
      );
      updateSharedWorld((prev) => ({
        ...prev,
        roomFurniture: {
          ...prev.roomFurniture,
          [roomId]: nextItems,
        },
      }));
      syncSavedLoftLayout(roomId, nextItems);
    },
    [pushHistorySnapshot, sharedWorld.roomFurniture, syncSavedLoftLayout, updateSharedWorld],
  );

  const duplicatePlacedFurniture = useCallback(
    (roomId: string, instanceId: string): string | null => {
      const list = sharedWorld.roomFurniture[roomId] || [];
      const source = list.find((f) => f.instanceId === instanceId);
      if (!source) return null;
      const spec = getRoomShell(
        roomId,
        sharedWorld.elevatorFloorMap,
        sharedWorld.playerBuildings,
      );
      const hw = Math.max(0.8, spec.width / 2 - 1.1);
      const hd = Math.max(0.8, spec.depth / 2 - 1.1);

      // Pick a clear offset near the source piece
      const offsets: [number, number][] = [
        [1.2, 0],
        [-1.2, 0],
        [0, -1.2],
        [0, 1.2],
        [1.2, -1.2],
        [-1.2, -1.2],
      ];
      let nx = source.x;
      let nz = source.z;
      for (const [ox, oz] of offsets) {
        const cx = Math.max(-hw, Math.min(hw, Math.round((source.x + ox) * 2) / 2));
        const cz = Math.max(-hd, Math.min(hd, Math.round((source.z + oz) * 2) / 2));
        const blocksDoor = spec.portals.some((p) => Math.hypot(cx - p.x, cz - p.z) < 2.1);
        if (!blocksDoor) {
          nx = cx;
          nz = cz;
          break;
        }
      }

      pushHistorySnapshot(list);
      const cloned: PlacedFurnitureItem = {
        ...source,
        instanceId: `furn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        x: nx,
        z: nz,
      };
      const nextItems = [...list, cloned];
      updateSharedWorld((prev) => ({
        ...prev,
        roomFurniture: {
          ...prev.roomFurniture,
          [roomId]: nextItems,
        },
      }));
      syncSavedLoftLayout(roomId, nextItems);
      pushToast('Duplicated', `Cloned ${FURNITURE_BY_ID[source.catalogId]?.name || 'item'}.`, 'blue');
      return cloned.instanceId;
    },
    [
      pushHistorySnapshot,
      pushToast,
      sharedWorld.elevatorFloorMap,
      sharedWorld.roomFurniture,
      syncSavedLoftLayout,
      updateSharedWorld,
    ],
  );

  const applyRoomTemplate = useCallback(
    (roomId: string, templateId: RoomTemplateId) => {
      const tpl = ROOM_TEMPLATES.find((t) => t.id === templateId);
      if (!tpl) return;
      const spec = getRoomShell(
        roomId,
        sharedWorld.elevatorFloorMap,
        sharedWorld.playerBuildings,
      );
      const hw = Math.max(0.8, spec.width / 2 - 1.1);
      const hd = Math.max(0.8, spec.depth / 2 - 1.1);
      const prevItems = sharedWorld.roomFurniture[roomId] || [];
      pushHistorySnapshot(prevItems);

      const nextItems: PlacedFurnitureItem[] = tpl.items.map((it, idx) => ({
        instanceId: `furn_tpl_${Date.now()}_${idx}`,
        catalogId: it.catalogId,
        x: Math.max(-hw, Math.min(hw, it.x)),
        z: Math.max(-hd, Math.min(hd, it.z)),
        rotationDeg: it.rotationDeg,
        customColor: it.customColor,
      }));
      updateSharedWorld((prev) => ({
        ...prev,
        roomFurniture: {
          ...prev.roomFurniture,
          [roomId]: nextItems,
        },
      }));
      setProfile((prev) => ({
        ...prev,
        savedRoomTemplate: templateId,
        savedLoftLayout: prev.assignedLoftId === roomId ? nextItems : prev.savedLoftLayout,
      }));
      pushToast('Template Applied', `Applied ${tpl.label} layout to ${roomId}.`, 'pink');
      unlockAchievement('interior-stylist');
    },
    [
      pushHistorySnapshot,
      pushToast,
      sharedWorld.elevatorFloorMap,
      sharedWorld.roomFurniture,
      unlockAchievement,
      updateSharedWorld,
    ],
  );

  const removePlacedFurniture = useCallback(
    (roomId: string, instanceId: string) => {
      const list = sharedWorld.roomFurniture[roomId] || [];
      const target = list.find((f) => f.instanceId === instanceId);
      if (!target) return;
      pushHistorySnapshot(list);
      const nextItems = list.filter((f) => f.instanceId !== instanceId);
      updateSharedWorld((prev) => ({
        ...prev,
        roomFurniture: {
          ...prev.roomFurniture,
          [roomId]: nextItems,
        },
      }));
      syncSavedLoftLayout(roomId, nextItems);
      setProfile((prev) => ({
        ...prev,
        ownedFurnitureIds: [...prev.ownedFurnitureIds, target.catalogId],
      }));
    },
    [pushHistorySnapshot, sharedWorld.roomFurniture, syncSavedLoftLayout, updateSharedWorld],
  );

  const clearRoomFurniture = useCallback(
    (roomId: string) => {
      const list = sharedWorld.roomFurniture[roomId] || [];
      if (list.length === 0) return;
      pushHistorySnapshot(list);
      updateSharedWorld((prev) => ({
        ...prev,
        roomFurniture: {
          ...prev.roomFurniture,
          [roomId]: [],
        },
      }));
      syncSavedLoftLayout(roomId, []);
      setProfile((prev) => ({
        ...prev,
        ownedFurnitureIds: [...prev.ownedFurnitureIds, ...list.map((l) => l.catalogId)],
      }));
    },
    [pushHistorySnapshot, sharedWorld.roomFurniture, syncSavedLoftLayout, updateSharedWorld],
  );

  const undoFurniture = useCallback(
    (roomId: string) => {
      setFurnitureHistory((hist) => {
        if (hist.past.length === 0) return hist;
        const previous = hist.past[hist.past.length - 1];
        const current = sharedWorld.roomFurniture[roomId] || [];
        updateSharedWorld((prev) => ({
          ...prev,
          roomFurniture: { ...prev.roomFurniture, [roomId]: previous },
        }));
        syncSavedLoftLayout(roomId, previous);
        return {
          past: hist.past.slice(0, -1),
          future: [current, ...hist.future],
        };
      });
    },
    [sharedWorld.roomFurniture, syncSavedLoftLayout, updateSharedWorld],
  );

  const redoFurniture = useCallback(
    (roomId: string) => {
      setFurnitureHistory((hist) => {
        if (hist.future.length === 0) return hist;
        const nextState = hist.future[0];
        const current = sharedWorld.roomFurniture[roomId] || [];
        updateSharedWorld((prev) => ({
          ...prev,
          roomFurniture: { ...prev.roomFurniture, [roomId]: nextState },
        }));
        syncSavedLoftLayout(roomId, nextState);
        return {
          past: [...hist.past, current],
          future: hist.future.slice(1),
        };
      });
    },
    [sharedWorld.roomFurniture, syncSavedLoftLayout, updateSharedWorld],
  );

  const sendRoomChat = useCallback(
    (roomId: string, text: string, channel: 'room' | 'nearby' = 'room') => {
      const clean = text.trim();
      if (!clean) return;
      const now = Date.now();
      const msg: RoomChatMessage = {
        id: `msg_${now}_${Math.random().toString(36).slice(2, 6)}`,
        roomId,
        channel,
        senderId: sessionId,
        senderName: profile.loadout.displayName,
        senderVerified: profile.progression.verified,
        text: clean,
        timestamp: now,
      };
      setRoomMessages((prev) => [...prev.slice(-80), msg]);
      channelRef.current?.postMessage({ type: 'room_chat', payload: msg });
      setProfile((prev) => ({
        ...prev,
        progression: {
          ...prev.progression,
          pulse: prev.progression.pulse + 4,
          aura: prev.progression.aura + 2,
        },
      }));
      unlockAchievement('social-voice');
    },
    [profile.loadout.displayName, profile.progression.verified, sessionId, unlockAchievement],
  );

  const sendDirectMessage = useCallback(
    (toId: string, toName: string, text: string) => {
      const clean = text.trim();
      if (!clean) return;
      const dm: DirectMessage = {
        id: `dm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        fromId: sessionId,
        fromName: profile.loadout.displayName,
        toId,
        toName,
        text: clean,
        read: true,
        timestamp: Date.now(),
      };
      setProfile((prev) => ({
        ...prev,
        directMessages: [...prev.directMessages, dm],
        progression: {
          ...prev.progression,
          pulse: prev.progression.pulse + 3,
        },
      }));
      channelRef.current?.postMessage({ type: 'direct_message', payload: dm });
    },
    [profile.loadout.displayName, sessionId],
  );

  const sendFriendRequest = useCallback(
    (toId: string, toName: string) => {
      if (profile.friends.includes(toId)) return;
      const req: FriendRequestRecord = {
        id: `freq_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        fromId: sessionId,
        fromName: profile.loadout.displayName,
        fromHandle: profile.loadout.handle,
        toId,
        toName,
        status: 'pending',
        createdAt: Date.now(),
      };
      setProfile((prev) => ({
        ...prev,
        friendRequests: [req, ...prev.friendRequests],
      }));
      channelRef.current?.postMessage({ type: 'friend_request', payload: req });
      pushToast('Request Sent', `Friend request sent to ${toName}.`, 'blue');
    },
    [profile.friends, profile.loadout.displayName, profile.loadout.handle, pushToast, sessionId],
  );

  const respondFriendRequest = useCallback(
    (requestId: string, accepted: boolean) => {
      const req = profile.friendRequests.find((r) => r.id === requestId);
      if (!req) return;
      setProfile((prev) => ({
        ...prev,
        friendRequests: prev.friendRequests.map((r) =>
          r.id === requestId ? { ...r, status: accepted ? 'accepted' : 'declined' } : r,
        ),
        friends: accepted
          ? Array.from(new Set([...prev.friends, req.fromId]))
          : prev.friends,
      }));
      channelRef.current?.postMessage({
        type: 'friend_response',
        payload: {
          requestId,
          fromId: req.fromId,
          toId: req.toId,
          accepted,
          responderName: profile.loadout.displayName,
        },
      });
    },
    [profile.friendRequests, profile.loadout.displayName],
  );

  const claimDailyStreak = useCallback(() => {
    const today = new Date().toISOString().slice(0, 10);
    if (profile.progression.lastStreakClaimDate === today) {
      pushToast('Streak Active', 'Daily streak already claimed today.', 'pink');
      return;
    }
    const now = Date.now();
    setProfile((prev) => ({
      ...prev,
      progression: {
        ...prev.progression,
        streaks: prev.progression.streaks + 1,
        aura: prev.progression.aura + 25,
        yuanzi: prev.progression.yuanzi + 150,
        tongbao: prev.progression.tongbao + 25,
        lastStreakClaimDate: today,
      },
      transactions: (
        [
          {
            id: `tx_str_yz_${now}`,
            currency: 'yuanzi',
            kind: 'earn',
            amount: 150,
            label: 'Daily Streak Check-In',
            timestamp: now,
          },
          {
            id: `tx_str_tb_${now}`,
            currency: 'tongbao',
            kind: 'earn',
            amount: 25,
            label: 'Daily Streak Coins',
            timestamp: now,
          },
          ...prev.transactions,
        ] as WalletTransaction[]
      ).slice(0, 80),
      activityLogs: (
        [
          {
            id: `act_str_${now}`,
            metric: 'streaks',
            delta: 1,
            reason: 'Daily consistency check-in',
            timestamp: now,
          },
          {
            id: `act_str_a_${now}`,
            metric: 'aura',
            delta: 25,
            reason: 'Streak social reputation bonus',
            timestamp: now,
          },
          ...prev.activityLogs,
        ] as ActivityLogEntry[]
      ).slice(0, 80),
    }));
    pushToast('Daily Streak Claimed', '+150 Yuanzi · +25 Tongbao · +25 AURA', 'pink');
  }, [profile.progression.lastStreakClaimDate, pushToast]);

  const toggleVerified = useCallback(() => {
    if (authSession?.isGuest) {
      pushToast(
        'Guest Restriction',
        'Create a permanent account to verify your Friendr identity.',
        'red',
      );
      return;
    }
    setProfile((prev) => ({
      ...prev,
      progression: { ...prev.progression, verified: !prev.progression.verified },
    }));
  }, [authSession?.isGuest, pushToast]);

  const toggleFriend = useCallback((peerId: string) => {
    setProfile((prev) => {
      const exists = prev.friends.includes(peerId);
      return {
        ...prev,
        friends: exists ? prev.friends.filter((id) => id !== peerId) : [...prev.friends, peerId],
      };
    });
  }, []);

  const toggleMute = useCallback((peerId: string) => {
    setProfile((prev) => {
      const exists = prev.mutedIds.includes(peerId);
      return {
        ...prev,
        mutedIds: exists ? prev.mutedIds.filter((id) => id !== peerId) : [...prev.mutedIds, peerId],
      };
    });
  }, []);

  const toggleBlock = useCallback(
    (peerId: string, peerName: string) => {
      setProfile((prev) => {
        const exists = prev.blockedIds.includes(peerId);
        if (!exists) pushToast('User Blocked', `${peerName} is hidden from rooms & chat.`, 'red');
        return {
          ...prev,
          blockedIds: exists
            ? prev.blockedIds.filter((id) => id !== peerId)
            : [...prev.blockedIds, peerId],
          friends: exists ? prev.friends : prev.friends.filter((id) => id !== peerId),
        };
      });
    },
    [pushToast],
  );

  const submitReport = useCallback(
    (
      targetId: string,
      targetName: string,
      reason: string,
      category: 'player' | 'chat' = 'player',
    ) => {
      const report: ModerationReport = {
        id: `rep_${Date.now()}`,
        targetId,
        targetName,
        roomId: currentRoomId,
        category,
        reason,
        status: 'Submitted',
        createdAt: Date.now(),
      };
      setProfile((prev) => ({
        ...prev,
        reports: [report, ...prev.reports],
      }));
      pushNotification(
        'social',
        'Moderation Report Submitted',
        `Report against ${targetName} (${reason}) logged for review.`,
      );
      pushToast('Report Submitted', `${targetName} reported for moderation.`, 'blue');
    },
    [currentRoomId, pushNotification, pushToast],
  );

  const markNotificationRead = useCallback((id: string) => {
    setProfile((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setProfile((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const unreadNotificationCount = useMemo(
    () => profile.notifications.filter((n) => !n.read).length,
    [profile.notifications],
  );

  const claimedLoftsSet = useMemo(() => {
    const s = new Set<string>();
    for (const [roomId, perm] of Object.entries(sharedWorld.roomPermissions)) {
      if (LOFT_ROOMS.some((l) => l.id === roomId) && perm.ownerId) {
        s.add(roomId);
      }
    }
    return s;
  }, [sharedWorld.roomPermissions]);

  const occupiedRoomsCount = claimedLoftsSet.size;
  const freeRoomsCount = Math.max(0, LOFT_ROOMS.length - occupiedRoomsCount);
  const lobbyQueuePosition = !profile.assignedLoftId && freeRoomsCount === 0 ? 1 : 0;

  const currentRoomMessages = useMemo(() => {
    const blocked = new Set(profile.blockedIds);
    return roomMessages.filter((m) => m.roomId === currentRoomId && !blocked.has(m.senderId));
  }, [currentRoomId, profile.blockedIds, roomMessages]);

  // ==================== SECTIONS 36 & 37: PLAYER-OWNED BUILDINGS & VENUES ENGINE ====================

  const appendModLog = useCallback(
    (
      bldg: PlayerBuildingRecord,
      spaceId: string,
      targetId: string,
      targetName: string,
      action: string,
      temporary: boolean,
    ): BuildingModerationLog[] => {
      const sp = bldg.spaces.find((s) => s.id === spaceId);
      const entry: BuildingModerationLog = {
        id: `mod_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        actorId: sessionId,
        actorName: profile.loadout.displayName,
        targetId,
        targetName,
        buildingId: bldg.id,
        spaceId,
        spaceName: sp?.name || 'Building',
        action,
        temporary,
        timestamp: Date.now(),
      };
      return [entry, ...bldg.moderationLogs].slice(0, 120);
    },
    [profile.loadout.displayName, sessionId],
  );

  const createBuilding = useCallback(
    (params: {
      name: string;
      description: string;
      category: BuildingCategory;
      accentColor: string;
      visibility: BuildingVisibility;
      mainPresetId: MainBuildingPresetId;
      shape: RoomShapeConfig;
      firstConfig: BuildingFirstConfig;
    }): PlayerBuildingRecord => {
      const bldg = createNewPlayerBuilding({
        ownerId: sessionId,
        ownerName: profile.loadout.displayName,
        ownerHandle: profile.loadout.handle,
        ...params,
      });
      updateSharedWorld((prev) => ({
        ...prev,
        playerBuildings: {
          ...prev.playerBuildings,
          [bldg.id]: bldg,
        },
        roomFurniture: {
          ...prev.roomFurniture,
          [bldg.spaces[0].id]: [],
        },
      }));
      pushToast(
        'Building Created',
        `${bldg.name} (${bldg.spaces[0].width}m × ${bldg.spaces[0].depth}m) is ready in Build Mode.`,
        'pink',
      );
      return bldg;
    },
    [profile.loadout.displayName, profile.loadout.handle, pushToast, sessionId, updateSharedWorld],
  );

  const saveBuildingDraft = useCallback(
    (buildingId: string, label?: string) => {
      const bldg = sharedWorld.playerBuildings[buildingId];
      if (!bldg || !hasBuildingPermission(bldg, sessionId, 'saving')) {
        pushToast('Permission Denied', 'You do not have permission to save this building.', 'red');
        return;
      }
      const now = Date.now();
      const furnitureSnap: Record<string, PlacedFurnitureItem[]> = {};
      for (const sp of bldg.spaces) {
        furnitureSnap[sp.id] = (sharedWorld.roomFurniture[sp.id] || []).map((f) => ({ ...f }));
      }
      const snapshot = {
        id: `ver_${now}`,
        label: label || `Saved v${bldg.versions.length + 1}`,
        savedAt: now,
        savedBy: profile.loadout.displayName,
        spaces: JSON.parse(JSON.stringify(bldg.spaces)) as BuildingSpaceRecord[],
        furnitureBySpace: furnitureSnap,
      };
      updateSharedWorld((prev) => {
        const cur = prev.playerBuildings[buildingId];
        if (!cur) return prev;
        return {
          ...prev,
          playerBuildings: {
            ...prev.playerBuildings,
            [buildingId]: {
              ...cur,
              status: cur.status === 'LIVE' ? 'LIVE' : 'SAVED',
              updatedAt: now,
              versions: [snapshot, ...cur.versions].slice(0, 15),
            },
          },
        };
      });
      pushToast('Building Saved', `Saved "${snapshot.label}" (not published until GO LIVE).`, 'blue');
    },
    [
      profile.loadout.displayName,
      pushToast,
      sessionId,
      sharedWorld.playerBuildings,
      sharedWorld.roomFurniture,
      updateSharedWorld,
    ],
  );

  const restoreBuildingVersion = useCallback(
    (buildingId: string, versionId: string) => {
      const bldg = sharedWorld.playerBuildings[buildingId];
      if (!bldg || !hasBuildingPermission(bldg, sessionId, 'saving')) return;
      if (bldg.status === 'LIVE') {
        pushToast('Take Offline First', 'Take the building offline before restoring a version.', 'red');
        return;
      }
      const ver = bldg.versions.find((v) => v.id === versionId);
      if (!ver) return;
      updateSharedWorld((prev) => {
        const cur = prev.playerBuildings[buildingId];
        if (!cur) return prev;
        return {
          ...prev,
          roomFurniture: {
            ...prev.roomFurniture,
            ...ver.furnitureBySpace,
          },
          playerBuildings: {
            ...prev.playerBuildings,
            [buildingId]: {
              ...cur,
              spaces: JSON.parse(JSON.stringify(ver.spaces)) as BuildingSpaceRecord[],
              updatedAt: Date.now(),
            },
          },
        };
      });
      pushToast('Version Restored', `Restored "${ver.label}".`, 'blue');
    },
    [pushToast, sessionId, sharedWorld.playerBuildings, updateSharedWorld],
  );

  const publishBuildingLive = useCallback(
    (buildingId: string): boolean => {
      const bldg = sharedWorld.playerBuildings[buildingId];
      if (!bldg || !hasBuildingPermission(bldg, sessionId, 'publishing')) {
        pushToast('Permission Denied', 'You do not have publishing rights for this building.', 'red');
        return false;
      }
      const now = Date.now();
      const furnitureSnap: Record<string, PlacedFurnitureItem[]> = {};
      for (const sp of bldg.spaces) {
        furnitureSnap[sp.id] = (sharedWorld.roomFurniture[sp.id] || []).map((f) => ({ ...f }));
      }
      const pubSnapshot = {
        id: `ver_live_${now}`,
        label: `Published LIVE (${new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`,
        savedAt: now,
        savedBy: profile.loadout.displayName,
        spaces: JSON.parse(JSON.stringify(bldg.spaces)) as BuildingSpaceRecord[],
        furnitureBySpace: furnitureSnap,
      };
      updateSharedWorld((prev) => {
        const cur = prev.playerBuildings[buildingId];
        if (!cur) return prev;
        return {
          ...prev,
          playerBuildings: {
            ...prev.playerBuildings,
            [buildingId]: {
              ...cur,
              status: 'LIVE',
              publishedAt: now,
              updatedAt: now,
              versions: [pubSnapshot, ...cur.versions].slice(0, 15),
            },
          },
        };
      });
      pushToast(
        'Building is LIVE',
        `${bldg.name} is now open (${bldg.visibility}) and stays live even when you sign out.`,
        'pink',
      );
      return true;
    },
    [
      profile.loadout.displayName,
      pushToast,
      sessionId,
      sharedWorld.playerBuildings,
      sharedWorld.roomFurniture,
      updateSharedWorld,
    ],
  );

  const takeBuildingOfflineForEditing = useCallback(
    (buildingId: string, setStatus: 'BUILDING' | 'OFFLINE' = 'BUILDING'): boolean => {
      const bldg = sharedWorld.playerBuildings[buildingId];
      if (!bldg || !hasBuildingPermission(bldg, sessionId, 'publishing')) {
        pushToast('Permission Denied', 'You do not have permission to take this building offline.', 'red');
        return false;
      }
      // Safely move any visitors inside back to Main Friendr Building (L1)
      channelRef.current?.postMessage({
        type: 'building_evacuate',
        payload: {
          buildingId,
          buildingName: bldg.name,
          actorId: sessionId,
          reason: `${bldg.name} was taken offline by ${profile.loadout.displayName} for editing.`,
        },
      });
      updateSharedWorld((prev) => {
        const cur = prev.playerBuildings[buildingId];
        if (!cur) return prev;
        return {
          ...prev,
          playerBuildings: {
            ...prev.playerBuildings,
            [buildingId]: {
              ...cur,
              status: setStatus,
              updatedAt: Date.now(),
            },
          },
        };
      });
      pushToast(
        setStatus === 'BUILDING' ? 'Building Offline for Editing' : 'Building Offline',
        `${bldg.name} is now closed to new visitors. Click GO LIVE when ready to reopen.`,
        'blue',
      );
      return true;
    },
    [profile.loadout.displayName, pushToast, sessionId, sharedWorld.playerBuildings, updateSharedWorld],
  );

  const setBuildingVisibility = useCallback(
    (buildingId: string, visibility: BuildingVisibility) => {
      const bldg = sharedWorld.playerBuildings[buildingId];
      if (!bldg || !hasBuildingPermission(bldg, sessionId, 'visibilityManagement')) {
        pushToast('Permission Denied', 'You cannot change visibility for this building.', 'red');
        return;
      }
      updateSharedWorld((prev) => {
        const cur = prev.playerBuildings[buildingId];
        if (!cur) return prev;
        return {
          ...prev,
          playerBuildings: {
            ...prev.playerBuildings,
            [buildingId]: { ...cur, visibility, updatedAt: Date.now() },
          },
        };
      });
      pushToast('Visibility Updated', `${bldg.name} is now ${visibility}.`, 'blue');
    },
    [pushToast, sessionId, sharedWorld.playerBuildings, updateSharedWorld],
  );

  const updateBuildingMeta = useCallback(
    (
      buildingId: string,
      patch: Partial<
        Pick<PlayerBuildingRecord, 'name' | 'description' | 'category' | 'accentColor' | 'totalCapacity'>
      >,
    ) => {
      const bldg = sharedWorld.playerBuildings[buildingId];
      if (!bldg) return;
      const needsCapPerm = patch.totalCapacity !== undefined;
      if (needsCapPerm && !hasBuildingPermission(bldg, sessionId, 'capacityManagement')) {
        pushToast('Permission Denied', 'You cannot change capacity.', 'red');
        return;
      }
      if (!needsCapPerm && !hasBuildingPermission(bldg, sessionId, 'buildingSettings')) {
        pushToast('Permission Denied', 'You cannot edit building info.', 'red');
        return;
      }
      updateSharedWorld((prev) => {
        const cur = prev.playerBuildings[buildingId];
        if (!cur) return prev;
        return {
          ...prev,
          playerBuildings: {
            ...prev.playerBuildings,
            [buildingId]: {
              ...cur,
              ...patch,
              totalCapacity:
                patch.totalCapacity !== undefined
                  ? Math.max(1, Math.min(200, Math.round(patch.totalCapacity)))
                  : cur.totalCapacity,
              updatedAt: Date.now(),
            },
          },
        };
      });
    },
    [pushToast, sessionId, sharedWorld.playerBuildings, updateSharedWorld],
  );

  const recordBuildingVisit = useCallback(
    (buildingId: string) => {
      updateSharedWorld((prev) => {
        const cur = prev.playerBuildings[buildingId];
        if (!cur) return prev;
        return {
          ...prev,
          playerBuildings: {
            ...prev.playerBuildings,
            [buildingId]: { ...cur, visitCount: (cur.visitCount || 0) + 1 },
          },
        };
      });
    },
    [updateSharedWorld],
  );

  // Door-based expansion (Section 36 & Section 37)
  const addConnectedSpaceToBuilding = useCallback(
    (params: {
      buildingId: string;
      sourceSpaceId: string;
      wall: 'north' | 'south' | 'west' | 'east';
      roomName: string;
      presetId: ConnectedRoomPresetId;
      shape: RoomShapeConfig;
    }): { ok: boolean; error?: string; newSpaceId?: string } => {
      const bldg = sharedWorld.playerBuildings[params.buildingId];
      if (!bldg) return { ok: false, error: 'Building not found.' };
      if (bldg.status === 'LIVE') {
        return { ok: false, error: 'Take the building offline before adding connected spaces.' };
      }
      if (!hasBuildingPermission(bldg, sessionId, 'expansion')) {
        return { ok: false, error: 'You do not have permission to expand this building.' };
      }

      const sourceSpace = bldg.spaces.find((s) => s.id === params.sourceSpaceId);
      if (!sourceSpace) return { ok: false, error: 'Source space not found.' };

      const check = validateConnectedSpaceExpansion(
        bldg,
        params.presetId,
        params.shape,
        sharedWorld.roomFurniture,
      );
      if (!check.ok) {
        pushToast('Expansion Limit Reached', check.error || 'Limit reached.', 'red');
        return { ok: false, error: check.error };
      }

      const wallLen =
        params.wall === 'north' || params.wall === 'south' ? sourceSpace.width : sourceSpace.depth;
      const existingOnWall = sourceSpace.doors.filter((d) => d.wall === params.wall);
      const maxOffset = Math.max(0, wallLen / 2 - 2.4);
      const candidateOffsets = [0, -3.5, 3.5, -6.5, 6.5];
      let chosenOffset = 0;
      let foundSlot = false;
      for (const cand of candidateOffsets) {
        if (Math.abs(cand) > maxOffset && existingOnWall.length > 0) continue;
        const clamped = Math.max(-maxOffset, Math.min(maxOffset, cand));
        if (!existingOnWall.some((d) => Math.abs(d.offset - clamped) < 2.8)) {
          chosenOffset = clamped;
          foundSlot = true;
          break;
        }
      }
      if (!foundSlot) {
        const err = `No clear door space remaining on the ${params.wall} wall. Choose another wall or remove a door.`;
        pushToast('Wall Full', err, 'red');
        return { ok: false, error: err };
      }

      const nextNum = bldg.spaces.length + 1;
      const newSpaceId = `${bldg.id}-SP${nextNum}-${Date.now().toString(36).slice(-3).toUpperCase()}`;
      const cleanName = params.roomName.trim() || `Room ${nextNum}`;
      const returnWall = oppositeWall(params.wall);

      const newSpaceSpawnX =
        returnWall === 'west'
          ? -check.width / 2 + 1.8
          : returnWall === 'east'
            ? check.width / 2 - 1.8
            : 0;
      const newSpaceSpawnZ =
        returnWall === 'north'
          ? -check.depth / 2 + 1.8
          : returnWall === 'south'
            ? check.depth / 2 - 1.8
            : 0;

      const backSpawnX =
        params.wall === 'west'
          ? -sourceSpace.width / 2 + 2.0
          : params.wall === 'east'
            ? sourceSpace.width / 2 - 2.0
            : chosenOffset;
      const backSpawnZ =
        params.wall === 'north'
          ? -sourceSpace.depth / 2 + 2.0
          : params.wall === 'south'
            ? sourceSpace.depth / 2 - 2.0
            : chosenOffset;

      const outDoor = {
        id: `door_${sourceSpace.id}_to_${newSpaceId}`,
        label: cleanName,
        sublabel: `${check.width}m × ${check.depth}m · Cap ${check.defaultCapacity}`,
        wall: params.wall,
        offset: chosenOffset,
        isDouble: check.width >= 12,
        targetRoomId: newSpaceId,
        spawnX: newSpaceSpawnX,
        spawnZ: newSpaceSpawnZ,
      };

      const returnDoor = {
        id: `door_${newSpaceId}_to_${sourceSpace.id}`,
        label: `Back to ${sourceSpace.name}`,
        sublabel: bldg.name,
        wall: returnWall,
        offset: 0,
        isDouble: check.width >= 12,
        targetRoomId: sourceSpace.id,
        spawnX: backSpawnX,
        spawnZ: backSpawnZ,
      };

      // Section 37: Never auto-adds interior walls/dividers!
      const newSpace: BuildingSpaceRecord = {
        id: newSpaceId,
        name: cleanName,
        isMainSpace: false,
        presetId: params.presetId,
        shape: params.shape,
        width: check.width,
        depth: check.depth,
        capacity: check.defaultCapacity,
        floorColor: sourceSpace.floorColor,
        wallColor: sourceSpace.wallColor,
        lightingMood: sourceSpace.lightingMood,
        walls: [],
        doors: [returnDoor],
        commSettings: DEFAULT_ROOM_COMM_SETTINGS(),
      };

      updateSharedWorld((prev) => {
        const cur = prev.playerBuildings[params.buildingId];
        if (!cur) return prev;
        return {
          ...prev,
          roomFurniture: {
            ...prev.roomFurniture,
            [newSpaceId]: [],
          },
          playerBuildings: {
            ...prev.playerBuildings,
            [params.buildingId]: {
              ...cur,
              updatedAt: Date.now(),
              spaces: [
                ...cur.spaces.map((s) =>
                  s.id === sourceSpace.id ? { ...s, doors: [...s.doors, outDoor] } : s,
                ),
                newSpace,
              ],
            },
          },
        };
      });

      pushToast(
        'Connected Space Added',
        `Added "${cleanName}" (${check.width}m × ${check.depth}m) via ${params.wall} wall door.`,
        'pink',
      );
      return { ok: true, newSpaceId };
    },
    [pushToast, sessionId, sharedWorld.playerBuildings, sharedWorld.roomFurniture, updateSharedWorld],
  );

  const removeConnectedSpaceFromBuilding = useCallback(
    (buildingId: string, spaceId: string) => {
      const bldg = sharedWorld.playerBuildings[buildingId];
      if (!bldg || bldg.status === 'LIVE' || !hasBuildingPermission(bldg, sessionId, 'expansion')) {
        return;
      }
      const target = bldg.spaces.find((s) => s.id === spaceId);
      if (!target || target.isMainSpace) return;
      updateSharedWorld((prev) => {
        const cur = prev.playerBuildings[buildingId];
        if (!cur) return prev;
        const nextFurn = { ...prev.roomFurniture };
        delete nextFurn[spaceId];
        return {
          ...prev,
          roomFurniture: nextFurn,
          playerBuildings: {
            ...prev.playerBuildings,
            [buildingId]: {
              ...cur,
              updatedAt: Date.now(),
              spaces: cur.spaces
                .filter((s) => s.id !== spaceId)
                .map((s) => ({
                  ...s,
                  doors: s.doors.filter((d) => d.targetRoomId !== spaceId),
                })),
            },
          },
        };
      });
      pushToast('Room Removed', `Removed "${target.name}" and its connecting door.`, 'blue');
    },
    [pushToast, sessionId, sharedWorld.playerBuildings, updateSharedWorld],
  );

  const addWallOrColumnToSpace = useCallback(
    (
      buildingId: string,
      spaceId: string,
      segment: Omit<BuildingWallSegment, 'id'>,
    ): boolean => {
      const bldg = sharedWorld.playerBuildings[buildingId];
      if (!bldg || bldg.status === 'LIVE' || !hasBuildingPermission(bldg, sessionId, 'structuralEditing')) {
        pushToast('Cannot Edit Structure', 'Take the building offline and verify structural permissions.', 'red');
        return false;
      }
      const stats = computeBuildingFootprintStats(bldg, sharedWorld.roomFurniture);
      if (stats.wallsUsed >= stats.maxWallsAndColumns) {
        pushToast(
          'Structural Limit Reached',
          `Max interior walls & columns (${stats.wallsUsed}/${stats.maxWallsAndColumns}) reached for this ${stats.mainPresetLabel} building. Remove a wall or column first.`,
          'red',
        );
        return false;
      }
      const newSeg: BuildingWallSegment = {
        ...segment,
        id: `wall_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      };
      updateSharedWorld((prev) => {
        const cur = prev.playerBuildings[buildingId];
        if (!cur) return prev;
        return {
          ...prev,
          playerBuildings: {
            ...prev.playerBuildings,
            [buildingId]: {
              ...cur,
              updatedAt: Date.now(),
              spaces: cur.spaces.map((s) =>
                s.id === spaceId ? { ...s, walls: [...s.walls, newSeg] } : s,
              ),
            },
          },
        };
      });
      return true;
    },
    [pushToast, sessionId, sharedWorld.playerBuildings, sharedWorld.roomFurniture, updateSharedWorld],
  );

  const removeWallFromSpace = useCallback(
    (buildingId: string, spaceId: string, wallId: string) => {
      const bldg = sharedWorld.playerBuildings[buildingId];
      if (!bldg || bldg.status === 'LIVE' || !hasBuildingPermission(bldg, sessionId, 'structuralEditing')) {
        return;
      }
      updateSharedWorld((prev) => {
        const cur = prev.playerBuildings[buildingId];
        if (!cur) return prev;
        return {
          ...prev,
          playerBuildings: {
            ...prev.playerBuildings,
            [buildingId]: {
              ...cur,
              updatedAt: Date.now(),
              spaces: cur.spaces.map((s) =>
                s.id === spaceId ? { ...s, walls: s.walls.filter((w) => w.id !== wallId) } : s,
              ),
            },
          },
        };
      });
    },
    [sessionId, sharedWorld.playerBuildings, updateSharedWorld],
  );

  const updateSpaceStyle = useCallback(
    (
      buildingId: string,
      spaceId: string,
      patch: Partial<Pick<BuildingSpaceRecord, 'name' | 'floorColor' | 'wallColor' | 'lightingMood'>>,
    ) => {
      const bldg = sharedWorld.playerBuildings[buildingId];
      if (!bldg || bldg.status === 'LIVE' || !hasBuildingPermission(bldg, sessionId, 'structuralEditing')) {
        return;
      }
      updateSharedWorld((prev) => {
        const cur = prev.playerBuildings[buildingId];
        if (!cur) return prev;
        return {
          ...prev,
          playerBuildings: {
            ...prev.playerBuildings,
            [buildingId]: {
              ...cur,
              updatedAt: Date.now(),
              spaces: cur.spaces.map((s) => (s.id === spaceId ? { ...s, ...patch } : s)),
            },
          },
        };
      });
    },
    [sessionId, sharedWorld.playerBuildings, updateSharedWorld],
  );

  const updateSpaceCapacity = useCallback(
    (buildingId: string, spaceId: string, capacity: number) => {
      const bldg = sharedWorld.playerBuildings[buildingId];
      if (!bldg || !hasBuildingPermission(bldg, sessionId, 'capacityManagement')) {
        pushToast('Permission Denied', 'You do not have capacity management rights.', 'red');
        return;
      }
      const clamped = Math.max(1, Math.min(200, Math.round(capacity)));
      updateSharedWorld((prev) => {
        const cur = prev.playerBuildings[buildingId];
        if (!cur) return prev;
        return {
          ...prev,
          playerBuildings: {
            ...prev.playerBuildings,
            [buildingId]: {
              ...cur,
              updatedAt: Date.now(),
              spaces: cur.spaces.map((s) => (s.id === spaceId ? { ...s, capacity: clamped } : s)),
            },
          },
        };
      });
      pushToast('Capacity Updated', `Room capacity set to ${clamped}. Current occupants remain inside.`, 'blue');
    },
    [pushToast, sessionId, sharedWorld.playerBuildings, updateSharedWorld],
  );

  const updateSpaceCommSettings = useCallback(
    (
      buildingId: string,
      spaceId: string,
      patch: {
        voiceMode?: RoomVoiceMode;
        textMode?: RoomTextMode;
        toggleApprovedSpeaker?: { userId: string; displayName: string };
        toggleApprovedTexter?: { userId: string; displayName: string };
        toggleMutedVoice?: { userId: string; displayName: string };
        toggleMutedText?: { userId: string; displayName: string };
      },
    ) => {
      const bldg = sharedWorld.playerBuildings[buildingId];
      if (!bldg || !canManageBuildingComm(bldg, sessionId)) {
        pushToast('Permission Denied', 'You do not have communication management rights.', 'red');
        return;
      }
      updateSharedWorld((prev) => {
        const cur = prev.playerBuildings[buildingId];
        if (!cur) return prev;
        let logs = cur.moderationLogs;
        const nextSpaces = cur.spaces.map((sp) => {
          if (sp.id !== spaceId) return sp;
          const nextComm = { ...sp.commSettings };
          if (patch.voiceMode) {
            nextComm.voiceMode = patch.voiceMode;
            logs = appendModLog(cur, spaceId, 'room', sp.name, `Voice mode → ${patch.voiceMode}`, false);
          }
          if (patch.textMode) {
            nextComm.textMode = patch.textMode;
            logs = appendModLog(cur, spaceId, 'room', sp.name, `Text mode → ${patch.textMode}`, false);
          }
          if (patch.toggleApprovedSpeaker) {
            const { userId, displayName } = patch.toggleApprovedSpeaker;
            const exists = nextComm.approvedSpeakers.includes(userId);
            nextComm.approvedSpeakers = exists
              ? nextComm.approvedSpeakers.filter((id) => id !== userId)
              : [...nextComm.approvedSpeakers, userId];
            logs = appendModLog(
              cur,
              spaceId,
              userId,
              displayName,
              exists ? 'Revoked permanent speaker' : 'Approved permanent speaker',
              false,
            );
          }
          if (patch.toggleApprovedTexter) {
            const { userId, displayName } = patch.toggleApprovedTexter;
            const exists = nextComm.approvedTexters.includes(userId);
            nextComm.approvedTexters = exists
              ? nextComm.approvedTexters.filter((id) => id !== userId)
              : [...nextComm.approvedTexters, userId];
            logs = appendModLog(
              cur,
              spaceId,
              userId,
              displayName,
              exists ? 'Revoked approved texter' : 'Approved text chat',
              false,
            );
          }
          if (patch.toggleMutedVoice) {
            const { userId, displayName } = patch.toggleMutedVoice;
            const exists = nextComm.mutedVoiceUsers.includes(userId);
            nextComm.mutedVoiceUsers = exists
              ? nextComm.mutedVoiceUsers.filter((id) => id !== userId)
              : [...nextComm.mutedVoiceUsers, userId];
            logs = appendModLog(
              cur,
              spaceId,
              userId,
              displayName,
              exists ? 'Unmuted voice' : 'Muted voice in room',
              false,
            );
          }
          if (patch.toggleMutedText) {
            const { userId, displayName } = patch.toggleMutedText;
            const exists = nextComm.mutedTextUsers.includes(userId);
            nextComm.mutedTextUsers = exists
              ? nextComm.mutedTextUsers.filter((id) => id !== userId)
              : [...nextComm.mutedTextUsers, userId];
            logs = appendModLog(
              cur,
              spaceId,
              userId,
              displayName,
              exists ? 'Unmuted text' : 'Muted text in room',
              false,
            );
          }
          return { ...sp, commSettings: nextComm };
        });
        return {
          ...prev,
          playerBuildings: {
            ...prev.playerBuildings,
            [buildingId]: { ...cur, spaces: nextSpaces, moderationLogs: logs, updatedAt: Date.now() },
          },
        };
      });
    },
    [appendModLog, pushToast, sessionId, sharedWorld.playerBuildings, updateSharedWorld],
  );

  const requestToSpeakInRoom = useCallback(
    (buildingId: string, spaceId: string) => {
      const bldg = sharedWorld.playerBuildings[buildingId];
      if (!bldg) return;
      const sp = bldg.spaces.find((s) => s.id === spaceId);
      if (!sp) return;
      if (sp.commSettings.speakingRequests.some((r) => r.userId === sessionId)) {
        pushToast('Request Pending', 'Your request to speak is already waiting for the host.', 'blue');
        return;
      }
      updateSharedWorld((prev) => {
        const cur = prev.playerBuildings[buildingId];
        if (!cur) return prev;
        return {
          ...prev,
          playerBuildings: {
            ...prev.playerBuildings,
            [buildingId]: {
              ...cur,
              spaces: cur.spaces.map((s) =>
                s.id === spaceId
                  ? {
                      ...s,
                      commSettings: {
                        ...s.commSettings,
                        speakingRequests: [
                          ...s.commSettings.speakingRequests,
                          {
                            id: `sreq_${Date.now()}`,
                            userId: sessionId,
                            displayName: profile.loadout.displayName,
                            spaceId,
                            createdAt: Date.now(),
                          },
                        ],
                      },
                    }
                  : s,
              ),
            },
          },
        };
      });
      pushToast('Request Sent', 'Requested temporary speaking right from the room host.', 'pink');
    },
    [profile.loadout.displayName, pushToast, sessionId, sharedWorld.playerBuildings, updateSharedWorld],
  );

  const grantTempSpeakingRight = useCallback(
    (
      buildingId: string,
      spaceId: string,
      targetUserId: string,
      targetDisplayName: string,
      durationMinutes: number | null, // 1, 5, 10, 15, 30, or null = until revoked
    ) => {
      const bldg = sharedWorld.playerBuildings[buildingId];
      if (!bldg || !canManageBuildingComm(bldg, sessionId)) return;
      const now = Date.now();
      const expiresAt = durationMinutes === null ? null : now + durationMinutes * 60_000;
      const label =
        durationMinutes === null
          ? 'Granted speaking right (until revoked)'
          : `Granted temporary speaking (${durationMinutes} min)`;

      updateSharedWorld((prev) => {
        const cur = prev.playerBuildings[buildingId];
        if (!cur) return prev;
        const logs = appendModLog(cur, spaceId, targetUserId, targetDisplayName, label, true);
        return {
          ...prev,
          playerBuildings: {
            ...prev.playerBuildings,
            [buildingId]: {
              ...cur,
              moderationLogs: logs,
              spaces: cur.spaces.map((s) =>
                s.id === spaceId
                  ? {
                      ...s,
                      commSettings: {
                        ...s.commSettings,
                        speakingRequests: s.commSettings.speakingRequests.filter(
                          (r) => r.userId !== targetUserId,
                        ),
                        tempSpeakingGrants: [
                          ...s.commSettings.tempSpeakingGrants.filter(
                            (g) => g.userId !== targetUserId,
                          ),
                          {
                            userId: targetUserId,
                            displayName: targetDisplayName,
                            spaceId,
                            grantedBy: profile.loadout.displayName,
                            grantedAt: now,
                            expiresAt,
                          },
                        ],
                      },
                    }
                  : s,
              ),
            },
          },
        };
      });
      pushToast('Speaking Granted', `${targetDisplayName}: ${label}.`, 'blue');
    },
    [appendModLog, profile.loadout.displayName, pushToast, sessionId, sharedWorld.playerBuildings, updateSharedWorld],
  );

  const revokeTempSpeakingRight = useCallback(
    (buildingId: string, spaceId: string, targetUserId: string, targetDisplayName: string) => {
      const bldg = sharedWorld.playerBuildings[buildingId];
      if (!bldg || !canManageBuildingComm(bldg, sessionId)) return;
      updateSharedWorld((prev) => {
        const cur = prev.playerBuildings[buildingId];
        if (!cur) return prev;
        const logs = appendModLog(
          cur,
          spaceId,
          targetUserId,
          targetDisplayName,
          'Revoked temporary speaking right',
          true,
        );
        return {
          ...prev,
          playerBuildings: {
            ...prev.playerBuildings,
            [buildingId]: {
              ...cur,
              moderationLogs: logs,
              spaces: cur.spaces.map((s) =>
                s.id === spaceId
                  ? {
                      ...s,
                      commSettings: {
                        ...s.commSettings,
                        tempSpeakingGrants: s.commSettings.tempSpeakingGrants.filter(
                          (g) => g.userId !== targetUserId,
                        ),
                        speakingRequests: s.commSettings.speakingRequests.filter(
                          (r) => r.userId !== targetUserId,
                        ),
                      },
                    }
                  : s,
              ),
            },
          },
        };
      });
    },
    [appendModLog, sessionId, sharedWorld.playerBuildings, updateSharedWorld],
  );

  const sendRoomAnnouncement = useCallback(
    (roomId: string, text: string) => {
      const clean = text.trim();
      if (!clean) return;
      const now = Date.now();
      const msg: RoomChatMessage = {
        id: `ann_${now}_${Math.random().toString(36).slice(2, 5)}`,
        roomId,
        channel: 'room',
        senderId: sessionId,
        senderName: `${profile.loadout.displayName} (Host)`,
        senderVerified: true,
        text: clean,
        timestamp: now,
        system: true,
      };
      setRoomMessages((prev) => [...prev.slice(-80), msg]);
      channelRef.current?.postMessage({ type: 'room_chat', payload: msg });
    },
    [profile.loadout.displayName, sessionId],
  );

  const inviteOrUpdateBuildingMember = useCallback(
    (
      buildingId: string,
      member: { userId: string; displayName: string; handle: string; role: BuildingRole },
    ) => {
      const bldg = sharedWorld.playerBuildings[buildingId];
      if (!bldg || !hasBuildingPermission(bldg, sessionId, 'memberManagement')) {
        pushToast('Permission Denied', 'You do not have permission to manage members.', 'red');
        return;
      }
      if (member.role === 'owner') return;
      updateSharedWorld((prev) => {
        const cur = prev.playerBuildings[buildingId];
        if (!cur) return prev;
        const exists = cur.members.some((m) => m.userId === member.userId);
        const nextMembers = exists
          ? cur.members.map((m) =>
              m.userId === member.userId ? { ...m, role: member.role } : m,
            )
          : [
              ...cur.members,
              {
                userId: member.userId,
                displayName: member.displayName,
                handle: member.handle,
                role: member.role,
                addedAt: Date.now(),
              },
            ];
        return {
          ...prev,
          playerBuildings: {
            ...prev.playerBuildings,
            [buildingId]: {
              ...cur,
              members: nextMembers,
              accessRequests: cur.accessRequests.map((r) =>
                r.userId === member.userId ? { ...r, status: 'approved' } : r,
              ),
              updatedAt: Date.now(),
            },
          },
        };
      });
      pushToast('Role Updated', `${member.displayName} is now ${member.role}.`, 'blue');
    },
    [pushToast, sessionId, sharedWorld.playerBuildings, updateSharedWorld],
  );

  const removeBuildingMember = useCallback(
    (buildingId: string, userId: string) => {
      const bldg = sharedWorld.playerBuildings[buildingId];
      if (!bldg || userId === bldg.ownerId || !hasBuildingPermission(bldg, sessionId, 'memberManagement')) {
        return;
      }
      updateSharedWorld((prev) => {
        const cur = prev.playerBuildings[buildingId];
        if (!cur) return prev;
        return {
          ...prev,
          playerBuildings: {
            ...prev.playerBuildings,
            [buildingId]: {
              ...cur,
              members: cur.members.filter((m) => m.userId !== userId),
              updatedAt: Date.now(),
            },
          },
        };
      });
    },
    [sessionId, sharedWorld.playerBuildings, updateSharedWorld],
  );

  const toggleBuildingMemberPermission = useCallback(
    (buildingId: string, userId: string, perm: BuildingPermissionKey) => {
      const bldg = sharedWorld.playerBuildings[buildingId];
      if (!bldg || userId === bldg.ownerId || !hasBuildingPermission(bldg, sessionId, 'memberManagement')) {
        return;
      }
      updateSharedWorld((prev) => {
        const cur = prev.playerBuildings[buildingId];
        if (!cur) return prev;
        return {
          ...prev,
          playerBuildings: {
            ...prev.playerBuildings,
            [buildingId]: {
              ...cur,
              members: cur.members.map((m) => {
                if (m.userId !== userId) return m;
                const currentVal = hasBuildingPermission(cur, userId, perm);
                return {
                  ...m,
                  overrides: {
                    ...(m.overrides || {}),
                    [perm]: !currentVal,
                  },
                };
              }),
              updatedAt: Date.now(),
            },
          },
        };
      });
    },
    [sessionId, sharedWorld.playerBuildings, updateSharedWorld],
  );

  const toggleBuildingCommModerator = useCallback(
    (buildingId: string, userId: string) => {
      const bldg = sharedWorld.playerBuildings[buildingId];
      if (!bldg || userId === bldg.ownerId || !hasBuildingPermission(bldg, sessionId, 'communicationManagement')) {
        return;
      }
      updateSharedWorld((prev) => {
        const cur = prev.playerBuildings[buildingId];
        if (!cur) return prev;
        return {
          ...prev,
          playerBuildings: {
            ...prev.playerBuildings,
            [buildingId]: {
              ...cur,
              members: cur.members.map((m) =>
                m.userId === userId ? { ...m, isCommModerator: !m.isCommModerator } : m,
              ),
              updatedAt: Date.now(),
            },
          },
        };
      });
    },
    [sessionId, sharedWorld.playerBuildings, updateSharedWorld],
  );

  const requestPrivateBuildingAccess = useCallback(
    (buildingId: string) => {
      const bldg = sharedWorld.playerBuildings[buildingId];
      if (!bldg) return;
      if (bldg.accessRequests.some((r) => r.userId === sessionId && r.status === 'pending')) {
        pushToast('Already Requested', 'Your access request is already pending review.', 'blue');
        return;
      }
      updateSharedWorld((prev) => {
        const cur = prev.playerBuildings[buildingId];
        if (!cur) return prev;
        return {
          ...prev,
          playerBuildings: {
            ...prev.playerBuildings,
            [buildingId]: {
              ...cur,
              accessRequests: [
                {
                  id: `areq_${Date.now()}`,
                  userId: sessionId,
                  displayName: profile.loadout.displayName,
                  handle: profile.loadout.handle,
                  status: 'pending',
                  createdAt: Date.now(),
                },
                ...cur.accessRequests,
              ],
            },
          },
        };
      });
      pushToast('Access Requested', `Requested entry to ${bldg.name}.`, 'pink');
    },
    [profile.loadout.displayName, profile.loadout.handle, pushToast, sessionId, sharedWorld.playerBuildings, updateSharedWorld],
  );

  const respondBuildingAccessRequest = useCallback(
    (buildingId: string, requestId: string, approve: boolean) => {
      const bldg = sharedWorld.playerBuildings[buildingId];
      if (!bldg || !hasBuildingPermission(bldg, sessionId, 'memberManagement')) return;
      const req = bldg.accessRequests.find((r) => r.id === requestId);
      if (!req) return;
      updateSharedWorld((prev) => {
        const cur = prev.playerBuildings[buildingId];
        if (!cur) return prev;
        const alreadyMember = cur.members.some((m) => m.userId === req.userId);
        return {
          ...prev,
          playerBuildings: {
            ...prev.playerBuildings,
            [buildingId]: {
              ...cur,
              accessRequests: cur.accessRequests.map((r) =>
                r.id === requestId ? { ...r, status: approve ? 'approved' : 'declined' } : r,
              ),
              members:
                approve && !alreadyMember
                  ? [
                      ...cur.members,
                      {
                        userId: req.userId,
                        displayName: req.displayName,
                        handle: req.handle,
                        role: 'member',
                        addedAt: Date.now(),
                      },
                    ]
                  : cur.members,
              updatedAt: Date.now(),
            },
          },
        };
      });
    },
    [sessionId, sharedWorld.playerBuildings, updateSharedWorld],
  );

  const transferBuildingOwnership = useCallback(
    (buildingId: string, newOwnerId: string) => {
      const bldg = sharedWorld.playerBuildings[buildingId];
      if (!bldg || bldg.ownerId !== sessionId) return;
      const target = bldg.members.find((m) => m.userId === newOwnerId);
      if (!target) return;
      updateSharedWorld((prev) => {
        const cur = prev.playerBuildings[buildingId];
        if (!cur) return prev;
        return {
          ...prev,
          playerBuildings: {
            ...prev.playerBuildings,
            [buildingId]: {
              ...cur,
              ownerId: target.userId,
              ownerName: target.displayName,
              ownerHandle: target.handle,
              members: cur.members.map((m) => {
                if (m.userId === target.userId) return { ...m, role: 'owner', isCommModerator: true };
                if (m.userId === sessionId) return { ...m, role: 'co-owner' };
                return m;
              }),
              updatedAt: Date.now(),
            },
          },
        };
      });
      pushToast('Ownership Transferred', `${target.displayName} is now the owner of ${bldg.name}.`, 'pink');
    },
    [pushToast, sessionId, sharedWorld.playerBuildings, updateSharedWorld],
  );

  const deletePlayerBuilding = useCallback(
    (buildingId: string) => {
      const bldg = sharedWorld.playerBuildings[buildingId];
      if (!bldg || bldg.ownerId !== sessionId) return;
      channelRef.current?.postMessage({
        type: 'building_evacuate',
        payload: {
          buildingId,
          buildingName: bldg.name,
          actorId: sessionId,
          reason: `${bldg.name} was deleted by its owner.`,
        },
      });
      updateSharedWorld((prev) => {
        const nextBuildings = { ...prev.playerBuildings };
        const nextFurn = { ...prev.roomFurniture };
        const cur = nextBuildings[buildingId];
        if (cur) {
          for (const sp of cur.spaces) {
            delete nextFurn[sp.id];
          }
          delete nextBuildings[buildingId];
        }
        return {
          ...prev,
          roomFurniture: nextFurn,
          playerBuildings: nextBuildings,
        };
      });
      pushToast('Building Deleted', `"${bldg.name}" was permanently deleted.`, 'red');
    },
    [pushToast, sessionId, sharedWorld.playerBuildings, updateSharedWorld],
  );

  const clearEvacuationSignal = useCallback(() => setEvacuationSignal(null), []);

  // Active player-building & room communication rights for the currentRoomId
  const activePlayerBuilding = useMemo(() => {
    if (!currentRoomId.startsWith('BLDG-')) return null;
    return (
      Object.values(sharedWorld.playerBuildings).find((b) =>
        b.spaces.some((s) => s.id === currentRoomId),
      ) || null
    );
  }, [currentRoomId, sharedWorld.playerBuildings]);

  const activeBuildingSpace = useMemo(() => {
    if (!activePlayerBuilding) return null;
    return activePlayerBuilding.spaces.find((s) => s.id === currentRoomId) || null;
  }, [activePlayerBuilding, currentRoomId]);

  const activeRoomCommRights = useMemo(() => {
    if (!activePlayerBuilding || !activeBuildingSpace) {
      return {
        canSpeak: true,
        canListen: true,
        canSendText: true,
        voiceReason: undefined,
        textReason: undefined,
        activeTempGrant: null,
        hasPendingSpeakRequest: false,
        isCommMod: false,
        canRequestToSpeak: false,
      };
    }
    return evaluateRoomCommunicationRights(activePlayerBuilding, activeBuildingSpace, sessionId);
  }, [activeBuildingSpace, activePlayerBuilding, sessionId]);

  return {
    sessionId,
    authSession,
    isGuest: authSession?.isGuest ?? false,
    email: authSession?.email || '',
    ageTier,
    loadout: profile.loadout,
    bio: profile.bio,
    progression: profile.progression,
    survivalMeters: profile.survivalMeters || DEFAULT_SURVIVAL_METERS(),
    incomingGiftOffers,
    evacuationSignal,
    clearEvacuationSignal,
    assignedLoftId: profile.assignedLoftId,
    savedRoomTemplate: profile.savedRoomTemplate,
    savedOutfits: profile.savedOutfits,
    ownedFurnitureIds: profile.ownedFurnitureIds,
    friends: profile.friends,
    friendRequests: profile.friendRequests,
    blockedIds: profile.blockedIds,
    mutedIds: profile.mutedIds,
    directMessages: profile.directMessages,
    notifications: profile.notifications,
    unreadNotificationCount,
    transactions: profile.transactions,
    activityLogs: profile.activityLogs,
    reports: profile.reports,
    settings: profile.settings,
    lastLocation: profile.lastLocation,
    roomPermissions: sharedWorld.roomPermissions,
    roomFurniture: sharedWorld.roomFurniture,
    elevatorFloorMap: sharedWorld.elevatorFloorMap,
    playerBuildings: sharedWorld.playerBuildings,
    activePlayerBuilding,
    activeBuildingSpace,
    activeRoomCommRights,
    elevatorTransit,
    claimedLoftsSet,
    occupiedRoomsCount,
    freeRoomsCount,
    lobbyQueuePosition,
    allOtherPeers,
    peersInCurrentRoom,
    doorTransitEvents,
    searchablePlayers,
    currentRoomMessages,
    canUndoFurniture: furnitureHistory.past.length > 0,
    canRedoFurniture: furnitureHistory.future.length > 0,
    toastQueue,
    pushToast,
    checkUsernameAvailable,
    signInAccount,
    createNewAccount,
    upgradeGuestToAccount,
    enterAsGuest,
    signOut,
    requestAccountDeletion,
    getRoomOccupancy,
    getBuildingOccupancy,
    canEnterRoom,
    ensureAssignedLoft,
    resolveEntryLocation,
    dispatchElevator,
    openElevatorDoors,
    savePlayerLocation,
    updateLocalTransform,
    notifyDoorTransit,
    updateLocalVoice,
    updateLocalEmote,
    updateLoadout,
    saveCurrentOutfit,
    applySavedOutfit,
    deleteSavedOutfit,
    updateBio,
    updateSettings,
    setRoomAccessMode,
    canPlaceFurnitureInRoom,
    buyFurnitureItem,
    giveFurnitureItem,
    respondToGiftOffer,
    useConsumableItem,
    placeFurnitureInRoom,
    moveFurnitureInRoom,
    rotatePlacedFurniture,
    recolorPlacedFurniture,
    resizePlacedFurniture,
    duplicatePlacedFurniture,
    applyRoomTemplate,
    removePlacedFurniture,
    clearRoomFurniture,
    undoFurniture,
    redoFurniture,
    sendRoomChat,
    sendDirectMessage,
    sendFriendRequest,
    respondFriendRequest,
    claimDailyStreak,
    toggleVerified,
    toggleFriend,
    toggleMute,
    toggleBlock,
    submitReport,
    markNotificationRead,
    markAllNotificationsRead,
    createBuilding,
    saveBuildingDraft,
    restoreBuildingVersion,
    publishBuildingLive,
    takeBuildingOfflineForEditing,
    setBuildingVisibility,
    updateBuildingMeta,
    recordBuildingVisit,
    addConnectedSpaceToBuilding,
    removeConnectedSpaceFromBuilding,
    addWallOrColumnToSpace,
    removeWallFromSpace,
    updateSpaceStyle,
    updateSpaceCapacity,
    updateSpaceCommSettings,
    requestToSpeakInRoom,
    grantTempSpeakingRight,
    revokeTempSpeakingRight,
    sendRoomAnnouncement,
    inviteOrUpdateBuildingMember,
    removeBuildingMember,
    toggleBuildingMemberPermission,
    toggleBuildingCommModerator,
    requestPrivateBuildingAccess,
    respondBuildingAccessRequest,
    transferBuildingOwnership,
    deletePlayerBuilding,
  };
}
