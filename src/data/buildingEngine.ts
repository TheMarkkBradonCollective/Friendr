import {
  BUILDING_CATEGORIES,
  BuildingCategory,
  BuildingDoorConnection,
  BuildingFirstConfig,
  BuildingMemberRecord,
  BuildingPermissionKey,
  BuildingRole,
  BuildingSpaceRecord,
  CONNECTED_ROOM_PRESETS,
  ConnectedRoomPresetId,
  DEFAULT_ROOM_COMM_SETTINGS,
  MAIN_BUILDING_PRESETS,
  MainBuildingPresetId,
  PlacedFurnitureItem,
  PlayerBuildingRecord,
  RoomShapeConfig,
  TempSpeakingGrant,
  computeShapedDimensions,
  getDefaultRolePermissions,
} from './friendrTypes';

export function getMainPresetSpec(presetId: MainBuildingPresetId) {
  return MAIN_BUILDING_PRESETS.find((p) => p.id === presetId) || MAIN_BUILDING_PRESETS[0];
}

export function getConnectedPresetSpec(presetId: ConnectedRoomPresetId) {
  return CONNECTED_ROOM_PRESETS.find((p) => p.id === presetId) || CONNECTED_ROOM_PRESETS[1];
}

export function getUserBuildingRole(
  building: PlayerBuildingRecord,
  userId: string,
): BuildingRole {
  if (building.ownerId === userId) return 'owner';
  const member = building.members.find((m) => m.userId === userId);
  return member ? member.role : 'visitor';
}

export function hasBuildingPermission(
  building: PlayerBuildingRecord,
  userId: string,
  perm: BuildingPermissionKey,
): boolean {
  if (building.ownerId === userId) return true;
  const member = building.members.find((m) => m.userId === userId);
  if (!member) {
    const visitorDefaults = getDefaultRolePermissions('visitor');
    return visitorDefaults[perm];
  }
  if (member.overrides && typeof member.overrides[perm] === 'boolean') {
    return Boolean(member.overrides[perm]);
  }
  const roleDefaults = getDefaultRolePermissions(member.role);
  return roleDefaults[perm];
}

export function canManageBuildingComm(
  building: PlayerBuildingRecord,
  userId: string,
): boolean {
  if (building.ownerId === userId) return true;
  const member = building.members.find((m) => m.userId === userId);
  if (member?.isCommModerator) return true;
  return hasBuildingPermission(building, userId, 'communicationManagement');
}

export function canAccessPrivateBuilding(
  building: PlayerBuildingRecord,
  userId: string,
): boolean {
  if (building.visibility === 'PUBLIC') return true;
  if (building.ownerId === userId) return true;
  if (building.members.some((m) => m.userId === userId)) return true;
  if (building.accessRequests.some((r) => r.userId === userId && r.status === 'approved')) {
    return true;
  }
  return false;
}

export interface BuildingFootprintStats {
  mainPresetLabel: string;
  mainPresetDimensions: string;
  totalSqm: number;
  maxTotalSqm: number;
  remainingSqm: number;
  connectedCount: number;
  maxConnectedSpaces: number;
  remainingSpaces: number;
  wallsUsed: number;
  maxWallsAndColumns: number;
  furnitureUsed: number;
  maxFurnitureBudget: number;
}

export function computeBuildingFootprintStats(
  building: PlayerBuildingRecord,
  roomFurniture: Record<string, PlacedFurnitureItem[]>,
): BuildingFootprintStats {
  const mainPreset = getMainPresetSpec(building.mainPresetId);
  const totalSqm = building.spaces.reduce((acc, sp) => acc + sp.width * sp.depth, 0);
  const connectedCount = building.spaces.filter((s) => !s.isMainSpace).length;
  const wallsUsed = building.spaces.reduce((acc, sp) => acc + sp.walls.length, 0);
  const furnitureUsed = building.spaces.reduce(
    (acc, sp) => acc + (roomFurniture[sp.id]?.length || 0),
    0,
  );
  return {
    mainPresetLabel: mainPreset.label,
    mainPresetDimensions: `${mainPreset.width}m × ${mainPreset.depth}m`,
    totalSqm,
    maxTotalSqm: mainPreset.maxTotalSqm,
    remainingSqm: Math.max(0, mainPreset.maxTotalSqm - totalSqm),
    connectedCount,
    maxConnectedSpaces: mainPreset.maxConnectedSpaces,
    remainingSpaces: Math.max(0, mainPreset.maxConnectedSpaces - connectedCount),
    wallsUsed,
    maxWallsAndColumns: mainPreset.maxWallsAndColumns,
    furnitureUsed,
    maxFurnitureBudget: mainPreset.maxFurnitureBudget,
  };
}

