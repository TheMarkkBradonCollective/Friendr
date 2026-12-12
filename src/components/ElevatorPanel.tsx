import React from 'react';
import { DoorOpen } from 'lucide-react';
import { ElevatorTransitState } from '../data/friendrTypes';
import { ElevatorSpec, FloorId } from '../data/promenadeSpec';
import { RoomPortal } from '../data/roomShells';

interface ElevatorPanelProps {
  elevator: ElevatorSpec;
  currentFloor: FloorId;
  occupancy: number;
  transit?: ElevatorTransitState;
  exitPortal?: RoomPortal;
  onSelectFloor: (floor: FloorId) => void;
  onStepOut: (portal: RoomPortal) => void;
}

export const ElevatorPanel: React.FC<ElevatorPanelProps> = ({
  elevator,
  currentFloor,
  transit,
  exitPortal,
  onSelectFloor,
  onStepOut,
}) => {
  const isMoving = Boolean(transit?.isMoving);
  const doorsOpen = !isMoving && Boolean(transit?.doorsOpen);

  return (
    <div className="fixed bottom-[132px] left-3 right-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:w-[min(560px,calc(100vw-24px))] z-20 flex flex-col gap-2 pointer-events-none">
      {/* Top Split Row: Lift Status (left) + Step Out Action (right) */}
      <div className="flex items-center justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2 px-3 py-1.5 bg-[#FFFFFF]/[0.96] border border-[#181A1F]/12 rounded-xl shadow-md">
          <span className="font-mono text-[11px] font-bold text-[#6242BA]">
            {elevator.id}
          </span>
          <span className="text-xs font-semibold text-[#181A1F]">
            {isMoving
              ? `Moving to ${transit?.targetFloorId}`
              : `Floor ${currentFloor}`}
          </span>
          <span className="w-px h-3.5 bg-[#181A1F]/12" />
          <span
            className={`font-mono text-[11px] font-medium ${
              isMoving
                ? 'text-[#B63D69]'
                : doorsOpen
                  ? 'text-[#2BA866]'
                  : 'text-[#68707D]'
            }`}
          >
            {doorsOpen ? 'Doors Open' : 'Doors Closed'}
          </span>
        </div>

        {exitPortal && (
          <button
            type="button"
            disabled={isMoving}
            onClick={() => onStepOut(exitPortal)}
            className="hidden md:flex pointer-events-auto min-h-[34px] px-3.5 py-1.5 text-xs font-semibold text-white bg-[#181A1F] hover:bg-[#2B303A] disabled:opacity-45 rounded-xl shadow-md items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:cursor-default"
          >
            <DoorOpen className={`w-3.5 h-3.5 ${doorsOpen ? 'text-[#6EE7B7]' : 'text-[#F28FB1]'}`} />
            <span>{doorsOpen ? `Exit to ${currentFloor}` : 'Open Doors'}</span>
            <span className="font-mono text-[10px] text-white/70">E</span>
          </button>
        )}
      </div>

      {/* Bottom Slim Horizontal Strip: Destination Floor Selector */}
      <div className="pointer-events-auto p-1.5 bg-[#FFFFFF]/[0.96] border border-[#181A1F]/12 rounded-xl shadow-md">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {elevator.stops.map((stop) => {
            const active = currentFloor === stop;
            const isTarget = isMoving && transit?.targetFloorId === stop;
            return (
              <button
                key={stop}
                type="button"
                disabled={isMoving}
                onClick={() => onSelectFloor(stop)}
                className={`min-h-[34px] min-w-[38px] flex-1 px-2 text-xs font-mono font-semibold rounded-lg border transition-colors cursor-pointer disabled:opacity-60 ${
                  active
                    ? 'bg-[#181A1F] border-[#181A1F] text-white'
                    : isTarget
                      ? 'bg-[#FDEBF2] border-[#F28FB1] text-[#B63D69]'
                      : 'bg-[#FAFAF7] border-[#181A1F]/10 text-[#181A1F] hover:bg-[#E5F4FC]'
                }`}
              >
                {stop}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
