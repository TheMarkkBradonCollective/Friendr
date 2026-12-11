import React from 'react';
import {
  ArrowUpRight,
  Camera,
  ChevronDown,
  ChevronUp,
  Compass,
  DoorOpen,
  KeyRound,
  Layers,
  LogOut,
  Menu,
  Sofa,
  ZoomIn,
} from 'lucide-react';
import {
  CameraViewMode,
  ElevatorTransitState,
  IsoZoomPreset,
  formatOccupancy00,
} from '../data/friendrTypes';
import {
  ELEVATORS,
  FLOOR_BY_ID,
  FLOOR_ORDER,
  FloorId,
  WINGS,
} from '../data/promenadeSpec';
import { RoomPortal, RoomShellSpec } from '../data/roomShells';
import { ViewMode } from './PromenadeViewport';

export type AppViewMode = 'iso' | ViewMode;

interface ControlDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  appMode: AppViewMode;
  activeFloor: FloorId;
  isoRoom: RoomShellSpec;
  currentRoomOccupancy: number;
  cameraView: CameraViewMode;
  isoZoomPreset: IsoZoomPreset;
  followCamera: boolean;
  decorateMode: boolean;
  nearbyIsoPortal: RoomPortal | null;
  isCurrentLoftClaimed: boolean;
  elevatorTargets: Record<string, FloorId>;
  elevatorTransit: Record<string, ElevatorTransitState>;
  explodedGap: number;
  cutawayAbove: boolean;
  claimedCount: number;
  onSelectFloor: (floorId: FloorId) => void;
  onCycleCameraView: () => void;
  onCycleIsoZoomPreset: () => void;
  onToggleFollowCamera: () => void;
  onToggleDecorateMode: () => void;
  onOpenMenu: () => void;
  onWalkToIsoPortal: (portal: RoomPortal) => void;
  onEnterIsoPortalNow: (portal: RoomPortal) => void;
  onDispatchIsoElevator: (elevatorId: string, toFloor: FloorId) => void;
  onToggleClaimLoft: (loftId: string) => void;
  onChangeExplodedGap: (gap: number) => void;
  onToggleCutaway: () => void;
  onJumpToWing: (wingId: string) => void;
  onMobileMove: (vec: { x: number; z: number }) => void;
}

const VIEW_LABELS: Record<CameraViewMode, string> = {
  isometric: 'ISO',
  'third-person': '3RD',
  overhead: 'TOP',
};

const ZOOM_LABELS: Record<IsoZoomPreset, string> = {
  walk: 'Walk',
  close: 'Close',
  fit: 'Fit',
};

