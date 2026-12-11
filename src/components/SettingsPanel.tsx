import React, { useState } from 'react';
import {
  Accessibility,
  Bell,
  Gamepad2,
  Globe,
  Headphones,
  Lock,
  Monitor,
  Palette,
  Shield,
  Trash2,
  User,
  Volume2,
  X,
} from 'lucide-react';
import { AgeTier, AppSettingsState, PeerAvatarState, VoiceRangeMode } from '../data/friendrTypes';

type SettingsSectionId =
  | 'account'
  | 'privacy'
  | 'security'
  | 'audio'
  | 'voice'
  | 'graphics'
  | 'controls'
  | 'notifications'
  | 'accessibility'
  | 'language'
  | 'platform';

interface SettingsPanelProps {
  mode?: 'embedded' | 'modal';
  username: string;
  handle: string;
  email: string;
  isGuest: boolean;
  ageTier?: AgeTier;
  blockedIds: string[];
  allPeers: PeerAvatarState[];
  settings: AppSettingsState;
  onUpdateSettings: (updater: (prev: AppSettingsState) => AppSettingsState) => void;
  onUnblock: (id: string, name: string) => void;
  onSignOut?: () => void;
  onDeleteAccount?: () => void;
  onClose?: () => void;
}

const SECTIONS: { id: SettingsSectionId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'account', label: 'Account', icon: User },
  { id: 'privacy', label: 'Privacy', icon: Lock },
  { id: 'security', label: 'Security', icon: Shield },
  { id: 'audio', label: 'Audio', icon: Volume2 },
  { id: 'voice', label: 'Voice', icon: Headphones },
  { id: 'graphics', label: 'Graphics', icon: Palette },
  { id: 'controls', label: 'Controls', icon: Gamepad2 },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'accessibility', label: 'Accessibility', icon: Accessibility },
  { id: 'language', label: 'Language', icon: Globe },
  { id: 'platform', label: 'Platform', icon: Monitor },
];

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  mode = 'embedded',
  username,
  handle,
  email,
  isGuest,
  ageTier = 'Unverified',
  blockedIds,
  allPeers,
  settings,
  onUpdateSettings,
  onUnblock,
  onSignOut,
  onDeleteAccount,
  onClose,
}) => {
  const [section, setSection] = useState<SettingsSectionId>('account');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const toggleRow = (
    label: string,
    hint: string,
    checked: boolean,
    onToggle: () => void,
  ) => (
    <div className="py-3 flex items-center justify-between gap-4 border-b border-[#181A1F]/8 last:border-b-0">
      <div>
        <p className="text-sm font-medium text-[#181A1F]">{label}</p>
        <p className="text-xs text-[#68707D]">{hint}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onToggle}
        className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 cursor-pointer ${
          checked ? 'bg-[#181A1F]' : 'bg-[#D6D6CE]'
        }`}
      >
        <span
          className={`block w-5 h-5 rounded-full bg-white transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );

  const inner = (
    <div className="bg-[#FFFFFF] border border-[#181A1F]/12 rounded-2xl overflow-hidden flex flex-col md:flex-row min-h-[480px]">
      {/* Section Rail */}
      <aside className="md:w-56 shrink-0 bg-[#FAFAF7] border-b md:border-b-0 md:border-r border-[#181A1F]/10 p-3 flex md:flex-col gap-1 overflow-x-auto arch-scroll">
        {SECTIONS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setSection(id)}
            className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              section === id
                ? 'bg-[#181A1F] text-white'
                : 'text-[#525864] hover:bg-[#EAEAE3] hover:text-[#181A1F]'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{label}</span>
          </button>
        ))}
      </aside>

      {/* Active Settings Pane */}
      <div className="flex-1 p-5 sm:p-6 space-y-5 overflow-y-auto arch-scroll">
        <div className="flex items-center justify-between border-b border-[#181A1F]/10 pb-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#181A1F]">
              {SECTIONS.find((s) => s.id === section)?.label} Settings
            </h2>
            <p className="text-xs text-[#68707D]">
              @{handle} · {isGuest ? 'Guest Session' : email || 'Registered Account'}
            </p>
          </div>
          {mode === 'modal' && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Settings"
              className="p-2 rounded-lg hover:bg-[#F3F3EE] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {section === 'account' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-[#FAFAF7] border border-[#181A1F]/10">
                <p className="text-[#68707D]">Display Name</p>
                <p className="mt-0.5 font-semibold text-[#181A1F]">{username}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#FAFAF7] border border-[#181A1F]/10">
                <p className="text-[#68707D]">Account Type</p>
                <p className="mt-0.5 font-semibold text-[#181A1F]">
                  {isGuest ? 'Temporary Guest' : 'Full Friendr Account'}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#FAFAF7] border border-[#181A1F]/10">
                <p className="text-[#68707D]">Age &amp; Safety Tier</p>
                <p className="mt-0.5 font-semibold text-[#181A1F]">{ageTier}</p>
              </div>
            </div>

            {onSignOut && (
              <div className="pt-2 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={onSignOut}
                  className="min-h-[42px] px-4 py-2 text-xs font-semibold text-[#181A1F] bg-[#F4F4EF] hover:bg-[#EAEAE3] rounded-lg cursor-pointer"
                >
                  Sign Out
                </button>
                {onDeleteAccount && (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete((c) => !c)}
                    className="min-h-[42px] px-4 py-2 text-xs font-semibold text-[#B63D69] bg-[#FCE8EF] hover:bg-[#FAD6E3] rounded-lg flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Request Account Deletion</span>
                  </button>
                )}
              </div>
            )}

            {confirmDelete && onDeleteAccount && (
              <div className="p-4 rounded-xl bg-[#FCE8EF] border border-[#F28FB1] space-y-2.5">
                <p className="text-xs font-semibold text-[#181A1F]">
                  Permanently remove local account data for @{handle}?
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={onDeleteAccount}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-[#B63D69] rounded-lg cursor-pointer"
                  >
                    Confirm Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-3.5 py-2 text-xs font-medium bg-[#FFFFFF] rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {section === 'privacy' && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-[#FAFAF7] border border-[#181A1F]/10 text-xs text-[#525864]">
              <span className="font-semibold text-[#181A1F]">Safety Tier: {ageTier}.</span>{' '}
              {ageTier === 'Verified 21+'
                ? 'Full access to all social venues including the Level 2 North Wing 21+ VIP Entertainment Lounge.'
                : 'Age-appropriate defaults apply. Level 2 North Wing (21+ VIP Lounge) requires Verified 21+ status.'}
            </div>
            {toggleRow(
              'Public Profile Visibility',
              'Allow other residents to inspect your full profile and achievements.',
              settings.privacy.publicProfile,
              () =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  privacy: { ...prev.privacy, publicProfile: !prev.privacy.publicProfile },
                })),
            )}
            {toggleRow(
              'Show Online Status',
              'Let friends see when you are active in Friendr and which room you are in.',
              settings.privacy.showOnlineStatus,
              () =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  privacy: { ...prev.privacy, showOnlineStatus: !prev.privacy.showOnlineStatus },
                })),
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <label className="block">
                <span className="text-xs font-medium text-[#393E47]">Allow Direct Messages</span>
                <select
                  value={settings.privacy.allowDmsFrom}
                  onChange={(e) =>
                    onUpdateSettings((prev) => ({
                      ...prev,
                      privacy: {
                        ...prev.privacy,
                        allowDmsFrom: e.target.value as 'everyone' | 'friends' | 'nobody',
                      },
                    }))
                  }
                  className="mt-1 w-full min-h-[42px] px-3 py-2 text-xs bg-[#FAFAF7] border border-[#181A1F]/14 rounded-lg"
                >
                  <option value="everyone">Everyone</option>
                  <option value="friends">Friends Only</option>
                  <option value="nobody">Nobody</option>
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#393E47]">Allow Room Joining</span>
                <select
                  value={settings.privacy.allowRoomJoin}
                  onChange={(e) =>
                    onUpdateSettings((prev) => ({
                      ...prev,
                      privacy: {
                        ...prev.privacy,
                        allowRoomJoin: e.target.value as 'everyone' | 'friends' | 'nobody',
                      },
                    }))
                  }
                  className="mt-1 w-full min-h-[42px] px-3 py-2 text-xs bg-[#FAFAF7] border border-[#181A1F]/14 rounded-lg"
                >
                  <option value="everyone">Everyone</option>
                  <option value="friends">Friends Only</option>
                  <option value="nobody">Invite Only</option>
                </select>
              </label>
            </div>

            <div className="pt-2 border-t border-[#181A1F]/10">
              <p className="text-xs font-semibold text-[#181A1F] mb-2">
                Blocked Users ({blockedIds.length})
              </p>
              {blockedIds.length === 0 ? (
                <p className="text-xs text-[#68707D]">No blocked users.</p>
              ) : (
                <div className="space-y-1.5">
                  {blockedIds.map((bid) => {
                    const found = allPeers.find((p) => p.id === bid);
                    const name = found?.loadout.displayName || bid;
                    return (
                      <div
                        key={bid}
                        className="px-3 py-2 rounded-lg bg-[#FAFAF7] flex items-center justify-between text-xs"
                      >
                        <span className="font-mono">{name}</span>
                        <button
                          type="button"
                          onClick={() => onUnblock(bid, name)}
                          className="text-[#6242BA] font-medium hover:underline cursor-pointer"
                        >
                          Unblock
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {section === 'security' && (
          <div className="space-y-4">
            {toggleRow(
              'Two-Factor Verification',
              'Require confirmation when signing into a new device or browser tab.',
              settings.security.twoFactorEnabled,
              () =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  security: {
                    ...prev.security,
                    twoFactorEnabled: !prev.security.twoFactorEnabled,
                  },
                })),
            )}
            <div className="p-4 rounded-xl bg-[#FAFAF7] border border-[#181A1F]/10 text-xs space-y-1">
              <p className="font-semibold text-[#181A1F]">Active Session</p>
              <p className="text-[#525864]">
                Current Browser Tab · Synchronized via local BroadcastChannel
              </p>
            </div>
          </div>
        )}

        {section === 'audio' && (
          <div className="space-y-4">
            <label className="block">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#181A1F]">Master Volume</span>
                <span className="font-mono tabular-nums">{settings.audio.masterVolume}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={settings.audio.masterVolume}
                onChange={(e) =>
                  onUpdateSettings((prev) => ({
                    ...prev,
                    audio: { ...prev.audio, masterVolume: Number(e.target.value) },
                  }))
                }
                className="mt-2 w-full accent-[#181A1F]"
              />
            </label>
            {toggleRow(
              'Room Ambient Sound',
              'Soft architectural acoustics inside lounges and elevators.',
              settings.audio.ambientSfx,
              () =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  audio: { ...prev.audio, ambientSfx: !prev.audio.ambientSfx },
                })),
            )}
            {toggleRow(
              'Interface Interaction Cues',
              'Subtle tones on door entry and achievements.',
              settings.audio.uiSounds,
              () =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  audio: { ...prev.audio, uiSounds: !prev.audio.uiSounds },
                })),
            )}
          </div>
        )}

        {section === 'voice' && (
          <div className="space-y-4">
            {toggleRow(
              'Microphone Push-to-Talk',
              'Hold T (or tap PTT) to transmit voice within your selected range.',
              settings.voice.micEnabled,
              () =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  voice: { ...prev.voice, micEnabled: !prev.voice.micEnabled },
                })),
            )}
            {toggleRow(
              'Noise Suppression',
              'Filter background room noise while speaking.',
              settings.voice.noiseSuppression,
              () =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  voice: { ...prev.voice, noiseSuppression: !prev.voice.noiseSuppression },
                })),
            )}
            <label className="block">
              <span className="text-xs font-medium text-[#393E47]">Default Voice Range</span>
              <select
                value={settings.voice.defaultRange}
                onChange={(e) =>
                  onUpdateSettings((prev) => ({
                    ...prev,
                    voice: { ...prev.voice, defaultRange: e.target.value as VoiceRangeMode },
                  }))
                }
                className="mt-1 w-full min-h-[42px] px-3 py-2 text-xs bg-[#FAFAF7] border border-[#181A1F]/14 rounded-lg"
              >
                <option value="whisper">Whisper (6u)</option>
                <option value="normal">Normal (16u)</option>
                <option value="lounge">Lounge (32u)</option>
              </select>
            </label>
          </div>
        )}

        {section === 'graphics' && (
          <div className="space-y-3">
            {toggleRow(
              'Dynamic Soft Shadows',
              'Render sunlit window and character contact shadows.',
              settings.graphics.shadowsEnabled,
              () =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  graphics: { ...prev.graphics, shadowsEnabled: !prev.graphics.shadowsEnabled },
                })),
            )}
            {toggleRow(
              'Isometric Wall Cutaway',
              'Automatically lower front walls and ceilings for unobstructed room visibility.',
              settings.graphics.cutawayWalls,
              () =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  graphics: { ...prev.graphics, cutawayWalls: !prev.graphics.cutawayWalls },
                })),
            )}
          </div>
        )}

        {section === 'controls' && (
          <div className="space-y-3">
            {toggleRow(
              'Invert Camera Zoom',
              'Reverse scroll direction when zooming camera views.',
              settings.controls.invertZoom,
              () =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  controls: { ...prev.controls, invertZoom: !prev.controls.invertZoom },
                })),
            )}
            <div className="divide-y divide-[#181A1F]/8 border border-[#181A1F]/10 rounded-xl bg-[#FAFAF7]">
              {[
                ['WASD / Arrows / Tap Floor', 'Move character'],
                ['T', 'Hold Push-to-Talk'],
                ['C', 'Open / Focus chat'],
                ['R', 'Cycle voice range / Rotate furniture'],
                ['Z', 'Zoom camera preset'],
                ['F', 'Toggle Follow camera'],
                ['V', 'Switch Isometric / 3rd-Person / Overhead'],
                ['E', 'Interact / Enter door'],
                ['M', 'Open In-Game Menu'],
              ].map(([k, d]) => (
                <div key={k} className="px-3.5 py-2 flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-[#181A1F]">{k}</span>
                  <span className="text-[#525864]">{d}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {section === 'notifications' && (
          <div>
            {toggleRow(
              'Friend Request Alerts',
              'Notify when someone sends or accepts a friend request.',
              settings.notifications.friendAlerts,
              () =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  notifications: {
                    ...prev.notifications,
                    friendAlerts: !prev.notifications.friendAlerts,
                  },
                })),
            )}
            {toggleRow(
              'Direct Message Alerts',
              'Notify when new private messages arrive.',
              settings.notifications.dmAlerts,
              () =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  notifications: { ...prev.notifications, dmAlerts: !prev.notifications.dmAlerts },
                })),
            )}
            {toggleRow(
              'Room & Loft Alerts',
              'Show loft assignment and visitor notifications.',
              settings.notifications.roomAlerts,
              () =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  notifications: {
                    ...prev.notifications,
                    roomAlerts: !prev.notifications.roomAlerts,
                  },
                })),
            )}
            {toggleRow(
              'Achievement Unlocks',
              'Show toast & feed updates when earning achievements.',
              settings.notifications.achievementAlerts,
              () =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  notifications: {
                    ...prev.notifications,
                    achievementAlerts: !prev.notifications.achievementAlerts,
                  },
                })),
            )}
          </div>
        )}

        {section === 'accessibility' && (
          <div>
            {toggleRow(
              'Reduced Motion',
              'Minimize UI transitions and camera sway.',
              settings.accessibility.reducedMotion,
              () =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  accessibility: {
                    ...prev.accessibility,
                    reducedMotion: !prev.accessibility.reducedMotion,
                  },
                })),
            )}
            {toggleRow(
              'High-Contrast HUD',
              'Increase border contrast on in-game controls.',
              settings.accessibility.highContrastHud,
              () =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  accessibility: {
                    ...prev.accessibility,
                    highContrastHud: !prev.accessibility.highContrastHud,
                  },
                })),
            )}
            {toggleRow(
              'Larger Interface Text',
              'Scale HUD and social menu labels slightly larger.',
              settings.accessibility.largerText,
              () =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  accessibility: {
                    ...prev.accessibility,
                    largerText: !prev.accessibility.largerText,
                  },
                })),
            )}
          </div>
        )}

        {section === 'language' && (
          <div className="space-y-3">
            <p className="text-xs text-[#68707D]">Choose your preferred interface language.</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {(['English', 'Español', 'Français', '中文', '日本語'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => onUpdateSettings((prev) => ({ ...prev, language: lang }))}
                  className={`min-h-[42px] px-3 py-2 text-xs font-medium rounded-lg border cursor-pointer ${
                    settings.language === lang
                      ? 'bg-[#181A1F] border-[#181A1F] text-white'
                      : 'bg-[#FAFAF7] border-[#181A1F]/12 text-[#181A1F]'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>
        )}

        {section === 'platform' && (
          <div className="space-y-3">
            <p className="text-xs text-[#68707D]">
              Responsive mode optimizes controls for desktop keyboard/mouse or mobile touch.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {(['Auto', 'Desktop', 'Mobile', 'Tablet', 'Windows', 'Android'] as const).map(
                (plat) => (
                  <button
                    key={plat}
                    type="button"
                    onClick={() => onUpdateSettings((prev) => ({ ...prev, platform: plat }))}
                    className={`min-h-[42px] px-3 py-2 text-xs font-medium rounded-lg border cursor-pointer ${
                      settings.platform === plat
                        ? 'bg-[#181A1F] border-[#181A1F] text-white'
                        : 'bg-[#FAFAF7] border-[#181A1F]/12 text-[#181A1F]'
                    }`}
                  >
                    {plat}
                  </button>
                ),
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  if (mode === 'modal') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 sm:p-6">
        <div className="w-full max-w-4xl max-h-[88vh] overflow-hidden">{inner}</div>
      </div>
    );
  }

  return inner;
};
