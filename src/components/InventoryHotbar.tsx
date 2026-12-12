import React, { useEffect, useMemo, useRef } from 'react';
import {
  Armchair,
  BedDouble,
  Beer,
  Building2,
  Coffee,
  Gift,
  GlassWater,
  Hand,
  Lamp,
  Music,
  Sandwich,
  ShoppingBag,
  Sparkles,
  Table2,
  Trees,
  Wine,
} from 'lucide-react';
import {
  FURNITURE_BY_ID,
  FurnitureCatalogItem,
} from '../data/furnitureCatalog';

export const HOTBAR_SLOT_COUNT = 6;

export interface HotbarSlotItem {
  catalogId: string;
  item: FurnitureCatalogItem;
  count: number;
}

export function buildHotbarSlots(
  ownedFurnitureIds: string[],
): (HotbarSlotItem | null)[] {
  const order: string[] = [];
  const counts: Record<string, number> = {};

  for (const id of ownedFurnitureIds) {
    if (!FURNITURE_BY_ID[id]) continue;
    if (!counts[id]) order.push(id);
    counts[id] = (counts[id] || 0) + 1;
  }

  const slots: (HotbarSlotItem | null)[] = [];
  for (let i = 0; i < HOTBAR_SLOT_COUNT; i++) {
    const id = order[i];
    if (id && FURNITURE_BY_ID[id]) {
      slots.push({
        catalogId: id,
        item: FURNITURE_BY_ID[id],
        count: counts[id],
      });
    } else {
      slots.push(null);
    }
  }
  return slots;
}

const ItemSlotIcon: React.FC<{
  item: FurnitureCatalogItem;
  className?: string;
}> = ({ item, className = 'w-4 h-4' }) => {
  if (item.id === 'glass-of-water') {
    return <GlassWater className={`${className} text-[#267AA8]`} />;
  }
  if (item.id === 'club-sandwich') {
    return <Sandwich className={`${className} text-[#B47228]`} />;
  }
  if (item.id === 'craft-beer') {
    return <Beer className={`${className} text-[#C7851E]`} />;
  }
  if (item.id === 'promenade-spirit') {
    return <Wine className={`${className} text-[#B63D69]`} />;
  }
  switch (item.category) {
    case 'Seating':
      return <Armchair className={className} />;
    case 'Tables':
      return <Table2 className={className} />;
    case 'Lighting':
      return <Lamp className={className} />;
    case 'Studio':
      return <Music className={className} />;
    case 'Bedroom':
      return <BedDouble className={className} />;
    case 'Kitchen':
      return <Coffee className={className} />;
    case 'Retail':
      return <ShoppingBag className={className} />;
    case 'Lobby':
      return <Building2 className={className} />;
    case 'Outdoor':
      return <Trees className={className} />;
    case 'Decor':
    default:
      return <Sparkles className={className} />;
  }
};

interface InventoryHotbarProps {
  ownedFurnitureIds: string[];
  selectedSlotIndex: number | null;
  openPopupSlotIndex: number | null;
  placingCatalogId: string | null;
  canDecorate: boolean;
  nearestPeerName: string | null;
  onTapSlot: (slotIndex: number, catalogId: string | null) => void;
  onUseItem: (slotIndex: number, catalogId: string) => void;
  onGiveItem: (slotIndex: number, catalogId: string) => void;
  onClosePopup: () => void;
}

