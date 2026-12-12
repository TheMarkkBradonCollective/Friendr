import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Grid,
  LayoutTemplate,
  Move,
  Redo2,
  RotateCw,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import {
  FURNITURE_RECOLOR_SWATCHES,
  PlacedFurnitureItem,
  ROOM_TEMPLATES,
  RoomTemplateId,
} from '../data/friendrTypes';
import { FURNITURE_BY_ID, FURNITURE_CATALOG, FurnitureCatalogItem } from '../data/furnitureCatalog';

interface BuildModeBarProps {
  roomTitle: string;
  canDecorate: boolean;
  yuanzi: number;
  tongbao: number;
  ownedFurnitureIds: string[];
  placedItems: PlacedFurnitureItem[];
  placingCatalogId: string | null;
  movingInstanceId: string | null;
  selectedInstanceId: string | null;
  activeTemplate: RoomTemplateId | null;
  showGrid: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onToggleGrid: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onBuyItem: (catalogId: string) => boolean;
  onStartPlace: (catalogId: string | null) => void;
  onStartMove: (instanceId: string | null) => void;
  onRotateSelected: (instanceId: string) => void;
  onRecolorSelected: (instanceId: string, hex: string) => void;
  onResizeSelected?: (instanceId: string, scale: number) => void;
  onDuplicateSelected: (instanceId: string) => void;
  onRemoveSelected: (instanceId: string) => void;
  onApplyTemplate: (templateId: RoomTemplateId) => void;
  onSaveAndExit: () => void;
}

