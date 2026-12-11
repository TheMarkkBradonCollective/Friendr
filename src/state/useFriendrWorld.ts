import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ACHIEVEMENTS_CATALOG,
  AvatarLoadout,
  DEFAULT_LOADOUT,
  DirectMessage,
  ElevatorTransitState,
  ModerationReport,
  PeerAvatarState,
  PlacedFurnitureItem,
  PlayerProgression,
  RoomAccessMode,
  RoomChatMessage,
  RoomPermissionState,
  VoiceRangeMode,
} from '../data/friendrTypes';
import { FURNITURE_BY_ID } from '../data/furnitureCatalog';
import { ELEVATORS, FLOOR_ORDER, FloorId, LOFT_ROOMS } from '../data/promenadeSpec';
import { getRoomShell } from '../data/roomShells';

const CHANNEL_NAME = 'friendr_local_world_v1';
const SHARED_WORLD_KEY = 'friendr_shared_world_v1';
const CLIENT_PROFILE_KEY_PREFIX = 'friendr_client_profile_v1_';
const SESSION_TAB_KEY = 'friendr_tab_session_id';

interface SharedWorldSnapshot {
  roomPermissions: Record<string, RoomPermissionState>;
  roomFurniture: Record<string, PlacedFurnitureItem[]>;
  elevatorFloorMap: Record<string, FloorId>;
}

interface ClientProfileSnapshot {
  loadout: AvatarLoadout;
  progression: PlayerProgression;
  assignedLoftId: string | null;
  ownedFurnitureIds: string[];
  friends: string[];
  blockedIds: string[];
  mutedIds: string[];
  directMessages: DirectMessage[];
  reports: ModerationReport[];
}

interface BotWaypointState {
  id: string;
  roomId: string;
  x: number;
  z: number;
  targetX: number;
  targetZ: number;
  yaw: number;
  pauseUntil: number;
  nextChatAt: number;
  nextTalkEnd: number;
  loadout: AvatarLoadout;
  aura: number;
  pulse: number;
  streaks: number;
  verified: boolean;
  voiceRange: VoiceRangeMode;
  chatLines: string[];
}

function getOrCreateSessionId(): string {
  try {
    const existing = sessionStorage.getItem(SESSION_TAB_KEY);
    if (existing) return existing;
    const isPrimary = !localStorage.getItem('friendr_has_primary_tab');
    const id = isPrimary
      ? 'player_primary'
      : `player_${Math.random().toString(36).slice(2, 8)}`;
    if (isPrimary) localStorage.setItem('friendr_has_primary_tab', '1');
    sessionStorage.setItem(SESSION_TAB_KEY, id);
    return id;
  } catch {
    return `player_${Math.random().toString(36).slice(2, 8)}`;
  }
}

function createInitialSharedWorld(): SharedWorldSnapshot {
  const elevMap: Record<string, FloorId> = {};
  for (const el of ELEVATORS) {
    elevMap[el.id] = el.stops[0];
  }

  // Reserve L3-R20 as resident Nadia's private locked loft so door permissions can be tested immediately,
  // leaving L3-R1 upward completely vacant for server auto-assignment.
  const initialPerms: Record<string, RoomPermissionState> = {
    'L3-R20': {
      ownerId: 'npc_nadia',
      ownerName: 'Nadia V.',
      accessMode: 'locked',
      allowlist: [],
    },
  };

  return {
    roomPermissions: initialPerms,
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
    return {
      roomPermissions: parsed.roomPermissions || fallback.roomPermissions,
      roomFurniture: parsed.roomFurniture || {},
      elevatorFloorMap: { ...fallback.elevatorFloorMap, ...(parsed.elevatorFloorMap || {}) },
    };
  } catch {
    return createInitialSharedWorld();
  }
}

