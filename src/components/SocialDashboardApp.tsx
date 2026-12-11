import React, { useMemo, useState } from 'react';
import {
  Award,
  Bell,
  CheckCircle2,
  Coins,
  Flag,
  Flame,
  Home,
  MessageSquare,
  Search,
  Send,
  Settings,
  Shield,
  ShoppingBag,
  Sparkles,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  Zap,
} from 'lucide-react';
import {
  ACHIEVEMENTS_CATALOG,
  ActivityLogEntry,
  AgeTier,
  AppNotification,
  AppSettingsState,
  AvatarLoadout,
  DirectMessage,
  FriendRequestRecord,
  ModerationReport,
  PeerAvatarState,
  PlayerProgression,
  SocialSubView,
  WalletTransaction,
} from '../data/friendrTypes';
import { FURNITURE_CATALOG, FurnitureCatalogItem } from '../data/furnitureCatalog';
import { FriendrLogo } from './FriendrLogo';
import { SettingsPanel } from './SettingsPanel';

interface SearchablePlayer {
  id: string;
  displayName: string;
  handle: string;
  online: boolean;
  roomId?: string;
  verified: boolean;
  accentColor: string;
  peer?: PeerAvatarState;
}

interface SocialDashboardAppProps {
  subView: SocialSubView;
  onChangeSubView: (v: SocialSubView) => void;
  sessionId: string;
  isGuest: boolean;
  ageTier: AgeTier;
  email: string;
  loadout: AvatarLoadout;
  bio: string;
  progression: PlayerProgression;
  assignedLoftId: string | null;
  freeRoomsCount: number;
  lobbyQueuePosition: number;
  ownedFurnitureIds: string[];
  friends: string[];
  friendRequests: FriendRequestRecord[];
  blockedIds: string[];
  mutedIds: string[];
  directMessages: DirectMessage[];
  notifications: AppNotification[];
  unreadNotificationCount: number;
  transactions: WalletTransaction[];
  activityLogs: ActivityLogEntry[];
  reports: ModerationReport[];
  settings: AppSettingsState;
  allPeers: PeerAvatarState[];
  searchablePlayers: SearchablePlayer[];
  onEnterWorld: (targetRoomId?: string) => void;
  onOpenCharacterEdit: () => void;
  onUpgradeAccount: () => void;
  onUpdateBio: (bio: string) => void;
  onClaimDailyStreak: () => void;
  onToggleVerified: () => void;
  onBuyFurniture: (catalogId: string) => boolean;
  onSendDm: (toId: string, toName: string, text: string) => void;
  onSendFriendRequest: (toId: string, toName: string) => void;
  onRespondFriendRequest: (requestId: string, accepted: boolean) => void;
  onToggleFriend: (peerId: string) => void;
  onToggleMute: (peerId: string) => void;
  onToggleBlock: (peerId: string, peerName: string) => void;
  onSubmitReport: (
    targetId: string,
    targetName: string,
    reason: string,
    category: 'player' | 'chat',
  ) => void;
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  onUpdateSettings: (updater: (prev: AppSettingsState) => AppSettingsState) => void;
  onSignOut: () => void;
  onDeleteAccount: () => void;
}

