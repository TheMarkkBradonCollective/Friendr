import React, { useState } from 'react';
import {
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
import { PeerAvatarState } from '../data/friendrTypes';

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

  return (
    <div className="fixed top-[72px] right-4 z-30 w-72 bg-[#FFFFFF] border border-[#181A1F]/12 rounded-xl shadow-xl p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5">
            <h3 className="font-display text-sm font-semibold text-[#181A1F]">
              {peer.loadout.displayName}
            </h3>
            {peer.verified && (
              <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#2BA866]">
                <CheckCircle2 className="w-3 h-3" />
                VERIFIED
              </span>
            )}
          </div>
          <p className="text-[11px] font-mono text-[#68707D]">
            @{peer.loadout.handle} · {peer.roomId}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Player Card"
          className="p-1 rounded-md text-[#68707D] hover:bg-[#F3F3EE] cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Progression Summary */}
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

      {/* Actions */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={onToggleFriend}
          className={`flex items-center justify-center gap-1.5 py-1.5 px-2 text-xs font-medium rounded-lg border cursor-pointer ${
            isFriend
              ? 'bg-[#FCE8EF] border-[#F28FB1] text-[#181A1F]'
              : 'bg-[#181A1F] border-[#181A1F] text-white'
          }`}
        >
          {isFriend ? <UserCheck className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
          <span>{isFriend ? 'Friends' : 'Add Friend'}</span>
        </button>
        <button
          type="button"
          onClick={onOpenDm}
          className="flex items-center justify-center gap-1.5 py-1.5 px-2 text-xs font-medium bg-[#E5F4FC] border border-[#7ED0F5] text-[#181A1F] rounded-lg cursor-pointer"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Message</span>
        </button>
      </div>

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