export const ControlDock: React.FC<ControlDockProps> = ({
  collapsed,
  onToggleCollapse,
  appMode,
  activeFloor,
  isoRoom,
  currentRoomOccupancy,
  cameraView,
  isoZoomPreset,
  followCamera,
  decorateMode,
  nearbyIsoPortal,
  isCurrentLoftClaimed,
  elevatorTargets,
  elevatorTransit,
  explodedGap,
  cutawayAbove,
  claimedCount,
  onSelectFloor,
  onCycleCameraView,
  onCycleIsoZoomPreset,
  onToggleFollowCamera,
  onToggleDecorateMode,
  onOpenMenu,
  onWalkToIsoPortal,
  onEnterIsoPortalNow,
  onDispatchIsoElevator,
  onToggleClaimLoft,
  onChangeExplodedGap,
  onToggleCutaway,
  onJumpToWing,
  onMobileMove,
}) => {
  const activeSpec = FLOOR_BY_ID[activeFloor];
  const floorWings = WINGS.filter((w) => w.floorId === activeFloor && w.kind === 'wing');

  const uniquePortalShortcuts = React.useMemo(() => {
    const seen = new Map<string, RoomPortal>();
    for (const p of isoRoom.portals) {
      if (!seen.has(p.targetRoomId)) {
        seen.set(p.targetRoomId, p);
      }
    }
    return Array.from(seen.values());
  }, [isoRoom.portals]);

  const activeLiftSpec =
    isoRoom.kind === 'elevator' && isoRoom.elevatorId
      ? ELEVATORS.find((e) => e.id === isoRoom.elevatorId) || null
      : null;
  const activeLiftTransit = activeLiftSpec ? elevatorTransit[activeLiftSpec.id] : null;

  return (
    <div
      className={`fixed bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(1020px,96vw)] transition-transform duration-200 ease-out ${
        collapsed ? 'translate-y-[calc(100%+16px)]' : 'translate-y-0'
      }`}
    >
      <div className="flex justify-center mb-1">
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Show Controls' : 'Hide Controls'}
          className={`flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium text-[#393E47] bg-[#FFFFFF]/[0.96] border border-[#181A1F]/12 rounded-t-lg shadow-sm hover:text-[#181A1F] transition-colors cursor-pointer whitespace-nowrap ${
            collapsed ? '-translate-y-10 rounded-lg' : ''
          }`}
        >
          {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{collapsed ? 'Show Dock (H)' : 'Hide Dock (H)'}</span>
        </button>
      </div>

      <div className="bg-[#FFFFFF]/[0.97] border border-[#181A1F]/12 rounded-xl shadow-lg px-3.5 py-2.5 space-y-2">
        {/* Row 1: Quick Floor Switcher + Room Occupancy 00/00 Telemetry */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1 overflow-x-auto arch-scroll py-0.5">
            {FLOOR_ORDER.map((fid) => (
              <button
                key={fid}
                type="button"
                onClick={() => onSelectFloor(fid)}
                className={`px-2 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  (appMode === 'iso' ? isoRoom.floorId : activeFloor) === fid
                    ? 'bg-[#181A1F] text-white'
                    : 'text-[#4B525E] hover:bg-[#F1F1EC] hover:text-[#181A1F]'
                }`}
              >
                {fid}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs text-[#5C6370] tabular-nums whitespace-nowrap">
            <span className="font-medium text-[#181A1F]">
              {appMode === 'iso' ? isoRoom.title : activeSpec.name}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono font-semibold text-[#6242BA]" title="Room Occupancy">
              {appMode === 'iso'
                ? formatOccupancy00(currentRoomOccupancy, isoRoom.capacity)
                : `Cap ${activeSpec.totalCap.toLocaleString()}`}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{claimedCount}/140 lofts</span>
          </div>
        </div>

        {/* Row 2: Doors / Elevators / Camera & Touch Controls */}
        <div className="pt-2 border-t border-[#181A1F]/8 flex flex-wrap items-center justify-between gap-2.5">
          {appMode === 'iso' ? (
            <>
              {/* Left: Elevator stops, Loft claim, or Door shortcuts */}
              <div className="flex items-center gap-1.5 flex-1 min-w-0 overflow-x-auto arch-scroll py-0.5">
                {activeLiftSpec ? (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-medium text-[#4B525E] mr-1 whitespace-nowrap">
                      {activeLiftTransit?.isMoving
                        ? `Moving to ${activeLiftTransit.targetFloorId}...`
                        : `Lift ${activeLiftSpec.id} (${formatOccupancy00(currentRoomOccupancy, activeLiftSpec.capacity)}):`}
                    </span>
                    {activeLiftSpec.stops.map((stop) => {
                      const isHere = (elevatorTargets[activeLiftSpec.id] || activeLiftSpec.stops[0]) === stop;
                      return (
                        <button
                          key={stop}
                          type="button"
                          onClick={() => onDispatchIsoElevator(activeLiftSpec.id, stop)}
                          className={`px-2 py-1 text-xs font-mono font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            isHere
                              ? 'bg-[#181A1F] border-[#181A1F] text-white'
                              : 'bg-[#F7F7F4] border-[#181A1F]/12 text-[#181A1F] hover:bg-[#E5F4FC]'
                          }`}
                        >
                          {stop}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      disabled={Boolean(activeLiftTransit?.isMoving)}
                      onClick={() =>
                        isoRoom.portals[0] && onEnterIsoPortalNow(isoRoom.portals[0])
                      }
                      className="ml-1 flex items-center gap-1 px-3 py-1 text-xs font-semibold text-white bg-[#181A1F] hover:bg-[#2B303A] disabled:opacity-45 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <DoorOpen className="w-3.5 h-3.5" />
                      <span>Step Out ({isoRoom.floorId})</span>
                    </button>
                  </div>
                ) : (
                  <>
                    {isoRoom.kind === 'loft' && (
                      <button
                        type="button"
                        onClick={() => onToggleClaimLoft(isoRoom.id)}
                        className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isCurrentLoftClaimed
                            ? 'bg-[#FCE8EF] border-[#F28FB1] text-[#181A1F]'
                            : 'bg-[#181A1F] border-[#181A1F] text-white'
                        }`}
                      >
                        {isCurrentLoftClaimed ? (
                          <LogOut className="w-3.5 h-3.5" />
                        ) : (
                          <KeyRound className="w-3.5 h-3.5" />
                        )}
                        <span>{isCurrentLoftClaimed ? 'Release Loft' : 'Claim Loft'}</span>
                      </button>
                    )}

                    {uniquePortalShortcuts.slice(0, 5).map((portal) => (
                      <button
                        key={portal.id}
                        type="button"
                        onClick={() => onWalkToIsoPortal(portal)}
                        className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          portal.isElevator
                            ? 'bg-[#FDF1F5] border-[#F28FB1]/50 text-[#181A1F] hover:bg-[#FCE2EC]'
                            : 'bg-[#F4F4EF] border-[#181A1F]/10 text-[#181A1F] hover:bg-[#E5F4FC]'
                        }`}
                      >
                        <span>{portal.label}</span>
                        <ArrowUpRight className="w-3 h-3 text-[#68707D]" />
                      </button>
                    ))}
                  </>
                )}
              </div>

              {/* Right: Door Action, Decorate, Camera (V/F/Z), Menu (M), Touch D-Pad */}
              <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                {nearbyIsoPortal && !activeLiftSpec && (
                  <button
                    type="button"
                    onClick={() => onEnterIsoPortalNow(nearbyIsoPortal)}
                    className="flex items-center gap-1 px-2.5 h-7 text-xs font-semibold text-white bg-[#9D7CF4] hover:bg-[#8A65EC] rounded-md whitespace-nowrap cursor-pointer"
                  >
                    <DoorOpen className="w-3.5 h-3.5" />
                    <span>Enter (E)</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onToggleDecorateMode}
                  title="Decorate current room"
                  className={`flex items-center gap-1 px-2 h-7 text-xs font-medium rounded-md border whitespace-nowrap cursor-pointer ${
                    decorateMode
                      ? 'bg-[#FCE8EF] border-[#F28FB1] text-[#181A1F]'
                      : 'bg-[#F4F4EF] border-[#181A1F]/10 text-[#181A1F] hover:bg-[#EAEAE3]'
                  }`}
                >
                  <Sofa className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Decor</span>
                </button>

                <button
                  type="button"
                  onClick={onCycleCameraView}
                  title="Switch Camera View (V)"
                  className="flex items-center gap-1 px-2 h-7 text-xs font-medium bg-[#F4F4EF] hover:bg-[#E5F4FC] rounded-md whitespace-nowrap cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5 text-[#267AA8]" />
                  <span>{VIEW_LABELS[cameraView]} (V)</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleFollowCamera}
                  title="Toggle Follow Camera (F)"
                  className={`flex items-center gap-1 px-2 h-7 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                    followCamera
                      ? 'bg-[#E5F4FC] text-[#181A1F]'
                      : 'bg-[#F4F4EF] text-[#5C6370]'
                  }`}
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>{followCamera ? 'Follow' : 'Free'} (F)</span>
                </button>

                <button
                  type="button"
                  onClick={onCycleIsoZoomPreset}
                  title="Cycle Zoom (Z)"
                  className="flex items-center gap-1 px-2 h-7 text-xs font-medium bg-[#F4F4EF] hover:bg-[#EAEAE3] rounded-md whitespace-nowrap cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                  <span>{ZOOM_LABELS[isoZoomPreset]} (Z)</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenMenu}
                  title="Open Friendr Menu (M)"
                  className="flex items-center gap-1 px-2.5 h-7 text-xs font-semibold text-white bg-[#181A1F] hover:bg-[#2B303A] rounded-md whitespace-nowrap cursor-pointer"
                >
                  <Menu className="w-3.5 h-3.5" />
                  <span>Menu (M)</span>
                </button>

                <div className="flex items-center gap-1" aria-label="Touch movement pad">
                  {[
                    { label: '←', vec: { x: -1, z: 0 } },
                    { label: '↑', vec: { x: 0, z: 1 } },
                    { label: '↓', vec: { x: 0, z: -1 } },
                    { label: '→', vec: { x: 1, z: 0 } },
                  ].map((btn) => (
                    <button
                      key={btn.label}
                      type="button"
                      onPointerDown={() => onMobileMove(btn.vec)}
                      onPointerUp={() => onMobileMove({ x: 0, z: 0 })}
                      onPointerLeave={() => onMobileMove({ x: 0, z: 0 })}
                      className="w-7 h-7 flex items-center justify-center text-xs font-mono bg-[#F2F2ED] hover:bg-[#E4E4DC] active:bg-[#181A1F] active:text-white rounded-md select-none cursor-pointer"
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-4 flex-wrap">
                <label className="flex items-center gap-2.5 text-xs text-[#393E47] whitespace-nowrap">
                  <Layers className="w-3.5 h-3.5 text-[#68707D]" />
                  <span className="font-medium">Explode Stack</span>
                  <input
                    type="range"
                    min={0}
                    max={14}
                    step={0.5}
                    value={explodedGap}
                    onChange={(e) => onChangeExplodedGap(parseFloat(e.target.value))}
                    className="w-28 accent-[#181A1F] cursor-pointer"
                  />
                  <span className="font-mono text-[11px] text-[#68707D] w-10">
                    +{explodedGap.toFixed(1)}
                  </span>
                </label>

                {appMode === 'floor' && (
                  <button
                    type="button"
                    onClick={onToggleCutaway}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      cutawayAbove
                        ? 'bg-[#E5F4FC] border-[#7ED0F5] text-[#181A1F]'
                        : 'bg-[#F7F7F4] border-[#181A1F]/12 text-[#4B525E] hover:text-[#181A1F]'
                    }`}
                  >
                    {cutawayAbove ? 'Cutaway Above: On' : 'Cutaway Above: Off'}
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto">
                {floorWings.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => onJumpToWing(w.id)}
                    className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#393E47] bg-[#F4F4EF] hover:bg-[#EAEAE3] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{w.name.replace(` — ${activeFloor}`, '')}</span>
                    <ArrowUpRight className="w-3 h-3 text-[#68707D]" />
                  </button>
                ))}
                {floorWings.length === 0 && (
                  <span className="text-xs text-[#68707D]">
                    Click any room, shop, or lift shaft in 3D to enter ISO Room
                  </span>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