function createInitialClientProfile(sessionId: string): ClientProfileSnapshot {
  const isPrimary = sessionId === 'player_primary';
  return {
    loadout: {
      ...DEFAULT_LOADOUT,
      displayName: isPrimary ? 'Aria' : `Guest ${sessionId.slice(-3).toUpperCase()}`,
      handle: isPrimary ? 'aria_promenade' : `guest_${sessionId.slice(-3)}`,
      accentColor: isPrimary ? '#F28FB1' : '#7ED0F5',
    },
    progression: {
      aura: 140,
      pulse: 65,
      streaks: 3,
      verified: true,
      yuanzi: 1200,
      tongbao: 180,
      unlockedAchievements: [],
      lastStreakClaimDate: '',
    },
    assignedLoftId: null,
    ownedFurnitureIds: [],
    friends: ['npc_sora'],
    blockedIds: [],
    mutedIds: [],
    directMessages: [
      {
        id: 'dm_welcome_1',
        fromId: 'npc_sora',
        fromName: 'Sora K.',
        toId: sessionId,
        toName: 'You',
        text: 'Welcome to The Promenade! Your L3+ residential loft is waiting whenever you are ready.',
        timestamp: Date.now() - 120000,
      },
    ],
    reports: [],
  };
}

function loadClientProfile(sessionId: string): ClientProfileSnapshot {
  try {
    const raw = localStorage.getItem(`${CLIENT_PROFILE_KEY_PREFIX}${sessionId}`);
    if (!raw) return createInitialClientProfile(sessionId);
    const parsed = JSON.parse(raw) as Partial<ClientProfileSnapshot>;
    const base = createInitialClientProfile(sessionId);
    return {
      loadout: { ...base.loadout, ...(parsed.loadout || {}) },
      progression: { ...base.progression, ...(parsed.progression || {}) },
      assignedLoftId: parsed.assignedLoftId ?? base.assignedLoftId,
      ownedFurnitureIds: parsed.ownedFurnitureIds || base.ownedFurnitureIds,
      friends: parsed.friends || base.friends,
      blockedIds: parsed.blockedIds || [],
      mutedIds: parsed.mutedIds || [],
      directMessages: parsed.directMessages || base.directMessages,
      reports: parsed.reports || [],
    };
  } catch {
    return createInitialClientProfile(sessionId);
  }
}

