import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ELEVATORS,
  FLOOR_BY_ID,
  FLOOR_HEIGHT,
  FloorId,
  LOFT_ROOMS,
  WINGS,
} from './data/promenadeSpec';
import { RoomPortal, getRoomShell } from './data/roomShells';
import { BlueprintSheet } from './components/BlueprintSheet';
import { AppViewMode, ControlDock } from './components/ControlDock';
import { IsoRoomViewport } from './components/IsoRoomViewport';
import {
  CameraPresetTarget,
  PromenadeViewport,
  WalkSpawnRequest,
} from './components/PromenadeViewport';
import { SpaceInspector } from './components/SpaceInspector';
import { RaycastTargetData } from './three/buildingBuilder';

export default function App() {
  // Default to Highrise-style ISO Room Travel inside L1 Main Lobby
  const [appMode, setAppMode] = useState<AppViewMode>('iso');
  const [activeFloor, setActiveFloor] = useState<FloorId>('L1');
  const [cutawayAbove, setCutawayAbove] = useState<boolean>(true);
  const [explodedGap, setExplodedGap] = useState<number>(0);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [showBlueprint, setShowBlueprint] = useState<boolean>(false);

  // Isolated Room Shell state for ISO Travel
  const [isoRoomId, setIsoRoomId] = useState<string>('L1');
  const [isoSpawn, setIsoSpawn] = useState<{ x: number; z: number; nonce: number }>({
    x: 0,
    z: -30,
    nonce: 1,
  });
  const [walkTargetPortal, setWalkTargetPortal] = useState<{
    portal: RoomPortal;
    nonce: number;
  } | null>(null);
  const [nearbyIsoPortal, setNearbyIsoPortal] = useState<RoomPortal | null>(null);
  const [avatarCoords, setAvatarCoords] = useState<{ x: number; z: number } | null>(null);
  const [mobileMoveVec, setMobileMoveVec] = useState<{ x: number; z: number }>({ x: 0, z: 0 });

  // Claimed lofts start vacant ("Starts vacant. First player claims L3-R1 first.")
  const [claimedLofts, setClaimedLofts] = useState<Set<string>>(() => new Set());
  const [selectedTarget, setSelectedTarget] = useState<RaycastTargetData | null>(null);

  // Live positions of all 10 elevator cars
  const [elevatorTargets, setElevatorTargets] = useState<Record<string, FloorId>>(() => {
    const initial: Record<string, FloorId> = {};
    for (const el of ELEVATORS) {
      initial[el.id] = el.stops[0];
    }
    return initial;
  });

  // Legacy 3D Building / Floor View camera presets
  const [cameraPreset, setCameraPreset] = useState<CameraPresetTarget | null>(null);
  const [walkSpawn, setWalkSpawn] = useState<WalkSpawnRequest | null>(null);

  const isoRoom = useMemo(
    () => getRoomShell(isoRoomId, elevatorTargets),
    [isoRoomId, elevatorTargets],
  );

  const selectedLoftId = useMemo(
    () => (selectedTarget?.kind === 'loft' ? selectedTarget.loftId : null),
    [selectedTarget],
  );

  const enterIsoRoom = useCallback(
    (targetRoomId: string, spawnX: number, spawnZ: number) => {
      const nextSpec = getRoomShell(targetRoomId, elevatorTargets);
      setIsoRoomId(targetRoomId);
      setActiveFloor(nextSpec.floorId);
      setIsoSpawn({ x: spawnX, z: spawnZ, nonce: Date.now() + Math.random() });
      setNearbyIsoPortal(null);
      setWalkTargetPortal(null);
    },
    [elevatorTargets],
  );

  const handleEnterIsoPortal = useCallback(
    (portal: RoomPortal) => {
      // If entering an elevator from a floor, keep the elevator car docked at that current floor!
      if (portal.isElevator && portal.elevatorId && !isoRoomId.startsWith('ELEV-')) {
        setElevatorTargets((prev) => ({
          ...prev,
          [portal.elevatorId!]: isoRoom.floorId,
        }));
      }
      enterIsoRoom(portal.targetRoomId, portal.spawnX, portal.spawnZ);
    },
    [enterIsoRoom, isoRoom.floorId, isoRoomId],
  );

  // Keyboard shortcuts: H toggles bottom dock, E enters nearby door, Escape closes overlay
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((c) => !c);
      } else if ((e.key === 'e' || e.key === 'E') && appMode === 'iso' && nearbyIsoPortal) {
        handleEnterIsoPortal(nearbyIsoPortal);
      } else if (e.key === 'Escape') {
        if (showBlueprint) setShowBlueprint(false);
        else if (selectedTarget) setSelectedTarget(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [appMode, nearbyIsoPortal, handleEnterIsoPortal, showBlueprint, selectedTarget]);

  const focusCameraOnFloor = useCallback(
    (floorId: FloorId, gapOverride?: number) => {
      const gap = gapOverride ?? explodedGap;
      const f = FLOOR_BY_ID[floorId];
      const y = f.index * (FLOOR_HEIGHT + gap);
      const isWide = f.id === 'L1' || f.id === 'L2';
      setCameraPreset({
        pos: isWide ? [175, y + 125, 195] : [82, y + 66, 94],
        target: [0, y + 2, isWide ? -10 : 0],
        nonce: Date.now() + Math.random(),
      });
    },
    [explodedGap],
  );

  const handleSwitchMode = (mode: AppViewMode) => {
    setAppMode(mode);
    setShowBlueprint(false);
    setSelectedTarget(null);
    if (mode === 'iso') {
      enterIsoRoom(activeFloor, 0, activeFloor === 'L1' ? -30 : 0);
    } else if (mode === 'building') {
      setCameraPreset({
        pos: [210, 138 + explodedGap * 4, 225],
        target: [0, 42 + explodedGap * 4, -8],
        nonce: Date.now() + Math.random(),
      });
    } else if (mode === 'floor') {
      focusCameraOnFloor(activeFloor);
    }
  };

  const handleSelectFloor = (floorId: FloorId) => {
    setActiveFloor(floorId);
    if (appMode === 'iso') {
      enterIsoRoom(floorId, 0, floorId === 'L1' ? -30 : 0);
    } else {
      if (appMode === 'building') setAppMode('floor');
      focusCameraOnFloor(floorId);
    }
  };

  const handleJumpToWing = (wingId: string) => {
    const wing = WINGS.find((w) => w.id === wingId);
    if (!wing) return;
    if (appMode === 'iso') {
      enterIsoRoom(wing.id, 0, 0);
      return;
    }
    const y = FLOOR_BY_ID[wing.floorId].index * (FLOOR_HEIGHT + explodedGap);
    setCameraPreset({
      pos: [wing.centerX + 55, y + 85, wing.centerZ + 110],
      target: [wing.centerX, y + 2, wing.centerZ],
      nonce: Date.now() + Math.random(),
    });
    setSelectedTarget({
      kind: 'wing',
      wingId: wing.id,
      floorId: wing.floorId,
      label: wing.name,
    });
  };

  const handleClaimNextLoft = () => {
    const firstVacant = LOFT_ROOMS.find((r) => !claimedLofts.has(r.id));
    if (!firstVacant) return;

    setClaimedLofts((prev) => {
      const next = new Set(prev);
      next.add(firstVacant.id);
      return next;
    });

    setShowBlueprint(false);
    setActiveFloor(firstVacant.floorId);

    if (appMode === 'iso') {
      // Transport directly inside the newly claimed isolated Loft Room Shell!
      enterIsoRoom(firstVacant.id, 0, 1.5);
    } else {
      if (appMode === 'building') setAppMode('floor');
      const y = FLOOR_BY_ID[firstVacant.floorId].index * (FLOOR_HEIGHT + explodedGap);
      setCameraPreset({
        pos: [
          firstVacant.roomCenterX + (firstVacant.wall === 'west' ? -34 : 34),
          y + 30,
          firstVacant.roomCenterZ + 38,
        ],
        target: [firstVacant.roomCenterX, y + 2, firstVacant.roomCenterZ],
        nonce: Date.now() + Math.random(),
      });
      setSelectedTarget({
        kind: 'loft',
        loftId: firstVacant.id,
        floorId: firstVacant.floorId,
        label: `${firstVacant.id} · Loft Room (Cap 12)`,
      });
    }
  };

  const handleToggleClaimLoft = (loftId: string) => {
    setClaimedLofts((prev) => {
      const next = new Set(prev);
      if (next.has(loftId)) next.delete(loftId);
      else next.add(loftId);
      return next;
    });
  };

  const handleDispatchIsoElevator = (elevatorId: string, toFloor: FloorId) => {
    setElevatorTargets((prev) => ({ ...prev, [elevatorId]: toFloor }));
    setActiveFloor(toFloor);
  };

  const handleInspectToRoom = (target: RaycastTargetData) => {
    setShowBlueprint(false);
    setSelectedTarget(null);
    setAppMode('iso');
    if (target.kind === 'shop') {
      enterIsoRoom(`SHOP-${target.shopId}`, 0, 2);
    } else if (target.kind === 'loft') {
      enterIsoRoom(target.loftId, 0, 2);
    } else if (target.kind === 'wing') {
      enterIsoRoom(target.wingId, 0, 0);
    } else if (target.kind === 'elevator') {
      enterIsoRoom(`ELEV-${target.elevatorId}`, 0, 0);
    } else {
      enterIsoRoom(target.floorId, 0, target.floorId === 'L1' ? -30 : 0);
    }
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#F4F3EE] select-none">
      {/* Three-Zone Top Bar Contract */}
      <header className="fixed top-0 left-0 right-0 z-20 h-14 px-6 flex items-center justify-between gap-8 bg-[#FFFFFF]/[0.96] border-b border-[#181A1F]/10">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            handleSwitchMode('iso');
          }}
          className="flex items-center gap-2.5 text-base font-display font-bold tracking-tight text-[#181A1F] whitespace-nowrap shrink-0"
        >
          <span className="inline-flex items-center" aria-hidden="true">
            <span className="w-3.5 h-3.5 rounded-full bg-[#F28FB1]/90" />
            <span className="w-3.5 h-3.5 -ml-1.5 rounded-full bg-[#7ED0F5]/90" />
          </span>
          <span>The Promenade</span>
        </a>

        {/* Zone 2: 4 Single-line Navigation Links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#525864]">
          <button
            type="button"
            onClick={() => handleSwitchMode('iso')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              appMode === 'iso' && !showBlueprint
                ? 'border-[#181A1F] text-[#181A1F]'
                : 'border-transparent hover:text-[#181A1F]'
            }`}
          >
            ISO Travel
          </button>
          <button
            type="button"
            onClick={() => handleSwitchMode('building')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              appMode === 'building' && !showBlueprint
                ? 'border-[#181A1F] text-[#181A1F]'
                : 'border-transparent hover:text-[#181A1F]'
            }`}
          >
            Whole Building
          </button>
          <button
            type="button"
            onClick={() => handleSwitchMode('floor')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              appMode === 'floor' && !showBlueprint
                ? 'border-[#181A1F] text-[#181A1F]'
                : 'border-transparent hover:text-[#181A1F]'
            }`}
          >
            Floor View
          </button>
          <button
            type="button"
            onClick={() => setShowBlueprint((s) => !s)}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showBlueprint
                ? 'border-[#181A1F] text-[#181A1F]'
                : 'border-transparent hover:text-[#181A1F]'
            }`}
          >
            Blueprint Sheet
          </button>
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handleClaimNextLoft}
            className="px-4 py-2 text-xs font-medium text-white bg-[#181A1F] hover:bg-[#2B303A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Claim Next Loft
          </button>
        </div>
      </header>

      {/* Mobile compact mode switcher */}
      <div className="md:hidden fixed top-16 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 p-1 bg-[#FFFFFF]/[0.96] border border-[#181A1F]/12 rounded-lg shadow-sm">
        {(
          [
            ['iso', 'ISO'],
            ['building', 'Tower'],
            ['floor', 'Floor'],
          ] as [AppViewMode, string][]
        ).map(([m, label]) => (
          <button
            key={m}
            type="button"
            onClick={() => handleSwitchMode(m)}
            className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
              appMode === m && !showBlueprint ? 'bg-[#181A1F] text-white' : 'text-[#4B525E]'
            }`}
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setShowBlueprint((s) => !s)}
          className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
            showBlueprint ? 'bg-[#181A1F] text-white' : 'text-[#4B525E]'
          }`}
        >
          Plan
        </button>
      </div>

      {/* Main Viewport: Highrise ISO Room Shell Travel OR Full 3D Building */}
      <main className="w-full h-full pt-14">
        {appMode === 'iso' ? (
          <IsoRoomViewport
            roomSpec={isoRoom}
            isLoftClaimed={claimedLofts.has(isoRoom.id)}
            spawnRequest={isoSpawn}
            walkTargetPortal={walkTargetPortal}
            mobileMoveVec={mobileMoveVec}
            onEnterPortal={handleEnterIsoPortal}
            onNearbyPortalChange={setNearbyIsoPortal}
            onAvatarCoordsChange={setAvatarCoords}
          />
        ) : (
          <PromenadeViewport
            viewMode={appMode === 'floor' ? 'floor' : 'building'}
            activeFloor={activeFloor}
            cutawayAbove={cutawayAbove}
            explodedGap={explodedGap}
            claimedLofts={claimedLofts}
            selectedLoftId={selectedLoftId}
            elevatorTargets={elevatorTargets}
            ridingElevatorId={null}
            cameraPreset={cameraPreset}
            walkSpawn={walkSpawn}
            mobileMoveVec={mobileMoveVec}
            onSelectTarget={(target) => {
              if (target.kind === 'floor') {
                setActiveFloor(target.floorId);
                if (appMode === 'floor') focusCameraOnFloor(target.floorId);
              }
              setSelectedTarget(target);
            }}
            onWalkStatusChange={() => {}}
            onElevatorArrived={() => {}}
          />
        )}
      </main>

      {/* Subtle top-left Room Shell Location Header Readout in ISO mode */}
      {appMode === 'iso' && !showBlueprint && (
        <div className="fixed top-[72px] left-5 z-10 pointer-events-none hidden sm:block">
          <p className="text-[11px] font-mono text-[#68707D]">
            {isoRoom.width} x {isoRoom.depth} units ({(isoRoom.width * 0.475).toFixed(1)} x {(isoRoom.depth * 0.475).toFixed(1)} m) · Empty Shell
          </p>
          <p className="font-display text-sm font-semibold text-[#181A1F]">
            {isoRoom.title}
            <span className="font-normal text-[#5C6370]"> · Cap {isoRoom.capacity.toLocaleString()}</span>
          </p>
          <p className="text-[11px] text-[#68707D]">
            Click floor to walk · Click blue/rose door pads to travel
          </p>
        </div>
      )}

      {/* Context Inspector (Building / Floor mode) */}
      {appMode !== 'iso' && (
        <SpaceInspector
          target={selectedTarget}
          claimedLofts={claimedLofts}
          elevatorTargets={elevatorTargets}
          isWalkMode={false}
          onClose={() => setSelectedTarget(null)}
          onDispatchElevator={(elId, stop) => {
            setElevatorTargets((prev) => ({ ...prev, [elId]: stop }));
          }}
          onToggleClaimLoft={handleToggleClaimLoft}
          onWalkToCoords={(fid, x, z) => {
            setAppMode('iso');
            setSelectedTarget(null);
            enterIsoRoom(fid, x, z);
          }}
          onFocusFloor={(fid) => {
            setAppMode('floor');
            setActiveFloor(fid);
            focusCameraOnFloor(fid);
          }}
        />
      )}

      {/* Unified Collapsible Bottom Control Dock */}
      <ControlDock
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((c) => !c)}
        appMode={appMode}
        activeFloor={activeFloor}
        isoRoom={isoRoom}
        nearbyIsoPortal={nearbyIsoPortal}
        isCurrentLoftClaimed={claimedLofts.has(isoRoom.id)}
        elevatorTargets={elevatorTargets}
        explodedGap={explodedGap}
        cutawayAbove={cutawayAbove}
        claimedCount={claimedLofts.size}
        onSelectFloor={handleSelectFloor}
        onWalkToIsoPortal={(portal) =>
          setWalkTargetPortal({ portal, nonce: Date.now() + Math.random() })
        }
        onEnterIsoPortalNow={handleEnterIsoPortal}
        onDispatchIsoElevator={handleDispatchIsoElevator}
        onToggleClaimLoft={handleToggleClaimLoft}
        onChangeExplodedGap={setExplodedGap}
        onToggleCutaway={() => setCutawayAbove((c) => !c)}
        onJumpToWing={handleJumpToWing}
        onMobileMove={setMobileMoveVec}
      />

      {/* Synchronized 2D Blueprint Sheet */}
      {showBlueprint && (
        <BlueprintSheet
          activeFloor={appMode === 'iso' ? isoRoom.floorId : activeFloor}
          claimedLofts={claimedLofts}
          elevatorTargets={elevatorTargets}
          walkCoords={appMode === 'iso' && isoRoom.kind === 'concourse' ? avatarCoords : null}
          onSelectFloor={(fid) => handleSelectFloor(fid)}
          onInspectTarget={handleInspectToRoom}
          onClose={() => setShowBlueprint(false)}
        />
      )}
    </div>
  );
}
