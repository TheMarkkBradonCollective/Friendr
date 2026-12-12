import React, { useState } from 'react';
import {
  Award,
  Bell,
  Building2,
  CheckCircle2,
  Coins,
  DoorClosed,
  Home,
  Info,
  LayoutDashboard,
  Lock,
  MessageSquare,
  RotateCw,
  Send,
  Settings,
  ShieldAlert,
  Sofa,
  Trash2,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ACHIEVEMENTS_CATALOG,
  AvatarLoadout,
  DirectMessage,
  PeerAvatarState,
  PlacedFurnitureItem,
  PlayerProgression,
  RoomAccessMode,
  RoomPermissionState,
} from '../data/friendrTypes';
import { FURNITURE_BY_ID, FURNITURE_CATALOG } from '../data/furnitureCatalog';
import { RoomShellSpec } from '../data/roomShells';

export type MenuTab = 'profile' | 'loft' | 'people' | 'controls';

interface FriendrMenuDrawerProps {
  activeTab: MenuTab;
  onChangeTab: (t: MenuTab) => void;
  sessionId: string;
  loadout: AvatarLoadout;
  progression: PlayerProgression;
  assignedLoftId: string | null;
  currentRoom: RoomShellSpec;
  roomPermissions: Record<string, RoomPermissionState>;
  ownedFurnitureIds: string[];
  placedInCurrentRoom: PlacedFurnitureItem[];
  placingCatalogId: string | null;
  canDecorateCurrentRoom: boolean;
  allPeers: PeerAvatarState[];
  friends: string[];
  mutedIds: string[];
  directMessages: DirectMessage[];
  dmTargetPeerId: string | null;
  onSelectDmPeer: (id: string | null) => void;
  onGoToAssignedLoft: () => void;
  onSetRoomAccessMode: (roomId: string, mode: RoomAccessMode) => void;
  onBuyFurniture: (catalogId: string) => void;
  onStartPlaceFurniture: (catalogId: string | null) => void;
  onRotatePlaced: (instanceId: string) => void;
  onRemovePlaced: (instanceId: string) => void;
  onClearRoom: () => void;
  onClaimDailyStreak: () => void;
  onToggleVerified: () => void;
  onOpenWardrobe: () => void;
  onSendDm: (toId: string, toName: string, text: string) => void;
  onToggleFriend: (id: string) => void;
  onToggleMute: (id: string) => void;
  onToggleBlock: (id: string, name: string) => void;
  unreadNotificationCount?: number;
  onInspectPeer: (peer: PeerAvatarState) => void;
  onOpenDashboard?: (sub?: 'overview' | 'notifications' | 'achievements' | 'wallet' | 'marketplace') => void;
  onOpenSettings?: () => void;
  onOpenRoomInfo?: () => void;
  onOpenLocations?: () => void;
  onToggleBuildMode?: () => void;
  onClose: () => void;
}