export const InventoryHotbar: React.FC<InventoryHotbarProps> = ({
  ownedFurnitureIds,
  selectedSlotIndex,
  openPopupSlotIndex,
  placingCatalogId,
  canDecorate,
  nearestPeerName,
  onTapSlot,
  onUseItem,
  onGiveItem,
  onClosePopup,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const slots = useMemo(
    () => buildHotbarSlots(ownedFurnitureIds),
    [ownedFurnitureIds],
  );

  const activePopupSlot =
    openPopupSlotIndex !== null ? slots[openPopupSlotIndex] ?? null : null;

  useEffect(() => {
    if (openPopupSlotIndex === null) return;
    const onOutsidePointerDown = (e: PointerEvent) => {
      if (
        containerRef.current &&
        e.target instanceof Node &&
        !containerRef.current.contains(e.target)
      ) {
        onClosePopup();
      }
    };
    window.addEventListener('pointerdown', onOutsidePointerDown, true);
    return () => {
      window.removeEventListener('pointerdown', onOutsidePointerDown, true);
    };
  }, [openPopupSlotIndex, onClosePopup]);

  // Calculate horizontal anchor percent for the popup bubble and pointer arrow over the tapped slot
  const slotCenterPct =
    openPopupSlotIndex !== null
      ? ((openPopupSlotIndex + 0.5) / HOTBAR_SLOT_COUNT) * 100
      : 50;
  // Clamp bubble center so slots 1 and 6 never clip past the container edges
  const clampedBubbleLeftPct = Math.min(Math.max(slotCenterPct, 24), 76);

  return (
    <div
      ref={containerRef}
      role="toolbar"
      aria-label="Inventory Hotbar"
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed bottom-3 left-3 right-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:w-[min(460px,calc(100vw-24px))] z-30 pointer-events-auto"
    >
      {/* Anchored Use / Give Action Popover directly above the tapped slot */}
      {openPopupSlotIndex !== null && activePopupSlot && (
        <div
          role="dialog"
          aria-label={`${activePopupSlot.item.name} actions`}
          style={{ left: `${clampedBubbleLeftPct}%` }}
          className="absolute bottom-[calc(100%+10px)] -translate-x-1/2 w-[172px] bg-[#FFFFFF]/[0.98] border border-[#181A1F]/16 rounded-2xl shadow-xl p-2 space-y-1.5 z-30"
        >
          {/* Compact Item Header */}
          <div className="flex items-center gap-1.5 px-1 pb-1 border-b border-[#181A1F]/8">
            <span
              className="w-2.5 h-2.5 rounded-full border border-[#181A1F]/15 shrink-0"
              style={{ backgroundColor: activePopupSlot.item.accentHex }}
              aria-hidden="true"
            />
            <span className="text-[11px] font-semibold text-[#181A1F] truncate flex-1">
              {activePopupSlot.item.name}
            </span>
            {activePopupSlot.count > 1 && (
              <span className="font-mono text-[10px] font-semibold text-[#6242BA] shrink-0">
                x{activePopupSlot.count}
              </span>
            )}
          </div>

          {/* Primary Action: Use */}
          <button
            type="button"
            onClick={() => onUseItem(openPopupSlotIndex, activePopupSlot.catalogId)}
            className="w-full min-h-[36px] px-3 py-1.5 rounded-xl bg-[#181A1F] hover:bg-[#2B303A] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Hand className="w-3.5 h-3.5 text-[#F28FB1] shrink-0" />
            <span>
              {placingCatalogId === activePopupSlot.catalogId
                ? 'Stop Using'
                : 'Use'}
            </span>
          </button>

          {/* Secondary Action: Give (to nearest player) */}
          <button
            type="button"
            onClick={() => onGiveItem(openPopupSlotIndex, activePopupSlot.catalogId)}
            className="w-full min-h-[36px] px-3 py-1.5 rounded-xl bg-[#F6F3FE] hover:bg-[#ECE4FD] border border-[#9D7CF4]/35 text-[#4E31A1] text-xs font-semibold flex flex-col items-center justify-center leading-tight transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <Gift className="w-3.5 h-3.5 shrink-0" />
              <span>Give</span>
            </span>
            <span className="text-[9px] font-normal text-[#6242BA]/85 truncate max-w-full">
              {nearestPeerName ? `to ${nearestPeerName}` : 'to nearest player'}
            </span>
          </button>

          {/* Speech-bubble pointer arrow pointing down toward the tapped slot */}
          <span
            aria-hidden="true"
            style={{
              left: `calc(50% + ${Math.max(-62, Math.min(62, (slotCenterPct - clampedBubbleLeftPct) * 3.4))}px)`,
            }}
            className="pointer-events-none absolute -bottom-[7px] -translate-x-1/2 w-3.5 h-3.5 rotate-45 bg-[#FFFFFF] border-r border-b border-[#181A1F]/16"
          />
        </div>
      )}

      {/* 6-Slot Horizontal Inventory Bar */}
      <div className="grid grid-cols-6 gap-1 p-1 bg-[#FFFFFF]/[0.96] border border-[#181A1F]/12 rounded-xl shadow-md">
        {slots.map((slot, idx) => {
          const isPlacing = Boolean(slot && placingCatalogId === slot.catalogId);
          const isPopupOpen = openPopupSlotIndex === idx && Boolean(slot);
          const isSelected = Boolean(slot) && (selectedSlotIndex === idx || isPlacing || isPopupOpen);

          return (
            <button
              key={idx}
              type="button"
              onClick={() => {
                // PDF Section 21 #9: A tap on an empty slot does nothing.
                if (!slot) return;
                onTapSlot(idx, slot.catalogId);
              }}
              title={
                slot
                  ? `${slot.item.name}${slot.count > 1 ? ` (x${slot.count})` : ''}${
                      canDecorate ? ' — Tap for Use / Give' : ' — Tap for Use / Give'
                    } (${idx + 1})`
                  : undefined
              }
              aria-label={
                slot ? `Slot ${idx + 1}: ${slot.item.name}` : `Empty Slot ${idx + 1}`
              }
              aria-pressed={isSelected}
              aria-expanded={isPopupOpen}
              className={`relative h-12 rounded-lg border transition-colors flex flex-col items-center justify-center gap-0.5 px-1 select-none ${
                isPlacing || isPopupOpen
                  ? 'bg-[#F6F3FE] border-[#9D7CF4] ring-1 ring-[#9D7CF4]/50 text-[#181A1F] cursor-pointer'
                  : isSelected
                    ? 'bg-[#F4F4EF] border-[#181A1F]/45 text-[#181A1F] cursor-pointer'
                    : slot
                      ? 'bg-[#FAFAF7] border-[#181A1F]/10 text-[#181A1F] hover:bg-[#F3F2EC] hover:border-[#181A1F]/22 cursor-pointer'
                      : 'bg-[#FAFAF7]/70 border-[#181A1F]/8 cursor-default'
              }`}
            >
              {/* Slot Number Index (1-6) */}
              <span className="absolute top-0.5 left-1 font-mono text-[9px] leading-none text-[#68707D]/55">
                {idx + 1}
              </span>

              {slot ? (
                <>
                  {/* Accent Finish Swatch Dot */}
                  <span
                    className="absolute top-1 right-1 w-2 h-2 rounded-full border border-[#181A1F]/15"
                    style={{ backgroundColor: slot.item.accentHex }}
                    aria-hidden="true"
                  />

                  <ItemSlotIcon
                    item={slot.item}
                    className={`w-4 h-4 shrink-0 ${
                      isPlacing || isPopupOpen ? 'text-[#6242BA]' : 'text-[#181A1F]'
                    }`}
                  />

                  <span className="block w-full text-[9px] font-medium leading-tight text-[#525864] truncate text-center">
                    {slot.item.id === 'glass-of-water'
                      ? 'Water'
                      : slot.item.id === 'craft-beer'
                        ? 'Beer'
                        : slot.item.id === 'promenade-spirit'
                          ? 'Spirit'
                          : slot.item.name.split(' ').slice(0, 2).join(' ')}
                  </span>

                  {slot.count > 1 && (
                    <span className="absolute bottom-0.5 right-1 font-mono text-[9px] font-semibold leading-none text-[#6242BA]">
                      x{slot.count}
                    </span>
                  )}
                </>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
};