export const BuildModeBar: React.FC<BuildModeBarProps> = ({
  roomTitle,
  canDecorate,
  yuanzi,
  tongbao,
  ownedFurnitureIds,
  placedItems,
  placingCatalogId,
  movingInstanceId,
  selectedInstanceId,
  activeTemplate,
  showGrid,
  canUndo,
  canRedo,
  onToggleGrid,
  onUndo,
  onRedo,
  onBuyItem,
  onStartPlace,
  onStartMove,
  onRotateSelected,
  onRecolorSelected,
  onResizeSelected,
  onDuplicateSelected,
  onRemoveSelected,
  onApplyTemplate,
  onSaveAndExit,
}) => {
  const [category, setCategory] = useState<'All' | 'Templates' | FurnitureCatalogItem['category']>('All');

  const ownedCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const id of ownedFurnitureIds) map[id] = (map[id] || 0) + 1;
    return map;
  }, [ownedFurnitureIds]);

  const selectedItem = placedItems.find((p) => p.instanceId === selectedInstanceId) || null;

  return (
    <div className="fixed top-16 left-3 right-3 sm:left-auto sm:right-3 sm:w-[376px] z-20 bg-[#FFFFFF]/[0.98] border border-[#9D7CF4]/50 rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[calc(100vh-204px)]">
      {/* Header */}
      <div className="px-4 py-3 border-b border-[#181A1F]/10 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-mono text-[#6242BA]">Build Mode</p>
          <h2 className="font-display text-sm font-bold text-[#181A1F] truncate">
            {roomTitle}
          </h2>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            title="Undo"
            className="p-1.5 rounded-lg bg-[#FAFAF7] border border-[#181A1F]/10 disabled:opacity-35 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={onRedo}
            title="Redo"
            className="p-1.5 rounded-lg bg-[#FAFAF7] border border-[#181A1F]/10 disabled:opacity-35 cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleGrid}
            title="Toggle Placement Grid"
            className={`p-1.5 rounded-lg border cursor-pointer ${
              showGrid
                ? 'bg-[#181A1F] border-[#181A1F] text-white'
                : 'bg-[#FAFAF7] border-[#181A1F]/10 text-[#181A1F]'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onSaveAndExit}
            className="ml-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-[#181A1F] hover:bg-[#2B303A] rounded-lg flex items-center gap-1 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Save &amp; Exit</span>
          </button>
        </div>
      </div>

      {/* Selected Item Controls */}
      {(selectedItem || movingInstanceId || placingCatalogId) && (
        <div className="px-4 py-2.5 bg-[#F6F3FE] border-b border-[#9D7CF4]/30 flex flex-col gap-2 text-xs">
          {movingInstanceId ? (
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-[#181A1F]">Tap floor to place moved item</span>
              <button
                type="button"
                onClick={() => onStartMove(null)}
                className="p-1 rounded hover:bg-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : placingCatalogId ? (
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-[#181A1F]">
                Placing {FURNITURE_BY_ID[placingCatalogId]?.name}
              </span>
              <button
                type="button"
                onClick={() => onStartPlace(null)}
                className="p-1 rounded hover:bg-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : selectedItem ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#181A1F] truncate">
                  {FURNITURE_BY_ID[selectedItem.catalogId]?.name}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onStartMove(selectedItem.instanceId)}
                    title="Move"
                    className="px-2 py-1 bg-white rounded border border-[#181A1F]/12 flex items-center gap-1 cursor-pointer"
                  >
                    <Move className="w-3 h-3" />
                    <span>Move</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRotateSelected(selectedItem.instanceId)}
                    title="Rotate 90°"
                    className="px-2 py-1 bg-white rounded border border-[#181A1F]/12 flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCw className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicateSelected(selectedItem.instanceId)}
                    title="Duplicate"
                    className="px-2 py-1 bg-white rounded border border-[#181A1F]/12 flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveSelected(selectedItem.instanceId)}
                    title="Delete"
                    className="px-2 py-1 bg-[#FCE8EF] text-[#B63D69] rounded flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <span className="text-[11px] font-mono text-[#6242BA]">Finish</span>
                <div className="flex items-center gap-1.5">
                  {FURNITURE_RECOLOR_SWATCHES.map((sw) => {
                    const currentHex =
                      selectedItem.customColor ||
                      FURNITURE_BY_ID[selectedItem.catalogId]?.accentHex ||
                      '#F28FB1';
                    const isActive = currentHex.toLowerCase() === sw.hex.toLowerCase();
                    return (
                      <button
                        key={sw.id}
                        type="button"
                        title={sw.label}
                        onClick={() => onRecolorSelected(selectedItem.instanceId, sw.hex)}
                        className={`w-4 h-4 rounded-full border cursor-pointer transition-transform ${
                          isActive
                            ? 'border-[#181A1F] scale-110 ring-1 ring-[#181A1F]/40'
                            : 'border-[#181A1F]/20 hover:scale-105'
                        }`}
                        style={{ backgroundColor: sw.hex }}
                      />
                    );
                  })}
                </div>
              </div>
              {onResizeSelected && (
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span className="text-[11px] font-mono text-[#6242BA]">
                    Scale ({Math.round((selectedItem.scale ?? 1) * 100)}%)
                  </span>
                  <input
                    type="range"
                    min={0.75}
                    max={1.4}
                    step={0.05}
                    value={selectedItem.scale ?? 1}
                    onChange={(e) =>
                      onResizeSelected(selectedItem.instanceId, Number(e.target.value))
                    }
                    className="w-36 accent-[#9D7CF4] cursor-pointer"
                  />
                </div>
              )}
            </>
          ) : null}
        </div>
      )}

      {!canDecorate ? (
        <div className="p-4 text-xs text-[#68707D]">
          You do not have permission to place furniture here. Open your assigned L3+ loft to customize freely.
        </div>
      ) : (
        <>
          {/* Category Filter */}
          <div className="px-3 py-2 border-b border-[#181A1F]/8 flex items-center gap-1 overflow-x-auto arch-scroll bg-[#FAFAF7]">
            {(['All', 'Templates', 'Seating', 'Tables', 'Lighting', 'Decor', 'Studio'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md whitespace-nowrap cursor-pointer ${
                  category === cat ? 'bg-[#181A1F] text-white' : 'text-[#525864] hover:bg-[#EAEAE3]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Catalog or Room Templates */}
          <div className="flex-1 overflow-y-auto arch-scroll p-3 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono text-[#68707D] px-1">
              <span>{yuanzi} Yuanzi · {tongbao} Tongbao</span>
              <span>{placedItems.length} placed</span>
            </div>

            {category === 'Templates' ? (
              <div className="space-y-2">
                {ROOM_TEMPLATES.map((tpl) => {
                  const isCurrent = activeTemplate === tpl.id;
                  return (
                    <div
                      key={tpl.id}
                      className={`p-3 rounded-xl border bg-[#FAFAF7] flex items-center justify-between gap-2 ${
                        isCurrent ? 'border-[#9D7CF4]' : 'border-[#181A1F]/10'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <LayoutTemplate className="w-3.5 h-3.5 text-[#6242BA] shrink-0" />
                          <span className="text-xs font-semibold text-[#181A1F] truncate">
                            {tpl.label}
                          </span>
                          <span className="text-[10px] font-mono text-[#68707D]">
                            · {tpl.items.length} pcs
                          </span>
                        </div>
                        <p className="text-[11px] text-[#68707D] mt-0.5">{tpl.subtitle}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onApplyTemplate(tpl.id)}
                        className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-md shrink-0 cursor-pointer ${
                          isCurrent
                            ? 'bg-[#F28FB1] text-[#181A1F]'
                            : 'bg-[#181A1F] text-white hover:bg-[#2C313B]'
                        }`}
                      >
                        {isCurrent ? 'Applied' : 'Apply'}
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              FURNITURE_CATALOG.filter(
                (i) => !i.consumable && (category === 'All' || i.category === category),
              ).map(
                (item) => {
                  const owned = ownedCounts[item.id] || 0;
                  const active = placingCatalogId === item.id;
                  return (
                    <div
                      key={item.id}
                      className="p-2.5 rounded-xl border border-[#181A1F]/10 bg-[#FAFAF7] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-3 h-3 rounded-sm border border-[#181A1F]/15 shrink-0"
                            style={{ backgroundColor: item.accentHex }}
                          />
                          <span className="text-xs font-semibold text-[#181A1F] truncate">
                            {item.name}
                          </span>
                          {owned > 0 && (
                            <span className="text-[10px] font-mono text-[#6242BA]">x{owned}</span>
                          )}
                        </div>
                        <p className="text-[11px] font-mono text-[#68707D]">
                          {item.yuanziPrice > 0
                            ? `${item.yuanziPrice} YZ`
                            : `${item.tongbaoPrice} TB`}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onBuyItem(item.id)}
                          className="px-2.5 py-1.5 text-[11px] font-medium bg-[#FFFFFF] border border-[#181A1F]/12 rounded-md cursor-pointer"
                        >
                          Buy
                        </button>
                        {owned > 0 && (
                          <button
                            type="button"
                            onClick={() => onStartPlace(active ? null : item.id)}
                            className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-md cursor-pointer ${
                              active ? 'bg-[#F28FB1] text-[#181A1F]' : 'bg-[#181A1F] text-white'
                            }`}
                          >
                            {active ? 'Cancel' : 'Place'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                },
              )
            )}
          </div>
        </>
      )}
    </div>
  );
};
