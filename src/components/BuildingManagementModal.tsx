import React, { useMemo, useState } from 'react';
import {
  Building2,
  Check,
  Crown,
  DoorOpen,
  Globe,
  History,
  Lock,
  Megaphone,
  Mic,
  MicOff,
  MessageSquare,
  MessageSquareOff,
  Radio,
  Ruler,
  Shield,
  Sliders,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  canManageBuildingComm,
  computeBuildingFootprintStats,
  hasBuildingPermission,
} from '../data/buildingEngine';
import {
  BUILDING_CATEGORIES,
  BUILDING_PERMISSION_LABELS,
  BuildingCategory,
  BuildingPermissionKey,
  BuildingRole,
  BuildingVisibility,
  PeerAvatarState,
  PlacedFurnitureItem,
  PlayerBuildingRecord,
  ROOM_TEXT_MODE_LABELS,
  ROOM_VOICE_MODE_LABELS,
  RoomTextMode,
  RoomVoiceMode,
} from '../data/friendrTypes';

interface BuildingManagementModalProps {
  open: boolean;
  sessionId: string;
  building: PlayerBuildingRecord | null;
  roomFurniture: Record<string, PlacedFurnitureItem[]>;
  allOtherPeers: PeerAvatarState[];
  searchablePlayers: { id: string; displayName: string; handle: string }[];
  getRoomOccupancy: (roomId: string) => number;
  getBuildingOccupancy: (buildingId: string) => number;
  onClose: () => void;
  onPublishLive: (buildingId: string) => void;
  onTakeOffline: (buildingId: string, setStatus?: 'BUILDING' | 'OFFLINE') => void;
  onSetVisibility: (buildingId: string, vis: BuildingVisibility) => void;
  onUpdateMeta: (
    buildingId: string,
    patch: Partial<
      Pick<PlayerBuildingRecord, 'name' | 'description' | 'category' | 'accentColor' | 'totalCapacity'>
    >,
  ) => void;
  onRestoreVersion: (buildingId: string, versionId: string) => void;
  onUpdateSpaceCapacity: (buildingId: string, spaceId: string, capacity: number) => void;
  onRemoveConnectedSpace: (buildingId: string, spaceId: string) => void;
  onJumpToSpace: (spaceId: string) => void;
  onUpdateSpaceComm: (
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
  ) => void;
  onGrantTempSpeaking: (
    buildingId: string,
    spaceId: string,
    targetUserId: string,
    targetDisplayName: string,
    durationMinutes: number | null,
  ) => void;
  onRevokeTempSpeaking: (
    buildingId: string,
    spaceId: string,
    targetUserId: string,
    targetDisplayName: string,
  ) => void;
  onSendAnnouncement: (roomId: string, text: string) => void;
  onInviteOrUpdateMember: (
    buildingId: string,
    member: { userId: string; displayName: string; handle: string; role: BuildingRole },
  ) => void;
  onRemoveMember: (buildingId: string, userId: string) => void;
  onToggleMemberPermission: (
    buildingId: string,
    userId: string,
    perm: BuildingPermissionKey,
  ) => void;
  onToggleCommModerator: (buildingId: string, userId: string) => void;
  onRespondAccessRequest: (buildingId: string, requestId: string, approve: boolean) => void;
  onTransferOwnership: (buildingId: string, newOwnerId: string) => void;
  onDeleteBuilding: (buildingId: string) => void;
}

type ManageTab = 'overview' | 'rooms' | 'size' | 'people' | 'comm';

const DURATION_OPTIONS: { label: string; minutes: number | null }[] = [
  { label: '1 min', minutes: 1 },
  { label: '5 min', minutes: 5 },
  { label: '10 min', minutes: 10 },
  { label: '15 min', minutes: 15 },
  { label: '30 min', minutes: 30 },
  { label: 'Until Revoked', minutes: null },
];

const PERM_KEYS = Object.keys(BUILDING_PERMISSION_LABELS) as BuildingPermissionKey[];
const VOICE_MODES = Object.keys(ROOM_VOICE_MODE_LABELS) as RoomVoiceMode[];
const TEXT_MODES = Object.keys(ROOM_TEXT_MODE_LABELS) as RoomTextMode[];

