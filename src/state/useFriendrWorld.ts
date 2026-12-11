import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ACHIEVEMENTS_CATALOG,
  ActivityLogEntry,
  AppNotification,
  AppSettingsState,
  AuthAccountRecord,
  AvatarLoadout,
  DEFAULT_LOADOUT,
  DEFAULT_SETTINGS,
  DirectMessage,
  ElevatorTransitState,
  FriendRequestRecord,
  ModerationReport,
  PeerAvatarState,
  PlacedFurnitureItem,
  PlayerProgression,
  RoomAccessMode,
  RoomChatMessage,
  RoomPermissionState,
  VoiceRangeMode,
  WalletTransaction,
} from '../data/friendrTypes';
import { FURNITURE_BY_ID } from '../data/furnitureCatalog';
import { ELEVATORS, FLOOR_ORDER, FloorId, LOFT_ROOMS } from '../data/promenadeSpec';
import { getRoomShell } from '../data/roomShells';
import * as loftlife from '../net/loftlife';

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
  emailVerified: boolean;
  authenticated: boolean;
}

interface SharedWorldSnapshot {
  roomPermissions: Record<string, RoomPermissionState>;
  roomFurniture: Record<string, PlacedFurnitureItem[]>;
  elevatorFloorMap: Record<string, FloorId>;
}

interface ClientProfileSnapshot {
  loadout: AvatarLoadout;
  bio: string;
  progression: PlayerProgression;
  assignedLoftId: string | null;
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
): ClientProfileSnapshot {
  const shortTag = sessionId.slice(-4).toUpperCase();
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
    assignedLoftId: null,
    ownedFurnitureIds: [],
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
    settings: DEFAULT_SETTINGS,
  };
}

