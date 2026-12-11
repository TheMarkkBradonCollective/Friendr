import React from 'react';
import { X, ArrowRight, KeyRound, LogOut } from 'lucide-react';
import {
  ELEVATORS,
  FLOOR_BY_ID,
  FloorId,
  LOFT_ROOMS,
  SHOPS,
  WINGS,
  formatGold,
  unitsToMeters,
} from '../data/promenadeSpec';
import { RaycastTargetData } from '../three/buildingBuilder';

interface SpaceInspectorProps {
  target: RaycastTargetData | null;
  claimedLofts: Set<string>;
  elevatorTargets: Record<string, FloorId>;
  isWalkMode: boolean;
  onClose: () => void;
  onDispatchElevator: (elevatorId: string, toFloor: FloorId, rideAlong: boolean) => void;
  onToggleClaimLoft: (loftId: string) => void;
  onWalkToCoords: (floorId: FloorId, x: number, z: number, yaw?: number) => void;
  onFocusFloor: (floorId: FloorId) => void;
}

export const SpaceInspector: React.FC<SpaceInspectorProps> = ({
  target,
  claimedLofts,
  elevatorTargets,
  isWalkMode,
  onClose,
  onDispatchElevator,
  onToggleClaimLoft,
  onWalkToCoords,
  onFocusFloor,
}) => {
  if (!target) return null;

  if (target.kind === 'elevator') {
    const el = ELEVATORS.find((e) => e.id === target.elevatorId);
    if (!el) return null;
    const currentFloor = elevatorTargets[el.id] || el.stops[0];

    return (
      <div className="fixed top-20 right-5 z-20 w-[min(360px,92vw)] bg-[#FFFFFF]/[0.97] border border-[#181A1F]/12 rounded-xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#181A1F]/10 bg-[#FAFAF7]">
          <div>
            <p className="text-[11px] font-mono text-[#68707D]">
              BANK {el.bank} · CAR 11 x 6 · CAP 10
            </p>
            <h3 className="font-display text-base font-semibold text-[#181A1F]">
              Lift {el.id} Floor Panel
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#5C6370] hover:text-[#181A1F] rounded-md hover:bg-[#EFEFE9] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div className="flex items-center justify-between text-xs text-[#4B525E]">
            <span>Current Stop</span>
            <span className="font-mono font-semibold text-[#181A1F]">{currentFloor}</span>
          </div>

          <div>
            <p className="text-xs font-medium text-[#5C6370] mb-2">
              {isWalkMode ? 'Step inside car & ride to floor:' : 'Dispatch lift car to floor:'}
            </p>
            <div className="grid grid-cols-4 gap-1.5">
              {el.stops.map((stop) => {
                const isHere = stop === currentFloor;
                return (
                  <button
                    key={stop}
                    type="button"
                    onClick={() => onDispatchElevator(el.id, stop, isWalkMode)}
                    className={`py-2 text-xs font-mono font-semibold rounded-md border transition-colors cursor-pointer ${
                      isHere
                        ? 'bg-[#181A1F] border-[#181A1F] text-white'
                        : 'bg-[#F7F7F4] border-[#181A1F]/12 text-[#181A1F] hover:bg-[#E5F4FC] hover:border-[#7ED0F5]'
                    }`}
                  >
                    {stop}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-[#181A1F]/8 flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#68707D]">
              Door: 4 wide sliding · {el.stops.length} stops
            </span>
            {!isWalkMode && (
              <button
                type="button"
                onClick={() =>
                  onWalkToCoords(
                    currentFloor,
                    el.carCenterX,
                    el.carCenterZ,
                    el.wall === 'south' ? Math.PI : 0,
                  )
                }
                className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-[#181A1F] hover:bg-[#2E3440] rounded-lg cursor-pointer whitespace-nowrap"
              >
                <span>Step Into Car</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (target.kind === 'shop') {
    const shop = SHOPS.find((s) => s.id === target.shopId);
    if (!shop) return null;

    return (
      <div className="fixed top-20 right-5 z-20 w-[min(360px,92vw)] bg-[#FFFFFF]/[0.97] border border-[#181A1F]/12 rounded-xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#181A1F]/10 bg-[#FAFAF7]">
          <div>
            <p className="text-[11px] font-mono text-[#68707D]">
              LOWER LEVEL · {shop.isBig ? 'BIG SHOP FORM' : 'SHOP FORM'}
            </p>
            <h3 className="font-display text-base font-semibold text-[#181A1F]">
              {shop.name} — {shop.category}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#5C6370] hover:text-[#181A1F] rounded-md hover:bg-[#EFEFE9] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 text-xs">
          <p className="text-[#4B525E] leading-relaxed">
            Separate trigger room off the LL concourse ({shop.wall} wall). One mall door only—no back door.
          </p>
          <div className="border border-[#181A1F]/10 rounded-lg overflow-hidden">
            {[
              ['Footprint', `${shop.width} x ${shop.depth} units (${unitsToMeters(shop.width)} x ${unitsToMeters(shop.depth)} m)`],
              ['Area', `${shop.width * shop.depth} sq units`],
              ['Capacity', `${shop.capacity} players (6.6 sq units each)`],
              ['Mall Door', shop.isBig ? '4 wide double door' : '0.90 x 2.10 m single'],
            ].map(([k, v], i) => (
              <div
                key={k}
                className={`flex justify-between px-3 py-2 ${i % 2 === 0 ? 'bg-[#F6F5F0]' : 'bg-white'}`}
              >
                <span className="text-[#5C6370]">{k}</span>
                <span className="font-mono text-[#181A1F]">{v}</span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onWalkToCoords('LL', shop.doorX * 0.85, shop.doorZ * 0.85)}
            className="w-full flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-white bg-[#181A1F] hover:bg-[#2E3440] rounded-lg cursor-pointer"
          >
            <span>Walk Outside Shop {shop.id} Door</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  if (target.kind === 'loft') {
    const loft = LOFT_ROOMS.find((l) => l.id === target.loftId);
    if (!loft) return null;
    const isClaimed = claimedLofts.has(loft.id);

    return (
      <div className="fixed top-20 right-5 z-20 w-[min(360px,92vw)] bg-[#FFFFFF]/[0.97] border border-[#181A1F]/12 rounded-xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#181A1F]/10 bg-[#FAFAF7]">
          <div>
            <p className="text-[11px] font-mono text-[#68707D]">
              {loft.floorId} · LOFT ROOM #{loft.roomNumber} ({loft.wall.toUpperCase()} WALL)
            </p>
            <h3 className="font-display text-base font-semibold text-[#181A1F]">
              Room {loft.id}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#5C6370] hover:text-[#181A1F] rounded-md hover:bg-[#EFEFE9] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between py-2 px-3 rounded-lg bg-[#F6F5F0]">
            <span className="text-[#5C6370]">Occupancy Status</span>
            <span className="font-semibold text-[#181A1F]">
              {isClaimed ? 'Claimed (1 Owner)' : 'Vacant — Available'}
            </span>
          </div>

          <div className="border border-[#181A1F]/10 rounded-lg overflow-hidden">
            {[
              ['Size', `8 x 10 units (${unitsToMeters(8)} x ${unitsToMeters(10)} m)`],
              ['Capacity', '12 players (6.6 sq units each)'],
              ['Door', '0.90 x 2.10 m, centred south wall'],
              ['Rule', '1 owner at a time · Frees on log off'],
            ].map(([k, v], i) => (
              <div
                key={k}
                className={`flex justify-between px-3 py-2 ${i % 2 === 0 ? 'bg-[#F6F5F0]' : 'bg-white'}`}
              >
                <span className="text-[#5C6370]">{k}</span>
                <span className="font-mono text-[#181A1F]">{v}</span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onToggleClaimLoft(loft.id)}
              className={`flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                isClaimed
                  ? 'bg-[#FCE8EF] border-[#F28FB1] text-[#181A1F] hover:bg-[#FAD6E3]'
                  : 'bg-[#181A1F] border-[#181A1F] text-white hover:bg-[#2E3440]'
              }`}
            >
              {isClaimed ? <LogOut className="w-3.5 h-3.5" /> : <KeyRound className="w-3.5 h-3.5" />}
              <span>{isClaimed ? 'Log Off (Free)' : 'Claim Loft'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onWalkToCoords(
                  loft.floorId,
                  loft.doorX + (loft.wall === 'west' ? 4 : -4),
                  loft.doorZ,
                )
              }
              className="flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-[#181A1F] bg-[#F2F2ED] hover:bg-[#E5E5DD] rounded-lg cursor-pointer"
            >
              <span>Walk to Door</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (target.kind === 'wing') {
    const wing = WINGS.find((w) => w.id === target.wingId);
    if (!wing) return null;

    return (
      <div className="fixed top-20 right-5 z-20 w-[min(360px,92vw)] bg-[#FFFFFF]/[0.97] border border-[#181A1F]/12 rounded-xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#181A1F]/10 bg-[#FAFAF7]">
          <div>
            <p className="text-[11px] font-mono text-[#68707D]">
              {wing.floorId} · {wing.kind === 'back-hall' ? 'BACK HALL' : 'WING CONCOURSE'}
            </p>
            <h3 className="font-display text-base font-semibold text-[#181A1F]">{wing.name}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#5C6370] hover:text-[#181A1F] rounded-md hover:bg-[#EFEFE9] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 text-xs">
          <p className="text-[#4B525E] leading-relaxed">{wing.summary}</p>
          <div className="border border-[#181A1F]/10 rounded-lg overflow-hidden">
            {wing.facts.map((f, i) => (
              <div
                key={f.label}
                className={`flex justify-between gap-3 px-3 py-2 ${i % 2 === 0 ? 'bg-[#F6F5F0]' : 'bg-white'}`}
              >
                <span className="text-[#5C6370] shrink-0">{f.label}</span>
                <span className="font-mono text-[#181A1F] text-right">{f.value}</span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onWalkToCoords(wing.floorId, wing.centerX, wing.centerZ)}
            className="w-full flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-white bg-[#181A1F] hover:bg-[#2E3440] rounded-lg cursor-pointer"
          >
            <span>Walk Inside {wing.name}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  // Floor inspection fallback
  const floor = FLOOR_BY_ID[target.floorId];
  return (
    <div className="fixed top-20 right-5 z-20 w-[min(360px,92vw)] bg-[#FFFFFF]/[0.97] border border-[#181A1F]/12 rounded-xl shadow-xl overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#181A1F]/10 bg-[#FAFAF7]">
        <div>
          <p className="text-[11px] font-mono text-[#68707D]">
            {floor.width} x {floor.depth} UNITS · {formatGold(floor.costG)}
          </p>
          <h3 className="font-display text-base font-semibold text-[#181A1F]">{floor.name}</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 text-[#5C6370] hover:text-[#181A1F] rounded-md hover:bg-[#EFEFE9] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="p-4 space-y-3 text-xs">
        <p className="text-[#4B525E] leading-relaxed">{floor.summary}</p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onFocusFloor(floor.id)}
            className="py-2 text-xs font-medium text-[#181A1F] bg-[#F2F2ED] hover:bg-[#E5E5DD] rounded-lg cursor-pointer"
          >
            Isolate Floor
          </button>
          <button
            type="button"
            onClick={() => onWalkToCoords(floor.id, 0, 0)}
            className="flex items-center justify-center gap-1 py-2 text-xs font-medium text-white bg-[#181A1F] hover:bg-[#2E3440] rounded-lg cursor-pointer"
          >
            <span>Walk Here</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