export const BuildingManagementModal: React.FC<BuildingManagementModalProps> = ({
  open,
  sessionId,
  building,
  roomFurniture,
  allOtherPeers,
  searchablePlayers,
  getRoomOccupancy,
  getBuildingOccupancy,
  onClose,
  onPublishLive,
  onTakeOffline,
  onSetVisibility,
  onUpdateMeta,
  onRestoreVersion,
  onUpdateSpaceCapacity,
  onRemoveConnectedSpace,
  onJumpToSpace,
  onUpdateSpaceComm,
  onGrantTempSpeaking,
  onRevokeTempSpeaking,
  onSendAnnouncement,
  onInviteOrUpdateMember,
  onRemoveMember,
  onToggleMemberPermission,
  onToggleCommModerator,
  onRespondAccessRequest,
  onTransferOwnership,
  onDeleteBuilding,
}) => {
  const [tab, setTab] = useState<ManageTab>('overview');
  const [selectedSpaceId, setSelectedSpaceId] = useState<string>('');
  const [expandedPermsUserId, setExpandedPermsUserId] = useState<string | null>(null);
  const [inviteQuery, setInviteQuery] = useState('');
  const [inviteRole, setInviteRole] = useState<BuildingRole>('member');
  const [announcementText, setAnnouncementText] = useState('');
  const [grantDuration, setGrantDuration] = useState<number | null>(5);
  const [confirmOffline, setConfirmOffline] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const stats = useMemo(
    () => (building ? computeBuildingFootprintStats(building, roomFurniture) : null),
    [building, roomFurniture],
  );

  if (!open || !building || !stats) return null;

  const activeSpace =
    building.spaces.find((s) => s.id === selectedSpaceId) || building.spaces[0];

  const isOwner = building.ownerId === sessionId;
  const canSettings = hasBuildingPermission(building, sessionId, 'buildingSettings');
  const canPublish = hasBuildingPermission(building, sessionId, 'publishing');
  const canVisibility = hasBuildingPermission(building, sessionId, 'visibilityManagement');
  const canCapacity = hasBuildingPermission(building, sessionId, 'capacityManagement');
  const canMembers = hasBuildingPermission(building, sessionId, 'memberManagement');
  const canComm = canManageBuildingComm(building, sessionId);
  const canSave = hasBuildingPermission(building, sessionId, 'saving');
  const canExpand = hasBuildingPermission(building, sessionId, 'expansion');

  const buildingOcc = getBuildingOccupancy(building.id);
  const visitorsInBuilding = allOtherPeers.filter((p) =>
    building.spaces.some((sp) => sp.id === p.roomId),
  );
  const visitorsInSelectedSpace = allOtherPeers.filter((p) => p.roomId === activeSpace.id);

  const pendingRequests = building.accessRequests.filter((r) => r.status === 'pending');

  const inviteCandidates = searchablePlayers
    .filter((p) => !building.members.some((m) => m.userId === p.id))
    .filter((p) => {
      const q = inviteQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        p.displayName.toLowerCase().includes(q) || p.handle.toLowerCase().includes(q)
      );
    })
    .slice(0, 6);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#181A1F]/45 backdrop-blur-sm p-3 sm:p-5">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl bg-white border border-[#181A1F]/12 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#181A1F]/10 bg-[#FAF9F7] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0"
              style={{ backgroundColor: building.accentColor || '#181A1F' }}
            >
              <Building2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[15px] font-bold text-[#181A1F] truncate">
                  {building.name}
                </h2>
                <span
                  className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                    building.status === 'LIVE'
                      ? 'bg-emerald-500/15 text-emerald-700'
                      : 'bg-amber-500/15 text-amber-800'
                  }`}
                >
                  {building.status}
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#181A1F]/8 text-[#181A1F]">
                  {building.visibility}
                </span>
              </div>
              <p className="text-[11px] text-[#5B606A]">
                Owner: {building.ownerName} · {buildingOcc}/{building.totalCapacity} visitors ·{' '}
                {building.spaces.length} {building.spaces.length === 1 ? 'space' : 'spaces'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5B606A] hover:bg-[#181A1F]/8 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 5 Section 36/37 Tabs */}
        <div className="flex overflow-x-auto gap-1 px-4 py-2.5 border-b border-[#181A1F]/8 bg-white">
          {(
            [
              { id: 'overview', label: 'Overview', icon: Sliders },
              { id: 'rooms', label: 'Rooms & Capacity', icon: DoorOpen },
              { id: 'size', label: 'Size & Expansion', icon: Ruler },
              {
                id: 'people',
                label: `People & Perms${pendingRequests.length ? ` (${pendingRequests.length})` : ''}`,
                icon: Shield,
              },
              {
                id: 'comm',
                label: `Voice & Text${activeSpace.commSettings.speakingRequests.length ? ` (${activeSpace.commSettings.speakingRequests.length})` : ''}`,
                icon: Mic,
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-3 py-2 rounded-xl text-[12px] font-semibold whitespace-nowrap flex items-center gap-1.5 transition-all cursor-pointer ${
                  tab === item.id
                    ? 'bg-[#181A1F] text-white'
                    : 'bg-[#FAF9F7] text-[#5B606A] hover:text-[#181A1F] hover:bg-[#F2F0EC]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-[12px]">
          {/* TAB 1: OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-5">
              {/* Status & Visibility Banner */}
              <div className="p-4 rounded-2xl border border-[#181A1F]/10 bg-[#FAF9F7] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="font-bold text-[13px] text-[#181A1F]">
                    Publishing &amp; Visibility Controls
                  </div>
                  <p className="text-[11px] text-[#5B606A]">
                    Live buildings stay open even when you sign out. Taking a live building offline returns visitors safely to Main Lobby.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {canVisibility && (
                    <button
                      type="button"
                      onClick={() =>
                        onSetVisibility(
                          building.id,
                          building.visibility === 'PUBLIC' ? 'PRIVATE' : 'PUBLIC',
                        )
                      }
                      className="px-3 py-2 rounded-xl border border-[#181A1F]/14 bg-white text-[#181A1F] text-[11px] font-semibold hover:bg-[#F2F0EC] cursor-pointer flex items-center gap-1.5"
                    >
                      {building.visibility === 'PUBLIC' ? (
                        <>
                          <Globe className="w-3.5 h-3.5" />
                          Switch to PRIVATE
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          Switch to PUBLIC
                        </>
                      )}
                    </button>
                  )}

                  {canPublish &&
                    (building.status === 'LIVE' ? (
                      <button
                        type="button"
                        onClick={() => setConfirmOffline(true)}
                        className="px-3.5 py-2 rounded-xl bg-red-600 text-white text-[11px] font-semibold hover:bg-red-700 cursor-pointer"
                      >
                        Take Offline
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onPublishLive(building.id)}
                        className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-[11px] font-semibold hover:bg-emerald-700 cursor-pointer flex items-center gap-1.5"
                      >
                        <Radio className="w-3.5 h-3.5" />
                        GO LIVE
                      </button>
                    ))}
                </div>
              </div>

              {confirmOffline && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <p className="text-[11px] text-amber-950">
                    Taking <strong>{building.name}</strong> offline will close visitor entry and move anyone currently inside back to the Main Lobby.
                  </p>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setConfirmOffline(false)}
                      className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-[11px] font-semibold text-amber-900 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmOffline(false);
                        onTakeOffline(building.id, 'OFFLINE');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-amber-700 text-white text-[11px] font-semibold cursor-pointer"
                    >
                      Confirm Take Offline
                    </button>
                  </div>
                </div>
              )}

              {/* Building Details Form */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-semibold uppercase tracking-wider text-[#5B606A]">
                    Building Name
                  </label>
                  <input
                    type="text"
                    disabled={!canSettings}
                    value={building.name}
                    onChange={(e) => onUpdateMeta(building.id, { name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#181A1F]/12 bg-[#FAF9F7] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-semibold uppercase tracking-wider text-[#5B606A]">
                    Category
                  </label>
                  <select
                    disabled={!canSettings}
                    value={building.category}
                    onChange={(e) =>
                      onUpdateMeta(building.id, { category: e.target.value as BuildingCategory })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#181A1F]/12 bg-[#FAF9F7]"
                  >
                    {BUILDING_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-[10px] font-semibold uppercase tracking-wider text-[#5B606A]">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    disabled={!canSettings}
                    value={building.description}
                    onChange={(e) => onUpdateMeta(building.id, { description: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#181A1F]/12 bg-[#FAF9F7] focus:bg-white focus:outline-none resize-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-semibold uppercase tracking-wider text-[#5B606A]">
                    Total Building Capacity (1–200)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    disabled={!canCapacity}
                    value={building.totalCapacity}
                    onChange={(e) =>
                      onUpdateMeta(building.id, { totalCapacity: Number(e.target.value) || 1 })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#181A1F]/12 bg-[#FAF9F7] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Version History */}
              <div className="space-y-2 pt-2 border-t border-[#181A1F]/10">
                <div className="flex items-center gap-1.5 text-[12px] font-bold text-[#181A1F]">
                  <History className="w-3.5 h-3.5" />
                  Saved Version History ({building.versions.length})
                </div>
                {building.versions.length === 0 ? (
                  <p className="text-[11px] text-[#5B606A]">No saved versions yet.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {building.versions.slice(0, 6).map((v) => (
                      <div
                        key={v.id}
                        className="p-2.5 rounded-xl bg-[#FAF9F7] border border-[#181A1F]/10 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-[11px] text-[#181A1F] truncate">
                            {v.label}
                          </div>
                          <div className="text-[10px] text-[#5B606A]">
                            by {v.savedBy} · {new Date(v.savedAt).toLocaleString()}
                          </div>
                        </div>
                        {canSave && building.status !== 'LIVE' && (
                          <button
                            type="button"
                            onClick={() => onRestoreVersion(building.id, v.id)}
                            className="px-2.5 py-1 rounded-lg bg-white border border-[#181A1F]/14 text-[10px] font-semibold cursor-pointer shrink-0"
                          >
                            Restore
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Owner Danger Zone */}
              {isOwner && (
                <div className="pt-3 border-t border-red-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-red-700 text-[12px]">Delete Building</div>
                    <p className="text-[11px] text-[#5B606A]">
                      Permanently deletes all rooms, walls, furniture, and logs for this building.
                    </p>
                  </div>
                  {!confirmDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="px-3.5 py-2 rounded-xl border border-red-300 bg-red-50 text-red-700 text-[11px] font-semibold hover:bg-red-100 cursor-pointer flex items-center gap-1.5 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete Building
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="px-3 py-1.5 rounded-lg border border-[#181A1F]/15 text-[11px] font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteBuilding(building.id);
                          onClose();
                        }}
                        className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-[11px] font-semibold cursor-pointer"
                      >
                        Confirm Permanent Delete
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: ROOMS & CAPACITY */}
          {tab === 'rooms' && (
            <div className="space-y-3">
              <p className="text-[11px] text-[#5B606A]">
                Lowering room capacity blocks new entries when full (<code>THIS ROOM IS CURRENTLY FULL.</code>) without kicking anyone already inside.
              </p>
              {building.spaces.map((sp) => {
                const occ = getRoomOccupancy(sp.id);
                const furnCount = (roomFurniture[sp.id] || []).length;
                return (
                  <div
                    key={sp.id}
                    className="p-3.5 rounded-2xl border border-[#181A1F]/10 bg-[#FAF9F7] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[13px] text-[#181A1F]">{sp.name}</span>
                        {sp.isMainSpace && (
                          <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#181A1F] text-white">
                            Main
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#5B606A]">
                        {sp.width}m × {sp.depth}m ({sp.width * sp.depth} m²) · Occupancy{' '}
                        <strong>
                          {String(occ).padStart(2, '0')}/{String(sp.capacity).padStart(2, '0')}
                        </strong>{' '}
                        · {furnCount} items · {sp.doors.length} doors
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="text-[10px] font-semibold text-[#5B606A]">Cap:</label>
                      <input
                        type="number"
                        min={1}
                        max={200}
                        disabled={!canCapacity}
                        value={sp.capacity}
                        onChange={(e) =>
                          onUpdateSpaceCapacity(
                            building.id,
                            sp.id,
                            Number(e.target.value) || 1,
                          )
                        }
                        className="w-16 px-2 py-1 rounded-lg border border-[#181A1F]/14 bg-white text-[11px] font-semibold text-center"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          onJumpToSpace(sp.id);
                          onClose();
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#181A1F] text-white text-[11px] font-semibold cursor-pointer"
                      >
                        Go Here
                      </button>
                      {!sp.isMainSpace && canExpand && building.status !== 'LIVE' && (
                        <button
                          type="button"
                          onClick={() => onRemoveConnectedSpace(building.id, sp.id)}
                          className="p-1.5 rounded-lg border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 cursor-pointer"
                          title="Remove room"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 3: SIZE & EXPANSION (SECTION 37) */}
          {tab === 'size' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-[#FAF9F7] border border-[#181A1F]/10">
                  <div className="text-[10px] text-[#5B606A] uppercase font-semibold">Base Preset</div>
                  <div className="text-[15px] font-bold text-[#181A1F] mt-0.5">
                    {stats.mainPresetLabel}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#FAF9F7] border border-[#181A1F]/10">
                  <div className="text-[10px] text-[#5B606A] uppercase font-semibold">Total Area</div>
                  <div className="text-[15px] font-bold text-[#181A1F] mt-0.5">
                    {stats.totalSqm} / {stats.maxTotalSqm} m²
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#FAF9F7] border border-[#181A1F]/10">
                  <div className="text-[10px] text-[#5B606A] uppercase font-semibold">
                    Connected Spaces
                  </div>
                  <div className="text-[15px] font-bold text-[#181A1F] mt-0.5">
                    {stats.connectedCount} / {stats.maxConnectedSpaces}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#FAF9F7] border border-[#181A1F]/10">
                  <div className="text-[10px] text-[#5B606A] uppercase font-semibold">
                    Walls &amp; Furniture
                  </div>
                  <div className="text-[13px] font-bold text-[#181A1F] mt-0.5">
                    {stats.wallsUsed}/{stats.maxWallsAndColumns} walls · {stats.furnitureUsed}/
                    {stats.maxFurnitureBudget} items
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#181A1F]/10 overflow-hidden">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-[#FAF9F7] border-b border-[#181A1F]/10 text-[#5B606A]">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Space</th>
                      <th className="px-3 py-2 font-semibold">Dimensions</th>
                      <th className="px-3 py-2 font-semibold">Area</th>
                      <th className="px-3 py-2 font-semibold">Walls/Cols</th>
                      <th className="px-3 py-2 font-semibold">Furniture</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#181A1F]/8">
                    {building.spaces.map((sp) => (
                      <tr key={sp.id}>
                        <td className="px-3 py-2 font-semibold text-[#181A1F]">
                          {sp.name} {sp.isMainSpace ? '(Main)' : ''}
                        </td>
                        <td className="px-3 py-2">
                          {sp.width}m × {sp.depth}m ({sp.shape})
                        </td>
                        <td className="px-3 py-2">{sp.width * sp.depth} m²</td>
                        <td className="px-3 py-2">{sp.walls.length}</td>
                        <td className="px-3 py-2">{(roomFurniture[sp.id] || []).length}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: PEOPLE & PERMISSIONS */}
          {tab === 'people' && (
            <div className="space-y-5">
              {/* Pending Private Access Requests */}
              {pendingRequests.length > 0 && canMembers && (
                <div className="p-3.5 rounded-2xl bg-[#FFF4F8] border border-[#F28FB1]/45 space-y-2">
                  <div className="font-bold text-[12px] text-[#181A1F]">
                    Pending Private Access Requests ({pendingRequests.length})
                  </div>
                  {pendingRequests.map((req) => (
                    <div
                      key={req.id}
                      className="flex items-center justify-between gap-2 p-2 rounded-xl bg-white border border-[#181A1F]/8"
                    >
                      <div>
                        <span className="font-semibold text-[#181A1F]">{req.displayName}</span>{' '}
                        <span className="text-[#5B606A]">{req.handle}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onRespondAccessRequest(building.id, req.id, false)}
                          className="px-2.5 py-1 rounded-lg border border-[#181A1F]/14 text-[11px] font-semibold cursor-pointer"
                        >
                          Decline
                        </button>
                        <button
                          type="button"
                          onClick={() => onRespondAccessRequest(building.id, req.id, true)}
                          className="px-2.5 py-1 rounded-lg bg-[#181A1F] text-white text-[11px] font-semibold cursor-pointer flex items-center gap-1"
                        >
                          <Check className="w-3 h-3" />
                          Approve
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Invite Player */}
              {canMembers && (
                <div className="p-3.5 rounded-2xl bg-[#FAF9F7] border border-[#181A1F]/10 space-y-2.5">
                  <div className="flex items-center gap-1.5 font-bold text-[#181A1F]">
                    <UserPlus className="w-3.5 h-3.5" />
                    Invite Member / Collaborator
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={inviteQuery}
                      onChange={(e) => setInviteQuery(e.target.value)}
                      placeholder="Search online players or friends..."
                      className="flex-1 px-3 py-1.5 rounded-xl border border-[#181A1F]/12 bg-white text-[12px]"
                    />
                    <select
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value as BuildingRole)}
                      className="px-2.5 py-1.5 rounded-xl border border-[#181A1F]/12 bg-white text-[11px] font-semibold"
                    >
                      <option value="co-owner">Co-owner</option>
                      <option value="builder">Builder</option>
                      <option value="member">Member</option>
                      <option value="visitor">Visitor</option>
                    </select>
                  </div>
                  {inviteCandidates.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {inviteCandidates.map((cand) => (
                        <button
                          key={cand.id}
                          type="button"
                          onClick={() =>
                            onInviteOrUpdateMember(building.id, {
                              userId: cand.id,
                              displayName: cand.displayName,
                              handle: cand.handle,
                              role: inviteRole,
                            })
                          }
                          className="px-2.5 py-1 rounded-lg bg-white border border-[#181A1F]/14 text-[11px] font-medium hover:bg-[#181A1F] hover:text-white transition-colors cursor-pointer"
                        >
                          + {cand.displayName} ({cand.handle})
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-[#5B606A]">
                      No additional players found to invite right now.
                    </p>
                  )}
                </div>
              )}

              {/* Members & Granular 17-Permission Overrides */}
              <div className="space-y-2">
                <div className="font-bold text-[#181A1F]">
                  Building Roster &amp; Permissions ({building.members.length})
                </div>
                {building.members.map((m) => {
                  const isRowOwner = m.userId === building.ownerId;
                  const expanded = expandedPermsUserId === m.userId;
                  return (
                    <div
                      key={m.userId}
                      className="rounded-xl border border-[#181A1F]/10 bg-white overflow-hidden"
                    >
                      <div className="p-3 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-[#181A1F]">{m.displayName}</span>
                            <span className="text-[11px] text-[#5B606A]">{m.handle}</span>
                            {isRowOwner && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-800">
                                <Crown className="w-2.5 h-2.5" />
                                Owner
                              </span>
                            )}
                            {m.isCommModerator && !isRowOwner && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#9D7CF4]/15 text-[#5B3FD1]">
                                Comm Mod
                              </span>
                            )}
                          </div>
                        </div>

                        {!isRowOwner && canMembers && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <select
                              value={m.role}
                              onChange={(e) =>
                                onInviteOrUpdateMember(building.id, {
                                  userId: m.userId,
                                  displayName: m.displayName,
                                  handle: m.handle,
                                  role: e.target.value as BuildingRole,
                                })
                              }
                              className="px-2 py-1 rounded-lg border border-[#181A1F]/12 bg-[#FAF9F7] text-[11px] font-semibold"
                            >
                              <option value="co-owner">Co-owner</option>
                              <option value="builder">Builder</option>
                              <option value="member">Member</option>
                              <option value="visitor">Visitor</option>
                            </select>

                            {canComm && (
                              <button
                                type="button"
                                onClick={() => onToggleCommModerator(building.id, m.userId)}
                                className={`px-2 py-1 rounded-lg border text-[10px] font-semibold cursor-pointer ${
                                  m.isCommModerator
                                    ? 'bg-[#9D7CF4] text-white border-[#9D7CF4]'
                                    : 'bg-white border-[#181A1F]/14 text-[#181A1F]'
                                }`}
                              >
                                Comm Mod
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                setExpandedPermsUserId(expanded ? null : m.userId)
                              }
                              className="px-2 py-1 rounded-lg border border-[#181A1F]/14 bg-[#FAF9F7] text-[10px] font-semibold cursor-pointer"
                            >
                              {expanded ? 'Hide Perms' : '17 Perms'}
                            </button>

                            {isOwner && (
                              <button
                                type="button"
                                onClick={() => onTransferOwnership(building.id, m.userId)}
                                className="px-2 py-1 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-[10px] font-semibold cursor-pointer"
                                title="Transfer building ownership"
                              >
                                Make Owner
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => onRemoveMember(building.id, m.userId)}
                              className="p-1 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                              title="Remove member"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      {expanded && !isRowOwner && (
                        <div className="p-3 border-t border-[#181A1F]/8 bg-[#FAF9F7] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                          {PERM_KEYS.map((pk) => {
                            const allowed = hasBuildingPermission(building, m.userId, pk);
                            return (
                              <button
                                key={pk}
                                type="button"
                                onClick={() =>
                                  onToggleMemberPermission(building.id, m.userId, pk)
                                }
                                className={`px-2.5 py-1.5 rounded-lg border text-left text-[10px] font-semibold flex items-center justify-between gap-2 cursor-pointer ${
                                  allowed
                                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                                    : 'bg-white border-[#181A1F]/10 text-[#5B606A]'
                                }`}
                              >
                                <span className="truncate">{BUILDING_PERMISSION_LABELS[pk]}</span>
                                <span>{allowed ? 'ON' : 'OFF'}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Live Visitors inside building */}
              <div className="space-y-1.5">
                <div className="font-bold text-[#181A1F] flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  Live Visitors Inside ({visitorsInBuilding.length})
                </div>
                {visitorsInBuilding.length === 0 ? (
                  <p className="text-[11px] text-[#5B606A]">
                    No other players are inside this building right now.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {visitorsInBuilding.map((v) => (
                      <span
                        key={v.id}
                        className="px-2.5 py-1 rounded-lg bg-[#FAF9F7] border border-[#181A1F]/10 text-[11px] font-medium"
                      >
                        {v.loadout.displayName} ({v.loadout.handle})
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: VOICE, TEXT & MODERATION LOGS */}
          {tab === 'comm' && (
            <div className="space-y-5">
              {/* Space selector */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold text-[#5B606A]">
                    Configure Room:
                  </span>
                  <select
                    value={activeSpace.id}
                    onChange={(e) => setSelectedSpaceId(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-[#181A1F]/14 bg-[#FAF9F7] text-[12px] font-semibold"
                  >
                    {building.spaces.map((sp) => (
                      <option key={sp.id} value={sp.id}>
                        {sp.name} {sp.isMainSpace ? '(Main)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <span className="text-[11px] text-[#5B606A]">
                  Listening &amp; speaking and voice &amp; text are enforced independently.
                </span>
              </div>

              {/* Independent Voice & Text Modes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-2xl border border-[#181A1F]/10 bg-[#FAF9F7] space-y-2">
                  <div className="font-bold text-[#181A1F] flex items-center gap-1.5">
                    <Mic className="w-3.5 h-3.5 text-[#F28FB1]" />
                    Room Voice Mode
                  </div>
                  <div className="space-y-1">
                    {VOICE_MODES.map((vm) => (
                      <button
                        key={vm}
                        type="button"
                        disabled={!canComm}
                        onClick={() =>
                          onUpdateSpaceComm(building.id, activeSpace.id, { voiceMode: vm })
                        }
                        className={`w-full px-3 py-1.5 rounded-lg border text-left text-[11px] font-semibold cursor-pointer ${
                          activeSpace.commSettings.voiceMode === vm
                            ? 'bg-[#181A1F] text-white border-[#181A1F]'
                            : 'bg-white text-[#181A1F] border-[#181A1F]/10 hover:bg-[#F3F1ED]'
                        }`}
                      >
                        {ROOM_VOICE_MODE_LABELS[vm]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl border border-[#181A1F]/10 bg-[#FAF9F7] space-y-2">
                  <div className="font-bold text-[#181A1F] flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-[#9D7CF4]" />
                    Room Text Chat Mode
                  </div>
                  <div className="space-y-1">
                    {TEXT_MODES.map((tm) => (
                      <button
                        key={tm}
                        type="button"
                        disabled={!canComm}
                        onClick={() =>
                          onUpdateSpaceComm(building.id, activeSpace.id, { textMode: tm })
                        }
                        className={`w-full px-3 py-1.5 rounded-lg border text-left text-[11px] font-semibold cursor-pointer ${
                          activeSpace.commSettings.textMode === tm
                            ? 'bg-[#181A1F] text-white border-[#181A1F]'
                            : 'bg-white text-[#181A1F] border-[#181A1F]/10 hover:bg-[#F3F1ED]'
                        }`}
                      >
                        {ROOM_TEXT_MODE_LABELS[tm]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Request-to-Speak Queue & Active Temp Grants */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-2xl border border-[#181A1F]/10 bg-white space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#181A1F]">
                      Request to Speak Queue ({activeSpace.commSettings.speakingRequests.length})
                    </span>
                    <select
                      value={grantDuration === null ? 'unlimited' : String(grantDuration)}
                      onChange={(e) =>
                        setGrantDuration(
                          e.target.value === 'unlimited' ? null : Number(e.target.value),
                        )
                      }
                      className="px-2 py-1 rounded-lg border border-[#181A1F]/14 bg-[#FAF9F7] text-[10px] font-semibold"
                    >
                      {DURATION_OPTIONS.map((d) => (
                        <option
                          key={d.label}
                          value={d.minutes === null ? 'unlimited' : String(d.minutes)}
                        >
                          Grant: {d.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  {activeSpace.commSettings.speakingRequests.length === 0 ? (
                    <p className="text-[11px] text-[#5B606A]">No pending speaking requests.</p>
                  ) : (
                    activeSpace.commSettings.speakingRequests.map((req) => (
                      <div
                        key={req.id}
                        className="p-2 rounded-xl bg-[#FAF9F7] border border-[#181A1F]/8 flex items-center justify-between gap-2"
                      >
                        <span className="font-semibold text-[11px]">{req.displayName}</span>
                        {canComm && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                onRevokeTempSpeaking(
                                  building.id,
                                  activeSpace.id,
                                  req.userId,
                                  req.displayName,
                                )
                              }
                              className="px-2 py-1 rounded-lg border border-[#181A1F]/14 bg-white text-[10px] font-semibold cursor-pointer"
                            >
                              Deny
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onGrantTempSpeaking(
                                  building.id,
                                  activeSpace.id,
                                  req.userId,
                                  req.displayName,
                                  grantDuration,
                                )
                              }
                              className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-semibold cursor-pointer"
                            >
                              Grant Mic
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>

                <div className="p-3.5 rounded-2xl border border-[#181A1F]/10 bg-white space-y-2.5">
                  <div className="font-bold text-[#181A1F]">
                    Active Temporary Speakers ({activeSpace.commSettings.tempSpeakingGrants.length})
                  </div>
                  {activeSpace.commSettings.tempSpeakingGrants.length === 0 ? (
                    <p className="text-[11px] text-[#5B606A]">No active temporary mic grants.</p>
                  ) : (
                    activeSpace.commSettings.tempSpeakingGrants.map((g) => (
                      <div
                        key={g.userId}
                        className="p-2 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="font-semibold text-[11px] text-emerald-950">
                            {g.displayName}
                          </div>
                          <div className="text-[10px] text-emerald-800">
                            {g.expiresAt === null
                              ? 'Until Revoked'
                              : `Expires ${new Date(g.expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
                          </div>
                        </div>
                        {canComm && (
                          <button
                            type="button"
                            onClick={() =>
                              onRevokeTempSpeaking(
                                building.id,
                                activeSpace.id,
                                g.userId,
                                g.displayName,
                              )
                            }
                            className="px-2.5 py-1 rounded-lg bg-white border border-emerald-300 text-[10px] font-semibold text-emerald-900 cursor-pointer"
                          >
                            Revoke
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Per-Visitor Independent Voice/Text Controls */}
              {visitorsInSelectedSpace.length > 0 && canComm && (
                <div className="p-3.5 rounded-2xl border border-[#181A1F]/10 bg-[#FAF9F7] space-y-2">
                  <div className="font-bold text-[#181A1F]">
                    Players in {activeSpace.name} — Quick Voice &amp; Text Moderation
                  </div>
                  {visitorsInSelectedSpace.map((p) => {
                    const isVoiceMuted = activeSpace.commSettings.mutedVoiceUsers.includes(p.id);
                    const isTextMuted = activeSpace.commSettings.mutedTextUsers.includes(p.id);
                    const isApprovedSpeaker = activeSpace.commSettings.approvedSpeakers.includes(p.id);
                    const isApprovedTexter = activeSpace.commSettings.approvedTexters.includes(p.id);
                    const peerName = p.loadout.displayName;
                    return (
                      <div
                        key={p.id}
                        className="p-2 rounded-xl bg-white border border-[#181A1F]/8 flex flex-wrap items-center justify-between gap-2"
                      >
                        <span className="font-semibold text-[#181A1F]">{peerName}</span>
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                          <button
                            type="button"
                            onClick={() =>
                              onGrantTempSpeaking(
                                building.id,
                                activeSpace.id,
                                p.id,
                                peerName,
                                grantDuration,
                              )
                            }
                            className="px-2 py-1 rounded-lg bg-emerald-50 border border-emerald-300 text-emerald-800 font-semibold cursor-pointer"
                          >
                            + Temp Mic
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateSpaceComm(building.id, activeSpace.id, {
                                toggleApprovedSpeaker: { userId: p.id, displayName: peerName },
                              })
                            }
                            className={`px-2 py-1 rounded-lg border font-semibold cursor-pointer ${
                              isApprovedSpeaker
                                ? 'bg-[#181A1F] text-white border-[#181A1F]'
                                : 'bg-white border-[#181A1F]/14'
                            }`}
                          >
                            {isApprovedSpeaker ? 'Perm Speaker' : 'Approve Mic'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateSpaceComm(building.id, activeSpace.id, {
                                toggleApprovedTexter: { userId: p.id, displayName: peerName },
                              })
                            }
                            className={`px-2 py-1 rounded-lg border font-semibold cursor-pointer ${
                              isApprovedTexter
                                ? 'bg-[#9D7CF4] text-white border-[#9D7CF4]'
                                : 'bg-white border-[#181A1F]/14'
                            }`}
                          >
                            {isApprovedTexter ? 'Perm Texter' : 'Approve Text'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateSpaceComm(building.id, activeSpace.id, {
                                toggleMutedVoice: { userId: p.id, displayName: peerName },
                              })
                            }
                            className={`px-2 py-1 rounded-lg border font-semibold cursor-pointer flex items-center gap-1 ${
                              isVoiceMuted
                                ? 'bg-red-600 text-white border-red-600'
                                : 'bg-white border-[#181A1F]/14'
                            }`}
                          >
                            <MicOff className="w-3 h-3" />
                            {isVoiceMuted ? 'Voice Muted' : 'Mute Mic'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateSpaceComm(building.id, activeSpace.id, {
                                toggleMutedText: { userId: p.id, displayName: peerName },
                              })
                            }
                            className={`px-2 py-1 rounded-lg border font-semibold cursor-pointer flex items-center gap-1 ${
                              isTextMuted
                                ? 'bg-red-600 text-white border-red-600'
                                : 'bg-white border-[#181A1F]/14'
                            }`}
                          >
                            <MessageSquareOff className="w-3 h-3" />
                            {isTextMuted ? 'Text Muted' : 'Mute Text'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Room Announcement */}
              {canComm && (
                <div className="p-3.5 rounded-2xl border border-[#181A1F]/10 bg-[#FAF9F7] space-y-2">
                  <div className="font-bold text-[#181A1F] flex items-center gap-1.5">
                    <Megaphone className="w-3.5 h-3.5 text-[#F28FB1]" />
                    Broadcast Announcement to {activeSpace.name}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={announcementText}
                      onChange={(e) => setAnnouncementText(e.target.value)}
                      placeholder="Send a highlighted host announcement..."
                      className="flex-1 px-3 py-2 rounded-xl border border-[#181A1F]/12 bg-white text-[12px]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!announcementText.trim()) return;
                        onSendAnnouncement(activeSpace.id, announcementText.trim());
                        setAnnouncementText('');
                      }}
                      className="px-4 py-2 rounded-xl bg-[#181A1F] text-white text-[11px] font-semibold cursor-pointer"
                    >
                      Send
                    </button>
                  </div>
                </div>
              )}

              {/* Moderation Audit Logs */}
              <div className="space-y-2">
                <div className="font-bold text-[#181A1F]">
                  Communication Moderation Log ({building.moderationLogs.length})
                </div>
                {building.moderationLogs.length === 0 ? (
                  <p className="text-[11px] text-[#5B606A]">No moderation actions recorded yet.</p>
                ) : (
                  <div className="max-h-44 overflow-y-auto rounded-xl border border-[#181A1F]/10 divide-y divide-[#181A1F]/8 bg-white">
                    {building.moderationLogs.slice(0, 30).map((log) => (
                      <div key={log.id} className="px-3 py-2 flex items-center justify-between gap-2 text-[11px]">
                        <div>
                          <span className="font-semibold text-[#181A1F]">{log.actorName}</span>{' '}
                          <span className="text-[#5B606A]">→</span>{' '}
                          <span className="font-medium text-[#181A1F]">{log.targetName}</span>:{' '}
                          <span>{log.action}</span>
                          {log.temporary && (
                            <span className="ml-1.5 text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#9D7CF4]/15 text-[#5B3FD1]">
                              Temp
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-[#7A808C] shrink-0">
                          {new Date(log.timestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