export function validateConnectedSpaceExpansion(
  building: PlayerBuildingRecord,
  presetId: ConnectedRoomPresetId,
  shape: RoomShapeConfig,
  roomFurniture: Record<string, PlacedFurnitureItem[]>,
): { ok: boolean; error?: string; width: number; depth: number; defaultCapacity: number } {
  const preset = getConnectedPresetSpec(presetId);
  const dims = computeShapedDimensions(preset.width, preset.depth, shape);
  const addSqm = dims.width * dims.depth;
  const stats = computeBuildingFootprintStats(building, roomFurniture);

  if (stats.connectedCount >= stats.maxConnectedSpaces) {
    return {
      ok: false,
      error: `Connected room limit reached (${stats.connectedCount}/${stats.maxConnectedSpaces} spaces for a ${stats.mainPresetLabel} building). Remove an existing connected room before adding a new one.`,
      width: dims.width,
      depth: dims.depth,
      defaultCapacity: preset.defaultCapacity,
    };
  }

  if (stats.totalSqm + addSqm > stats.maxTotalSqm) {
    return {
      ok: false,
      error: `Total footprint limit reached (${stats.totalSqm}m² + ${addSqm}m² exceeds ${stats.maxTotalSqm}m² max for ${stats.mainPresetLabel} buildings). Choose a smaller room preset (remaining: ${stats.remainingSqm}m²) or remove a connected space.`,
      width: dims.width,
      depth: dims.depth,
      defaultCapacity: preset.defaultCapacity,
    };
  }

  return {
    ok: true,
    width: dims.width,
    depth: dims.depth,
    defaultCapacity: preset.defaultCapacity,
  };
}

export function evaluateRoomCommunicationRights(
  building: PlayerBuildingRecord,
  space: BuildingSpaceRecord,
  userId: string,
  now = Date.now(),
): {
  canSpeak: boolean;
  canListen: boolean;
  canSendText: boolean;
  voiceReason?: string;
  textReason?: string;
  activeTempGrant: TempSpeakingGrant | null;
  hasPendingSpeakRequest: boolean;
  isCommMod: boolean;
  canRequestToSpeak: boolean;
} {
  const comm = space.commSettings;
  const role = getUserBuildingRole(building, userId);
  const isOwnerOrMgmt = role === 'owner' || role === 'co-owner';
  const isMemberOrAbove = isOwnerOrMgmt || role === 'builder' || role === 'member';
  const isCommMod = canManageBuildingComm(building, userId);

  const activeTempGrant =
    comm.tempSpeakingGrants.find(
      (g) => g.userId === userId && (g.expiresAt === null || g.expiresAt > now),
    ) || null;
  const hasPendingSpeakRequest = comm.speakingRequests.some((r) => r.userId === userId);

  // Listening is separate from speaking: only off if room voiceMode is 'no_voice'
  const canListen = comm.voiceMode !== 'no_voice';

  // Speaking permission
  let canSpeak = false;
  let voiceReason: string | undefined;

  if (comm.voiceMode === 'no_voice') {
    canSpeak = false;
    voiceReason = 'No voice chat in this room.';
  } else if (comm.mutedVoiceUsers.includes(userId) && role !== 'owner') {
    canSpeak = false;
    voiceReason = 'You are voice-muted in this room.';
  } else if (isOwnerOrMgmt || isCommMod) {
    canSpeak = true;
  } else if (activeTempGrant) {
    canSpeak = true;
  } else if (comm.voiceMode === 'everyone') {
    canSpeak = true;
  } else if (comm.voiceMode === 'approved_members') {
    canSpeak = isMemberOrAbove || comm.approvedSpeakers.includes(userId);
    if (!canSpeak) voiceReason = 'Voice is limited to approved members.';
  } else if (comm.voiceMode === 'owner_management') {
    canSpeak = false;
    voiceReason = 'Only owner and management can speak here.';
  } else if (comm.voiceMode === 'host_controlled') {
    canSpeak = comm.approvedSpeakers.includes(userId);
    if (!canSpeak) voiceReason = 'Host-controlled speaking. Request to speak.';
  }

  const canRequestToSpeak =
    !canSpeak &&
    comm.voiceMode !== 'no_voice' &&
    !(comm.mutedVoiceUsers.includes(userId) && role !== 'owner');

  // Text permission (completely separate from voice!)
  let canSendText = false;
  let textReason: string | undefined;

  if (comm.textMode === 'off') {
    canSendText = false;
    textReason = 'Text chat is turned off in this room.';
  } else if (comm.textMode === 'read_only') {
    canSendText = isOwnerOrMgmt || isCommMod;
    if (!canSendText) textReason = 'This room is read-only for announcements.';
  } else if (comm.mutedTextUsers.includes(userId) && role !== 'owner') {
    canSendText = false;
    textReason = 'You are muted from text chat in this room.';
  } else if (isOwnerOrMgmt || isCommMod) {
    canSendText = true;
  } else if (comm.textMode === 'everyone') {
    canSendText = true;
  } else if (comm.textMode === 'members_only') {
    canSendText = isMemberOrAbove;
    if (!canSendText) textReason = 'Text chat is for members only.';
  } else if (comm.textMode === 'approved_only') {
    canSendText = comm.approvedTexters.includes(userId);
    if (!canSendText) textReason = 'Text chat is limited to approved players.';
  } else if (comm.textMode === 'management_only') {
    canSendText = false;
    textReason = 'Only owner and management can message here.';
  }

  return {
    canSpeak,
    canListen,
    canSendText,
    voiceReason,
    textReason,
    activeTempGrant,
    hasPendingSpeakRequest,
    isCommMod,
    canRequestToSpeak,
  };
}