export const FriendrMenuDrawer: React.FC<FriendrMenuDrawerProps> = ({
  activeTab,
  onChangeTab,
  sessionId,
  loadout,
  progression,
  assignedLoftId,
  currentRoom,
  roomPermissions,
  ownedFurnitureIds,
  placedInCurrentRoom,
  placingCatalogId,
  canDecorateCurrentRoom,
  allPeers,
  friends,
  mutedIds,
  directMessages,
  dmTargetPeerId,
  onSelectDmPeer,
  onGoToAssignedLoft,
  onSetRoomAccessMode,
  onBuyFurniture,
  onStartPlaceFurniture,
  onRotatePlaced,
  onRemovePlaced,
  onClearRoom,
  onClaimDailyStreak,
  onToggleVerified,
  onOpenWardrobe,
  onSendDm,
  onToggleFriend,
  onToggleMute,
  onToggleBlock,
  unreadNotificationCount = 0,
  onInspectPeer,
  onOpenDashboard,
  onOpenSettings,
  onOpenRoomInfo,
  onOpenLocations,
  onToggleBuildMode,
  onClose,
}) => {
  const [dmDraft, setDmDraft] = useState('');

  const myLoftId = assignedLoftId || 'L3-R1';
  const myLoftAccess: RoomAccessMode = roomPermissions[myLoftId]?.accessMode || 'open';

  const ownedCounts = React.useMemo(() => {
    const map: Record<string, number> = {};
    for (const id of ownedFurnitureIds) {
      map[id] = (map[id] || 0) + 1;
    }
    return map;
  }, [ownedFurnitureIds]);

  const activeDmPeer = allPeers.find((p) => p.id === dmTargetPeerId) || allPeers[0] || null;
  const threadMessages = activeDmPeer
    ? directMessages.filter(
        (m) =>
          (m.fromId === sessionId && m.toId === activeDmPeer.id) ||
          (m.fromId === activeDmPeer.id && m.toId === sessionId),
      )
    : [];

  return (
    <div className="fixed inset-y-0 right-0 z-30 w-full max-w-[420px] bg-[#FFFFFF] border-l border-[#181A1F]/12 shadow-2xl flex flex-col">
      {/* Header */}
      <div className="px-5 py-4 border-b border-[#181A1F]/10 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center" aria-hidden="true">
            <span className="w-3.5 h-3.5 rounded-full bg-[#F28FB1]" />
            <span className="w-3.5 h-3.5 -ml-1.5 rounded-full bg-[#7ED0F5]" />
          </span>
          <div>
            <h2 className="font-display text-base font-semibold text-[#181A1F]">
              Friendr Menu
            </h2>
            <p className="text-[11px] text-[#68707D]">
              {loadout.displayName} · @{loadout.handle}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {onOpenDashboard && (
            <button
              type="button"
              onClick={() => onOpenDashboard('notifications')}
              title="Notifications"
              className="relative p-1.5 rounded-lg text-[#5C6370] hover:bg-[#F3F3EE] hover:text-[#181A1F] cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadNotificationCount > 0 && (
                <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-[#F28FB1]" />
              )}
            </button>
          )}
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              title="Settings"
              className="p-1.5 rounded-lg text-[#5C6370] hover:bg-[#F3F3EE] hover:text-[#181A1F] cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Menu"
            className="p-1.5 rounded-lg text-[#5C6370] hover:bg-[#F3F3EE] hover:text-[#181A1F] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Quick Social & Room Shortcuts */}
      {(onOpenDashboard || onOpenRoomInfo || onToggleBuildMode) && (
        <div className="px-4 py-2 border-b border-[#181A1F]/10 bg-[#FFFFFF] flex flex-wrap gap-1.5">
          {onOpenDashboard && (
            <button
              type="button"
              onClick={() => onOpenDashboard('overview')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium bg-[#FAFAF7] hover:bg-[#EAEAE3] border border-[#181A1F]/10 rounded-lg cursor-pointer"
            >
              <LayoutDashboard className="w-3.5 h-3.5 text-[#6242BA]" />
              <span>Dashboard</span>
            </button>
          )}
          {onOpenRoomInfo && (
            <button
              type="button"
              onClick={onOpenRoomInfo}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium bg-[#FAFAF7] hover:bg-[#EAEAE3] border border-[#181A1F]/10 rounded-lg cursor-pointer"
            >
              <Info className="w-3.5 h-3.5 text-[#267AA8]" />
              <span>Room Info</span>
            </button>
          )}
          {onOpenLocations && (
            <button
              type="button"
              onClick={onOpenLocations}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium bg-[#FFF3F8] hover:bg-[#FFE6F0] border border-[#F28FB1]/45 text-[#181A1F] rounded-lg cursor-pointer"
            >
              <Building2 className="w-3.5 h-3.5 text-[#D94F84]" />
              <span>Locations</span>
            </button>
          )}
          {onToggleBuildMode && canDecorateCurrentRoom && (
            <button
              type="button"
              onClick={onToggleBuildMode}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium bg-[#F6F3FE] hover:bg-[#ECE5FD] border border-[#9D7CF4]/35 text-[#6242BA] rounded-lg cursor-pointer"
            >
              <Sofa className="w-3.5 h-3.5" />
              <span>Build Mode</span>
            </button>
          )}
        </div>
      )}

      {/* Tab Strip */}
      <div className="px-4 py-2 border-b border-[#181A1F]/10 bg-[#FAFAF7] grid grid-cols-4 gap-1">
        {(
          [
            ['profile', 'Profile'],
            ['loft', 'Loft & Decor'],
            ['people', 'People & DM'],
            ['controls', 'Controls'],
          ] as [MenuTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => onChangeTab(id)}
            className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === id
                ? 'bg-[#181A1F] text-white'
                : 'text-[#525864] hover:bg-[#EAEAE3] hover:text-[#181A1F]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto arch-scroll p-5 space-y-5">
        {activeTab === 'profile' && (
          <>
            {/* Identity + Verified Status */}
            <div className="p-4 rounded-xl border border-[#181A1F]/10 bg-[#FAFAF7] flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-display text-base font-semibold text-[#181A1F]">
                    {loadout.displayName}
                  </span>
                  {progression.verified && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2BA866]">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      VERIFIED
                    </span>
                  )}
                </div>
                <p className="text-xs font-mono text-[#68707D]">
                  @{loadout.handle} · Assigned Loft {myLoftId}
                </p>
              </div>
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={onOpenWardrobe}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-[#181A1F] hover:bg-[#2B303A] rounded-lg cursor-pointer"
                >
                  Edit Avatar
                </button>
                <button
                  type="button"
                  onClick={onToggleVerified}
                  className="px-3 py-1 text-[11px] font-medium text-[#2BA866] bg-[#E8F8EE] rounded-md cursor-pointer"
                >
                  {progression.verified ? 'Verified Active' : 'Verify Account'}
                </button>
              </div>
            </div>

            {/* Progression Metrics: AURA (Blue), PULSE (Purple), STREAKS (Pink) */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="p-3 rounded-xl border border-[#7ED0F5]/60 bg-[#F2FAFE]">
                <p className="text-[10px] font-mono uppercase tracking-wider text-[#267AA8]">
                  AURA
                </p>
                <p className="mt-1 font-display text-xl font-bold text-[#181A1F] tabular-nums">
                  {progression.aura}
                </p>
                <p className="text-[10px] text-[#5C6370]">Reputation</p>
              </div>
              <div className="p-3 rounded-xl border border-[#9D7CF4]/55 bg-[#F6F3FE]">
                <p className="text-[10px] font-mono uppercase tracking-wider text-[#6242BA]">
                  PULSE
                </p>
                <p className="mt-1 font-display text-xl font-bold text-[#181A1F] tabular-nums">
                  {progression.pulse}
                </p>
                <p className="text-[10px] text-[#5C6370]">Activity</p>
              </div>
              <div className="p-3 rounded-xl border border-[#F28FB1]/60 bg-[#FEF4F8]">
                <p className="text-[10px] font-mono uppercase tracking-wider text-[#B63D69]">
                  STREAKS
                </p>
                <p className="mt-1 font-display text-xl font-bold text-[#181A1F] tabular-nums">
                  {progression.streaks}d
                </p>
                <button
                  type="button"
                  onClick={onClaimDailyStreak}
                  className="mt-0.5 text-[10px] font-semibold text-[#B63D69] underline cursor-pointer"
                >
                  Claim Daily
                </button>
              </div>
            </div>

            {/* Dual Currency: Yuanzi (paper) & Tongbao (coins) */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3.5 rounded-xl border border-[#181A1F]/10 bg-[#FFFFFF] flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-medium text-[#68707D]">Yuanzi (Notes)</p>
                  <p className="font-mono text-lg font-bold text-[#181A1F] tabular-nums">
                    {progression.yuanzi.toLocaleString()}
                  </p>
                </div>
                <span className="text-xs font-mono font-semibold text-[#9D7CF4]">YZ</span>
              </div>
              <div className="p-3.5 rounded-xl border border-[#181A1F]/10 bg-[#FFFFFF] flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-medium text-[#68707D]">Tongbao (Coins)</p>
                  <p className="font-mono text-lg font-bold text-[#181A1F] tabular-nums">
                    {progression.tongbao.toLocaleString()}
                  </p>
                </div>
                <Coins className="w-5 h-5 text-[#EAB308]" />
              </div>
            </div>

            {/* Achievements (Yellow) */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-[#181A1F]">
                  <Award className="w-4 h-4 text-[#EAB308]" />
                  Achievements ({progression.unlockedAchievements.length}/{ACHIEVEMENTS_CATALOG.length})
                </span>
              </div>
              <div className="space-y-2">
                {ACHIEVEMENTS_CATALOG.map((ach) => {
                  const unlocked = progression.unlockedAchievements.includes(ach.id);
                  return (
                    <div
                      key={ach.id}
                      className={`p-3 rounded-xl border ${
                        unlocked
                          ? 'bg-[#FEFBE8] border-[#EAB308]/55'
                          : 'bg-[#FAFAF7] border-[#181A1F]/8 opacity-75'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#181A1F]">{ach.title}</span>
                        <span className="text-[11px] font-mono text-[#8A6700]">
                          +{ach.rewardYuanzi} YZ · +{ach.rewardTongbao} TB
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#5C6370]">{ach.description}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {activeTab === 'loft' && (
          <>
            {/* Assigned Residential Loft (L3+) & Permissions */}
            <div className="p-4 rounded-xl border border-[#181A1F]/12 bg-[#FAFAF7] space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-wider text-[#F28FB1]">
                    Residential Assignment (L3+)
                  </p>
                  <h3 className="font-display text-base font-semibold text-[#181A1F]">
                    Loft {myLoftId}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={onGoToAssignedLoft}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#181A1F] hover:bg-[#2B303A] rounded-lg cursor-pointer"
                >
                  <Home className="w-3.5 h-3.5" />
                  <span>Go to Loft</span>
                </button>
              </div>

              <div>
                <p className="text-xs font-medium text-[#393E47] mb-1.5">
                  Door Entry Permissions
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      ['open', 'Open Door', DoorClosed],
                      ['friends', 'Friends Only', Users],
                      ['locked', 'Locked', Lock],
                    ] as const
                  ).map(([mode, label, Icon]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onSetRoomAccessMode(myLoftId, mode)}
                      className={`flex items-center justify-center gap-1 py-2 px-2 text-xs font-medium rounded-lg border cursor-pointer ${
                        myLoftAccess === mode
                          ? 'bg-[#181A1F] border-[#181A1F] text-white'
                          : 'bg-[#FFFFFF] border-[#181A1F]/12 text-[#393E47] hover:bg-[#F1F1EC]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Furniture Placement in Current Room */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-sm font-semibold text-[#181A1F]">
                    Decorating: {currentRoom.title}
                  </h3>
                  <p className="text-[11px] text-[#68707D]">
                    {canDecorateCurrentRoom
                      ? 'Buy pieces below, click Place, then click floor. Press R to rotate.'
                      : 'Visit your assigned loft or a public hall to place furniture.'}
                  </p>
                </div>
                {placedInCurrentRoom.length > 0 && canDecorateCurrentRoom && (
                  <button
                    type="button"
                    onClick={onClearRoom}
                    className="text-[11px] font-medium text-[#B63D69] hover:underline cursor-pointer"
                  >
                    Store All
                  </button>
                )}
              </div>

              {/* Currently placed items in this room */}
              {placedInCurrentRoom.length > 0 && (
                <div className="space-y-1.5">
                  {placedInCurrentRoom.map((item) => {
                    const spec = FURNITURE_BY_ID[item.catalogId];
                    return (
                      <div
                        key={item.instanceId}
                        className="px-3 py-2 rounded-lg border border-[#181A1F]/10 bg-[#FAFAF7] flex items-center justify-between text-xs"
                      >
                        <span className="font-medium text-[#181A1F]">
                          {spec?.name || item.catalogId}{' '}
                          <span className="font-mono text-[#68707D]">({item.rotationDeg}°)</span>
                        </span>
                        {canDecorateCurrentRoom && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onRotatePlaced(item.instanceId)}
                              title="Rotate 90 deg"
                              className="p-1 rounded hover:bg-[#EAEAE3] cursor-pointer"
                            >
                              <RotateCw className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemovePlaced(item.instanceId)}
                              title="Store back in inventory"
                              className="p-1 rounded text-[#B63D69] hover:bg-[#FCE8EF] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Furniture Shop & Inventory */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#181A1F] flex items-center gap-1.5">
                  <Sofa className="w-4 h-4 text-[#9D7CF4]" />
                  Atelier Furniture Catalog
                </span>
                <span className="font-mono text-[#5C6370]">
                  {progression.yuanzi} YZ · {progression.tongbao} TB
                </span>
              </div>

              <div className="space-y-2">
                {FURNITURE_CATALOG.map((item) => {
                  const owned = ownedCounts[item.id] || 0;
                  const isPlacing = placingCatalogId === item.id;
                  return (
                    <div
                      key={item.id}
                      className="p-3 rounded-xl border border-[#181A1F]/10 bg-[#FFFFFF] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-[#181A1F] truncate">
                            {item.name}
                          </span>
                          {owned > 0 && (
                            <span className="text-[10px] font-mono text-[#6242BA]">
                              x{owned} owned
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#68707D] truncate">{item.description}</p>
                        <p className="mt-0.5 text-[10px] font-mono text-[#525864]">
                          {item.yuanziPrice > 0
                            ? `${item.yuanziPrice} Yuanzi`
                            : `${item.tongbaoPrice} Tongbao`}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onBuyFurniture(item.id)}
                          className="px-2.5 py-1.5 text-[11px] font-medium bg-[#F4F4EF] hover:bg-[#EAEAE3] text-[#181A1F] rounded-md cursor-pointer"
                        >
                          Buy
                        </button>
                        {owned > 0 && canDecorateCurrentRoom && (
                          <button
                            type="button"
                            onClick={() => onStartPlaceFurniture(isPlacing ? null : item.id)}
                            className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-md cursor-pointer ${
                              isPlacing
                                ? 'bg-[#F28FB1] text-[#181A1F]'
                                : 'bg-[#181A1F] text-white'
                            }`}
                          >
                            {isPlacing ? 'Cancel' : 'Place'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {activeTab === 'people' && (
          <>
            {/* Active Players */}
            <div>
              <h3 className="text-xs font-semibold text-[#181A1F] mb-2">
                Online Players ({allPeers.length})
              </h3>
              {allPeers.length === 0 ? (
                <p className="p-3 rounded-xl border border-[#181A1F]/8 bg-[#FAFAF7] text-xs text-[#68707D]">
                  No other players online right now.
                </p>
              ) : (
                <div className="space-y-2">
                  {allPeers.map((peer) => {
                    const isFriend = friends.includes(peer.id);
                    const isMuted = mutedIds.includes(peer.id);
                    return (
                      <div
                        key={peer.id}
                        className="p-3 rounded-xl border border-[#181A1F]/10 bg-[#FAFAF7] flex items-center justify-between gap-2"
                      >
                        <button
                          type="button"
                          onClick={() => onInspectPeer(peer)}
                          className="text-left min-w-0 cursor-pointer"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-semibold text-[#181A1F] truncate">
                              {peer.loadout.displayName}
                            </span>
                            {peer.verified && (
                              <span className="text-[10px] font-bold text-[#2BA866]">✓</span>
                            )}
                            {isFriend && (
                              <span className="text-[10px] font-mono text-[#F28FB1]">Friend</span>
                            )}
                          </div>
                          <p className="text-[11px] font-mono text-[#68707D]">
                            In {peer.roomId} · AURA {peer.aura}
                          </p>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onSelectDmPeer(peer.id)}
                            title="Direct Message"
                            className="p-1.5 rounded-md bg-[#FFFFFF] border border-[#181A1F]/10 hover:bg-[#E5F4FC] cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-[#181A1F]" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleFriend(peer.id)}
                            title={isFriend ? 'Remove Friend' : 'Add Friend'}
                            className={`p-1.5 rounded-md border cursor-pointer ${
                              isFriend
                                ? 'bg-[#FCE8EF] border-[#F28FB1] text-[#B63D69]'
                                : 'bg-[#FFFFFF] border-[#181A1F]/10 text-[#181A1F]'
                            }`}
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleMute(peer.id)}
                            title={isMuted ? 'Unmute Voice' : 'Mute Voice'}
                            className="p-1.5 rounded-md bg-[#FFFFFF] border border-[#181A1F]/10 hover:bg-[#F3F3EE] cursor-pointer"
                          >
                            {isMuted ? (
                              <VolumeX className="w-3.5 h-3.5 text-[#B63D69]" />
                            ) : (
                              <Volume2 className="w-3.5 h-3.5 text-[#181A1F]" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleBlock(peer.id, peer.loadout.displayName)}
                            title="Block User"
                            className="p-1.5 rounded-md bg-[#FFFFFF] border border-[#181A1F]/10 hover:bg-[#FCE8EF] text-[#5C6370] cursor-pointer"
                          >
                            <ShieldAlert className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Direct Messaging Thread */}
            {activeDmPeer && (
              <div className="p-3.5 rounded-xl border border-[#181A1F]/12 bg-[#FFFFFF] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#181A1F]">
                    DM with {activeDmPeer.loadout.displayName}
                  </span>
                  <span className="text-[11px] font-mono text-[#68707D]">
                    @{activeDmPeer.loadout.handle}
                  </span>
                </div>

                <div className="max-h-40 overflow-y-auto arch-scroll space-y-1.5 bg-[#FAFAF7] p-2.5 rounded-lg">
                  {threadMessages.length === 0 ? (
                    <p className="text-[11px] text-[#68707D] text-center py-3">
                      Say hello to {activeDmPeer.loadout.displayName}
                    </p>
                  ) : (
                    threadMessages.map((m) => {
                      const mine = m.fromId === sessionId;
                      return (
                        <div
                          key={m.id}
                          className={`text-xs px-2.5 py-1.5 rounded-lg max-w-[85%] ${
                            mine
                              ? 'ml-auto bg-[#181A1F] text-white'
                              : 'bg-[#FFFFFF] border border-[#181A1F]/10 text-[#181A1F]'
                          }`}
                        >
                          {m.text}
                        </div>
                      );
                    })
                  )}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!dmDraft.trim()) return;
                    onSendDm(activeDmPeer.id, activeDmPeer.loadout.displayName, dmDraft);
                    setDmDraft('');
                  }}
                  className="flex gap-1.5"
                >
                  <input
                    type="text"
                    value={dmDraft}
                    onChange={(e) => setDmDraft(e.target.value)}
                    placeholder={`Message ${activeDmPeer.loadout.displayName}...`}
                    className="flex-1 px-3 py-1.5 text-xs bg-[#FAFAF7] border border-[#181A1F]/14 rounded-lg focus:outline-none focus:border-[#7ED0F5]"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 bg-[#181A1F] text-white rounded-lg cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            )}
          </>
        )}

        {activeTab === 'controls' && (
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-[#181A1F]">
              Controls &amp; Shortcuts
            </h3>
            <div className="divide-y divide-[#181A1F]/8 border border-[#181A1F]/10 rounded-xl bg-[#FAFAF7]">
              {[
                ['WASD / Arrows / Click', 'Walk inside current room'],
                ['T (Hold)', 'Push-to-Talk proximity voice'],
                ['C', 'Open / Focus public room chat'],
                ['R', 'Cycle Voice Range (or Rotate furniture)'],
                ['Z', 'Cycle ISO zoom (Walk / Close / Fit)'],
                ['F', 'Toggle Follow / Free camera'],
                ['V', 'Switch Camera (Isometric / 3rd-Person / Overhead)'],
                ['E', 'Enter nearby door or elevator car'],
                ['M', 'Toggle Friendr Menu'],
              ].map(([keyLabel, desc]) => (
                <div key={keyLabel} className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
                  <span className="font-mono font-semibold text-[#181A1F]">{keyLabel}</span>
                  <span className="text-[#5C6370] text-right">{desc}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
