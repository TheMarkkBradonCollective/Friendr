import React from 'react';
import { DoorOpen } from 'lucide-react';
import { ElevatorTransitState, formatOccupancy00 } from '../data/friendrTypes';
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
  occupancy,
  transit,
  exitPortal,
  onSelectFloor,
  onStepOut,
}) => {
  const isMoving = Boolean(transit?.isMoving);

  return (
    <div className="fixed top-[68px] right-4 z-20 w-64 bg-[#FFFFFF]/[0.97] border border-[#181A1F]/12 rounded-2xl shadow-xl p-4 space-y-3">
      <div className="flex items-center justify-between border-b border-[#181A1F]/10 pb-2.5">
        <div>
          <p className="text-[11px] font-mono text-[#6242BA]">Shared Lift {elevator.id}</p>
          <h2 className="font-display text-base font-bold text-[#181A1F]">
            Floor {currentFloor}
          </h2>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-mono text-[#68707D]">PASSENGERS</p>
          <p className="font-mono text-sm font-bold text-[#181A1F] tabular-nums">
            {formatOccupancy00(occupancy, elevator.capacity)}
          </p>
        </div>
      </div>

      <div className="px-3 py-2 rounded-lg bg-[#FAFAF7] border border-[#181A1F]/8 text-xs flex items-center justify-between">
        <span className="font-medium text-[#181A1F]">
          {isMoving
            ? `Moving to ${transit?.targetFloorId}...`
            : `Arrived at ${currentFloor}`}
        </span>
        <span className={`font-mono text-[11px] ${isMoving ? 'text-[#B63D69]' : 'text-[#2BA866]'}`}>
          {isMoving ? 'Doors Closed' : 'Doors Open'}
        </span>
      </div>

      <div>
        <p className="text-[11px] font-medium text-[#68707D] mb-1.5">Destination Floor</p>
        <div className="grid grid-cols-4 gap-1.5">
          {elevator.stops.map((stop) => {
            const active = currentFloor === stop;
            return (
              <button
                key={stop}
                type="button"
                disabled={isMoving}
                onClick={() => onSelectFloor(stop)}
                className={`min-h-[36px] text-xs font-mono font-semibold rounded-lg border cursor-pointer disabled:opacity-50 ${
                  active
                    ? 'bg-[#181A1F] border-[#181A1F] text-white'
                    : 'bg-[#FAFAF7] border-[#181A1F]/12 text-[#181A1F] hover:bg-[#E5F4FC]'
                }`}
              >
                {stop}
              </button>
            );
          })}
        </div>
      </div>

      {exitPortal && (
        <button
          type="button"
          disabled={isMoving}
          onClick={() => onStepOut(exitPortal)}
          className="w-full min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#181A1F] hover:bg-[#2B303A] disabled:opacity-45 rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <DoorOpen className="w-3.5 h-3.5" />
          <span>Step Out onto {currentFloor}</span>
        </button>
      )}
    </div>
  );
};