function loadClientProfile(
  sessionId: string,
  displayName?: string,
  handle?: string,
  isGuest = false,
): ClientProfileSnapshot {
  try {
    const raw = localStorage.getItem(`${CLIENT_PROFILE_KEY_PREFIX}${sessionId}`);
    if (!raw) return createInitialClientProfile(sessionId, displayName, handle, isGuest);
    const parsed = JSON.parse(raw) as Partial<ClientProfileSnapshot>;
    const base = createInitialClientProfile(sessionId, displayName, handle, isGuest);
    return {
      loadout: { ...base.loadout, ...(parsed.loadout || {}) },
      bio: parsed.bio ?? base.bio,
      progression: { ...base.progression, ...(parsed.progression || {}) },
      assignedLoftId: parsed.assignedLoftId ?? base.assignedLoftId,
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

  // Reload profile when sessionId switches (e.g. sign in / create account / guest)
  useEffect(() => {
    setProfile(
      loadClientProfile(sessionId, undefined, undefined, authSession?.isGuest ?? false),
    );
  }, [sessionId, authSession?.isGuest]);

  const [remotePeers, setRemotePeers] = useState<Record<string, PeerAvatarState>>({});
  const [roomMessages, setRoomMessages] = useState<RoomChatMessage[]>([]);
  const [toastQueue, setToastQueue] = useState<
    { id: string; title: string; subtitle: string; tone: 'pink' | 'blue' | 'yellow' | 'red' }[]
  >([]);
  const [elevatorTransit, setElevatorTransit] = useState<Record<string, ElevatorTransitState>>(() => {
    const out: Record<string, ElevatorTransitState> = {};
    for (const el of ELEVATORS) {
      out[el.id] = {
        floorId: el.stops[0],
        targetFloorId: null,
        isMoving: false,
        doorsOpen: true,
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

  // The avatar the server already stores. Profile saves merge into it so a
  // colour change never trips the paid-makeover guard.
  const serverAvatarRef = useRef<loftlife.ServerAvatar | null>(null);

  /**
   * Sign the app in from a LoftLife session: the account, its profile, wallet
   * and suite replace the local starter record.
   */
  const applyServerSession = useCallback((session: loftlife.MeResponse, isGuest = false) => {
    const user = session.user;
    const accountId = String(user?.id ?? session.profile?.handle ?? 'account');
    const nextAuth: ActiveSessionAuth = {
      accountId,
      isGuest,
      email: '',
      emailVerified: true,
      authenticated: true,
    };
    try {
      sessionStorage.setItem(ACTIVE_AUTH_KEY, JSON.stringify(nextAuth));
    } catch {
      // Ignore
    }
    const base = loadClientProfile(
      accountId,
      session.profile?.displayName,
      session.profile?.handle,
      isGuest,
    );
    base.loadout = loftlife.loadoutFromProfile(session.profile, base.loadout);
    base.bio = session.profile?.bio || base.bio;
    base.progression = {
      ...base.progression,
      ...loftlife.progressionFromSession(session, base.progression),
    };
    base.assignedLoftId = loftlife.loftIdFromSuite(session.suite) ?? base.assignedLoftId;
    serverAvatarRef.current = session.profile?.avatar ?? null;
    // Write before the session switch: the reload effect reads this record.
    try {
      localStorage.setItem(`${CLIENT_PROFILE_KEY_PREFIX}${accountId}`, JSON.stringify(base));
    } catch {
      // Ignore storage error
    }
    setAuthSession(nextAuth);
    setProfile(base);
  }, []);

  /** Push the free profile fields to the account. */
  const syncProfileToServer = useCallback((next: ClientProfileSnapshot) => {
    if (!authSession?.authenticated || authSession.isGuest) return;
    if (!loftlife.readToken()) return;
    void loftlife
      .saveProfile({
        displayName: next.loadout.displayName,
        bio: next.bio,
        avatar: loftlife.avatarFromLoadout(
          next.loadout as unknown as Record<string, unknown>,
          serverAvatarRef.current,
        ),
      })
      .then((saved) => {
        serverAvatarRef.current = saved.avatar ?? serverAvatarRef.current;
      })
      .catch(() => {
        // A failed sync keeps the local copy; the next edit retries.
      });
  }, [authSession?.authenticated, authSession?.isGuest]);

  // A stored token signs the app back in on load.
  useEffect(() => {
    if (!loftlife.readToken()) return;
    let cancelled = false;
    loftlife
      .me()
      .then((session) => {
        if (!cancelled) applyServerSession(session);
      })
      .catch(() => {
        if (!cancelled) loftlife.clearToken();
      });
    return () => {
      cancelled = true;
    };
  }, [applyServerSession]);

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

  useEffect(() => {
    if (!authSession?.authenticated) return;
    try {
      localStorage.setItem(`${CLIENT_PROFILE_KEY_PREFIX}${sessionId}`, JSON.stringify(profile));
    } catch {
      // Ignore storage error
    }
  }, [authSession?.authenticated, profile, sessionId]);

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
    async (identifier: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const signed = await loftlife.login(identifier.trim(), password);
        loftlife.saveToken(signed.token);
        const session = await loftlife.me();
        applyServerSession(session);
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          error: error instanceof Error ? error.message : 'Authentication failed.',
        };
      }
    },
    [applyServerSession],
  );

  const createNewAccount = useCallback(
    async (params: {
      username: string;
      email: string;
      password: string;
      dob: string;
      starterLoadout?: Partial<AvatarLoadout>;
    }): Promise<{ ok: boolean; error?: string; accountId?: string }> => {
      const cleanUser = params.username.trim();
      const cleanHandle = cleanUser.toLowerCase().replace(/[^a-z0-9_]/g, '_');
      const cleanEmail = params.email.trim().toLowerCase();
      try {
        const created = await loftlife.register({
          handle: cleanHandle,
          email: cleanEmail,
          password: params.password,
          displayName: cleanUser,
        });
        loftlife.saveToken(created.token);
        const session = await loftlife.me();
        applyServerSession(session);
        if (params.starterLoadout) {
          setProfile((prev) => ({
            ...prev,
            loadout: { ...prev.loadout, ...params.starterLoadout },
          }));
        }
        setProfile((prev) => ({
          ...prev,
          notifications: [
            {
              id: `notif_welcome_${Date.now()}`,
              category: 'account',
              title: 'Account created',
              body: `Welcome to Friendr, ${cleanUser}. Your Level 3+ residential loft awaits.`,
              read: false,
              timestamp: Date.now(),
            },
            ...prev.notifications,
          ],
        }));
        return { ok: true, accountId: created.user?.id };
      } catch (error) {
        return {
          ok: false,
          error: error instanceof Error ? error.message : 'Could not create account.',
        };
      }
    },
    [applyServerSession],
  );

  const enterAsGuest = useCallback(
    async (displayName: string, starterLoadout?: Partial<AvatarLoadout>): Promise<void> => {
      // A guest stay is a real 12-hour record in the LoftLife database, with its
      // own first-available loft. Guest tokens only work on the guest routes, so
      // the token is not kept: a guest session ends with this browser tab.
      try {
        await loftlife.guestSession(displayName.trim() || 'Guest Resident');
      } catch {
        // An unreachable server must not block a guest from looking around.
      }
      const guestId = `guest_${tabId.replace('tab_', '')}`;
      const cleanName = displayName.trim() || `Guest ${guestId.slice(-3).toUpperCase()}`;
      const cleanHandle = `guest_${guestId.slice(-4).toLowerCase()}`;
      const nextAuth: ActiveSessionAuth = {
        accountId: guestId,
        isGuest: true,
        email: '',
        emailVerified: false,
        authenticated: true,
      };
      try {
        sessionStorage.setItem(ACTIVE_AUTH_KEY, JSON.stringify(nextAuth));
      } catch {
        // Ignore
      }
      setAuthSession(nextAuth);
      const guestProfile = createInitialClientProfile(guestId, cleanName, cleanHandle, true);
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
    channelRef.current?.postMessage({ type: 'peer_bye', id: sessionId });
    void loftlife.logout();
    loftlife.clearToken();
    try {
      sessionStorage.removeItem(ACTIVE_AUTH_KEY);
    } catch {
      // Ignore
    }
    setAuthSession(null);
  }, [sessionId]);

  const requestAccountDeletion = useCallback(() => {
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
  }, [authSession, sessionId, signOut]);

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

  // Server-style assignment: first available residential loft from Level 3 upward
  const ensureAssignedLoft = useCallback((): string | null => {
    if (!authSession?.authenticated) return null;
    if (profile.assignedLoftId) return profile.assignedLoftId;

    const firstFree = LOFT_ROOMS.find((loft) => {
      const perm = sharedWorld.roomPermissions[loft.id];
      return !perm || perm.ownerId === sessionId;
    });
    if (!firstFree) return null;

    setProfile((prev) => ({
      ...prev,
      assignedLoftId: firstFree.id,
    }));
    updateSharedWorld((prev) => ({
      ...prev,
      roomPermissions: {
        ...prev.roomPermissions,
        [firstFree.id]: {
          ownerId: sessionId,
          ownerName: profile.loadout.displayName,
          accessMode: 'open',
          allowlist: [],
        },
      },
    }));
    pushNotification(
      'room',
      `Loft ${firstFree.id} Assigned`,
      'Your personal residential loft on Level 3+ is ready to customize.',
    );
    unlockAchievement('loft-owner');
    return firstFree.id;
  }, [
    authSession?.authenticated,
    profile.assignedLoftId,
    profile.loadout.displayName,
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
    };

    window.addEventListener('storage', onStorage);
    window.addEventListener('beforeunload', onUnload);
    return () => {
      onUnload();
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
      const state: PeerAvatarState = {
        id: sessionId,
        isGuest: authSession.isGuest,
        roomId: isWorldActive ? currentRoomId : 'OFF-WORLD',
        x: c.x,
        z: c.z,
        yaw: c.yaw,
        isMoving: c.isMoving,
        isSitting: c.isSitting,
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

  const canEnterRoom = useCallback(
    (roomId: string): { allowed: boolean; reason?: string } => {
      const spec = getRoomShell(roomId, sharedWorld.elevatorFloorMap);
      const occupancy = getRoomOccupancy(roomId);
      if (currentRoomId !== roomId && occupancy >= spec.capacity) {
        return {
          allowed: false,
          reason: `${spec.title} is full (${occupancy}/${spec.capacity}).`,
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
      currentRoomId,
      getRoomOccupancy,
      profile.friends,
      sessionId,
      sharedWorld.elevatorFloorMap,
      sharedWorld.roomPermissions,
    ],
  );

  const transitTimersRef = useRef<Record<string, number>>({});
  const dispatchElevator = useCallback(
    (elevatorId: string, destination: FloorId) => {
      const el = ELEVATORS.find((e) => e.id === elevatorId);
      if (!el || !el.stops.includes(destination)) return;

      const currentFloor = sharedWorld.elevatorFloorMap[elevatorId] || el.stops[0];
      if (currentFloor === destination) return;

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
          if (destination === 'R') {
            unlockAchievement('skyline-rider');
          }
        }
      }, 480);
    },
    [sessionId, sharedWorld.elevatorFloorMap, unlockAchievement, updateSharedWorld],
  );

  useEffect(() => {
    const timers = transitTimersRef.current;
    return () => {
      Object.values(timers).forEach((t) => window.clearInterval(t));
    };
  }, []);

  const updateLocalTransform = useCallback(
    (x: number, z: number, yaw: number, isMoving: boolean, isSitting = false) => {
      localCoordsRef.current = { x, z, yaw, isMoving, isSitting };
    },
    [],
  );

  const updateLocalVoice = useCallback(
    (isTalking: boolean, voiceRange: VoiceRangeMode) => {
      localVoiceRef.current = { isTalking, voiceRange };
      if (isTalking) unlockAchievement('social-voice');
    },
    [unlockAchievement],
  );

  const updateLoadout = useCallback(
    (patch: Partial<AvatarLoadout>) => {
      setProfile((prev) => {
        const next = { ...prev, loadout: { ...prev.loadout, ...patch } };
        syncProfileToServer(next);
        return next;
      });
      unlockAchievement('wardrobe-refresh');
    },
    [unlockAchievement, syncProfileToServer],
  );

  const updateBio = useCallback(
    (bio: string) => {
      setProfile((prev) => {
        const next = { ...prev, bio };
        syncProfileToServer(next);
        return next;
      });
    },
    [syncProfileToServer],
  );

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
      const perm = sharedWorld.roomPermissions[roomId];
      if (!perm) return roomId === profile.assignedLoftId || !roomId.includes('-R');
      return perm.ownerId === sessionId;
    },
    [profile.assignedLoftId, sessionId, sharedWorld.roomPermissions],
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

  const pushHistorySnapshot = useCallback((snapshot: PlacedFurnitureItem[]) => {
    setFurnitureHistory((prev) => ({
      past: [...prev.past.slice(-19), snapshot],
      future: [],
    }));
  }, []);

  const placeFurnitureInRoom = useCallback(
    (roomId: string, catalogId: string, x: number, z: number, rotationDeg: number): boolean => {
      const spec = getRoomShell(roomId, sharedWorld.elevatorFloorMap);
      const item = FURNITURE_BY_ID[catalogId];
      if (!item) return false;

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
      };

      updateSharedWorld((prev) => ({
        ...prev,
        roomFurniture: {
          ...prev.roomFurniture,
          [roomId]: [...(prev.roomFurniture[roomId] || []), placed],
        },
      }));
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
      sharedWorld.roomFurniture,
      unlockAchievement,
      updateSharedWorld,
    ],
  );

  const moveFurnitureInRoom = useCallback(
    (roomId: string, instanceId: string, x: number, z: number): boolean => {
      const spec = getRoomShell(roomId, sharedWorld.elevatorFloorMap);
      for (const p of spec.portals) {
        if (Math.hypot(x - p.x, z - p.z) < 2.1) {
          pushToast('Door Clearance', 'Keep doorways clear so players can pass.', 'red');
          return false;
        }
      }
      const prevItems = sharedWorld.roomFurniture[roomId] || [];
      pushHistorySnapshot(prevItems);
      updateSharedWorld((prev) => ({
        ...prev,
        roomFurniture: {
          ...prev.roomFurniture,
          [roomId]: (prev.roomFurniture[roomId] || []).map((f) =>
            f.instanceId === instanceId ? { ...f, x, z } : f,
          ),
        },
      }));
      return true;
    },
    [
      pushHistorySnapshot,
      pushToast,
      sharedWorld.elevatorFloorMap,
      sharedWorld.roomFurniture,
      updateSharedWorld,
    ],
  );

  const rotatePlacedFurniture = useCallback(
    (roomId: string, instanceId: string) => {
      const prevItems = sharedWorld.roomFurniture[roomId] || [];
      pushHistorySnapshot(prevItems);
      updateSharedWorld((prev) => ({
        ...prev,
        roomFurniture: {
          ...prev.roomFurniture,
          [roomId]: (prev.roomFurniture[roomId] || []).map((f) =>
            f.instanceId === instanceId ? { ...f, rotationDeg: (f.rotationDeg + 90) % 360 } : f,
          ),
        },
      }));
    },
    [pushHistorySnapshot, sharedWorld.roomFurniture, updateSharedWorld],
  );

  const removePlacedFurniture = useCallback(
    (roomId: string, instanceId: string) => {
      const list = sharedWorld.roomFurniture[roomId] || [];
      const target = list.find((f) => f.instanceId === instanceId);
      if (!target) return;
      pushHistorySnapshot(list);
      updateSharedWorld((prev) => ({
        ...prev,
        roomFurniture: {
          ...prev.roomFurniture,
          [roomId]: (prev.roomFurniture[roomId] || []).filter((f) => f.instanceId !== instanceId),
        },
      }));
      setProfile((prev) => ({
        ...prev,
        ownedFurnitureIds: [...prev.ownedFurnitureIds, target.catalogId],
      }));
    },
    [pushHistorySnapshot, sharedWorld.roomFurniture, updateSharedWorld],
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
      setProfile((prev) => ({
        ...prev,
        ownedFurnitureIds: [...prev.ownedFurnitureIds, ...list.map((l) => l.catalogId)],
      }));
    },
    [pushHistorySnapshot, sharedWorld.roomFurniture, updateSharedWorld],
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
        return {
          past: hist.past.slice(0, -1),
          future: [current, ...hist.future],
        };
      });
    },
    [sharedWorld.roomFurniture, updateSharedWorld],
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
        return {
          past: [...hist.past, current],
          future: hist.future.slice(1),
        };
      });
    },
    [sharedWorld.roomFurniture, updateSharedWorld],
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

  const currentRoomMessages = useMemo(() => {
    const blocked = new Set(profile.blockedIds);
    return roomMessages.filter((m) => m.roomId === currentRoomId && !blocked.has(m.senderId));
  }, [currentRoomId, profile.blockedIds, roomMessages]);

  return {
    sessionId,
    authSession,
    isGuest: authSession?.isGuest ?? false,
    email: authSession?.email || '',
    loadout: profile.loadout,
    bio: profile.bio,
    progression: profile.progression,
    assignedLoftId: profile.assignedLoftId,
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
    roomPermissions: sharedWorld.roomPermissions,
    roomFurniture: sharedWorld.roomFurniture,
    elevatorFloorMap: sharedWorld.elevatorFloorMap,
    elevatorTransit,
    claimedLoftsSet,
    allOtherPeers,
    peersInCurrentRoom,
    searchablePlayers,
    currentRoomMessages,
    canUndoFurniture: furnitureHistory.past.length > 0,
    canRedoFurniture: furnitureHistory.future.length > 0,
    toastQueue,
    pushToast,
    checkUsernameAvailable,
    signInAccount,
    createNewAccount,
    enterAsGuest,
    signOut,
    requestAccountDeletion,
    getRoomOccupancy,
    canEnterRoom,
    ensureAssignedLoft,
    dispatchElevator,
    updateLocalTransform,
    updateLocalVoice,
    updateLoadout,
    updateBio,
    updateSettings,
    setRoomAccessMode,
    canPlaceFurnitureInRoom,
    buyFurnitureItem,
    placeFurnitureInRoom,
    moveFurnitureInRoom,
    rotatePlacedFurniture,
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
  };
}
