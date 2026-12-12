import React from 'react';
import {
  Hand,
  Music,
  PartyPopper,
  RefreshCw,
  Sparkles,
  Square,
  User,
  X,
} from 'lucide-react';
import { AvatarEmoteId } from '../data/friendrTypes';

interface EmoteMenuProps {
  screenX?: number;
  screenY?: number;
  activeEmote: AvatarEmoteId | null;
  isSitting: boolean;
  onSelectEmote: (emote: AvatarEmoteId) => void;
  onStopEmote: () => void;
  onStandUp?: () => void;
  onClose: () => void;
}

const EMOTE_OPTIONS: {
  id: AvatarEmoteId;
  label: string;
  Icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'wave', label: 'Wave', Icon: Hand },
  { id: 'dance', label: 'Dance', Icon: Music },
  { id: 'cheer', label: 'Cheer', Icon: PartyPopper },
  { id: 'clap', label: 'Clap', Icon: Sparkles },
  { id: 'bow', label: 'Bow', Icon: User },
  { id: 'spin', label: 'Twirl', Icon: RefreshCw },
];

export const EmoteMenu: React.FC<EmoteMenuProps> = ({
  screenX,
  screenY,
  activeEmote,
  isSitting,
  onSelectEmote,
  onStopEmote,
  onStandUp,
  onClose,
}) => {
  const clampLeft =
    typeof window !== 'undefined' && screenX !== undefined
      ? Math.min(Math.max(16, screenX - 118), Math.max(16, window.innerWidth - 252))
      : undefined;
  const clampTop =
    typeof window !== 'undefined' && screenY !== undefined
      ? Math.min(Math.max(72, screenY - 140), Math.max(72, window.innerHeight - 330))
      : undefined;

  return (
    <div
      style={
        clampLeft !== undefined && clampTop !== undefined
          ? { left: `${clampLeft}px`, top: `${clampTop}px` }
          : undefined
      }
      className={`fixed z-30 w-60 bg-[#FFFFFF]/[0.98] border border-[#181A1F]/14 rounded-xl shadow-xl p-3 space-y-2.5 ${
        clampLeft === undefined ? 'left-1/2 -translate-x-1/2 bottom-[136px]' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-[#181A1F]/8 pb-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#181A1F]">Emotes</p>
          <p className="text-[11px] text-[#68707D]">Express yourself in room</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Emote Menu"
          className="p-1 rounded hover:bg-[#F3F3EE] text-[#68707D] cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        {EMOTE_OPTIONS.map(({ id, label, Icon }) => {
          const isActive = activeEmote === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                onSelectEmote(id);
                onClose();
              }}
              className={`min-h-[38px] px-2.5 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-2 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#181A1F] text-white'
                  : 'bg-[#FAFAF7] hover:bg-[#EFEFE8] text-[#181A1F] border border-[#181A1F]/8'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {(activeEmote || isSitting) && (
        <div className="flex items-center gap-1.5 pt-0.5">
          {activeEmote && (
            <button
              type="button"
              onClick={() => {
                onStopEmote();
                onClose();
              }}
              className="flex-1 min-h-[34px] px-2.5 py-1 text-xs font-semibold text-[#181A1F] bg-[#F4F4EF] hover:bg-[#EAEAE3] rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Square className="w-3 h-3" />
              <span>Stop</span>
            </button>
          )}
          {isSitting && onStandUp && (
            <button
              type="button"
              onClick={() => {
                onStandUp();
                onClose();
              }}
              className="flex-1 min-h-[34px] px-2.5 py-1 text-xs font-semibold text-[#181A1F] bg-[#FDF1F5] border border-[#F28FB1] rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <User className="w-3 h-3" />
              <span>Stand Up</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