export function createNewPlayerBuilding(params: {
  ownerId: string;
  ownerName: string;
  ownerHandle: string;
  name: string;
  description: string;
  category: BuildingCategory;
  accentColor: string;
  visibility: 'PUBLIC' | 'PRIVATE';
  mainPresetId: MainBuildingPresetId;
  shape: RoomShapeConfig;
  firstConfig: BuildingFirstConfig;
}): PlayerBuildingRecord {
  const now = Date.now();
  const shortId = `${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`.toUpperCase();
  const buildingId = `BLDG-${shortId}`;
  const mainSpaceId = `${buildingId}-MAIN`;

  const preset = getMainPresetSpec(params.mainPresetId);
  const dims = computeShapedDimensions(preset.width, preset.depth, params.shape);

  // Per Section 37: "The system does not add walls or room dividers by itself."
  // Main space starts open with only its front entrance door back to Main Friendr Building (L1).
  const mainExitDoor: BuildingDoorConnection = {
    id: `${mainSpaceId}-FRONT-EXIT`,
    label: 'Return to Main Friendr Building',
    sublabel: 'Exit to L1 Grand Lobby',
    wall: 'south',
    offset: 0,
    isDouble: true,
    targetRoomId: 'L1',
    spawnX: 0,
    spawnZ: -33,
  };

  const mainSpace: BuildingSpaceRecord = {
    id: mainSpaceId,
    name: 'Main Floor',
    isMainSpace: true,
    presetId: params.mainPresetId,
    shape: params.shape,
    width: dims.width,
    depth: dims.depth,
    capacity: preset.defaultBuildingCapacity,
    floorColor: '#F5F3EE',
    wallColor: '#FFFFFF',
    lightingMood: 'daylight',
    walls: [],
    doors: [mainExitDoor],
    commSettings: DEFAULT_ROOM_COMM_SETTINGS(),
  };

  const ownerMember: BuildingMemberRecord = {
    userId: params.ownerId,
    displayName: params.ownerName,
    handle: params.ownerHandle,
    role: 'owner',
    isCommModerator: true,
    addedAt: now,
  };

  const cleanCategory = BUILDING_CATEGORIES.includes(params.category)
    ? params.category
    : 'Custom building';

  return {
    id: buildingId,
    name: params.name.trim() || 'Untitled Building',
    description: params.description.trim() || `${cleanCategory} by ${params.ownerName}.`,
    category: cleanCategory,
    accentColor: params.accentColor || '#F28FB1',
    ownerId: params.ownerId,
    ownerName: params.ownerName,
    ownerHandle: params.ownerHandle,
    status: 'BUILDING',
    visibility: params.visibility,
    mainPresetId: params.mainPresetId,
    shape: params.shape,
    firstConfig: params.firstConfig,
    totalCapacity: preset.defaultBuildingCapacity,
    visitCount: 0,
    createdAt: now,
    updatedAt: now,
    spaces: [mainSpace],
    members: [ownerMember],
    accessRequests: [],
    moderationLogs: [],
    versions: [
      {
        id: `ver_${now}`,
        label: 'Initial Structure',
        savedAt: now,
        savedBy: params.ownerName,
        spaces: [mainSpace],
        furnitureBySpace: { [mainSpaceId]: [] },
      },
    ],
  };
}

export function oppositeWall(
  wall: 'north' | 'south' | 'west' | 'east',
): 'north' | 'south' | 'west' | 'east' {
  if (wall === 'north') return 'south';
  if (wall === 'south') return 'north';
  if (wall === 'west') return 'east';
  return 'west';
}
