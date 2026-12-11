import React, { useState } from 'react';
import { X } from 'lucide-react';
import {
  BUILDING_TOTALS,
  ELEVATORS,
  FLOOR_BY_ID,
  FLOOR_ORDER,
  FLOORS,
  FloorId,
  LOFT_ROOMS,
  SHOPS,
  WINGS,
  formatGold,
} from '../data/promenadeSpec';
import { RaycastTargetData } from '../three/buildingBuilder';

type SheetKey = FloorId | 'WHOLE' | 'ELEVATORS';

interface BlueprintSheetProps {
  activeFloor: FloorId;
  claimedLofts: Set<string>;
  elevatorTargets: Record<string, FloorId>;
  walkCoords: { x: number; z: number } | null;
  onSelectFloor: (floorId: FloorId) => void;
  onInspectTarget: (target: RaycastTargetData) => void;
  onClose: () => void;
}

export const BlueprintSheet: React.FC<BlueprintSheetProps> = ({
  activeFloor,
  claimedLofts,
  elevatorTargets,
  walkCoords,
  onSelectFloor,
  onInspectTarget,
  onClose,
}) => {
  const [sheet, setSheet] = useState<SheetKey>(activeFloor);

  const selectSheet = (next: SheetKey) => {
    setSheet(next);
    if (next !== 'WHOLE' && next !== 'ELEVATORS') {
      onSelectFloor(next);
    }
  };

  const floorSpec = sheet !== 'WHOLE' && sheet !== 'ELEVATORS' ? FLOOR_BY_ID[sheet] : null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#181A1F]/35 p-4 md:p-8">
      <div className="relative flex flex-col w-full max-w-6xl h-[88vh] bg-[#FAFAF7] border border-[#181A1F]/15 rounded-xl shadow-2xl overflow-hidden">
        {/* Header bar matching Friendr Blueprints sheet top */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#181A1F]/10 bg-white">
          <div className="flex items-center gap-4 min-w-0">
            <div className="flex items-center shrink-0" aria-hidden="true">
              <span className="w-4 h-4 rounded-full bg-[#F28FB1]/85" />
              <span className="w-4 h-4 -ml-1.5 rounded-full bg-[#7ED0F5]/85" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-[#68707D] tracking-wide">FRIENDR BLUEPRINTS</p>
              <h2 className="font-display text-lg font-semibold text-[#181A1F] truncate">
                {sheet === 'WHOLE'
                  ? 'The Promenade — Whole Building Elevation'
                  : sheet === 'ELEVATORS'
                    ? 'The Promenade — Elevator Banks & Car Spec'
                    : `The Promenade — ${floorSpec?.name}`}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#181A1F] bg-[#F2F2ED] hover:bg-[#E7E7E0] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>Close Sheet</span>
          </button>
        </div>

        {/* Sheet selector tabs */}
        <div className="flex items-center gap-1.5 px-6 py-2.5 border-b border-[#181A1F]/10 bg-[#F4F4EF] overflow-x-auto arch-scroll">
          <button
            type="button"
            onClick={() => selectSheet('WHOLE')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              sheet === 'WHOLE'
                ? 'bg-[#181A1F] text-white'
                : 'text-[#4B525E] hover:bg-white/80 hover:text-[#181A1F]'
            }`}
          >
            Whole Building
          </button>
          <button
            type="button"
            onClick={() => selectSheet('ELEVATORS')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              sheet === 'ELEVATORS'
                ? 'bg-[#181A1F] text-white'
                : 'text-[#4B525E] hover:bg-white/80 hover:text-[#181A1F]'
            }`}
          >
            Lifts (E1–E10)
          </button>
          <span className="h-4 w-px bg-[#181A1F]/12 mx-1 shrink-0" aria-hidden="true" />
          {FLOOR_ORDER.map((fid) => (
            <button
              key={fid}
              type="button"
              onClick={() => selectSheet(fid)}
              className={`px-2.5 py-1.5 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sheet === fid
                  ? 'bg-[#181A1F] text-white'
                  : 'text-[#4B525E] hover:bg-white/80 hover:text-[#181A1F]'
              }`}
            >
              {fid}
            </button>
          ))}
        </div>

        {/* Body: SVG Blueprint Plan + ALL THE FACTS sidebar */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          <div className="lg:col-span-8 flex flex-col items-center justify-center p-6 overflow-auto arch-scroll bg-[#FAFAF7] relative">
            {sheet === 'WHOLE' && (
              <div className="w-full max-w-2xl">
                <div className="flex items-center justify-between text-xs text-[#68707D] mb-3">
                  <span>11 Floors · Roof at top, LL at bottom</span>
                  <span className="font-mono">1 unit = 0.475 m</span>
                </div>
                <svg viewBox="-240 -10 480 650" className="w-full h-auto border border-[#181A1F]/10 bg-white rounded-lg p-3">
                  {[...FLOORS].reverse().map((f, idx) => {
                    const y = idx * 54 + 12;
                    const w = f.id === 'L1' || f.id === 'L2' ? 440 : f.id === 'R' ? 92 : 80;
                    const coreW = f.width;
                    return (
                      <g
                        key={f.id}
                        className="cursor-pointer group"
                        onClick={() => selectSheet(f.id)}
                      >
                        <rect
                          x={-w / 2}
                          y={y}
                          width={w}
                          height={40}
                          fill={f.id === activeFloor ? '#E5F4FC' : '#F6F5F0'}
                          stroke="#181A1F"
                          strokeWidth={f.id === activeFloor ? 2 : 1.1}
                        />
                        {(f.id === 'L1' || f.id === 'L2') && (
                          <>
                            <line x1={-60} y1={y} x2={-60} y2={y + 40} stroke="#181A1F" strokeWidth={0.8} strokeDasharray="3 2" />
                            <line x1={60} y1={y} x2={60} y2={y + 40} stroke="#181A1F" strokeWidth={0.8} strokeDasharray="3 2" />
                            <line x1={-200} y1={y} x2={-200} y2={y + 40} stroke="#181A1F" strokeWidth={0.8} strokeDasharray="3 2" />
                            <line x1={200} y1={y} x2={200} y2={y + 40} stroke="#181A1F" strokeWidth={0.8} strokeDasharray="3 2" />
                          </>
                        )}
                        <text
                          x={0}
                          y={y + 18}
                          textAnchor="middle"
                          fontSize="10"
                          fontFamily="IBM Plex Mono, monospace"
                          fill="#181A1F"
                          fontWeight="600"
                        >
                          {f.id} ({coreW} x {f.depth})
                        </text>
                        <text
                          x={0}
                          y={y + 31}
                          textAnchor="middle"
                          fontSize="8"
                          fontFamily="DM Sans, sans-serif"
                          fill="#68707D"
                        >
                          Cap {f.totalCap.toLocaleString()} · {formatGold(f.costG)}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            )}

            {sheet === 'ELEVATORS' && (
              <div className="w-full max-w-2xl space-y-6">
                <div className="bg-white border border-[#181A1F]/10 rounded-lg p-5">
                  <p className="text-xs font-medium text-[#68707D] mb-3">
                    Lift Car Geometry — 11 x 6 units (66 sq units · Cap 10 players)
                  </p>
                  <svg viewBox="0 0 360 190" className="w-full max-w-md mx-auto">
                    <rect x="40" y="20" width="280" height="140" fill="#F6F5F0" stroke="#181A1F" strokeWidth="3" />
                    {/* 4-wide sliding door gap on south wall */}
                    <rect x="130" y="156" width="100" height="8" fill="#E3F2FB" stroke="#181A1F" strokeWidth="1.2" />
                    <line x1="180" y1="156" x2="180" y2="164" stroke="#181A1F" strokeWidth="1.2" />
                    {/* Call panel box next to door */}
                    <rect x="242" y="155" width="24" height="10" fill="#7ED0F5" stroke="#181A1F" strokeWidth="1.2" />
                    <text x="180" y="84" textAnchor="middle" fontSize="13" fontFamily="Plus Jakarta Sans, sans-serif" fill="#181A1F" fontWeight="600">
                      LIFT CAR 11 x 6
                    </text>
                    <text x="180" y="106" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono, monospace" fill="#68707D">
                      CAP 10 · 4-WIDE SLIDING DOOR
                    </text>
                  </svg>
                </div>

                {/* Live Stop Matrix */}
                <div className="bg-white border border-[#181A1F]/10 rounded-lg overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#181A1F]/10 flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#181A1F]">Which Lift Stops Where (Live Car Position Highlighted)</span>
                    <span className="text-xs font-mono text-[#68707D]">10 cars · 100 cap</span>
                  </div>
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-[#181A1F]/10 text-[#68707D] bg-[#F6F5F0]">
                        <th className="text-left px-4 py-2 font-medium">Floor</th>
                        {ELEVATORS.map((el) => (
                          <th key={el.id} className="px-2 py-2 font-mono font-semibold text-center">
                            {el.id}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {[...FLOOR_ORDER].reverse().map((fid) => (
                        <tr key={fid} className="border-b border-[#181A1F]/6 last:border-b-0">
                          <td className="px-4 py-1.5 font-mono font-medium text-[#181A1F]">{fid}</td>
                          {ELEVATORS.map((el) => {
                            const stopsHere = el.stops.includes(fid);
                            const carIsHere = elevatorTargets[el.id] === fid;
                            return (
                              <td key={el.id} className="px-2 py-1.5 text-center">
                                {stopsHere ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onInspectTarget({
                                        kind: 'elevator',
                                        elevatorId: el.id,
                                        label: `Lift ${el.id} (${el.bank})`,
                                      })
                                    }
                                    title={`Inspect ${el.id} at ${fid}`}
                                    className={`inline-flex items-center justify-center w-4 h-4 rounded-full transition-transform cursor-pointer ${
                                      carIsHere
                                        ? 'bg-[#181A1F] ring-2 ring-[#7ED0F5] scale-110'
                                        : 'bg-[#181A1F]/25 hover:bg-[#181A1F]/60'
                                    }`}
                                  />
                                ) : (
                                  <span className="text-[#B8BDC7]">—</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {floorSpec && (
              <div className="w-full max-w-3xl flex flex-col items-center">
                <div className="flex items-center justify-between w-full mb-2 text-xs text-[#68707D]">
                  <span className="font-medium">NORTH ▼</span>
                  <span className="font-mono">
                    {floorSpec.width} x {floorSpec.depth} units · Scale 1 unit = 0.475 m
                  </span>
                </div>

                {/* Scaled SVG Blueprint for the active Floor */}
                <svg
                  viewBox={
                    floorSpec.id === 'L1' || floorSpec.id === 'L2'
                      ? '-240 -135 480 235'
                      : '-65 -65 130 130'
                  }
                  className="w-full max-h-[54vh] border border-[#181A1F]/10 bg-white rounded-lg p-3"
                >
                  {/* L1 / L2 Wings & Back Halls */}
                  {(floorSpec.id === 'L1' || floorSpec.id === 'L2') &&
                    WINGS.filter((w) => w.floorId === floorSpec.id).map((w) => (
                      <g
                        key={w.id}
                        className="cursor-pointer"
                        onClick={() =>
                          onInspectTarget({
                            kind: 'wing',
                            wingId: w.id,
                            floorId: w.floorId,
                            label: w.name,
                          })
                        }
                      >
                        <rect
                          x={w.centerX - w.width / 2}
                          y={w.centerZ - w.depth / 2}
                          width={w.width}
                          height={w.depth}
                          fill="#F5F4EE"
                          stroke="#181A1F"
                          strokeWidth="1.6"
                          className="hover:fill-[#E8F4FB] transition-colors"
                        />
                        <text
                          x={w.centerX}
                          y={w.centerZ}
                          textAnchor="middle"
                          fontSize="8.5"
                          fontFamily="IBM Plex Mono, monospace"
                          fill="#181A1F"
                          fontWeight="600"
                        >
                          {w.name.replace(` — ${floorSpec.id}`, '')}
                        </text>
                        <text
                          x={w.centerX}
                          y={w.centerZ + 11}
                          textAnchor="middle"
                          fontSize="6.5"
                          fontFamily="DM Sans, sans-serif"
                          fill="#68707D"
                        >
                          {w.width} x {w.depth} · Cap {w.capacity.toLocaleString()}
                        </text>
                      </g>
                    ))}

                  {/* Core Floor Footprint */}
                  <rect
                    x={-floorSpec.width / 2}
                    y={-floorSpec.depth / 2}
                    width={floorSpec.width}
                    height={floorSpec.depth}
                    fill="#F8F7F2"
                    stroke="#181A1F"
                    strokeWidth={floorSpec.id === 'L1' || floorSpec.id === 'L2' ? '2' : '1.4'}
                  />

                  {/* Center label */}
                  <text
                    x={0}
                    y={-2}
                    textAnchor="middle"
                    fontSize={floorSpec.id === 'L1' || floorSpec.id === 'L2' ? '8' : '4.5'}
                    fontFamily="IBM Plex Mono, monospace"
                    fill="#181A1F"
                    fontWeight="600"
                  >
                    {floorSpec.shortName} · {floorSpec.width} x {floorSpec.depth}
                  </text>
                  <text
                    x={0}
                    y={floorSpec.id === 'L1' || floorSpec.id === 'L2' ? 9 : 4.5}
                    textAnchor="middle"
                    fontSize={floorSpec.id === 'L1' || floorSpec.id === 'L2' ? '6.2' : '3.2'}
                    fontFamily="DM Sans, sans-serif"
                    fill="#68707D"
                  >
                    CAP {floorSpec.totalCap.toLocaleString()}
                  </text>

                  {/* L1 Front Doors Marker */}
                  {floorSpec.id === 'L1' && (
                    <g>
                      <rect x={-6} y={-41.5} width={12} height={3} fill="#7ED0F5" stroke="#181A1F" strokeWidth="0.8" />
                      <text x={0} y={-44.5} textAnchor="middle" fontSize="5.5" fontFamily="IBM Plex Mono, monospace" fill="#181A1F">
                        MAIN DOORS (12 WIDE)
                      </text>
                    </g>
                  )}

                  {/* LL 17 Shops */}
                  {floorSpec.id === 'LL' &&
                    SHOPS.map((s) => {
                      const isNS = s.wall === 'north' || s.wall === 'south';
                      const w = isNS ? s.width : s.depth;
                      const d = isNS ? s.depth : s.width;
                      return (
                        <g
                          key={s.id}
                          className="cursor-pointer"
                          onClick={() =>
                            onInspectTarget({
                              kind: 'shop',
                              shopId: s.id,
                              floorId: 'LL',
                              label: `${s.name} · ${s.category}`,
                            })
                          }
                        >
                          <rect
                            x={s.roomCenterX - w / 2}
                            y={s.roomCenterZ - d / 2}
                            width={w}
                            height={d}
                            fill={s.isBig ? '#FCE8EF' : '#F2F1EB'}
                            stroke="#181A1F"
                            strokeWidth="0.7"
                            className="hover:fill-[#D7EEF9]"
                          />
                          <text
                            x={s.roomCenterX}
                            y={s.roomCenterZ + 1.2}
                            textAnchor="middle"
                            fontSize="3.2"
                            fontFamily="IBM Plex Mono, monospace"
                            fill="#181A1F"
                            fontWeight="600"
                          >
                            {s.id}
                          </text>
                        </g>
                      );
                    })}

                  {/* L3-L9 20 Loft Rooms */}
                  {floorSpec.hasLofts &&
                    LOFT_ROOMS.filter((r) => r.floorId === floorSpec.id).map((r) => {
                      const isClaimed = claimedLofts.has(r.id);
                      return (
                        <g
                          key={r.id}
                          className="cursor-pointer"
                          onClick={() =>
                            onInspectTarget({
                              kind: 'loft',
                              loftId: r.id,
                              floorId: r.floorId,
                              label: `${r.id} · Loft Room (Cap 12)`,
                            })
                          }
                        >
                          <rect
                            x={r.roomCenterX - r.depth / 2}
                            y={r.roomCenterZ - r.width / 2}
                            width={r.depth}
                            height={r.width}
                            fill={isClaimed ? '#FAD9E6' : '#F2F1EB'}
                            stroke="#181A1F"
                            strokeWidth="0.55"
                            className="hover:fill-[#D7EEF9]"
                          />
                          <text
                            x={r.roomCenterX}
                            y={r.roomCenterZ + 1.1}
                            textAnchor="middle"
                            fontSize="2.7"
                            fontFamily="IBM Plex Mono, monospace"
                            fill="#181A1F"
                          >
                            R{r.roomNumber}
                          </text>
                        </g>
                      );
                    })}

                  {/* Elevators stopping on this floor */}
                  {ELEVATORS.filter((el) => el.stops.includes(floorSpec.id)).map((el) => {
                    const isSide = el.wall === 'west' || el.wall === 'east';
                    const cw = isSide ? el.carDepth : el.carWidth;
                    const cd = isSide ? el.carWidth : el.carDepth;
                    const carHere = elevatorTargets[el.id] === floorSpec.id;
                    return (
                      <g
                        key={el.id}
                        className="cursor-pointer"
                        onClick={() =>
                          onInspectTarget({
                            kind: 'elevator',
                            elevatorId: el.id,
                            label: `Lift ${el.id} (${el.bank})`,
                          })
                        }
                      >
                        <rect
                          x={el.carCenterX - cw / 2}
                          y={el.carCenterZ - cd / 2}
                          width={cw}
                          height={cd}
                          fill={carHere ? '#7ED0F5' : '#E2E9EE'}
                          stroke="#181A1F"
                          strokeWidth="0.8"
                        />
                        <text
                          x={el.carCenterX}
                          y={el.carCenterZ + 1.3}
                          textAnchor="middle"
                          fontSize={floorSpec.id === 'L1' || floorSpec.id === 'L2' ? '5' : '3'}
                          fontFamily="IBM Plex Mono, monospace"
                          fill="#181A1F"
                          fontWeight="600"
                        >
                          {el.id}
                        </text>
                      </g>
                    );
                  })}

                  {/* Player Walk Position Marker if on this floor */}
                  {walkCoords && activeFloor === floorSpec.id && (
                    <circle
                      cx={walkCoords.x}
                      cy={walkCoords.z}
                      r={floorSpec.id === 'L1' || floorSpec.id === 'L2' ? 3.5 : 1.9}
                      fill="#181A1F"
                      stroke="#F28FB1"
                      strokeWidth="1.2"
                    />
                  )}
                </svg>

                <p className="mt-3 text-xs text-[#68707D] text-center">
                  Click any room, wing, shop, or lift shaft on the plan to inspect or jump inside in 3D.
                </p>
              </div>
            )}
          </div>

          {/* Right column: ALL THE FACTS table matching blueprint pages */}
          <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[#181A1F]/10 bg-white p-6 overflow-y-auto arch-scroll">
            <p className="text-xs font-medium text-[#68707D] mb-2">ALL THE FACTS</p>
            {floorSpec ? (
              <>
                <p className="text-sm text-[#393E47] leading-relaxed mb-5">{floorSpec.summary}</p>
                <div className="border border-[#181A1F]/10 rounded-lg overflow-hidden">
                  {floorSpec.facts.map((row, idx) => (
                    <div
                      key={row.label}
                      className={`grid grid-cols-3 gap-3 px-3.5 py-2.5 text-xs ${
                        idx % 2 === 0 ? 'bg-[#F6F5F0]' : 'bg-white'
                      }`}
                    >
                      <span className="font-medium text-[#5C6370]">{row.label}</span>
                      <span className="col-span-2 text-[#181A1F] font-mono text-[11px] leading-snug">
                        {row.value}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            ) : sheet === 'WHOLE' ? (
              <>
                <p className="text-sm text-[#393E47] leading-relaxed mb-5">
                  Every floor drawn whole from the Lower Level concourse to the 92 x 80 open Roof. One scale across all 28 blueprint pages.
                </p>
                <div className="border border-[#181A1F]/10 rounded-lg overflow-hidden">
                  {[
                    ['Floors', `${BUILDING_TOTALS.floorsCount} (LL, L1, L2, L3–L9, Roof)`],
                    ['Wings & Halls', `${BUILDING_TOTALS.wingsCount} wings · ${BUILDING_TOTALS.backHallsCount} back halls`],
                    ['Shops (LL)', `${BUILDING_TOTALS.shopsCount} shops (14 std 12x10 · 3 big 16x10)`],
                    ['Loft Rooms', `${BUILDING_TOTALS.loftRoomsCount} rooms (20/floor on L3–L9)`],
                    ['Lifts', `10 cars in 3 banks (E1–E4, E5–E8, E9, E10)`],
                    ['Total Capacity', `${BUILDING_TOTALS.totalCapacity.toLocaleString()} players`],
                    ['Total Build Cost', formatGold(BUILDING_TOTALS.totalCostG)],
                  ].map(([k, v], idx) => (
                    <div
                      key={k}
                      className={`grid grid-cols-3 gap-3 px-3.5 py-2.5 text-xs ${
                        idx % 2 === 0 ? 'bg-[#F6F5F0]' : 'bg-white'
                      }`}
                    >
                      <span className="font-medium text-[#5C6370]">{k}</span>
                      <span className="col-span-2 text-[#181A1F] font-mono text-[11px]">{v}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <>
                <p className="text-sm text-[#393E47] leading-relaxed mb-5">
                  The lift car is a moving room (11 x 6 units, 66 sq units, cap 10). All 10 cars move 100 players; the 4 lobby cars move 40 per trip.
                </p>
                <div className="border border-[#181A1F]/10 rounded-lg overflow-hidden">
                  {[
                    ['Car', '11 x 6 units, 66 sq units'],
                    ['Capacity', '10 players (6.6 sq units each)'],
                    ['Door', '4 wide double sliding, centred'],
                    ['Panel', 'Wall box next to door for floor selection'],
                    ['E1–E4', 'South wall · LL to Roof (11 stops)'],
                    ['E5–E8', 'North wall · L3 to Roof (8 stops)'],
                    ['E9 & E10', 'Back halls · L1 & L2 only (2 stops)'],
                  ].map(([k, v], idx) => (
                    <div
                      key={k}
                      className={`grid grid-cols-3 gap-3 px-3.5 py-2.5 text-xs ${
                        idx % 2 === 0 ? 'bg-[#F6F5F0]' : 'bg-white'
                      }`}
                    >
                      <span className="font-medium text-[#5C6370]">{k}</span>
                      <span className="col-span-2 text-[#181A1F] font-mono text-[11px]">{v}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
