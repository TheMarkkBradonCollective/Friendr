import React from 'react';
import {
  DoorOpen,
  Info,
  Move,
  RotateCw,
  Sofa,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { ContextualInteraction } from '../data/friendrTypes';
import { FURNITURE_BY_ID } from '../data/furnitureCatalog';

interface ContextualInteractionMenuProps {
  interaction: ContextualInteraction;
  isSitting: boolean;
  canDecorate: boolean;
  onEnterDoor?: () => void;
  onSit?: () => void;
  onStand?: () => void;
  onUseObject?: () => void;
  onStartMoveFurniture?: () => void;
  onRotateFurniture?: () => void;
  onRemoveFurniture?: () => void;
  onOpenRoomInfo?: () => void;
  onInspectPeer?: () => void;
  onClose: () => void;
}

export const ContextualInteractionMenu: React.FC<ContextualInteractionMenuProps> = ({
  interaction,
  isSitting,
  canDecorate,
  onEnterDoor,
  onSit,
  onStand,
  onUseObject,
  onStartMoveFurniture,
  onRotateFurniture,
  onRemoveFurniture,
  onOpenRoomInfo,
  onInspectPeer,
  onClose,
}) => {
  const catalogItem = interaction.furnitureCatalogId
    ? FURNITURE_BY_ID[interaction.furnitureCatalogId]
    : null;
  const isSeating = catalogItem?.category === 'Seating';

  const clampLeft =
    typeof window !== 'undefined' && interaction.screenX
      ? Math.min(Math.max(16, interaction.screenX - 110), Math.max(16, window.innerWidth - 256))
      : undefined;
  const clampTop =
    typeof window !== 'undefined' && interaction.screenY
      ? Math.min(Math.max(72, interaction.screenY - 120), Math.max(72, window.innerHeight - 300))
      : undefined;

  return (
    <div
      style={
        clampLeft !== undefined && clampTop !== undefined
          ? { left: `${clampLeft}px`, top: `${clampTop}px` }
          : undefined
      }
      className={`fixed z-30 w-60 bg-[#FFFFFF]/[0.98] border border-[#181A1F]/14 rounded-xl shadow-xl p-3 space-y-2 ${
        clampLeft === undefined ? 'left-1/2 -translate-x-1/2 bottom-[144px]' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2 border-b border-[#181A1F]/8 pb-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#181A1F] truncate">{interaction.title}</p>
          <p className="text-[11px] text-[#68707D] truncate">{interaction.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Interaction Menu"
          className="p-1 rounded hover:bg-[#F3F3EE] text-[#68707D] cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex flex-col gap-1">
        {interaction.kind === 'portal' && onEnterDoor && (
          <button
            type="button"
            onClick={onEnterDoor}
            className="min-h-[38px] px-3 py-1.5 text-xs font-semibold text-white bg-[#181A1F] hover:bg-[#2B303A] rounded-lg flex items-center gap-2 cursor-pointer"
          >
            <DoorOpen className="w-3.5 h-3.5" />
            <span>Open &amp; Enter (E)</span>
          </button>
        )}

        {interaction.kind === 'furniture' && isSeating && !isSitting && onSit && (
          <button
            type="button"
            onClick={onSit}
            className="min-h-[38px] px-3 py-1.5 text-xs font-semibold text-white bg-[#181A1F] hover:bg-[#2B303A] rounded-lg flex items-center gap-2 cursor-pointer"
          >
            <Sofa className="w-3.5 h-3.5" />
            <span>Sit Here</span>
          </button>
        )}

        {isSitting && onStand && (
          <button
            type="button"
            onClick={onStand}
            className="min-h-[38px] px-3 py-1.5 text-xs font-semibold text-[#181A1F] bg-[#FDF1F5] border border-[#F28FB1] rounded-lg flex items-center gap-2 cursor-pointer"
          >
            <User className="w-3.5 h-3.5" />
            <span>Stand Up</span>
          </button>
        )}

        {interaction.kind === 'furniture' && !isSeating && onUseObject && (
          <button
            type="button"
            onClick={onUseObject}
            className="min-h-[38px] px-3 py-1.5 text-xs font-semibold text-white bg-[#6242BA] hover:bg-[#5134A1] rounded-lg flex items-center gap-2 cursor-pointer"
          >
            <Sofa className="w-3.5 h-3.5" />
            <span>Use {interaction.title}</span>
          </button>
        )}

        {interaction.kind === 'furniture' && canDecorate && (
          <div className="grid grid-cols-3 gap-1 pt-1">
            {onStartMoveFurniture && (
              <button
                type="button"
                onClick={onStartMoveFurniture}
                className="min-h-[34px] px-2 py-1 text-[11px] font-medium bg-[#FAFAF7] hover:bg-[#EAEAE3] rounded-md flex items-center justify-center gap-1 cursor-pointer"
              >
                <Move className="w-3 h-3" />
                <span>Move</span>
              </button>
            )}
            {onRotateFurniture && (
              <button
                type="button"
                onClick={onRotateFurniture}
                className="min-h-[34px] px-2 py-1 text-[11px] font-medium bg-[#FAFAF7] hover:bg-[#EAEAE3] rounded-md flex items-center justify-center gap-1 cursor-pointer"
              >
                <RotateCw className="w-3 h-3" />
                <span>Rotate</span>
              </button>
            )}
            {onRemoveFurniture && (
              <button
                type="button"
                onClick={onRemoveFurniture}
                className="min-h-[34px] px-2 py-1 text-[11px] font-medium bg-[#FCE8EF] text-[#B63D69] rounded-md flex items-center justify-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>Remove</span>
              </button>
            )}
          </div>
        )}

        {interaction.kind === 'peer' && onInspectPeer && (
          <button
            type="button"
            onClick={onInspectPeer}
            className="min-h-[38px] px-3 py-1.5 text-xs font-semibold text-white bg-[#181A1F] rounded-lg flex items-center gap-2 cursor-pointer"
          >
            <User className="w-3.5 h-3.5" />
            <span>View Profile</span>
          </button>
        )}

        {onOpenRoomInfo && (
          <button
            type="button"
            onClick={onOpenRoomInfo}
            className="min-h-[34px] px-3 py-1 text-[11px] font-medium text-[#525864] hover:bg-[#FAFAF7] rounded-lg flex items-center gap-1.5 cursor-pointer"
          >
            <Info className="w-3.5 h-3.5" />
            <span>Room Info</span>
          </button>
        )}
      </div>
    </div>
  );
};
