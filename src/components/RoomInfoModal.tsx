import React from 'react';
import { DoorClosed, Lock, Users, X } from 'lucide-react';
import {
  RoomAccessMode,
  RoomPermissionState,
  RoomStatusBadge,
  formatOccupancy00,
} from '../data/friendrTypes';
import { RoomPortal, RoomShellSpec } from '../data/roomShells';

interface RoomInfoModalProps {
  room: RoomShellSpec;
  occupancy: number;
  permission?: RoomPermissionState;
  freeRoomsCount?: number;
  occupiedRoomsCount?: number;
  isOwner: boolean;
  isGuest: boolean;
  onSetAccessMode: (roomId: string, mode: RoomAccessMode) => void;
  onSelectPortal: (portal: RoomPortal) => void;
  onClose: () => void;
}

export const RoomInfoModal: React.FC<RoomInfoModalProps> = ({
  room,
  occupancy,
  permission,
  freeRoomsCount,
  occupiedRoomsCount,
  isOwner,
  isGuest,
  onSetAccessMode,
  onSelectPortal,
  onClose,
}) => {
  const accessMode: RoomAccessMode = permission?.accessMode || 'open';
  const statusBadge: RoomStatusBadge =
    room.kind === 'loft'
      ? accessMode === 'locked'
        ? 'LOCKED'
        : permission?.ownerId
          ? 'OCCUPIED'
          : 'AVAILABLE'
      : occupancy >= room.capacity
        ? 'OCCUPIED'
        : 'VACANCIES';

  const statusTone =
    statusBadge === 'LOCKED'
      ? 'text-[#B63D69]'
      : statusBadge === 'OCCUPIED'
        ? 'text-[#6242BA]'
        : 'text-[#2BA866]';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md bg-[#FFFFFF] border border-[#181A1F]/12 rounded-2xl shadow-2xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-mono text-[#6242BA]">
              {room.kind === 'loft'
                ? 'Private Residential Room'
                : room.kind === 'shop'
                  ? 'Venue / Boutique'
                  : room.kind === 'elevator'
                    ? 'Shared Elevator Car'
                    : 'Promenade Location'}
              <span className={`ml-2 font-semibold ${statusTone}`}>· {statusBadge}</span>
            </p>
            <h2 className="font-display text-xl font-bold text-[#181A1F]">{room.title}</h2>
            <p className="text-xs text-[#68707D]">{room.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Room Info"
            className="p-2 rounded-lg hover:bg-[#F3F3EE] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="p-3 rounded-xl bg-[#FAFAF7] border border-[#181A1F]/10">
            <p className="text-[10px] font-mono text-[#68707D]">OCCUPANCY</p>
            <p className="mt-1 font-mono text-base font-bold text-[#181A1F] tabular-nums">
              {formatOccupancy00(occupancy, room.capacity)}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-[#FAFAF7] border border-[#181A1F]/10">
            <p className="text-[10px] font-mono text-[#68707D]">STATUS</p>
            <p className={`mt-1 font-mono text-xs font-bold ${statusTone}`}>
              {statusBadge}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-[#FAFAF7] border border-[#181A1F]/10">
            <p className="text-[10px] font-mono text-[#68707D]">ACCESS</p>
            <p className="mt-1 text-xs font-semibold text-[#181A1F] capitalize">{accessMode}</p>
          </div>
        </div>

        <div className="space-y-1 text-xs">
          <p className="font-semibold text-[#181A1F]">
            Owner: {permission?.ownerName || 'The Promenade (Public Venue)'}
          </p>
          <p className="text-[#525864]">
            {room.kind === 'loft'
              ? 'Server-assigned Level 3–9 residential room (140 total). Released when you leave so another resident can move in.'
              : 'Networked Promenade venue with real-time presence, chat, and proximity voice.'}
          </p>
          {typeof freeRoomsCount === 'number' && typeof occupiedRoomsCount === 'number' && (
            <p className="text-[11px] font-mono text-[#68707D] pt-0.5">
              Building Lofts: {freeRoomsCount} AVAILABLE · {occupiedRoomsCount} OCCUPIED / 140
            </p>
          )}
        </div>

        {isOwner && room.kind === 'loft' && (
          <div className="space-y-2 pt-2 border-t border-[#181A1F]/10">
            <p className="text-xs font-semibold text-[#181A1F]">Door Entry Permissions</p>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ['open', 'Open', DoorClosed],
                  ['friends', 'Friends', Users],
                  ['locked', 'Locked', Lock],
                ] as const
              ).map(([mode, label, Icon]) => (
                <button
                  key={mode}
                  type="button"
                  disabled={isGuest && mode === 'locked'}
                  onClick={() => onSetAccessMode(room.id, mode)}
                  className={`min-h-[38px] px-2 py-1.5 text-xs font-medium rounded-lg border flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40 ${
                    accessMode === mode
                      ? 'bg-[#181A1F] border-[#181A1F] text-white'
                      : 'bg-[#FAFAF7] border-[#181A1F]/12 text-[#181A1F]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-2 pt-2 border-t border-[#181A1F]/10">
          <p className="text-xs font-semibold text-[#181A1F]">
            Available Doors &amp; Connections ({room.portals.length})
          </p>
          <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto arch-scroll">
            {room.portals.map((portal) => (
              <button
                key={portal.id}
                type="button"
                onClick={() => {
                  onSelectPortal(portal);
                  onClose();
                }}
                className="px-2.5 py-1.5 text-xs bg-[#FAFAF7] hover:bg-[#E5F4FC] border border-[#181A1F]/10 rounded-lg cursor-pointer"
              >
                {portal.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