function createInitialBots(): BotWaypointState[] {
  const now = Date.now();
  return [
    {
      id: 'npc_nadia',
      roomId: 'L1',
      x: -14,
      z: -12,
      targetX: 12,
      targetZ: 8,
      yaw: 0.4,
      pauseUntil: now + 1500,
      nextChatAt: now + 9000,
      nextTalkEnd: 0,
      loadout: {
        displayName: 'Nadia V.',
        handle: 'nadia_atelier',
        skinTone: '#D9A77F',
        hairStyle: 'waves',
        hairColor: '#1E2028',
        outfitStyle: 'trench',
        topColor: '#F9F8F5',
        bottomColor: '#232730',
        accentColor: '#F28FB1',
        shoeStyle: 'heels',
        shoeColor: '#232730',
        accessory: 'shades',
      },
      aura: 485,
      pulse: 210,
      streaks: 14,
      verified: true,
      voiceRange: 'normal',
      chatLines: [
        'Lobby acoustics feel so crisp today.',
        'My loft on L3-R20 is locked while I rearrange decor.',
        'Heading up to the Roof Deck shortly if anyone is around.',
      ],
    },
    {
      id: 'npc_sora',
      roomId: 'L1',
      x: 18,
      z: -18,
      targetX: -6,
      targetZ: -20,
      yaw: -1.1,
      pauseUntil: now + 2200,
      nextChatAt: now + 14000,
      nextTalkEnd: 0,
      loadout: {
        displayName: 'Sora K.',
        handle: 'sora_studio',
        skinTone: '#F7DFD2',
        hairStyle: 'bob',
        hairColor: '#A584F6',
        outfitStyle: 'atelier',
        topColor: '#F28FB1',
        bottomColor: '#232730',
        accentColor: '#7ED0F5',
        shoeStyle: 'boots',
        shoeColor: '#F9F8F5',
        accessory: 'beret',
      },
      aura: 360,
      pulse: 175,
      streaks: 9,
      verified: true,
      voiceRange: 'lounge',
      chatLines: [
        'Try holding T for Push-to-Talk or R to cycle voice range.',
        'Checking out the West Wing doors next!',
        'Love the crisp white minimalist shells.',
      ],
    },
    {
      id: 'npc_kairo',
      roomId: 'LL',
      x: -10,
      z: 10,
      targetX: 16,
      targetZ: -12,
      yaw: 0.8,
      pauseUntil: now + 1200,
      nextChatAt: now + 18000,
      nextTalkEnd: 0,
      loadout: {
        displayName: 'Kairo M.',
        handle: 'kairo_sound',
        skinTone: '#835339',
        hairStyle: 'cropped',
        hairColor: '#1E2028',
        outfitStyle: 'street',
        topColor: '#7ED0F5',
        bottomColor: '#232730',
        accentColor: '#9D7CF4',
        shoeStyle: 'sneakers',
        shoeColor: '#F9F8F5',
        accessory: 'none',
      },
      aura: 290,
      pulse: 142,
      streaks: 6,
      verified: true,
      voiceRange: 'normal',
      chatLines: [
        'Vinyl & Sound on Lower Level has the best vibe.',
        '17 shops down here, all individual room shells.',
      ],
    },
    {
      id: 'npc_vesper',
      roomId: 'R',
      x: 8,
      z: 6,
      targetX: -18,
      targetZ: -8,
      yaw: -0.7,
      pauseUntil: now + 2600,
      nextChatAt: now + 20000,
      nextTalkEnd: 0,
      loadout: {
        displayName: 'Vesper L.',
        handle: 'vesper_sky',
        skinTone: '#ECC6AA',
        hairStyle: 'ponytail',
        hairColor: '#EAE5DC',
        outfitStyle: 'blazer',
        topColor: '#9D7CF4',
        bottomColor: '#F9F8F5',
        accentColor: '#F28FB1',
        shoeStyle: 'heels',
        shoeColor: '#F28FB1',
        accessory: 'headband',
      },
      aura: 610,
      pulse: 304,
      streaks: 21,
      verified: true,
      voiceRange: 'lounge',
      chatLines: [
        'Roof Deck breeze is unbeatable.',
        'All 8 tower lifts stop right here.',
      ],
    },
  ];
}

