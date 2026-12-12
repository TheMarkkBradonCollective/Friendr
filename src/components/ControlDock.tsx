import React, { useCallback, useEffect, useRef, useState } from 'react';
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
  chatOpen?: boolean;
  decorateMode?: boolean;
  joystickDisabled?: boolean;
  hasVisibleMeters?: boolean;
  onMobileMoveChange?: (vec: { x: number; z: number }) => void;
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

const JOYSTICK_MAX_RADIUS = 34;

const ThirdPersonJoystick: React.FC<{
  aboveElevatorUi: boolean;
  onMoveChange: (vec: { x: number; z: number }) => void;
}> = ({ aboveElevatorUi, onMoveChange }) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);

  const resetStick = useCallback(() => {
    activePointerIdRef.current = null;
    setDragging(false);
    setKnob({ x: 0, y: 0 });
    onMoveChange({ x: 0, z: 0 });
  }, [onMoveChange]);

  useEffect(() => {
    return () => {
      onMoveChange({ x: 0, z: 0 });
    };
  }, [onMoveChange]);

  const updateFromClientPos = useCallback(
    (clientX: number, clientY: number) => {
      const el = padRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const rawDx = clientX - cx;
      const rawDy = clientY - cy;
      const dist = Math.hypot(rawDx, rawDy);
      const clampedDist = Math.min(dist, JOYSTICK_MAX_RADIUS);
      const scale = dist > 0.001 ? clampedDist / dist : 0;
      const dx = rawDx * scale;
      const dy = rawDy * scale;

      setKnob({ x: dx, y: dy });

      const nx = dx / JOYSTICK_MAX_RADIUS;
      const nz = -dy / JOYSTICK_MAX_RADIUS;
      if (Math.hypot(nx, nz) < 0.08) {
        onMoveChange({ x: 0, z: 0 });
      } else {
        onMoveChange({ x: nx, z: nz });
      }
    },
    [onMoveChange],
  );

  return (
    <div
      ref={padRef}
      role="application"
      aria-label="Movement Joystick"
      onPointerDown={(e) => {
        if (activePointerIdRef.current !== null) return;
        e.stopPropagation();
        e.currentTarget.setPointerCapture(e.pointerId);
        activePointerIdRef.current = e.pointerId;
        setDragging(true);
        updateFromClientPos(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (activePointerIdRef.current !== e.pointerId) return;
        e.stopPropagation();
        updateFromClientPos(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (activePointerIdRef.current !== e.pointerId) return;
        e.stopPropagation();
        resetStick();
      }}
      onPointerCancel={(e) => {
        if (activePointerIdRef.current !== e.pointerId) return;
        e.stopPropagation();
        resetStick();
      }}
      onLostPointerCapture={() => {
        if (activePointerIdRef.current !== null) {
          resetStick();
        }
      }}
      className={`fixed left-4 z-20 w-28 h-28 rounded-full bg-[#FFFFFF]/[0.72] backdrop-blur-md border-2 border-[#181A1F]/16 shadow-lg flex items-center justify-center touch-none select-none transition-[bottom] duration-200 ${
        aboveElevatorUi ? 'bottom-[234px]' : 'bottom-[136px]'
      }`}
    >
      {/* Subtle architectural directional dots */}
      <span className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[#181A1F]/18" />
      <span className="pointer-events-none absolute bottom-2.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[#181A1F]/18" />
      <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-[#181A1F]/18" />
      <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-[#181A1F]/18" />

      {/* Inner circular guide ring */}
      <span className="pointer-events-none absolute w-14 h-14 rounded-full border border-[#181A1F]/10" />

      {/* Movable thumbstick knob */}
      <div
        style={{ transform: `translate3d(${knob.x}px, ${knob.y}px, 0)` }}
        className={`pointer-events-none w-11 h-11 rounded-full bg-[#FFFFFF] border-2 shadow-md transition-colors ${
          dragging
            ? 'border-[#181A1F] ring-4 ring-[#F28FB1]/35'
            : 'border-[#181A1F]/24'
        }`}
      />
    </div>
  );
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
  chatOpen = false,
  decorateMode = false,
  joystickDisabled = false,
  hasVisibleMeters = false,
  onMobileMoveChange,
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

  // PDF Section 21: Joystick is off while any item menu, control panel, or modal is open
  const showThirdPersonJoystick =
    cameraView === 'third-person' &&
    !decorateMode &&
    !chatOpen &&
    !joystickDisabled &&
    Boolean(onMobileMoveChange);

  return (
    <>
      {/* Third-Person Analog Movement Joystick (left side, automatically shifts above Elevator UI) */}
      {showThirdPersonJoystick && onMobileMoveChange && (
        <ThirdPersonJoystick
          aboveElevatorUi={isElevatorRoom}
          onMoveChange={onMobileMoveChange}
        />
      )}

      {/* Desktop PC Contextual Interaction Prompt (E) — hidden on mobile so mobile is pure tap-to-interact */}
      {((nearbyIsoPortal && !isElevatorRoom) || isSitting) && (
        <div className="hidden md:flex fixed bottom-[132px] left-1/2 -translate-x-1/2 z-20 items-center gap-2 pointer-events-auto">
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
                  <span>
                    {nearbyIsoPortal.isDepartureGateway
                      ? 'Open Destination Menu (Main Doors)'
                      : `Enter ${nearbyIsoPortal.label}`}
                  </span>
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
      <div
        className={`fixed right-3 z-20 flex items-center gap-1 p-1 bg-[#FFFFFF]/[0.96] border border-[#181A1F]/12 rounded-xl shadow-md transition-[bottom] duration-200 ${
          hasVisibleMeters ? 'bottom-[100px]' : 'bottom-[78px]'
        }`}
      >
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
