import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Flag,
  MessageSquare,
  ShieldAlert,
  UserCheck,
  UserPlus,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ACHIEVEMENTS_CATALOG, PeerAvatarState } from '../data/friendrTypes';

interface PlayerInspectCardProps {
  peer: PeerAvatarState;
  isFriend: boolean;
  isMuted: boolean;
  onToggleFriend: () => void;
  onOpenDm: () => void;
  onToggleMute: () => void;
  onBlock: () => void;
  onReport: (reason: string) => void;
  onClose: () => void;
}

export const PlayerInspectCard: React.FC<PlayerInspectCardProps> = ({
  peer,
  isFriend,
  isMuted,
  onToggleFriend,
  onOpenDm,
  onToggleMute,
  onBlock,
  onReport,
  onClose,
}) => {
  const [reporting, setReporting] = useState(false);
  const [showAchievements, setShowAchievements] = useState(false);

  const isPrivateProfile = peer.publicProfile === false && !isFriend;
  const dmAllowed =
    peer.allowDmsFrom === 'nobody'
      ? false
      : peer.allowDmsFrom === 'friends'
        ? isFriend
        : true;
  const peerUnlocked = peer.unlockedAchievements || [];

  return (
    <div className="fixed top-16 right-3 z-30 w-[min(304px,calc(100vw-24px))] bg-[#FFFFFF] border border-[#181A1F]/12 rounded-xl shadow-xl p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-9 h-9 rounded-full border border-[#181A1F]/15 flex items-center justify-center font-display text-xs font-bold shrink-0"
            style={{ backgroundColor: peer.loadout.accentColor }}
          >
            {peer.loadout.displayName.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="font-display text-sm font-semibold text-[#181A1F] truncate">
                {peer.loadout.displayName}
              </h3>
              {peer.verified && (
                <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#2BA866] shrink-0">
                  <CheckCircle2 className="w-3 h-3" />
                  VERIFIED
                </span>
              )}
            </div>
            <p className="text-[11px] font-mono text-[#68707D] truncate">
              @{peer.loadout.handle} · {peer.roomId}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Player Card"
          className="p-1.5 rounded-md text-[#68707D] hover:bg-[#F3F3EE] cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {isPrivateProfile ? (
        <div className="p-3 rounded-lg bg-[#FAFAF7] border border-[#181A1F]/8 text-xs text-[#68707D]">
          This resident&apos;s profile details are private. Add as a friend to view full progression and achievements.
        </div>
      ) : (
        <>
          {peer.bio && <p className="text-xs text-[#525864]">{peer.bio}</p>}
          <div className="grid grid-cols-3 gap-1.5 text-center">
            <div className="p-2 rounded-lg bg-[#F2FAFE] border border-[#7ED0F5]/50">
              <p className="text-[9px] font-mono text-[#267AA8]">AURA</p>
              <p className="text-xs font-bold text-[#181A1F] tabular-nums">{peer.aura}</p>
            </div>
            <div className="p-2 rounded-lg bg-[#F6F3FE] border border-[#9D7CF4]/50">
              <p className="text-[9px] font-mono text-[#6242BA]">PULSE</p>
              <p className="text-xs font-bold text-[#181A1F] tabular-nums">{peer.pulse}</p>
            </div>
            <div className="p-2 rounded-lg bg-[#FEF4F8] border border-[#F28FB1]/50">
              <p className="text-[9px] font-mono text-[#B63D69]">STREAK</p>
              <p className="text-xs font-bold text-[#181A1F] tabular-nums">{peer.streaks}d</p>
            </div>
          </div>
        </>
      )}

      {/* Actions respecting privacy */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={onToggleFriend}
          className={`min-h-[36px] flex items-center justify-center gap-1.5 py-1.5 px-2 text-xs font-medium rounded-lg border cursor-pointer ${
            isFriend
              ? 'bg-[#FCE8EF] border-[#F28FB1] text-[#181A1F]'
              : 'bg-[#181A1F] border-[#181A1F] text-white'
          }`}
        >
          {isFriend ? <UserCheck className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
          <span>{isFriend ? 'Friends' : 'Add Friend'}</span>
        </button>
        {dmAllowed ? (
          <button
            type="button"
            onClick={onOpenDm}
            className="min-h-[36px] flex items-center justify-center gap-1.5 py-1.5 px-2 text-xs font-medium bg-[#E5F4FC] border border-[#7ED0F5] text-[#181A1F] rounded-lg cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Message</span>
          </button>
        ) : (
          <div className="min-h-[36px] flex items-center justify-center text-[11px] text-[#68707D] bg-[#FAFAF7] rounded-lg border border-[#181A1F]/8">
            DMs Restricted
          </div>
        )}
      </div>

      {!isPrivateProfile && (
        <button
          type="button"
          onClick={() => setShowAchievements((s) => !s)}
          className="w-full py-1.5 px-2.5 rounded-lg bg-[#FEFBE8] border border-[#EAB308]/50 text-[11px] font-medium text-[#8A6700] flex items-center justify-between cursor-pointer"
        >
          <span className="flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5" />
            <span>View Achievements ({peerUnlocked.length})</span>
          </span>
          <span>{showAchievements ? 'Hide' : 'Show'}</span>
        </button>
      )}

      {showAchievements && (
        <div className="max-h-28 overflow-y-auto arch-scroll space-y-1 text-[11px]">
          {peerUnlocked.length === 0 ? (
            <p className="text-[#68707D]">No achievements unlocked yet.</p>
          ) : (
            peerUnlocked.map((id) => {
              const def = ACHIEVEMENTS_CATALOG.find((a) => a.id === id);
              return (
                <div key={id} className="px-2 py-1 rounded bg-[#FEFBE8] text-[#181A1F]">
                  {def?.title || id}
                </div>
              );
            })
          )}
        </div>
      )}

      <div className="flex items-center justify-between pt-2 border-t border-[#181A1F]/8 text-[11px]">
        <button
          type="button"
          onClick={onToggleMute}
          className="flex items-center gap-1 text-[#4B525E] hover:text-[#181A1F] cursor-pointer"
        >
          {isMuted ? <VolumeX className="w-3.5 h-3.5 text-[#B63D69]" /> : <Volume2 className="w-3.5 h-3.5" />}
          <span>{isMuted ? 'Unmute' : 'Mute'}</span>
        </button>
        <button
          type="button"
          onClick={onBlock}
          className="flex items-center gap-1 text-[#4B525E] hover:text-[#B63D69] cursor-pointer"
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>Block</span>
        </button>
        <button
          type="button"
          onClick={() => setReporting((r) => !r)}
          className="flex items-center gap-1 text-[#4B525E] hover:text-[#B63D69] cursor-pointer"
        >
          <Flag className="w-3.5 h-3.5" />
          <span>Report</span>
        </button>
      </div>

      {reporting && (
        <div className="pt-2 border-t border-[#181A1F]/8 space-y-1.5">
          <p className="text-[11px] font-medium text-[#181A1F]">Select moderation reason:</p>
          <div className="flex flex-wrap gap-1">
            {['Spam / Chat Abuse', 'Voice Disruption', 'Impersonation'].map((reason) => (
              <button
                key={reason}
                type="button"
                onClick={() => {
                  onReport(reason);
                  setReporting(false);
                }}
                className="px-2 py-1 text-[11px] bg-[#FAFAF7] border border-[#181A1F]/12 rounded hover:bg-[#FCE8EF] cursor-pointer"
              >
                {reason}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