export function useFriendrWorld(currentRoomId: string) {
  const sessionId = useMemo(() => getOrCreateSessionId(), []);
  const [sharedWorld, setSharedWorld] = useState<SharedWorldSnapshot>(() => loadSharedWorld());
  const [profile, setProfile] = useState<ClientProfileSnapshot>(() => loadClientProfile(sessionId));

  const [remotePeers, setRemotePeers] = useState<Record<string, PeerAvatarState>>({});
  const [bots, setBots] = useState<PeerAvatarState[]>([]);
  const [roomMessages, setRoomMessages] = useState<RoomChatMessage[]>([
    {
      id: 'sys_welcome',
      roomId: 'L1',
      senderId: 'system',
      senderName: 'Friendr Concierge',
      senderVerified: true,
      text: 'Welcome to Friendr · The Promenade. Walk via click/WASD, press C to chat, T for push-to-talk, M for Menu.',
      timestamp: Date.now(),
      system: true,
    },
  ]);

  const [toastQueue, setToastQueue] = useState<{ id: string; title: string; subtitle: string; tone: 'pink' | 'blue' | 'yellow' | 'red' }[]>([]);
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

  const channelRef = useRef<BroadcastChannel | null>(null);
  const localCoordsRef = useRef<{ x: number; z: number; yaw: number; isMoving: boolean }>({
    x: 0,
    z: -30,
    yaw: 0,
    isMoving: false,
  });
  const localVoiceRef = useRef<{ isTalking: boolean; voiceRange: VoiceRangeMode }>({
    isTalking: false,
    voiceRange: 'normal',
  });
  const botStatesRef = useRef<BotWaypointState[]>(createInitialBots());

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

  // Persist shared world & broadcast changes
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

  // Persist client profile
  useEffect(() => {
    try {
      localStorage.setItem(`${CLIENT_PROFILE_KEY_PREFIX}${sessionId}`, JSON.stringify(profile));
    } catch {
      // Ignore storage error
    }
  }, [profile, sessionId]);

  // Unlock Achievement helper
  const unlockAchievement = useCallback(
    (achievementId: string) => {
      const def = ACHIEVEMENTS_CATALOG.find((a) => a.id === achievementId);
      if (!def) return;
      setProfile((prev) => {
        if (prev.progression.unlockedAchievements.includes(achievementId)) return prev;
        pushToast(
          `Achievement: ${def.title}`,
          `+${def.rewardYuanzi} Yuanzi · +${def.rewardTongbao} Tongbao`,
          'yellow',
        );
        return {
          ...prev,
          progression: {
            ...prev.progression,
            pulse: prev.progression.pulse + 25,
            aura: prev.progression.aura + 15,
            yuanzi: prev.progression.yuanzi + def.rewardYuanzi,
            tongbao: prev.progression.tongbao + def.rewardTongbao,
            unlockedAchievements: [...prev.progression.unlockedAchievements, achievementId],
          },
        };
      });
    },
    [pushToast],
  );

  // Auto-assign first available residential loft from Level 3 upward on initial join
  const ensureAssignedLoft = useCallback((): string | null => {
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
    unlockAchievement('loft-owner');
    return firstFree.id;
  }, [
    profile.assignedLoftId,
    profile.loadout.displayName,
    sessionId,
    sharedWorld.roomPermissions,
    unlockAchievement,
    updateSharedWorld,
  ]);

  // Run first-time L3+ assignment once on mount
  useEffect(() => {
    if (!profile.assignedLoftId) {
      ensureAssignedLoft();
    }
  }, [ensureAssignedLoft, profile.assignedLoftId]);

  // Check first-arrival achievement in L1
  useEffect(() => {
    if (currentRoomId === 'L1') {
      unlockAchievement('first-arrival');
    }
  }, [currentRoomId, unlockAchievement]);

  // Setup BroadcastChannel & cross-tab storage sync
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
              return { ...prev, directMessages: [...prev.directMessages, dm] };
            });
            if (dm.toId === sessionId) {
              pushToast(`DM from ${dm.fromName}`, dm.text, 'pink');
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

  // Broadcast local player heartbeat & expire stale remote tabs
  useEffect(() => {
    const publish = () => {
      const c = localCoordsRef.current;
      const v = localVoiceRef.current;
      const state: PeerAvatarState = {
        id: sessionId,
        roomId: currentRoomId,
        x: c.x,
        z: c.z,
        yaw: c.yaw,
        isMoving: c.isMoving,
        isTalking: v.isTalking,
        voiceRange: v.voiceRange,
        loadout: profile.loadout,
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
  }, [currentRoomId, profile.loadout, profile.progression, sessionId]);

  // Simulate ambient Friendr resident bots moving smoothly in their rooms
  useEffect(() => {
    const tickMs = 200;
    const interval = window.setInterval(() => {
      const now = Date.now();
      const dt = tickMs / 1000;
      const nextBotPeers: PeerAvatarState[] = [];

      for (const b of botStatesRef.current) {
        const dx = b.targetX - b.x;
        const dz = b.targetZ - b.z;
        const dist = Math.hypot(dx, dz);
        let moving = false;

        if (now > b.pauseUntil) {
          if (dist < 0.7) {
            b.pauseUntil = now + 2200 + Math.random() * 3500;
            const range = b.roomId === 'R' ? 28 : 26;
            b.targetX = (Math.random() - 0.5) * range;
            b.targetZ = (Math.random() - 0.5) * range;
          } else {
            const speed = 3.4;
            b.x += (dx / dist) * speed * dt;
            b.z += (dz / dist) * speed * dt;
            b.yaw = Math.atan2(dx, dz);
            moving = true;
          }
        }

        // Occasional ambient chat line
        let lineText: string | undefined;
        if (now > b.nextChatAt) {
          b.nextChatAt = now + 16000 + Math.random() * 14000;
          b.nextTalkEnd = now + 2600;
          lineText = b.chatLines[Math.floor(Math.random() * b.chatLines.length)];
          const botChat: RoomChatMessage = {
            id: `bot_${b.id}_${now}`,
            roomId: b.roomId,
            senderId: b.id,
            senderName: b.loadout.displayName,
            senderVerified: b.verified,
            text: lineText,
            timestamp: now,
          };
          setRoomMessages((prev) => [...prev.slice(-80), botChat]);
        }

        nextBotPeers.push({
          id: b.id,
          isBot: true,
          roomId: b.roomId,
          x: b.x,
          z: b.z,
          yaw: b.yaw,
          isMoving: moving,
          isTalking: now < b.nextTalkEnd,
          voiceRange: b.voiceRange,
          loadout: b.loadout,
          aura: b.aura,
          pulse: b.pulse,
          streaks: b.streaks,
          verified: b.verified,
          lastMessage: lineText,
          lastMessageAt: lineText ? now : undefined,
          updatedAt: now,
        });
      }

      setBots(nextBotPeers);
    }, tickMs);

    return () => window.clearInterval(interval);
  }, []);

  // All peers across world (excluding self & blocked users)
  const allOtherPeers = useMemo(() => {
    const blocked = new Set(profile.blockedIds);
    const merged = [...bots, ...Object.values(remotePeers)];
    return merged.filter((p) => !blocked.has(p.id));
  }, [bots, profile.blockedIds, remotePeers]);

  const peersInCurrentRoom = useMemo(
    () => allOtherPeers.filter((p) => p.roomId === currentRoomId),
    [allOtherPeers, currentRoomId],
  );

  // Room occupancy lookup (returns count including local player if in that room)
  const getRoomOccupancy = useCallback(
    (roomId: string): number => {
      let count = currentRoomId === roomId ? 1 : 0;
      for (const p of allOtherPeers) {
        if (p.roomId === roomId) count += 1;
      }
      return count;
    },
    [allOtherPeers, currentRoomId],
  );

  // Permission + capacity guard before entering any room shell
  const canEnterRoom = useCallback(
    (roomId: string): { allowed: boolean; reason?: string } => {
      const spec = getRoomShell(roomId, sharedWorld.elevatorFloorMap);
      const occupancy = getRoomOccupancy(roomId);
      if (currentRoomId !== roomId && occupancy >= spec.capacity) {
        return {
          allowed: false,
          reason: `${spec.title} is at full capacity (${occupancy}/${spec.capacity}).`,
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
            reason: `${roomId} is set to Friends Only by ${perm.ownerName}.`,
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

  // Shared elevator transit simulation (animated floor-by-floor)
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

  // Sync local position/voice refs
  const updateLocalTransform = useCallback(
    (x: number, z: number, yaw: number, isMoving: boolean) => {
      localCoordsRef.current = { x, z, yaw, isMoving };
    },
    [],
  );

  const updateLocalVoice = useCallback((isTalking: boolean, voiceRange: VoiceRangeMode) => {
    localVoiceRef.current = { isTalking, voiceRange };
    if (isTalking) unlockAchievement('social-voice');
  }, [unlockAchievement]);

  // Wardrobe / Loadout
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

  // Room ownership & permissions
  const setRoomAccessMode = useCallback(
    (roomId: string, accessMode: RoomAccessMode) => {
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
    [profile.loadout.displayName, sessionId, updateSharedWorld],
  );

  const claimSpecificLoft = useCallback(
    (loftId: string) => {
      const existing = sharedWorld.roomPermissions[loftId];
      if (existing && existing.ownerId !== sessionId) {
        pushToast('Loft Occupied', `${loftId} belongs to ${existing.ownerName}.`, 'red');
        return;
      }
      if (existing && existing.ownerId === sessionId) {
        // Relinquish ownership
        updateSharedWorld((prev) => {
          const nextPerms = { ...prev.roomPermissions };
          delete nextPerms[loftId];
          return { ...prev, roomPermissions: nextPerms };
        });
        setProfile((prev) => ({
          ...prev,
          assignedLoftId: prev.assignedLoftId === loftId ? null : prev.assignedLoftId,
        }));
        return;
      }
      updateSharedWorld((prev) => ({
        ...prev,
        roomPermissions: {
          ...prev.roomPermissions,
          [loftId]: {
            ownerId: sessionId,
            ownerName: profile.loadout.displayName,
            accessMode: 'open',
            allowlist: [],
          },
        },
      }));
      setProfile((prev) => ({ ...prev, assignedLoftId: loftId }));
      unlockAchievement('loft-owner');
    },
    [
      profile.loadout.displayName,
      pushToast,
      sessionId,
      sharedWorld.roomPermissions,
      unlockAchievement,
      updateSharedWorld,
    ],
  );

  // Furniture purchase, placement, rotation, removal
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
        pushToast('Insufficient Funds', `Need ${item.yuanziPrice} Yuanzi / ${item.tongbaoPrice} Tongbao.`, 'red');
        return false;
      }
      setProfile((prev) => ({
        ...prev,
        progression: {
          ...prev.progression,
          yuanzi: prev.progression.yuanzi - item.yuanziPrice,
          tongbao: prev.progression.tongbao - item.tongbaoPrice,
          pulse: prev.progression.pulse + 10,
        },
        ownedFurnitureIds: [...prev.ownedFurnitureIds, catalogId],
      }));
      pushToast('Purchased', `${item.name} added to your inventory.`, 'blue');
      return true;
    },
    [profile.progression.tongbao, profile.progression.yuanzi, pushToast],
  );

  const placeFurnitureInRoom = useCallback(
    (roomId: string, catalogId: string, x: number, z: number, rotationDeg: number): boolean => {
      const spec = getRoomShell(roomId, sharedWorld.elevatorFloorMap);
      const item = FURNITURE_BY_ID[catalogId];
      if (!item) return false;

      // Door clearance check (1.9 units around every door pad)
      for (const p of spec.portals) {
        const d = Math.hypot(x - p.x, z - p.z);
        if (d < 2.1) {
          pushToast('Door Clearance', 'Keep doorways clear so players can pass.', 'red');
          return false;
        }
      }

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
      setProfile((prev) => {
        const idx = prev.ownedFurnitureIds.indexOf(catalogId);
        const nextOwned = [...prev.ownedFurnitureIds];
        if (idx >= 0) nextOwned.splice(idx, 1);
        return {
          ...prev,
          ownedFurnitureIds: nextOwned,
          progression: { ...prev.progression, pulse: prev.progression.pulse + 8 },
        };
      });
      unlockAchievement('interior-stylist');
      return true;
    },
    [pushToast, sharedWorld.elevatorFloorMap, unlockAchievement, updateSharedWorld],
  );

  const rotatePlacedFurniture = useCallback(
    (roomId: string, instanceId: string) => {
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
    [updateSharedWorld],
  );

  const removePlacedFurniture = useCallback(
    (roomId: string, instanceId: string) => {
      const list = sharedWorld.roomFurniture[roomId] || [];
      const target = list.find((f) => f.instanceId === instanceId);
      if (!target) return;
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
    [sharedWorld.roomFurniture, updateSharedWorld],
  );

  const clearRoomFurniture = useCallback(
    (roomId: string) => {
      const list = sharedWorld.roomFurniture[roomId] || [];
      if (list.length === 0) return;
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
    [sharedWorld.roomFurniture, updateSharedWorld],
  );

  // Public Room Chat
  const sendRoomChat = useCallback(
    (roomId: string, text: string) => {
      const clean = text.trim();
      if (!clean) return;
      const msg: RoomChatMessage = {
        id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        roomId,
        senderId: sessionId,
        senderName: profile.loadout.displayName,
        senderVerified: profile.progression.verified,
        text: clean,
        timestamp: Date.now(),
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

  // Direct Messaging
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

      // If messaging an ambient resident bot, reply warmly after a short pause
      if (toId.startsWith('npc_')) {
        window.setTimeout(() => {
          const reply: DirectMessage = {
            id: `dm_bot_${Date.now()}`,
            fromId: toId,
            fromName: toName,
            toId: sessionId,
            toName: profile.loadout.displayName,
            text: `Got your note! See you around The Promenade.`,
            timestamp: Date.now(),
          };
          setProfile((prev) => ({
            ...prev,
            directMessages: [...prev.directMessages, reply],
          }));
        }, 900);
      }
    },
    [profile.loadout.displayName, sessionId],
  );

  // Daily Streak & Verification toggle
  const claimDailyStreak = useCallback(() => {
    const today = new Date().toISOString().slice(0, 10);
    if (profile.progression.lastStreakClaimDate === today) {
      pushToast('Streak Active', 'Daily streak already claimed today.', 'pink');
      return;
    }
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
    }));
    pushToast('Daily Streak Claimed', '+150 Yuanzi · +25 Tongbao · +25 AURA', 'pink');
  }, [profile.progression.lastStreakClaimDate, pushToast]);

  const toggleVerified = useCallback(() => {
    setProfile((prev) => ({
      ...prev,
      progression: { ...prev.progression, verified: !prev.progression.verified },
    }));
  }, []);

  // Friends, Mute, Block, Report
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
    (targetId: string, targetName: string, reason: string) => {
      const report: ModerationReport = {
        id: `rep_${Date.now()}`,
        targetId,
        targetName,
        roomId: currentRoomId,
        reason,
        createdAt: Date.now(),
      };
      setProfile((prev) => ({
        ...prev,
        reports: [report, ...prev.reports],
      }));
      pushToast('Report Logged', `Moderation review saved for ${targetName}.`, 'blue');
    },
    [currentRoomId, pushToast],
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
    loadout: profile.loadout,
    progression: profile.progression,
    assignedLoftId: profile.assignedLoftId,
    ownedFurnitureIds: profile.ownedFurnitureIds,
    friends: profile.friends,
    blockedIds: profile.blockedIds,
    mutedIds: profile.mutedIds,
    directMessages: profile.directMessages,
    reports: profile.reports,
    roomPermissions: sharedWorld.roomPermissions,
    roomFurniture: sharedWorld.roomFurniture,
    elevatorFloorMap: sharedWorld.elevatorFloorMap,
    elevatorTransit,
    claimedLoftsSet,
    allOtherPeers,
    peersInCurrentRoom,
    currentRoomMessages,
    toastQueue,
    pushToast,
    getRoomOccupancy,
    canEnterRoom,
    ensureAssignedLoft,
    dispatchElevator,
    updateLocalTransform,
    updateLocalVoice,
    updateLoadout,
    setRoomAccessMode,
    claimSpecificLoft,
    canPlaceFurnitureInRoom,
    buyFurnitureItem,
    placeFurnitureInRoom,
    rotatePlacedFurniture,
    removePlacedFurniture,
    clearRoomFurniture,
    sendRoomChat,
    sendDirectMessage,
    claimDailyStreak,
    toggleVerified,
    toggleFriend,
    toggleMute,
    toggleBlock,
    submitReport,
  };
}
