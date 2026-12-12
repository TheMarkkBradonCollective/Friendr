import React, { useMemo, useState } from 'react';
import {
  Armchair,
  Columns3,
  DoorOpen,
  History,
  Layers,
  Plus,
  Radio,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { computeBuildingFootprintStats, hasBuildingPermission } from '../data/buildingEngine';
import {
  BuildingSpaceRecord,
  BuildingWallSegment,
  CONNECTED_ROOM_PRESETS,
  ConnectedRoomPresetId,
  PlacedFurnitureItem,
  PlayerBuildingRecord,
  RoomShapeConfig,
  computeShapedDimensions,
} from '../data/friendrTypes';

interface UniversalBuildingEditorProps {
  open: boolean;
  sessionId: string;
  building: PlayerBuildingRecord;
  activeSpace: BuildingSpaceRecord;
  avatarCoords: { x: number; z: number };
  roomFurniture: Record<string, PlacedFurnitureItem[]>;
  decorateMode: boolean;
  onToggleDecorateMode: () => void;
  onAddWallOrColumn: (segment: Omit<BuildingWallSegment, 'id'>) => void;
  onRemoveWall: (wallId: string) => void;
  onUpdateSpaceStyle: (
    patch: Partial<Pick<BuildingSpaceRecord, 'name' | 'floorColor' | 'wallColor' | 'lightingMood'>>,
  ) => void;
  onAddConnectedSpace: (params: {
    wall: 'north' | 'south' | 'west' | 'east';
    roomName: string;
    presetId: ConnectedRoomPresetId;
    shape: RoomShapeConfig;
  }) => { ok: boolean; error?: string; newSpaceId?: string };
  onRemoveConnectedSpace: (spaceId: string) => void;
  onJumpToSpace: (spaceId: string) => void;
  onSaveDraft: () => void;
  onRestoreVersion: (versionId: string) => void;
  onPublishLive: () => void;
  onClose: () => void;
}

const FLOOR_SWATCHES = ['#F2EFEA', '#E7DEC8', '#D9D6D0', '#353842', '#262430', '#EDE5F5'];
const WALL_SWATCHES = ['#F7F5F0', '#ECE8DF', '#E6E9F2', '#2E2C3B', '#F4E9EE', '#E4EFEA'];
const MOODS: { id: BuildingSpaceRecord['lightingMood']; label: string }[] = [
  { id: 'daylight', label: 'Daylight' },
  { id: 'warm', label: 'Warm' },
  { id: 'evening', label: 'Evening' },
  { id: 'club', label: 'Club' },
];

export const UniversalBuildingEditor: React.FC<UniversalBuildingEditorProps> = ({
  open,
  sessionId,
  building,
  activeSpace,
  avatarCoords,
  roomFurniture,
  decorateMode,
  onToggleDecorateMode,
  onAddWallOrColumn,
  onRemoveWall,
  onUpdateSpaceStyle,
  onAddConnectedSpace,
  onRemoveConnectedSpace,
  onJumpToSpace,
  onSaveDraft,
  onRestoreVersion,
  onPublishLive,
  onClose,
}) => {
  const [tab, setTab] = useState<'structure' | 'expand' | 'versions'>('structure');
  const [wallLen, setWallLen] = useState<number>(4);
  const [wallRot, setWallRot] = useState<0 | 90>(0);
  const [wallColor, setWallColor] = useState(activeSpace.wallColor || '#F7F5F0');

  const [expandWall, setExpandWall] = useState<'north' | 'south' | 'west' | 'east'>('east');
  const [expandName, setExpandName] = useState('');
  const [expandPreset, setExpandPreset] = useState<ConnectedRoomPresetId>('medium');
  const [expandShape, setExpandShape] = useState<RoomShapeConfig>('square');
  const [expandError, setExpandError] = useState<string | null>(null);

  const stats = useMemo(
    () => computeBuildingFootprintStats(building, roomFurniture),
    [building, roomFurniture],
  );

  const expandPresetSpec = useMemo(
    () => CONNECTED_ROOM_PRESETS.find((p) => p.id === expandPreset) || CONNECTED_ROOM_PRESETS[2],
    [expandPreset],
  );
  const expandDims = useMemo(
    () => computeShapedDimensions(expandPresetSpec.width, expandPresetSpec.depth, expandShape),
    [expandPresetSpec, expandShape],
  );

  if (!open) return null;

  const canStructure = hasBuildingPermission(building, sessionId, 'structuralEditing');
  const canExpand = hasBuildingPermission(building, sessionId, 'expansion');
  const canSave = hasBuildingPermission(building, sessionId, 'saving');
  const canPublish = hasBuildingPermission(building, sessionId, 'publishing');

  const handleAddConnected = () => {
    setExpandError(null);
    const res = onAddConnectedSpace({
      wall: expandWall,
      roomName: expandName.trim() || `Room ${building.spaces.length + 1}`,
      presetId: expandPreset,
      shape: expandShape,
    });
    if (!res.ok) {
      setExpandError(res.error || 'Could not add space.');
    } else {
      setExpandName('');
    }
  };

  return (
    <div className="fixed top-16 right-3 z-40 w-[320px] max-w-[calc(100vw-24px)] max-h-[calc(100vh-195px)] flex flex-col rounded-2xl bg-[#FFFFFF]/[0.97] backdrop-blur-xl border border-[#181A1F]/14 shadow-2xl overflow-hidden">
      {/* Header */}
      <div className="px-3.5 py-2.5 border-b border-[#181A1F]/10 bg-[#FAF9F7] flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-[12px] font-bold text-[#181A1F] truncate">
              Building Editor
            </span>
            <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-800">
              {building.status}
            </span>
          </div>
          <p className="text-[10px] text-[#5B606A] truncate">
            {building.name} · {activeSpace.name} ({activeSpace.width}×{activeSpace.depth}m)
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="w-7 h-7 rounded-lg flex items-center justify-center text-[#5B606A] hover:bg-[#181A1F]/8 cursor-pointer shrink-0"
          title="Exit Building Editor"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-4 gap-1 p-1.5 bg-[#F6F5F2] border-b border-[#181A1F]/8 text-[10px] font-semibold">
        <button
          type="button"
          onClick={() => setTab('structure')}
          className={`py-1.5 rounded-lg flex items-center justify-center gap-1 cursor-pointer ${
            tab === 'structure' ? 'bg-white text-[#181A1F] shadow-sm' : 'text-[#5B606A]'
          }`}
        >
          <Layers className="w-3 h-3" />
          Walls
        </button>
        <button
          type="button"
          onClick={() => setTab('expand')}
          className={`py-1.5 rounded-lg flex items-center justify-center gap-1 cursor-pointer ${
            tab === 'expand' ? 'bg-white text-[#181A1F] shadow-sm' : 'text-[#5B606A]'
          }`}
        >
          <DoorOpen className="w-3 h-3" />
          Expand
        </button>
        <button
          type="button"
          onClick={onToggleDecorateMode}
          className={`py-1.5 rounded-lg flex items-center justify-center gap-1 cursor-pointer ${
            decorateMode
              ? 'bg-[#F28FB1] text-white shadow-sm'
              : 'text-[#5B606A] hover:bg-white/60'
          }`}
        >
          <Armchair className="w-3 h-3" />
          Furn
        </button>
        <button
          type="button"
          onClick={() => setTab('versions')}
          className={`py-1.5 rounded-lg flex items-center justify-center gap-1 cursor-pointer ${
            tab === 'versions' ? 'bg-white text-[#181A1F] shadow-sm' : 'text-[#5B606A]'
          }`}
        >
          <History className="w-3 h-3" />
          Saves
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-[11px]">
        {tab === 'structure' && (
          <>
            {/* Room Name & Lighting */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-semibold uppercase tracking-wider text-[#5B606A]">
                Space Name
              </label>
              <input
                type="text"
                value={activeSpace.name}
                disabled={!canStructure}
                onChange={(e) => onUpdateSpaceStyle({ name: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#181A1F]/12 bg-[#FAF9F7] text-[12px] font-medium focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-semibold uppercase tracking-wider text-[#5B606A]">
                Lighting Mood
              </label>
              <div className="grid grid-cols-4 gap-1">
                {MOODS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    disabled={!canStructure}
                    onClick={() => onUpdateSpaceStyle({ lightingMood: m.id })}
                    className={`py-1.5 rounded-lg text-[10px] font-semibold border cursor-pointer ${
                      activeSpace.lightingMood === m.id
                        ? 'bg-[#181A1F] text-white border-[#181A1F]'
                        : 'bg-[#FAF9F7] text-[#181A1F] border-[#181A1F]/10'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#5B606A]">
                  Floor Finish
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {FLOOR_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      disabled={!canStructure}
                      onClick={() => onUpdateSpaceStyle({ floorColor: hex })}
                      className={`w-5 h-5 rounded-md border cursor-pointer ${
                        activeSpace.floorColor === hex
                          ? 'border-[#9D7CF4] ring-1 ring-[#9D7CF4]'
                          : 'border-[#181A1F]/15'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#5B606A]">
                  Wall Finish
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {WALL_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      disabled={!canStructure}
                      onClick={() => {
                        setWallColor(hex);
                        onUpdateSpaceStyle({ wallColor: hex });
                      }}
                      className={`w-5 h-5 rounded-md border cursor-pointer ${
                        activeSpace.wallColor === hex
                          ? 'border-[#9D7CF4] ring-1 ring-[#9D7CF4]'
                          : 'border-[#181A1F]/15'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Interior Walls & Columns */}
            <div className="pt-2 border-t border-[#181A1F]/10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#5B606A]">
                  Place at Avatar ({avatarCoords.x.toFixed(1)}, {avatarCoords.z.toFixed(1)})
                </span>
                <span className="text-[10px] text-[#5B606A]">
                  {stats.wallsUsed}/{stats.maxWallsAndColumns}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {[3, 5, 8].map((len) => (
                  <button
                    key={len}
                    type="button"
                    onClick={() => setWallLen(len)}
                    className={`flex-1 py-1 rounded-lg border text-[10px] font-semibold cursor-pointer ${
                      wallLen === len
                        ? 'bg-[#181A1F] text-white border-[#181A1F]'
                        : 'bg-[#FAF9F7] border-[#181A1F]/10'
                    }`}
                  >
                    {len}m
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setWallRot((r) => (r === 0 ? 90 : 0))}
                  className="px-2 py-1 rounded-lg border border-[#181A1F]/12 bg-white text-[10px] font-semibold cursor-pointer"
                >
                  {wallRot}°
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={!canStructure}
                  onClick={() =>
                    onAddWallOrColumn({
                      kind: 'wall',
                      x: Math.round(avatarCoords.x * 2) / 2,
                      z: Math.round(avatarCoords.z * 2) / 2,
                      length: wallLen,
                      rotationDeg: wallRot,
                      color: wallColor,
                    })
                  }
                  className="py-2 px-2.5 rounded-xl bg-[#181A1F] text-white text-[11px] font-semibold hover:bg-[#2C2F36] disabled:opacity-40 cursor-pointer flex items-center justify-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  Add Wall
                </button>
                <button
                  type="button"
                  disabled={!canStructure}
                  onClick={() =>
                    onAddWallOrColumn({
                      kind: 'column',
                      x: Math.round(avatarCoords.x * 2) / 2,
                      z: Math.round(avatarCoords.z * 2) / 2,
                      length: 0.7,
                      rotationDeg: 0,
                      color: wallColor,
                    })
                  }
                  className="py-2 px-2.5 rounded-xl border border-[#181A1F]/14 bg-[#FAF9F7] text-[#181A1F] text-[11px] font-semibold hover:bg-[#EFECE6] disabled:opacity-40 cursor-pointer flex items-center justify-center gap-1"
                >
                  <Columns3 className="w-3 h-3" />
                  Add Column
                </button>
              </div>

              {activeSpace.walls.length > 0 && (
                <div className="space-y-1 max-h-28 overflow-y-auto pt-1">
                  {activeSpace.walls.map((seg, idx) => (
                    <div
                      key={seg.id}
                      className="flex items-center justify-between px-2 py-1 rounded-lg bg-[#FAF9F7] border border-[#181A1F]/8 text-[10px]"
                    >
                      <span>
                        {seg.kind === 'column' ? `Column #${idx + 1}` : `Wall ${seg.length}m (${seg.rotationDeg}°)`}{' '}
                        at ({seg.x}, {seg.z})
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveWall(seg.id)}
                        className="text-red-600 hover:text-red-800 p-0.5 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {tab === 'expand' && (
          <div className="space-y-3">
            {/* Section 37 Live Footprint Budgets */}
            <div className="p-2.5 rounded-xl bg-[#FAF9F7] border border-[#181A1F]/10 space-y-1 text-[10px]">
              <div className="flex justify-between">
                <span className="text-[#5B606A]">Connected spaces</span>
                <span className="font-semibold text-[#181A1F]">
                  {stats.connectedCount} / {stats.maxConnectedSpaces}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5B606A]">Total building area</span>
                <span className="font-semibold text-[#181A1F]">
                  {stats.totalSqm} / {stats.maxTotalSqm} m²
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5B606A]">Furniture assets</span>
                <span className="font-semibold text-[#181A1F]">
                  {stats.furnitureUsed} / {stats.maxFurnitureBudget}
                </span>
              </div>
            </div>

            {/* ADD CONNECTED SPACE form */}
            <div className="space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#181A1F]">
                Add Connected Space via Door
              </div>
              <input
                type="text"
                value={expandName}
                onChange={(e) => setExpandName(e.target.value)}
                placeholder="New room name (e.g. VIP Lounge)"
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#181A1F]/12 bg-[#FAF9F7] text-[12px] focus:bg-white focus:outline-none"
              />

              <div className="grid grid-cols-4 gap-1">
                {(['north', 'east', 'west', 'south'] as const).map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setExpandWall(w)}
                    className={`py-1 rounded-lg border text-[10px] font-semibold capitalize cursor-pointer ${
                      expandWall === w
                        ? 'bg-[#181A1F] text-white border-[#181A1F]'
                        : 'bg-[#FAF9F7] border-[#181A1F]/10'
                    }`}
                  >
                    {w}
                  </button>
                ))}
              </div>

              <select
                value={expandPreset}
                onChange={(e) => setExpandPreset(e.target.value as ConnectedRoomPresetId)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#181A1F]/12 bg-[#FAF9F7] text-[11px] font-medium"
              >
                {CONNECTED_ROOM_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label} — {p.width}×{p.depth}m ({p.areaSqm} m², Cap {p.defaultCapacity})
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-4 gap-1">
                {(['square', 'rectangular', 'wide', 'deep'] as RoomShapeConfig[]).map((sh) => (
                  <button
                    key={sh}
                    type="button"
                    onClick={() => setExpandShape(sh)}
                    className={`py-1 rounded-lg border text-[10px] font-semibold capitalize cursor-pointer ${
                      expandShape === sh
                        ? 'bg-[#9D7CF4] text-white border-[#9D7CF4]'
                        : 'bg-[#FAF9F7] border-[#181A1F]/10'
                    }`}
                  >
                    {sh.slice(0, 4)}
                  </button>
                ))}
              </div>

              <p className="text-[10px] text-[#5B606A]">
                Result: <strong>{expandDims.width}m × {expandDims.depth}m</strong> ({expandDims.width * expandDims.depth} m²) · Starts empty with zero auto-walls.
              </p>

              {expandError && (
                <div className="p-2 rounded-lg bg-red-50 border border-red-200 text-[10px] text-red-700 font-medium">
                  {expandError}
                </div>
              )}

              <button
                type="button"
                disabled={!canExpand}
                onClick={handleAddConnected}
                className="w-full py-2 rounded-xl bg-[#181A1F] text-white text-[11px] font-semibold hover:bg-[#2C2F36] disabled:opacity-40 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                ADD CONNECTED SPACE
              </button>
            </div>

            {/* Spaces list in building */}
            <div className="pt-2 border-t border-[#181A1F]/10 space-y-1">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#5B606A]">
                Spaces in Building ({building.spaces.length})
              </div>
              {building.spaces.map((sp) => (
                <div
                  key={sp.id}
                  className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border ${
                    sp.id === activeSpace.id
                      ? 'bg-[#9D7CF4]/10 border-[#9D7CF4]/40'
                      : 'bg-[#FAF9F7] border-[#181A1F]/8'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onJumpToSpace(sp.id)}
                    className="text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <div className="font-semibold text-[#181A1F] truncate">
                      {sp.name} {sp.isMainSpace ? '(Main)' : ''}
                    </div>
                    <div className="text-[9px] text-[#5B606A]">
                      {sp.width}×{sp.depth}m · Cap {sp.capacity}
                    </div>
                  </button>
                  {!sp.isMainSpace && canExpand && (
                    <button
                      type="button"
                      onClick={() => onRemoveConnectedSpace(sp.id)}
                      className="text-red-600 hover:text-red-800 p-1 cursor-pointer"
                      title="Remove connected room"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'versions' && (
          <div className="space-y-2">
            <p className="text-[10px] text-[#5B606A]">
              Saving stores a snapshot without publishing. Only clicking <strong>GO LIVE</strong> opens the building to visitors.
            </p>
            {building.versions.length === 0 ? (
              <div className="p-4 rounded-xl border border-dashed border-[#181A1F]/14 text-center text-[#5B606A]">
                No saved versions yet. Click Save Draft below.
              </div>
            ) : (
              building.versions.map((ver) => (
                <div
                  key={ver.id}
                  className="p-2.5 rounded-xl bg-[#FAF9F7] border border-[#181A1F]/10 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-[#181A1F] truncate">{ver.label}</div>
                    <div className="text-[9px] text-[#5B606A]">
                      by {ver.savedBy} · {new Date(ver.savedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                  {canSave && (
                    <button
                      type="button"
                      onClick={() => onRestoreVersion(ver.id)}
                      className="px-2 py-1 rounded-lg bg-white border border-[#181A1F]/14 text-[10px] font-semibold hover:bg-[#EFECE6] cursor-pointer shrink-0"
                    >
                      Restore
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Bottom Explicit Save / GO LIVE Bar */}
      <div className="p-2.5 border-t border-[#181A1F]/10 bg-[#FAF9F7] flex items-center gap-1.5">
        {canSave && (
          <button
            type="button"
            onClick={onSaveDraft}
            className="flex-1 py-2 px-2.5 rounded-xl border border-[#181A1F]/14 bg-white text-[#181A1F] text-[11px] font-semibold hover:bg-[#F1EFEA] cursor-pointer flex items-center justify-center gap-1"
          >
            <Save className="w-3.5 h-3.5" />
            Save Draft
          </button>
        )}
        {canPublish && (
          <button
            type="button"
            onClick={onPublishLive}
            className="flex-1 py-2 px-2.5 rounded-xl bg-emerald-600 text-white text-[11px] font-semibold hover:bg-emerald-700 cursor-pointer flex items-center justify-center gap-1"
          >
            <Radio className="w-3.5 h-3.5" />
            GO LIVE
          </button>
        )}
      </div>
    </div>
  );
};
