import React from 'react';
import {
  ArrowUpRight,
  Camera,
  ChevronDown,
  ChevronUp,
  Compass,
  DoorOpen,
  Info,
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
import { ELEVATORS, FloorId } from '../data/promenadeSpec';
import { RoomPortal, RoomShellSpec } from '../data/roomShells';

interface ControlDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  isoRoom: RoomShellSpec;
  currentRoomOccupancy: number;
  cameraView: CameraViewMode;
  isoZoomPreset: IsoZoomPreset;
  followCamera: boolean;
  decorateMode: boolean;
  nearbyIsoPortal: RoomPortal | null;
  elevatorTargets: Record<string, FloorId>;
  elevatorTransit: Record<string, ElevatorTransitState>;
  onCycleCameraView: () => void;
  onCycleIsoZoomPreset: () => void;
  onToggleFollowCamera: () => void;
  onToggleDecorateMode: () => void;
  onOpenRoomInfo: () => void;
  onOpenMenu: () => void;
  onWalkToIsoPortal: (portal: RoomPortal) => void;
  onEnterIsoPortalNow: (portal: RoomPortal) => void;
  onDispatchIsoElevator: (elevatorId: string, toFloor: FloorId) => void;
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
  isoRoom,
  currentRoomOccupancy,
  cameraView,
  isoZoomPreset,
  followCamera,
  decorateMode,
  nearbyIsoPortal,
  elevatorTargets,
  elevatorTransit,
  onCycleCameraView,
  onCycleIsoZoomPreset,
  onToggleFollowCamera,
  onToggleDecorateMode,
  onOpenRoomInfo,
  onOpenMenu,
  onWalkToIsoPortal,
  onEnterIsoPortalNow,
  onDispatchIsoElevator,
  onMobileMove,
}) => {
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
      className={`fixed bottom-2 sm:bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(1040px,96vw)] transition-transform duration-200 ease-out [@media(max-height:520px)]:bottom-1.5 ${
        collapsed ? 'translate-y-[calc(100%+16px)]' : 'translate-y-0'
      }`}
    >
      <div className="flex justify-center mb-1 [@media(max-height:520px)]:hidden">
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

      <div className="bg-[#FFFFFF]/[0.97] border border-[#181A1F]/12 rounded-xl shadow-lg px-3 sm:px-3.5 py-2 [@media(max-height:520px)]:py-1.5 space-y-2 [@media(max-height:520px)]:space-y-1">
        {/* Row 1: Room Doors / Elevator Stops + Occupancy */}
        <div className="flex items-center justify-between gap-3">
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
                <span className="text-[11px] font-medium text-[#5C6370] whitespace-nowrap mr-1">
                  Doors:
                </span>
                {uniquePortalShortcuts.map((portal) => (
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

          <button
            type="button"
            onClick={onOpenRoomInfo}
            className="hidden sm:flex items-center gap-1.5 text-xs text-[#5C6370] hover:text-[#181A1F] tabular-nums whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Info className="w-3.5 h-3.5 text-[#6242BA]" />
            <span className="font-medium text-[#181A1F]">{isoRoom.title}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono font-semibold text-[#6242BA]">
              {formatOccupancy00(currentRoomOccupancy, isoRoom.capacity)}
            </span>
          </button>
        </div>

        {/* Row 2: Camera, Build Mode, Room Info, Menu & Touch Movement Pad */}
        <div className="pt-1.5 border-t border-[#181A1F]/8 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            {nearbyIsoPortal && !activeLiftSpec && (
              <button
                type="button"
                onClick={() => onEnterIsoPortalNow(nearbyIsoPortal)}
                className="flex items-center gap-1 px-2.5 min-h-[34px] text-xs font-semibold text-white bg-[#9D7CF4] hover:bg-[#8A65EC] rounded-md whitespace-nowrap cursor-pointer"
              >
                <DoorOpen className="w-3.5 h-3.5" />
                <span>Enter {nearbyIsoPortal.label} (E)</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleDecorateMode}
              className={`flex items-center gap-1 px-2.5 min-h-[34px] text-xs font-medium rounded-md border whitespace-nowrap cursor-pointer ${
                decorateMode
                  ? 'bg-[#FCE8EF] border-[#F28FB1] text-[#181A1F]'
                  : 'bg-[#F4F4EF] border-[#181A1F]/10 text-[#181A1F] hover:bg-[#EAEAE3]'
              }`}
            >
              <Sofa className="w-3.5 h-3.5" />
              <span>{decorateMode ? 'Exit Build' : 'Build'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenRoomInfo}
              className="sm:hidden flex items-center gap-1 px-2.5 min-h-[34px] text-xs font-medium bg-[#F4F4EF] rounded-md whitespace-nowrap cursor-pointer"
            >
              <Info className="w-3.5 h-3.5 text-[#6242BA]" />
              <span>Info</span>
            </button>

            <button
              type="button"
              onClick={onCycleCameraView}
              className="flex items-center gap-1 px-2.5 min-h-[34px] text-xs font-medium bg-[#F4F4EF] hover:bg-[#E5F4FC] rounded-md whitespace-nowrap cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 text-[#267AA8]" />
              <span>{VIEW_LABELS[cameraView]} (V)</span>
            </button>

            <button
              type="button"
              onClick={onToggleFollowCamera}
              className={`flex items-center gap-1 px-2.5 min-h-[34px] text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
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
              className="flex items-center gap-1 px-2.5 min-h-[34px] text-xs font-medium bg-[#F4F4EF] hover:bg-[#EAEAE3] rounded-md whitespace-nowrap cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
              <span>{ZOOM_LABELS[isoZoomPreset]} (Z)</span>
            </button>

            <button
              type="button"
              onClick={onOpenMenu}
              className="flex items-center gap-1 px-2.5 min-h-[34px] text-xs font-semibold text-white bg-[#181A1F] hover:bg-[#2B303A] rounded-md whitespace-nowrap cursor-pointer"
            >
              <Menu className="w-3.5 h-3.5" />
              <span>Menu (M)</span>
            </button>
          </div>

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
                className="w-9 h-9 sm:w-8 sm:h-8 flex items-center justify-center text-xs font-mono bg-[#F2F2ED] hover:bg-[#E4E4DC] active:bg-[#181A1F] active:text-white rounded-md select-none cursor-pointer"
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
