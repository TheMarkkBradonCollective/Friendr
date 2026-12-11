import React from 'react';
import { BellRing, Camera, Compass, DoorOpen, Loader2, User, ZoomIn } from 'lucide-react';
import {
  CameraViewMode,
  ElevatorTransitState,
  IsoZoomPreset,
} from '../data/friendrTypes';
import { FloorId } from '../data/promenadeSpec';
import { RoomPortal } from '../data/roomShells';

interface ControlDockProps {
  cameraView: CameraViewMode;
  isoZoomPreset: IsoZoomPreset;
  followCamera: boolean;
  nearbyIsoPortal: RoomPortal | null;
  currentFloorId: FloorId;
  elevatorFloorMap: Record<string, FloorId>;
  elevatorTransit: Record<string, ElevatorTransitState>;
  isElevatorRoom: boolean;
  isSitting: boolean;
  onCycleCameraView: () => void;
  onCycleIsoZoomPreset: () => void;
  onToggleFollowCamera: () => void;
  onEnterIsoPortalNow: (portal: RoomPortal) => void;
  onStandUp: () => void;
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
  cameraView,
  isoZoomPreset,
  followCamera,
  nearbyIsoPortal,
  currentFloorId,
  elevatorFloorMap,
  elevatorTransit,
  isElevatorRoom,
  isSitting,
  onCycleCameraView,
  onCycleIsoZoomPreset,
  onToggleFollowCamera,
  onEnterIsoPortalNow,
  onStandUp,
}) => {
  // Determine elevator door state when standing outside an elevator
  const elevId = nearbyIsoPortal?.isElevator ? nearbyIsoPortal.elevatorId : undefined;
  const elevFloor = elevId ? elevatorFloorMap[elevId] || 'LL' : undefined;
  const elevTr = elevId ? elevatorTransit[elevId] : undefined;
  const elevIsMoving = Boolean(elevId && elevTr?.isMoving);
  const elevReadyToBoard = Boolean(
    elevId && elevFloor === currentFloorId && !elevIsMoving && Boolean(elevTr?.doorsOpen),
  );

  return (
    <>
      {/* Desktop PC Contextual Interaction Prompt (E) — hidden on mobile so mobile is pure tap-to-interact */}
      {((nearbyIsoPortal && !isElevatorRoom) || isSitting) && (
        <div className="hidden md:flex fixed bottom-4 left-1/2 -translate-x-1/2 z-20 items-center gap-2 pointer-events-auto">
          {nearbyIsoPortal && !isElevatorRoom && (
            <button
              type="button"
              disabled={elevIsMoving}
              onClick={() => onEnterIsoPortalNow(nearbyIsoPortal)}
              className={`min-h-[36px] px-4 py-1.5 text-xs font-semibold rounded-xl shadow-md flex items-center gap-2 cursor-pointer disabled:cursor-default ${
                elevId && !elevReadyToBoard
                  ? elevIsMoving
                    ? 'bg-[#FFFFFF]/[0.97] text-[#181A1F] border border-[#9D7CF4]/45'
                    : 'bg-[#6242BA] hover:bg-[#5234A5] text-white'
                  : 'bg-[#181A1F] hover:bg-[#2B303A] text-white'
              }`}
            >
              {elevId ? (
                elevIsMoving ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 text-[#6242BA] animate-spin shrink-0" />
                    <span>
                      Lift {elevId} Arriving · At {elevFloor}
                    </span>
                  </>
                ) : elevReadyToBoard ? (
                  <>
                    <DoorOpen className="w-3.5 h-3.5 text-[#6EE7B7] shrink-0" />
                    <span>Enter Lift {elevId} (Doors Open)</span>
                    <span className="font-mono text-[10px] text-white/70 shrink-0">E</span>
                  </>
                ) : (
                  <>
                    <BellRing className="w-3.5 h-3.5 text-[#F9C6D9] shrink-0" />
                    <span>
                      {elevFloor === currentFloorId
                        ? `Open Lift ${elevId}`
                        : `Call Lift ${elevId} (on ${elevFloor})`}
                    </span>
                    <span className="font-mono text-[10px] text-white/75 shrink-0">E</span>
                  </>
                )
              ) : (
                <>
                  <DoorOpen className="w-3.5 h-3.5 text-[#F28FB1] shrink-0" />
                  <span>Enter {nearbyIsoPortal.label}</span>
                  <span className="font-mono text-[10px] text-white/70 shrink-0">E</span>
                </>
              )}
            </button>
          )}
          {isSitting && (
            <button
              type="button"
              onClick={onStandUp}
              className="min-h-[36px] px-4 py-1.5 text-xs font-semibold text-[#181A1F] bg-[#FFFFFF]/[0.97] border border-[#F28FB1] rounded-xl shadow-md flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <User className="w-3.5 h-3.5 text-[#B63D69]" />
              <span>Stand Up</span>
            </button>
          )}
        </div>
      )}

      {/* Bottom-Right Minimal Camera Controls (Z: Zoom, F: Follow, V: Camera View) */}
      <div className="fixed right-3 bottom-3 z-20 flex items-center gap-1 p-1 bg-[#FFFFFF]/[0.96] border border-[#181A1F]/12 rounded-xl shadow-md">
        <button
          type="button"
          onClick={onCycleIsoZoomPreset}
          title="Zoom (Z)"
          className="min-h-[36px] sm:min-h-[34px] flex items-center gap-1 px-2 text-xs font-medium text-[#181A1F] hover:bg-[#F4F4EF] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ZoomIn className="w-3.5 h-3.5 text-[#525864]" />
          <span className="hidden sm:inline">{ZOOM_LABELS[isoZoomPreset]}</span>
          <span className="hidden md:inline font-mono text-[10px] text-[#68707D]">Z</span>
        </button>

        <button
          type="button"
          onClick={onToggleFollowCamera}
          title="Toggle Follow Camera (F)"
          className={`min-h-[36px] sm:min-h-[34px] flex items-center gap-1 px-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
            followCamera
              ? 'bg-[#E5F4FC] text-[#181A1F]'
              : 'text-[#525864] hover:bg-[#F4F4EF]'
          }`}
        >
          <Compass className="w-3.5 h-3.5 text-[#267AA8]" />
          <span className="hidden sm:inline">{followCamera ? 'Follow' : 'Free'}</span>
          <span className="hidden md:inline font-mono text-[10px] opacity-65">F</span>
        </button>

        <button
          type="button"
          onClick={onCycleCameraView}
          title="Switch Camera View (V)"
          className="min-h-[36px] sm:min-h-[34px] flex items-center gap-1 px-2 text-xs font-medium text-[#181A1F] hover:bg-[#F6F3FE] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Camera className="w-3.5 h-3.5 text-[#6242BA]" />
          <span>{VIEW_LABELS[cameraView]}</span>
          <span className="hidden md:inline font-mono text-[10px] text-[#68707D]">V</span>
        </button>
      </div>
    </>
  );
};