export const SocialDashboardApp: React.FC<SocialDashboardAppProps> = ({
  subView,
  onChangeSubView,
  sessionId,
  isGuest,
  ageTier,
  email,
  loadout,
  bio,
  progression,
  assignedLoftId,
  freeRoomsCount,
  lobbyQueuePosition,
  ownedFurnitureIds,
  friends,
  friendRequests,
  blockedIds,
  mutedIds,
  directMessages,
  notifications,
  unreadNotificationCount,
  transactions,
  activityLogs,
  reports,
  settings,
  allPeers,
  searchablePlayers,
  onEnterWorld,
  onOpenCharacterEdit,
  onUpgradeAccount,
  onUpdateBio,
  onClaimDailyStreak,
  onToggleVerified,
  onBuyFurniture,
  onSendDm,
  onSendFriendRequest,
  onRespondFriendRequest,
  onToggleFriend,
  onToggleMute,
  onToggleBlock,
  onSubmitReport,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onUpdateSettings,
  onSignOut,
  onDeleteAccount,
}) => {
  const [profilePublicView, setProfilePublicView] = useState(true);
  const [editingBio, setEditingBio] = useState(false);
  const [bioDraft, setBioDraft] = useState(bio);

  const [friendSearch, setFriendSearch] = useState('');
  const [playerSearchQuery, setPlayerSearchQuery] = useState('');
  const [convoSearch, setConvoSearch] = useState('');
  const [activeDmId, setActiveDmId] = useState<string | null>(null);
  const [dmDraft, setDmDraft] = useState('');
  const [notifFilter, setNotifFilter] = useState<'all' | 'unread'>('all');
  const [achCategory, setAchCategory] = useState<'All' | 'Exploration' | 'Social' | 'Home & Style'>(
    'All',
  );
  const [shopCategory, setShopCategory] = useState<'All' | FurnitureCatalogItem['category']>('All');
  const [selectedShopItem, setSelectedShopItem] = useState<FurnitureCatalogItem | null>(null);
  const [inspectedUser, setInspectedUser] = useState<SearchablePlayer | null>(null);

  const [reportTargetName, setReportTargetName] = useState('');
  const [reportCategory, setReportCategory] = useState<'player' | 'chat'>('player');
  const [reportReason, setReportReason] = useState('Harassment or Spam');

  const onlineFriends = useMemo(
    () => allPeers.filter((p) => friends.includes(p.id)),
    [allPeers, friends],
  );

  const friendDirectoryEntries = useMemo(() => {
    return friends.map((fid) => {
      const live = allPeers.find((p) => p.id === fid);
      const fromSearch = searchablePlayers.find((s) => s.id === fid);
      return {
        id: fid,
        displayName: live?.loadout.displayName || fromSearch?.displayName || fid,
        handle: live?.loadout.handle || fromSearch?.handle || fid,
        online: Boolean(live),
        roomId: live?.roomId !== 'OFF-WORLD' ? live?.roomId : undefined,
        verified: live?.verified ?? fromSearch?.verified ?? false,
        accentColor: live?.loadout.accentColor || fromSearch?.accentColor || '#F28FB1',
        peer: live,
      };
    });
  }, [allPeers, friends, searchablePlayers]);

  const pendingIncomingRequests = useMemo(
    () => friendRequests.filter((r) => r.toId === sessionId && r.status === 'pending'),
    [friendRequests, sessionId],
  );

  const conversationList = useMemo(() => {
    const map = new Map<
      string,
      { id: string; name: string; lastText: string; timestamp: number; unread: boolean }
    >();
    for (const p of allPeers) {
      map.set(p.id, {
        id: p.id,
        name: p.loadout.displayName,
        lastText: 'Online now',
        timestamp: p.updatedAt,
        unread: false,
      });
    }
    for (const m of directMessages) {
      const otherId = m.fromId === sessionId ? m.toId : m.fromId;
      const otherName = m.fromId === sessionId ? m.toName : m.fromName;
      map.set(otherId, {
        id: otherId,
        name: otherName,
        lastText: m.text,
        timestamp: m.timestamp,
        unread: m.fromId !== sessionId && !m.read,
      });
    }
    const q = convoSearch.trim().toLowerCase();
    return Array.from(map.values())
      .filter((c) => !q || c.name.toLowerCase().includes(q))
      .sort((a, b) => b.timestamp - a.timestamp);
  }, [allPeers, convoSearch, directMessages, sessionId]);

  const activeThreadTarget =
    conversationList.find((c) => c.id === activeDmId) || conversationList[0] || null;
  const threadMessages = activeThreadTarget
    ? directMessages.filter(
        (m) =>
          (m.fromId === sessionId && m.toId === activeThreadTarget.id) ||
          (m.fromId === activeThreadTarget.id && m.toId === sessionId),
      )
    : [];

  const ownedCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const id of ownedFurnitureIds) counts[id] = (counts[id] || 0) + 1;
    return counts;
  }, [ownedFurnitureIds]);

  const formatTime = (ts: number) =>
    new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const AvatarBadge = ({
    name,
    color,
    size = 'md',
  }: {
    name: string;
    color: string;
    size?: 'sm' | 'md' | 'lg';
  }) => {
    const dim = size === 'lg' ? 'w-14 h-14 text-lg' : size === 'sm' ? 'w-8 h-8 text-xs' : 'w-10 h-10 text-sm';
    return (
      <div
        className={`${dim} rounded-full flex items-center justify-center font-display font-bold text-[#181A1F] border border-[#181A1F]/12 shrink-0`}
        style={{ backgroundColor: color || '#F28FB1' }}
      >
        {name.slice(0, 2).toUpperCase()}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#FAFAF7] text-[#181A1F] flex flex-col pb-20 md:pb-0">
      {/* Desktop & Mobile Top Bar (3-Zone Contract) */}
      <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 bg-[#FFFFFF] border-b border-[#181A1F]/10 flex items-center justify-between gap-6">
        <button
          type="button"
          onClick={() => onChangeSubView('overview')}
          className="cursor-pointer"
        >
          <FriendrLogo size="md" />
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#525864]">
          {(
            [
              ['overview', 'Dashboard'],
              ['profile', 'Profile'],
              ['friends', 'Friends'],
              ['messaging', 'Messages'],
              ['marketplace', 'Shop'],
            ] as [SocialSubView, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => onChangeSubView(id)}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subView === id
                  ? 'border-[#181A1F] text-[#181A1F]'
                  : 'border-transparent hover:text-[#181A1F]'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onChangeSubView('notifications')}
            aria-label="Notifications"
            className="relative p-2 rounded-lg text-[#525864] hover:bg-[#F4F4EF] cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            {unreadNotificationCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#F28FB1] text-[#181A1F] text-[10px] font-bold flex items-center justify-center">
                {unreadNotificationCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => onEnterWorld()}
            className="min-h-[38px] px-4 py-2 text-xs font-semibold text-white bg-[#181A1F] hover:bg-[#2B303A] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            Enter Friendr
          </button>
        </div>
      </header>

      {/* Main Content Shell */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-7 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Desktop Left Navigation Rail */}
        <aside className="hidden lg:flex lg:col-span-3 flex-col gap-5">
          <div className="bg-[#FFFFFF] border border-[#181A1F]/10 rounded-2xl p-4 space-y-3">
            <div className="flex items-center gap-3">
              <AvatarBadge name={loadout.displayName} color={loadout.accentColor} />
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <p className="text-sm font-semibold text-[#181A1F] truncate">
                    {loadout.displayName}
                  </p>
                  {progression.verified && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#2BA866] shrink-0" />
                  )}
                </div>
                <p className="text-xs font-mono text-[#68707D] truncate">@{loadout.handle}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenCharacterEdit}
              className="w-full py-2 text-xs font-medium bg-[#FAFAF7] hover:bg-[#F1F1EC] border border-[#181A1F]/10 rounded-lg cursor-pointer"
            >
              Customize Character
            </button>
          </div>

          <nav className="bg-[#FFFFFF] border border-[#181A1F]/10 rounded-2xl p-2 space-y-0.5">
            {(
              [
                ['overview', 'Dashboard', Home],
                ['profile', 'Player Profile', UserCheck],
                ['friends', `Friends (${friends.length})`, Users],
                ['messaging', 'Messages', MessageSquare],
                [
                  'notifications',
                  unreadNotificationCount > 0
                    ? `Notifications (${unreadNotificationCount})`
                    : 'Notifications',
                  Bell,
                ],
                ['search', 'Player Search', Search],
                ['marketplace', 'Marketplace', ShoppingBag],
                ['wallet', 'Currency Wallet', Wallet],
                ['achievements', 'Achievements', Award],
                ['moderation', 'Safety & Reports', Shield],
                ['settings', 'Settings & Privacy', Settings],
              ] as [SocialSubView, string, React.ComponentType<{ className?: string }>][]
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => onChangeSubView(id)}
                className={`w-full px-3 py-2.5 rounded-xl text-xs font-medium flex items-center gap-2.5 cursor-pointer transition-colors ${
                  subView === id
                    ? 'bg-[#181A1F] text-white'
                    : 'text-[#525864] hover:bg-[#FAFAF7] hover:text-[#181A1F]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            ))}
          </nav>
        </aside>

        {/* Active Social SubView Content */}
        <section className="lg:col-span-9 space-y-6">
          {/* VIEW 06: Main Dashboard */}
          {subView === 'overview' && (
            <div className="space-y-6">
              {isGuest && (
                <div className="p-4 rounded-2xl bg-[#FDF1F5] border border-[#F28FB1]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#181A1F]">
                      You are signed in as a Guest
                    </p>
                    <p className="text-xs text-[#525864]">
                      Create a permanent account to unlock verification and full loft door locking.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onUpgradeAccount}
                    className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#181A1F] rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    Create Permanent Account
                  </button>
                </div>
              )}

              {/* Hero Identity + Primary Enter Friendr CTA */}
              <div className="bg-[#FFFFFF] border border-[#181A1F]/10 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                <div className="flex items-center gap-4">
                  <AvatarBadge name={loadout.displayName} color={loadout.accentColor} size="lg" />
                  <div>
                    <div className="flex items-center gap-2">
                      <h1 className="font-display text-xl sm:text-2xl font-bold text-[#181A1F]">
                        {loadout.displayName}
                      </h1>
                      {progression.verified && (
                        <button
                          type="button"
                          onClick={() => onChangeSubView('verified')}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#2BA866] cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Verified</span>
                        </button>
                      )}
                    </div>
                    <p className="text-xs font-mono text-[#68707D]">
                      @{loadout.handle} ·{' '}
                      {assignedLoftId
                        ? `Assigned Loft ${assignedLoftId} (${freeRoomsCount}/140 AVAILABLE)`
                        : `Main Lobby Queue #${Math.max(1, lobbyQueuePosition)} · 0/140 AVAILABLE`}{' '}
                      · {ageTier}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onOpenCharacterEdit}
                    className="min-h-[44px] px-4 py-2 text-xs font-semibold text-[#181A1F] bg-[#F4F4EF] hover:bg-[#EAEAE3] rounded-lg cursor-pointer"
                  >
                    Wardrobe
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeSubView('settings')}
                    className="min-h-[44px] px-4 py-2 text-xs font-semibold text-[#181A1F] bg-[#F4F4EF] hover:bg-[#EAEAE3] rounded-lg cursor-pointer"
                  >
                    Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => onEnterWorld()}
                    className="min-h-[44px] px-5 py-2 text-xs font-semibold text-white bg-[#181A1F] hover:bg-[#2B303A] rounded-lg cursor-pointer"
                  >
                    Enter Friendr
                  </button>
                </div>
              </div>

              {/* Progression Strip: AURA (Blue), PULSE (Purple), STREAKS (Pink), VERIFIED (Green) */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <button
                  type="button"
                  onClick={() => onChangeSubView('aura')}
                  className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#7ED0F5]/70 hover:border-[#267AA8] text-left cursor-pointer transition-colors"
                >
                  <p className="text-[11px] font-mono text-[#267AA8]">AURA</p>
                  <p className="mt-1 font-display text-2xl font-bold text-[#181A1F] tabular-nums">
                    {progression.aura}
                  </p>
                  <p className="mt-0.5 text-xs text-[#68707D]">Social reputation</p>
                </button>

                <button
                  type="button"
                  onClick={() => onChangeSubView('pulse')}
                  className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#9D7CF4]/60 hover:border-[#6242BA] text-left cursor-pointer transition-colors"
                >
                  <p className="text-[11px] font-mono text-[#6242BA]">PULSE</p>
                  <p className="mt-1 font-display text-2xl font-bold text-[#181A1F] tabular-nums">
                    {progression.pulse}
                  </p>
                  <p className="mt-0.5 text-xs text-[#68707D]">Activity score</p>
                </button>

                <button
                  type="button"
                  onClick={() => onChangeSubView('streaks')}
                  className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#F28FB1]/70 hover:border-[#B63D69] text-left cursor-pointer transition-colors"
                >
                  <p className="text-[11px] font-mono text-[#B63D69]">STREAKS</p>
                  <p className="mt-1 font-display text-2xl font-bold text-[#181A1F] tabular-nums">
                    {progression.streaks}d
                  </p>
                  <p className="mt-0.5 text-xs text-[#68707D]">Consistency</p>
                </button>

                <button
                  type="button"
                  onClick={() => onChangeSubView('verified')}
                  className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#2BA866]/55 hover:border-[#2BA866] text-left cursor-pointer transition-colors"
                >
                  <p className="text-[11px] font-mono text-[#2BA866]">VERIFIED</p>
                  <p className="mt-1 font-display text-lg font-bold text-[#181A1F]">
                    {isGuest || !progression.verified ? 'Standard' : 'Active'}
                  </p>
                  <p className="mt-1 text-xs text-[#68707D]">Account trust</p>
                </button>
              </div>

              {/* Currency + Friends Online + Messages + Notifications */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#FFFFFF] border border-[#181A1F]/10 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-semibold text-[#181A1F]">
                      Currency Balances
                    </h2>
                    <button
                      type="button"
                      onClick={() => onChangeSubView('wallet')}
                      className="text-xs font-medium text-[#6242BA] hover:underline cursor-pointer"
                    >
                      Open Wallet
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-xl bg-[#FAFAF7] border border-[#181A1F]/8">
                      <p className="text-[11px] text-[#68707D]">Yuanzi (Paper Notes)</p>
                      <p className="mt-1 font-mono text-xl font-bold text-[#181A1F] tabular-nums">
                        {progression.yuanzi.toLocaleString()}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#FAFAF7] border border-[#181A1F]/8">
                      <p className="text-[11px] text-[#68707D]">Tongbao (Coins)</p>
                      <p className="mt-1 font-mono text-xl font-bold text-[#181A1F] tabular-nums">
                        {progression.tongbao.toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-[#FFFFFF] border border-[#181A1F]/10 rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-semibold text-[#181A1F]">
                      Friends Online ({onlineFriends.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => onChangeSubView('friends')}
                      className="text-xs font-medium text-[#6242BA] hover:underline cursor-pointer"
                    >
                      View All
                    </button>
                  </div>
                  {onlineFriends.length === 0 ? (
                    <p className="text-xs text-[#68707D] py-3">
                      No friends online right now. Use Player Search or open another browser tab to test multi-client presence.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {onlineFriends.slice(0, 3).map((peer) => (
                        <div
                          key={peer.id}
                          className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-[#181A1F]/6 last:border-b-0"
                        >
                          <span className="font-semibold text-[#181A1F]">
                            {peer.loadout.displayName}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[#68707D]">{peer.roomId}</span>
                            {peer.roomId !== 'OFF-WORLD' && (
                              <button
                                type="button"
                                onClick={() => onEnterWorld(peer.roomId)}
                                className="px-2.5 py-1 bg-[#E5F4FC] text-[#181A1F] font-medium rounded-md cursor-pointer"
                              >
                                Join
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-[#FFFFFF] border border-[#181A1F]/10 rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-semibold text-[#181A1F]">
                      Recent Messages
                    </h2>
                    <button
                      type="button"
                      onClick={() => onChangeSubView('messaging')}
                      className="text-xs font-medium text-[#6242BA] hover:underline cursor-pointer"
                    >
                      Open Inbox
                    </button>
                  </div>
                  {conversationList.length === 0 ? (
                    <p className="text-xs text-[#68707D] py-2">
                      No active conversations yet.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {conversationList.slice(0, 3).map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setActiveDmId(c.id);
                            onChangeSubView('messaging');
                          }}
                          className="w-full text-left py-1.5 flex items-center justify-between gap-3 border-b border-[#181A1F]/6 last:border-b-0 cursor-pointer"
                        >
                          <span className="text-xs font-semibold text-[#181A1F]">{c.name}</span>
                          <span className="text-xs text-[#68707D] truncate max-w-[180px]">
                            {c.lastText}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-[#FFFFFF] border border-[#181A1F]/10 rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-semibold text-[#181A1F]">
                      Notifications ({unreadNotificationCount} unread)
                    </h2>
                    <button
                      type="button"
                      onClick={() => onChangeSubView('notifications')}
                      className="text-xs font-medium text-[#6242BA] hover:underline cursor-pointer"
                    >
                      View All
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-[#68707D] py-2">All caught up.</p>
                  ) : (
                    <div className="space-y-2">
                      {notifications.slice(0, 3).map((n) => (
                        <div
                          key={n.id}
                          className="text-xs py-1.5 border-b border-[#181A1F]/6 last:border-b-0"
                        >
                          <p className="font-semibold text-[#181A1F]">{n.title}</p>
                          <p className="text-[#68707D] truncate">{n.body}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* VIEW 07: Player Profile */}
          {subView === 'profile' && (
            <div className="bg-[#FFFFFF] border border-[#181A1F]/10 rounded-2xl p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#181A1F]/10 pb-5">
                <div className="flex items-center gap-4">
                  <AvatarBadge name={loadout.displayName} color={loadout.accentColor} size="lg" />
                  <div>
                    <div className="flex items-center gap-2">
                      <h1 className="font-display text-2xl font-bold text-[#181A1F]">
                        {loadout.displayName}
                      </h1>
                      {progression.verified && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2BA866]">
                          <CheckCircle2 className="w-4 h-4" />
                          VERIFIED
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-mono text-[#68707D]">
                      @{loadout.handle} · Loft {assignedLoftId || 'L3-R1'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 p-1 bg-[#FAFAF7] rounded-lg self-start">
                  <button
                    type="button"
                    onClick={() => setProfilePublicView(true)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      profilePublicView ? 'bg-[#FFFFFF] shadow-xs text-[#181A1F]' : 'text-[#68707D]'
                    }`}
                  >
                    Public View
                  </button>
                  <button
                    type="button"
                    onClick={() => setProfilePublicView(false)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      !profilePublicView ? 'bg-[#FFFFFF] shadow-xs text-[#181A1F]' : 'text-[#68707D]'
                    }`}
                  >
                    Private View
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold text-[#181A1F]">About</h2>
                  {!profilePublicView && (
                    <button
                      type="button"
                      onClick={() => {
                        if (editingBio) {
                          onUpdateBio(bioDraft);
                          setEditingBio(false);
                        } else {
                          setBioDraft(bio);
                          setEditingBio(true);
                        }
                      }}
                      className="text-xs font-medium text-[#6242BA] cursor-pointer"
                    >
                      {editingBio ? 'Save Bio' : 'Edit Bio'}
                    </button>
                  )}
                </div>
                {editingBio ? (
                  <textarea
                    value={bioDraft}
                    onChange={(e) => setBioDraft(e.target.value)}
                    rows={2}
                    maxLength={160}
                    className="w-full p-3 text-sm bg-[#FAFAF7] border border-[#181A1F]/14 rounded-lg"
                  />
                ) : (
                  <p className="text-sm text-[#393E47]">{bio}</p>
                )}
              </div>

              {profilePublicView && !settings.privacy.publicProfile ? (
                <div className="p-4 rounded-xl bg-[#FAFAF7] border border-[#181A1F]/10 text-xs text-[#525864]">
                  Your profile is set to Private in Settings. Other residents only see your name and badge. Switch to Private View or change Privacy settings to inspect full stats.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-xl bg-[#F2FAFE] border border-[#7ED0F5]/60">
                    <p className="text-[11px] font-mono text-[#267AA8]">AURA</p>
                    <p className="font-display text-xl font-bold tabular-nums">{progression.aura}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F6F3FE] border border-[#9D7CF4]/55">
                    <p className="text-[11px] font-mono text-[#6242BA]">PULSE</p>
                    <p className="font-display text-xl font-bold tabular-nums">{progression.pulse}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#FEF4F8] border border-[#F28FB1]/60">
                    <p className="text-[11px] font-mono text-[#B63D69]">STREAKS</p>
                    <p className="font-display text-xl font-bold tabular-nums">{progression.streaks}d</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#FEFBE8] border border-[#EAB308]/60">
                    <p className="text-[11px] font-mono text-[#8A6700]">ACHIEVEMENTS</p>
                    <p className="font-display text-xl font-bold tabular-nums">
                      {progression.unlockedAchievements.length}/{ACHIEVEMENTS_CATALOG.length}
                    </p>
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-[#181A1F]/10 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => onChangeSubView('friends')}
                  className="min-h-[40px] px-4 py-2 text-xs font-medium bg-[#FAFAF7] border border-[#181A1F]/10 rounded-lg cursor-pointer"
                >
                  Friends ({friends.length})
                </button>
                <button
                  type="button"
                  onClick={() => onChangeSubView('settings')}
                  className="min-h-[40px] px-4 py-2 text-xs font-medium bg-[#FAFAF7] border border-[#181A1F]/10 rounded-lg cursor-pointer"
                >
                  Account &amp; Privacy Settings
                </button>
              </div>
            </div>
          )}

          {/* VIEW 08: Friends */}
          {subView === 'friends' && (
            <div className="space-y-5">
              {pendingIncomingRequests.length > 0 && (
                <div className="bg-[#FFFFFF] border border-[#F28FB1]/60 rounded-2xl p-5 space-y-3">
                  <h2 className="font-display text-base font-semibold text-[#181A1F]">
                    Friend Requests ({pendingIncomingRequests.length})
                  </h2>
                  {pendingIncomingRequests.map((req) => (
                    <div
                      key={req.id}
                      className="flex items-center justify-between gap-3 py-2 border-b border-[#181A1F]/8 last:border-b-0"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#181A1F]">{req.fromName}</p>
                        <p className="text-xs font-mono text-[#68707D]">@{req.fromHandle}</p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => onRespondFriendRequest(req.id, true)}
                          className="min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-white bg-[#181A1F] rounded-lg cursor-pointer"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => onRespondFriendRequest(req.id, false)}
                          className="min-h-[38px] px-3.5 py-1.5 text-xs font-medium bg-[#F4F4EF] rounded-lg cursor-pointer"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="bg-[#FFFFFF] border border-[#181A1F]/10 rounded-2xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h1 className="font-display text-xl font-bold text-[#181A1F]">
                    Friends ({friendDirectoryEntries.length})
                  </h1>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={friendSearch}
                      onChange={(e) => setFriendSearch(e.target.value)}
                      placeholder="Filter friends..."
                      className="min-h-[40px] px-3 py-1.5 text-xs bg-[#FAFAF7] border border-[#181A1F]/14 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => onChangeSubView('search')}
                      className="min-h-[40px] px-3.5 py-1.5 text-xs font-semibold text-white bg-[#181A1F] rounded-lg whitespace-nowrap cursor-pointer"
                    >
                      Find Players
                    </button>
                  </div>
                </div>

                {friendDirectoryEntries.length === 0 ? (
                  <div className="py-8 text-center space-y-3">
                    <p className="text-sm text-[#525864]">You have not added any friends yet.</p>
                    <button
                      type="button"
                      onClick={() => onChangeSubView('search')}
                      className="min-h-[40px] px-4 py-2 text-xs font-semibold text-[#181A1F] bg-[#E5F4FC] rounded-lg cursor-pointer"
                    >
                      Search Residents
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-[#181A1F]/8">
                    {friendDirectoryEntries
                      .filter(
                        (f) =>
                          !friendSearch.trim() ||
                          f.displayName.toLowerCase().includes(friendSearch.toLowerCase()),
                      )
                      .map((f) => (
                        <div
                          key={f.id}
                          className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3">
                            <AvatarBadge name={f.displayName} color={f.accentColor} size="sm" />
                            <div>
                              <p className="text-sm font-semibold text-[#181A1F]">
                                {f.displayName}
                              </p>
                              <p className="text-xs font-mono text-[#68707D]">
                                {f.online
                                  ? `Online · ${f.roomId || 'Dashboard'}`
                                  : 'Offline'}
                              </p>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {f.roomId && (
                              <button
                                type="button"
                                onClick={() => onEnterWorld(f.roomId)}
                                className="min-h-[36px] px-3 py-1.5 text-xs font-semibold text-white bg-[#181A1F] rounded-lg cursor-pointer"
                              >
                                Join Room
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setActiveDmId(f.id);
                                onChangeSubView('messaging');
                              }}
                              className="min-h-[36px] px-3 py-1.5 text-xs font-medium bg-[#FAFAF7] border border-[#181A1F]/12 rounded-lg cursor-pointer"
                            >
                              Message
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleFriend(f.id)}
                              className="min-h-[36px] px-3 py-1.5 text-xs font-medium text-[#B63D69] bg-[#FCE8EF] rounded-lg cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* VIEW 09: Messaging */}
          {subView === 'messaging' && (
            <div className="bg-[#FFFFFF] border border-[#181A1F]/10 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[480px]">
              <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-[#181A1F]/10 p-4 space-y-3 bg-[#FAFAF7]">
                <h1 className="font-display text-base font-bold text-[#181A1F]">Messages</h1>
                <input
                  type="text"
                  value={convoSearch}
                  onChange={(e) => setConvoSearch(e.target.value)}
                  placeholder="Search conversations..."
                  className="w-full min-h-[38px] px-3 py-1.5 text-xs bg-[#FFFFFF] border border-[#181A1F]/12 rounded-lg"
                />
                <div className="space-y-1">
                  {conversationList.length === 0 ? (
                    <p className="text-xs text-[#68707D] py-4">
                      No active conversations. Open another browser tab or search players to start messaging.
                    </p>
                  ) : (
                    conversationList.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setActiveDmId(c.id)}
                        className={`w-full p-2.5 rounded-xl text-left cursor-pointer ${
                          activeThreadTarget?.id === c.id
                            ? 'bg-[#FFFFFF] border border-[#181A1F]/14'
                            : 'hover:bg-[#F1F1EC]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#181A1F] truncate">
                            {c.name}
                          </span>
                          {c.unread && (
                            <span className="w-2 h-2 rounded-full bg-[#F28FB1] shrink-0" />
                          )}
                        </div>
                        <p className="text-[11px] text-[#68707D] truncate">{c.lastText}</p>
                      </button>
                    ))
                  )}
                </div>
              </div>

              <div className="md:col-span-8 flex flex-col">
                {activeThreadTarget ? (
                  <>
                    <div className="px-5 py-3.5 border-b border-[#181A1F]/10 flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-semibold text-[#181A1F]">
                        {activeThreadTarget.name}
                      </span>
                      <div className="flex items-center gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => onToggleMute(activeThreadTarget.id)}
                          className="px-2.5 py-1 rounded bg-[#FAFAF7] border border-[#181A1F]/10 cursor-pointer"
                        >
                          {mutedIds.includes(activeThreadTarget.id) ? 'Unmute' : 'Mute'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onToggleBlock(activeThreadTarget.id, activeThreadTarget.name)
                          }
                          className="px-2.5 py-1 rounded bg-[#FCE8EF] text-[#B63D69] cursor-pointer"
                        >
                          Block
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onSubmitReport(
                              activeThreadTarget.id,
                              activeThreadTarget.name,
                              'Direct Message Misconduct',
                              'chat',
                            )
                          }
                          className="px-2.5 py-1 rounded bg-[#FAFAF7] border border-[#181A1F]/10 text-[#B63D69] cursor-pointer"
                        >
                          Report
                        </button>
                      </div>
                    </div>

                    <div className="flex-1 p-5 space-y-2.5 overflow-y-auto max-h-[340px] bg-[#FAFAF7]">
                      {threadMessages.length === 0 ? (
                        <p className="text-xs text-[#68707D] text-center py-8">
                          Start a conversation with {activeThreadTarget.name}.
                        </p>
                      ) : (
                        threadMessages.map((m) => {
                          const mine = m.fromId === sessionId;
                          return (
                            <div
                              key={m.id}
                              className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                            >
                              <div
                                className={`px-3.5 py-2 rounded-xl text-xs max-w-[80%] ${
                                  mine
                                    ? 'bg-[#181A1F] text-white'
                                    : 'bg-[#FFFFFF] border border-[#181A1F]/10 text-[#181A1F]'
                                }`}
                              >
                                {m.text}
                              </div>
                              <span className="mt-0.5 text-[10px] font-mono text-[#68707D]">
                                {formatTime(m.timestamp)}
                              </span>
                            </div>
                          );
                        })
                      )}
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!dmDraft.trim()) return;
                        onSendDm(activeThreadTarget.id, activeThreadTarget.name, dmDraft);
                        setDmDraft('');
                      }}
                      className="p-3.5 border-t border-[#181A1F]/10 flex gap-2 bg-[#FFFFFF]"
                    >
                      <input
                        type="text"
                        value={dmDraft}
                        onChange={(e) => setDmDraft(e.target.value)}
                        placeholder={`Message ${activeThreadTarget.name}...`}
                        className="flex-1 min-h-[42px] px-3.5 py-2 text-xs bg-[#FAFAF7] border border-[#181A1F]/14 rounded-lg"
                      />
                      <button
                        type="submit"
                        aria-label="Send Message"
                        className="min-h-[42px] px-4 py-2 bg-[#181A1F] text-white rounded-lg cursor-pointer"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </form>
                  </>
                ) : (
                  <div className="flex-1 flex items-center justify-center p-8 text-xs text-[#68707D]">
                    Select a resident or open Player Search to begin messaging.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* VIEW 10: Notifications */}
          {subView === 'notifications' && (
            <div className="bg-[#FFFFFF] border border-[#181A1F]/10 rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="font-display text-xl font-bold text-[#181A1F]">Notifications</h1>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setNotifFilter('all')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                      notifFilter === 'all' ? 'bg-[#181A1F] text-white' : 'bg-[#FAFAF7]'
                    }`}
                  >
                    All
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotifFilter('unread')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                      notifFilter === 'unread' ? 'bg-[#181A1F] text-white' : 'bg-[#FAFAF7]'
                    }`}
                  >
                    Unread ({unreadNotificationCount})
                  </button>
                  {unreadNotificationCount > 0 && (
                    <button
                      type="button"
                      onClick={onMarkAllNotificationsRead}
                      className="text-xs font-medium text-[#6242BA] hover:underline ml-2 cursor-pointer"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
              </div>

              {notifications.filter((n) => notifFilter === 'all' || !n.read).length === 0 ? (
                <p className="text-xs text-[#68707D] py-8 text-center">
                  No notifications to show.
                </p>
              ) : (
                <div className="divide-y divide-[#181A1F]/8">
                  {notifications
                    .filter((n) => notifFilter === 'all' || !n.read)
                    .map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => onMarkNotificationRead(n.id)}
                        className={`w-full py-3.5 text-left flex items-start justify-between gap-3 cursor-pointer ${
                          n.read ? 'opacity-70' : ''
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            {!n.read && (
                              <span className="w-2 h-2 rounded-full bg-[#F28FB1] shrink-0" />
                            )}
                            <span className="text-sm font-semibold text-[#181A1F]">{n.title}</span>
                          </div>
                          <p className="mt-0.5 text-xs text-[#525864]">{n.body}</p>
                        </div>
                        <span className="text-[11px] font-mono text-[#68707D] shrink-0">
                          {formatTime(n.timestamp)}
                        </span>
                      </button>
                    ))}
                </div>
              )}
            </div>
          )}

          {/* VIEW 11 & 35: Settings & Account Privacy */}
          {subView === 'settings' && (
            <SettingsPanel
              mode="embedded"
              username={loadout.displayName}
              handle={loadout.handle}
              email={email}
              isGuest={isGuest}
              ageTier={ageTier}
              blockedIds={blockedIds}
              allPeers={allPeers}
              settings={settings}
              onUpdateSettings={onUpdateSettings}
              onUnblock={onToggleBlock}
              onSignOut={onSignOut}
              onDeleteAccount={onDeleteAccount}
            />
          )}

          {/* VIEW 25: AURA (Blue) */}
          {subView === 'aura' && (
            <div className="bg-[#FFFFFF] border border-[#7ED0F5] rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-mono text-[#267AA8]">Social Reputation</p>
                  <h1 className="font-display text-3xl font-bold text-[#181A1F] tabular-nums">
                    {progression.aura} AURA
                  </h1>
                </div>
                <Sparkles className="w-8 h-8 text-[#7ED0F5]" />
              </div>
              <p className="text-xs text-[#525864]">
                AURA grows when you host welcoming spaces, converse respectfully in public lounges, maintain daily streaks, and unlock social milestones.
              </p>
              <div className="divide-y divide-[#181A1F]/8 border-t border-[#181A1F]/10">
                {activityLogs
                  .filter((l) => l.metric === 'aura')
                  .map((l) => (
                    <div key={l.id} className="py-2.5 flex items-center justify-between text-xs">
                      <span className="text-[#181A1F]">{l.reason}</span>
                      <span className="font-mono font-semibold text-[#267AA8] tabular-nums">
                        +{l.delta} AURA
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* VIEW 26: PULSE (Purple) */}
          {subView === 'pulse' && (
            <div className="bg-[#FFFFFF] border border-[#9D7CF4] rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-mono text-[#6242BA]">Activity Score</p>
                  <h1 className="font-display text-3xl font-bold text-[#181A1F] tabular-nums">
                    {progression.pulse} PULSE
                  </h1>
                </div>
                <Zap className="w-8 h-8 text-[#9D7CF4]" />
              </div>
              <p className="text-xs text-[#525864]">
                PULSE measures your active creative &amp; social engagement across room decorating, Marketplace purchases, elevator rides, and conversations.
              </p>
              <div className="divide-y divide-[#181A1F]/8 border-t border-[#181A1F]/10">
                {activityLogs
                  .filter((l) => l.metric === 'pulse')
                  .map((l) => (
                    <div key={l.id} className="py-2.5 flex items-center justify-between text-xs">
                      <span className="text-[#181A1F]">{l.reason}</span>
                      <span className="font-mono font-semibold text-[#6242BA] tabular-nums">
                        +{l.delta} PULSE
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* VIEW 27: STREAKS (Pink) */}
          {subView === 'streaks' && (
            <div className="bg-[#FFFFFF] border border-[#F28FB1] rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-mono text-[#B63D69]">Social Consistency</p>
                  <h1 className="font-display text-3xl font-bold text-[#181A1F] tabular-nums">
                    {progression.streaks} Day Streak
                  </h1>
                </div>
                <button
                  type="button"
                  onClick={onClaimDailyStreak}
                  className="min-h-[42px] px-4 py-2 text-xs font-semibold text-white bg-[#B63D69] hover:bg-[#9D2E57] rounded-lg flex items-center gap-1.5 cursor-pointer"
                >
                  <Flame className="w-4 h-4" />
                  <span>Claim Daily Check-In</span>
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2.5 text-xs">
                {[3, 7, 30].map((m) => (
                  <div
                    key={m}
                    className={`p-3 rounded-xl border ${
                      progression.streaks >= m
                        ? 'bg-[#FDF1F5] border-[#F28FB1]'
                        : 'bg-[#FAFAF7] border-[#181A1F]/10'
                    }`}
                  >
                    <p className="font-semibold text-[#181A1F]">{m}-Day Milestone</p>
                    <p className="text-[#68707D]">
                      {progression.streaks >= m ? 'Completed' : `${m - progression.streaks}d remaining`}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* VIEW 28: VERIFIED (Green) */}
          {subView === 'verified' && (
            <div className="bg-[#FFFFFF] border border-[#2BA866] rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-mono text-[#2BA866]">Account Verification</p>
                  <h1 className="font-display text-2xl font-bold text-[#181A1F]">
                    {progression.verified ? 'Verified Friendr Resident' : 'Verification Available'}
                  </h1>
                </div>
                <CheckCircle2 className="w-8 h-8 text-[#2BA866]" />
              </div>
              <p className="text-xs text-[#525864]">
                Verified status displays the green checkmark beside your name across rooms, chat, and residential door directories.
              </p>
              <button
                type="button"
                onClick={onToggleVerified}
                className="min-h-[42px] px-4 py-2 text-xs font-semibold text-white bg-[#2BA866] hover:bg-[#228B53] rounded-lg cursor-pointer"
              >
                {progression.verified ? 'Verification Active' : 'Enable Verified Badge'}
              </button>
            </div>
          )}

          {/* VIEW 29: Achievements (Yellow) */}
          {subView === 'achievements' && (
            <div className="bg-[#FFFFFF] border border-[#EAB308] rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-mono text-[#8A6700]">Milestones</p>
                  <h1 className="font-display text-2xl font-bold text-[#181A1F]">
                    Achievements ({progression.unlockedAchievements.length}/{ACHIEVEMENTS_CATALOG.length})
                  </h1>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(['All', 'Exploration', 'Social', 'Home & Style'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setAchCategory(cat)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                        achCategory === cat ? 'bg-[#181A1F] text-white' : 'bg-[#FAFAF7]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ACHIEVEMENTS_CATALOG.filter(
                  (a) => achCategory === 'All' || a.category === achCategory,
                ).map((ach) => {
                  const unlocked = progression.unlockedAchievements.includes(ach.id);
                  const unlockedAt = progression.achievementDates?.[ach.id];
                  return (
                    <div
                      key={ach.id}
                      className={`p-4 rounded-xl border ${
                        unlocked
                          ? 'bg-[#FEFBE8] border-[#EAB308]'
                          : 'bg-[#FAFAF7] border-[#181A1F]/10 opacity-80'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#181A1F]">{ach.title}</span>
                        <span className="text-xs font-mono text-[#8A6700]">
                          +{ach.rewardYuanzi} YZ · +{ach.rewardTongbao} TB
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#525864]">{ach.description}</p>
                      <p className="mt-2 text-[11px] font-mono text-[#68707D]">
                        {unlocked && unlockedAt
                          ? `Unlocked ${new Date(unlockedAt).toLocaleDateString()}`
                          : 'Locked'}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* VIEW 30: Currency / Wallet */}
          {subView === 'wallet' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl bg-[#FFFFFF] border border-[#9D7CF4]/60 space-y-1">
                  <p className="text-xs font-mono text-[#6242BA]">Paper Currency</p>
                  <p className="font-display text-3xl font-bold text-[#181A1F] tabular-nums">
                    {progression.yuanzi.toLocaleString()} Yuanzi
                  </p>
                  <p className="text-xs text-[#68707D]">
                    Earned from arrivals, daily streaks, and loft customization.
                  </p>
                </div>
                <div className="p-5 rounded-2xl bg-[#FFFFFF] border border-[#EAB308]/70 space-y-1">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-mono text-[#8A6700]">Minted Coins</p>
                    <Coins className="w-5 h-5 text-[#EAB308]" />
                  </div>
                  <p className="font-display text-3xl font-bold text-[#181A1F] tabular-nums">
                    {progression.tongbao.toLocaleString()} Tongbao
                  </p>
                  <p className="text-xs text-[#68707D]">
                    Used for specialty studio decor and Atelier releases.
                  </p>
                </div>
              </div>

              <div className="bg-[#FFFFFF] border border-[#181A1F]/10 rounded-2xl p-5 space-y-3">
                <h2 className="font-display text-base font-semibold text-[#181A1F]">
                  Transaction History
                </h2>
                <div className="divide-y divide-[#181A1F]/8">
                  {transactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <p className="font-medium text-[#181A1F]">{tx.label}</p>
                        <p className="text-[11px] font-mono text-[#68707D]">
                          {formatTime(tx.timestamp)}
                        </p>
                      </div>
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          tx.kind === 'earn' ? 'text-[#2BA866]' : 'text-[#B63D69]'
                        }`}
                      >
                        {tx.kind === 'earn' ? '+' : '-'}
                        {tx.amount} {tx.currency === 'yuanzi' ? 'YZ' : 'TB'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* VIEW 31: Marketplace / Shopping */}
          {subView === 'marketplace' && (
            <div className="bg-[#FFFFFF] border border-[#181A1F]/10 rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-display text-xl font-bold text-[#181A1F]">
                    Atelier Marketplace
                  </h1>
                  <p className="text-xs text-[#68707D]">
                    Balance: {progression.yuanzi} Yuanzi · {progression.tongbao} Tongbao
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(['All', 'Seating', 'Tables', 'Lighting', 'Decor', 'Studio'] as const).map(
                    (cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setShopCategory(cat)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                          shopCategory === cat ? 'bg-[#181A1F] text-white' : 'bg-[#FAFAF7]'
                        }`}
                      >
                        {cat}
                      </button>
                    ),
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {FURNITURE_CATALOG.filter(
                  (item) => shopCategory === 'All' || item.category === shopCategory,
                ).map((item) => {
                  const owned = ownedCounts[item.id] || 0;
                  return (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl border border-[#181A1F]/10 bg-[#FAFAF7] flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span
                            className="w-6 h-6 rounded-md border border-[#181A1F]/15"
                            style={{ backgroundColor: item.accentHex }}
                          />
                          <span className="text-[11px] font-mono text-[#68707D]">
                            {item.category}
                            {owned > 0 ? ` · ${owned} owned` : ''}
                          </span>
                        </div>
                        <h3 className="text-sm font-semibold text-[#181A1F]">{item.name}</h3>
                        <p className="text-xs text-[#525864]">{item.description}</p>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-[#181A1F]/8">
                        <span className="text-xs font-mono font-semibold text-[#181A1F]">
                          {item.yuanziPrice > 0
                            ? `${item.yuanziPrice} YZ`
                            : `${item.tongbaoPrice} TB`}
                        </span>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedShopItem(item)}
                            className="px-2.5 py-1.5 text-xs bg-[#FFFFFF] border border-[#181A1F]/12 rounded-lg cursor-pointer"
                          >
                            Details
                          </button>
                          <button
                            type="button"
                            onClick={() => onBuyFurniture(item.id)}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-[#181A1F] rounded-lg cursor-pointer"
                          >
                            Buy
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* VIEW 33: Player Search */}
          {subView === 'search' && (
            <div className="bg-[#FFFFFF] border border-[#181A1F]/10 rounded-2xl p-6 space-y-4">
              <h1 className="font-display text-xl font-bold text-[#181A1F]">Player Search</h1>
              <input
                type="text"
                value={playerSearchQuery}
                onChange={(e) => setPlayerSearchQuery(e.target.value)}
                placeholder="Search by username or handle..."
                className="w-full min-h-[44px] px-4 py-2 text-sm bg-[#FAFAF7] border border-[#181A1F]/14 rounded-xl"
              />
              {searchablePlayers.length === 0 ? (
                <p className="text-xs text-[#68707D] py-6 text-center">
                  No other registered accounts or active browser tabs found yet. Open a second browser tab or register another account to search players.
                </p>
              ) : (
                <div className="divide-y divide-[#181A1F]/8">
                  {searchablePlayers
                    .filter((p) => {
                      const q = playerSearchQuery.trim().toLowerCase();
                      return (
                        !q ||
                        p.displayName.toLowerCase().includes(q) ||
                        p.handle.toLowerCase().includes(q)
                      );
                    })
                    .map((p) => {
                      const isFriend = friends.includes(p.id);
                      return (
                        <div
                          key={p.id}
                          className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3">
                            <AvatarBadge name={p.displayName} color={p.accentColor} size="sm" />
                            <div>
                              <p className="text-sm font-semibold text-[#181A1F]">
                                {p.displayName}
                              </p>
                              <p className="text-xs font-mono text-[#68707D]">
                                @{p.handle} · {p.online ? `Online (${p.roomId || 'App'})` : 'Offline'}
                              </p>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => setInspectedUser(p)}
                              className="min-h-[36px] px-3 py-1.5 text-xs bg-[#FAFAF7] border border-[#181A1F]/12 rounded-lg cursor-pointer"
                            >
                              View Profile
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                isFriend
                                  ? onToggleFriend(p.id)
                                  : onSendFriendRequest(p.id, p.displayName)
                              }
                              className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1 cursor-pointer ${
                                isFriend
                                  ? 'bg-[#FCE8EF] text-[#B63D69]'
                                  : 'bg-[#181A1F] text-white'
                              }`}
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              <span>{isFriend ? 'Friends' : 'Add Friend'}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          )}

          {/* VIEW 34: Moderation and Reporting */}
          {subView === 'moderation' && (
            <div className="space-y-5">
              <div className="bg-[#FFFFFF] border border-[#181A1F]/10 rounded-2xl p-6 space-y-4">
                <h1 className="font-display text-xl font-bold text-[#181A1F]">
                  Moderation &amp; Reporting
                </h1>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!reportTargetName.trim()) return;
                    onSubmitReport(
                      reportTargetName.trim().toLowerCase(),
                      reportTargetName.trim(),
                      reportReason,
                      reportCategory,
                    );
                    setReportTargetName('');
                  }}
                  className="grid grid-cols-1 sm:grid-cols-3 gap-3"
                >
                  <input
                    type="text"
                    value={reportTargetName}
                    onChange={(e) => setReportTargetName(e.target.value)}
                    placeholder="Player handle or name"
                    className="min-h-[42px] px-3 py-2 text-xs bg-[#FAFAF7] border border-[#181A1F]/14 rounded-lg"
                  />
                  <select
                    value={reportCategory}
                    onChange={(e) => setReportCategory(e.target.value as 'player' | 'chat')}
                    className="min-h-[42px] px-3 py-2 text-xs bg-[#FAFAF7] border border-[#181A1F]/14 rounded-lg"
                  >
                    <option value="player">Report Player Behavior</option>
                    <option value="chat">Report Chat / Voice Content</option>
                  </select>
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="min-h-[42px] px-3 py-2 text-xs bg-[#FAFAF7] border border-[#181A1F]/14 rounded-lg"
                  >
                    <option value="Harassment or Spam">Harassment or Spam</option>
                    <option value="Voice Disruption">Voice Disruption</option>
                    <option value="Inappropriate Content">Inappropriate Content</option>
                    <option value="Impersonation">Impersonation</option>
                  </select>
                  <button
                    type="submit"
                    className="sm:col-span-3 min-h-[42px] px-4 py-2 text-xs font-semibold text-white bg-[#181A1F] rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>Submit Moderation Report</span>
                  </button>
                </form>
              </div>

              <div className="bg-[#FFFFFF] border border-[#181A1F]/10 rounded-2xl p-6 space-y-3">
                <h2 className="font-display text-base font-semibold text-[#181A1F]">
                  Submitted Reports ({reports.length})
                </h2>
                {reports.length === 0 ? (
                  <p className="text-xs text-[#68707D]">No moderation reports submitted.</p>
                ) : (
                  <div className="divide-y divide-[#181A1F]/8">
                    {reports.map((r) => (
                      <div key={r.id} className="py-2.5 flex items-center justify-between text-xs">
                        <div>
                          <p className="font-semibold text-[#181A1F]">
                            {r.targetName} · {r.reason}
                          </p>
                          <p className="text-[#68707D]">
                            Room {r.roomId} · {formatTime(r.createdAt)}
                          </p>
                        </div>
                        <span className="font-mono text-[#267AA8]">{r.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Marketplace Item Details Modal */}
      {selectedShopItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-sm bg-[#FFFFFF] rounded-2xl p-6 space-y-4 shadow-2xl">
            <h2 className="font-display text-lg font-bold text-[#181A1F]">
              {selectedShopItem.name}
            </h2>
            <p className="text-xs text-[#525864]">{selectedShopItem.description}</p>
            <p className="text-xs font-mono text-[#68707D]">
              Category: {selectedShopItem.category} · Owned: {ownedCounts[selectedShopItem.id] || 0}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  onBuyFurniture(selectedShopItem.id);
                  setSelectedShopItem(null);
                }}
                className="flex-1 min-h-[42px] py-2 text-xs font-semibold text-white bg-[#181A1F] rounded-lg cursor-pointer"
              >
                Purchase (
                {selectedShopItem.yuanziPrice > 0
                  ? `${selectedShopItem.yuanziPrice} YZ`
                  : `${selectedShopItem.tongbaoPrice} TB`}
                )
              </button>
              <button
                type="button"
                onClick={() => setSelectedShopItem(null)}
                className="min-h-[42px] px-4 py-2 text-xs bg-[#F4F4EF] rounded-lg cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Search Profile Inspect Modal */}
      {inspectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-sm bg-[#FFFFFF] rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3">
              <AvatarBadge name={inspectedUser.displayName} color={inspectedUser.accentColor} />
              <div>
                <h2 className="font-display text-base font-bold text-[#181A1F]">
                  {inspectedUser.displayName}
                </h2>
                <p className="text-xs font-mono text-[#68707D]">@{inspectedUser.handle}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  onSendFriendRequest(inspectedUser.id, inspectedUser.displayName);
                  setInspectedUser(null);
                }}
                className="flex-1 min-h-[40px] text-xs font-semibold text-white bg-[#181A1F] rounded-lg cursor-pointer"
              >
                Send Friend Request
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveDmId(inspectedUser.id);
                  setInspectedUser(null);
                  onChangeSubView('messaging');
                }}
                className="flex-1 min-h-[40px] text-xs font-medium bg-[#E5F4FC] rounded-lg cursor-pointer"
              >
                Message
              </button>
            </div>
            <button
              type="button"
              onClick={() => setInspectedUser(null)}
              className="w-full py-2 text-xs text-[#68707D] cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Mobile Portrait Bottom Tab Bar (Thumb-Zone Ergonomics <= 15% Viewport Height) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-[#FFFFFF]/[0.96] border-t border-[#181A1F]/12 grid grid-cols-5 items-center"
      >
        {(
          [
            ['overview', 'Home', Home],
            ['friends', 'Friends', Users],
            ['messaging', 'Chat', MessageSquare],
            ['marketplace', 'Shop', ShoppingBag],
            ['settings', 'More', Settings],
          ] as [SocialSubView, string, React.ComponentType<{ className?: string }>][]
        ).map(([id, label, Icon]) => {
          const active = subView === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChangeSubView(id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                active ? 'text-[#181A1F] font-semibold' : 'text-[#68707D]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] leading-none">{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
