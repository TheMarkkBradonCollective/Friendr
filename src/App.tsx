import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCw, Trash2, X } from 'lucide-react';
import {
  CameraViewMode,
  IsoZoomPreset,
  PeerAvatarState,
  VoiceRangeMode,
  formatOccupancy00,
} from './data/friendrTypes';
import { FURNITURE_BY_ID } from './data/furnitureCatalog';
import { FLOOR_BY_ID, FLOOR_HEIGHT, FloorId, WINGS } from './data/promenadeSpec';
import { RoomPortal, getRoomShell } from './data/roomShells';
import { useFriendrWorld } from './state/useFriendrWorld';
import { BlueprintSheet } from './components/BlueprintSheet';
import { ChatHud } from './components/ChatHud';
import { AppViewMode, ControlDock } from './components/ControlDock';
import { FriendrMenuDrawer, MenuTab } from './components/FriendrMenuDrawer';
import { IsoRoomViewport } from './components/IsoRoomViewport';
import { PlayerInspectCard } from './components/PlayerInspectCard';
import {
  CameraPresetTarget,
  PromenadeViewport,
} from './components/PromenadeViewport';
import { SpaceInspector } from './components/SpaceInspector';
import { WardrobeModal } from './components/WardrobeModal';
import { RaycastTargetData } from './three/buildingBuilder';

export default function App() {
  const [appMode, setAppMode] = useState<AppViewMode>('iso');
  const [activeFloor, setActiveFloor] = useState<FloorId>('L1');
  const [cutawayAbove, setCutawayAbove] = useState<boolean>(true);
  const [explodedGap, setExplodedGap] = useState<number>(0);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [showBlueprint, setShowBlueprint] = useState<boolean>(false);

  // Room Shell & Camera State
  const [isoRoomId, setIsoRoomId] = useState<string>('L1');
  const [cameraView, setCameraView] = useState<CameraViewMode>('isometric');
  const [isoZoomPreset, setIsoZoomPreset] = useState<IsoZoomPreset>('walk');
  const [followCamera, setFollowCamera] = useState<boolean>(true);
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

  // Social / Menu / Wardrobe / Chat / Voice / Decorate UI State
  const [showWardrobe, setShowWardrobe] = useState<boolean>(false);
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [menuTab, setMenuTab] = useState<MenuTab>('profile');
  const [dmTargetPeerId, setDmTargetPeerId] = useState<string | null>(null);
  const [inspectedPeer, setInspectedPeer] = useState<PeerAvatarState | null>(null);

  const [chatOpen, setChatOpen] = useState<boolean>(true);
  const [chatFocusNonce, setChatFocusNonce] = useState<number>(0);

  const [isTalking, setIsTalking] = useState<boolean>(false);
  const [voiceRange, setVoiceRange] = useState<VoiceRangeMode>('normal');
  const [showVoiceRangeHint, setShowVoiceRangeHint] = useState<boolean>(false);
  const [micLevel, setMicLevel] = useState<number>(0);

  const [decorateMode, setDecorateMode] = useState<boolean>(false);
  const [placingCatalogId, setPlacingCatalogId] = useState<string | null>(null);
  const [placingRotationDeg, setPlacingRotationDeg] = useState<number>(0);
  const [selectedFurnitureId, setSelectedFurnitureId] = useState<string | null>(null);

  const [selectedTarget, setSelectedTarget] = useState<RaycastTargetData | null>(null);
  const [cameraPreset, setCameraPreset] = useState<CameraPresetTarget | null>(null);

  // Local Multiplayer, Progression, L3+ Assignment, Furniture, Elevators
  const world = useFriendrWorld(isoRoomId);

  const isoRoom = useMemo(
    () => getRoomShell(isoRoomId, world.elevatorFloorMap),
    [isoRoomId, world.elevatorFloorMap],
  );
  const currentRoomOccupancy = world.getRoomOccupancy(isoRoomId);
  const placedInCurrentRoom = world.roomFurniture[isoRoomId] || [];
  const canDecorateCurrentRoom = world.canPlaceFurnitureInRoom(isoRoomId);

  const selectedLoftId = useMemo(
    () => (selectedTarget?.kind === 'loft' ? selectedTarget.loftId : null),
    [selectedTarget],
  );

  // Sync voice status to multiplayer hook
  useEffect(() => {
    world.updateLocalVoice(isTalking, voiceRange);
  }, [isTalking, voiceRange, world.updateLocalVoice]);

  // WebAudio Microphone RMS Meter for Push-to-Talk (graceful fallback if mic denied)
  const audioCtxRef = useRef<{
    stream?: MediaStream;
    ctx?: AudioContext;
    raf?: number;
  }>({});

  const stopTalking = useCallback(() => {
    setIsTalking(false);
    setMicLevel(0);
    if (audioCtxRef.current.raf) cancelAnimationFrame(audioCtxRef.current.raf);
    audioCtxRef.current.stream?.getTracks().forEach((t) => t.stop());
    audioCtxRef.current.ctx?.close().catch(() => {});
    audioCtxRef.current = {};
  }, []);

  const startTalking = useCallback(async () => {
    setIsTalking(true);
    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const ctx = new AudioContext();
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        audioCtxRef.current = { stream, ctx };
        const tick = () => {
          analyser.getByteTimeDomainData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) {
            const v = (data[i] - 128) / 128;
            sum += v * v;
          }
          const rms = Math.min(1, Math.sqrt(sum / data.length) * 4);
          setMicLevel(Math.max(0.18, rms));
          audioCtxRef.current.raf = requestAnimationFrame(tick);
        };
        tick();
        return;
      }
    } catch {
      // Fallback visual meter when browser microphone is blocked in preview iframe
    }
    setMicLevel(0.62);
  }, []);

  useEffect(() => () => stopTalking(), [stopTalking]);

  const enterIsoRoom = useCallback(
    (targetRoomId: string, spawnX: number, spawnZ: number) => {
      const check = world.canEnterRoom(targetRoomId);
      if (!check.allowed) {
        world.pushToast('Entry Restricted', check.reason || 'Room access denied.', 'red');
        return;
      }
      const nextSpec = getRoomShell(targetRoomId, world.elevatorFloorMap);
      setIsoRoomId(targetRoomId);
      setActiveFloor(nextSpec.floorId);
      setIsoSpawn({ x: spawnX, z: spawnZ, nonce: Date.now() + Math.random() });
      setNearbyIsoPortal(null);
      setWalkTargetPortal(null);
      setPlacingCatalogId(null);
      setSelectedFurnitureId(null);
    },
    [world],
  );

  const handleEnterIsoPortal = useCallback(
    (portal: RoomPortal) => {
      if (portal.isElevator && portal.elevatorId && !isoRoomId.startsWith('ELEV-')) {
        // Dock elevator to current floor if stationary before stepping in
        const tr = world.elevatorTransit[portal.elevatorId];
        if (!tr?.isMoving) {
          world.dispatchElevator(portal.elevatorId, isoRoom.floorId);
        }
      }
      enterIsoRoom(portal.targetRoomId, portal.spawnX, portal.spawnZ);
    },
    [enterIsoRoom, isoRoom.floorId, isoRoomId, world],
  );

  const cycleVoiceRange = useCallback(() => {
    setVoiceRange((prev) =>
      prev === 'whisper' ? 'normal' : prev === 'normal' ? 'lounge' : 'whisper',
    );
    setShowVoiceRangeHint(true);
    window.setTimeout(() => setShowVoiceRangeHint(false), 2400);
  }, []);

  const cycleCameraView = useCallback(() => {
    setCameraView((prev) =>
      prev === 'isometric'
        ? 'third-person'
        : prev === 'third-person'
          ? 'overhead'
          : 'isometric',
    );
  }, []);

  const cycleIsoZoomPreset = useCallback(() => {
    setIsoZoomPreset((prev) =>
      prev === 'walk' ? 'close' : prev === 'close' ? 'fit' : 'walk',
    );
  }, []);

  // Desktop Controls: T (PTT), C (Chat), R (Voice Range / Rotate furniture), Z (Zoom), F (Follow), V (View), M (Menu), E (Enter), H (Dock)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        if (e.key === 'Escape') (e.target as HTMLElement).blur();
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 't' && !e.repeat) {
        startTalking();
      } else if (key === 'c') {
        e.preventDefault();
        setChatOpen(true);
        setChatFocusNonce((n) => n + 1);
      } else if (key === 'r') {
        if (placingCatalogId) {
          setPlacingRotationDeg((deg) => (deg + 90) % 360);
        } else if (selectedFurnitureId && canDecorateCurrentRoom) {
          world.rotatePlacedFurniture(isoRoomId, selectedFurnitureId);
        } else {
          cycleVoiceRange();
        }
      } else if (key === 'z') {
        cycleIsoZoomPreset();
      } else if (key === 'f') {
        setFollowCamera((f) => !f);
      } else if (key === 'v') {
        cycleCameraView();
      } else if (key === 'm') {
        setMenuOpen((o) => !o);
      } else if (key === 'h') {
        setDockCollapsed((c) => !c);
      } else if (key === 'e' && appMode === 'iso' && nearbyIsoPortal) {
        handleEnterIsoPortal(nearbyIsoPortal);
      } else if (e.key === 'Escape') {
        if (placingCatalogId) setPlacingCatalogId(null);
        else if (showWardrobe) setShowWardrobe(false);
        else if (menuOpen) setMenuOpen(false);
        else if (inspectedPeer) setInspectedPeer(null);
        else if (showBlueprint) setShowBlueprint(false);
        else if (selectedTarget) setSelectedTarget(null);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 't') {
        stopTalking();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    appMode,
    canDecorateCurrentRoom,
    cycleCameraView,
    cycleIsoZoomPreset,
    cycleVoiceRange,
    handleEnterIsoPortal,
    inspectedPeer,
    isoRoomId,
    menuOpen,
    nearbyIsoPortal,
    placingCatalogId,
    selectedFurnitureId,
    selectedTarget,
    showBlueprint,
    showWardrobe,
    startTalking,
    stopTalking,
    world,
  ]);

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

  const handleGoToMyLoft = () => {
    const loftId = world.assignedLoftId || world.ensureAssignedLoft();
    if (!loftId) return;
    setShowBlueprint(false);
    setMenuOpen(false);
    setAppMode('iso');
    enterIsoRoom(loftId, 0, 1.5);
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

  const selectedFurnitureObj = placedInCurrentRoom.find(
    (f) => f.instanceId === selectedFurnitureId,
  );

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#F4F3EE] select-none">
      {/* Three-Zone Top Bar Contract */}
      <header className="fixed top-0 left-0 right-0 z-20 h-14 px-5 flex items-center justify-between gap-8 bg-[#FFFFFF]/[0.97] border-b border-[#181A1F]/10">
        {/* Zone 1: Overlapping Pink/Blue Friendr Logo */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            handleSwitchMode('iso');
          }}
          className="flex items-center gap-2.5 text-base font-display font-bold tracking-tight text-[#181A1F] whitespace-nowrap shrink-0"
        >
          <span className="inline-flex items-center" aria-hidden="true">
            <span className="w-4 h-4 rounded-full bg-[#F28FB1]" />
            <span className="w-4 h-4 -ml-1.5 rounded-full bg-[#7ED0F5]/90" />
          </span>
          <span>Friendr</span>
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
            ISO World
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
            Tower View
          </button>
          <button
            type="button"
            onClick={() => setShowWardrobe(true)}
            className="py-1 border-b-2 border-transparent hover:text-[#181A1F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Wardrobe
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
            Blueprint
          </button>
        </nav>

        {/* Zone 3: 1 Primary CTA (My Assigned Loft L3+) */}
        <div className="flex items-center gap-4 shrink-0">
          <div className="hidden lg:flex items-center gap-2 text-xs text-[#525864] font-mono tabular-nums whitespace-nowrap">
            <span className="text-[#267AA8]">AURA {world.progression.aura}</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#6242BA]">{world.progression.yuanzi} YZ</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#8A6700]">{world.progression.tongbao} TB</span>
          </div>
          <button
            type="button"
            onClick={handleGoToMyLoft}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#181A1F] hover:bg-[#2B303A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            My Loft ({world.assignedLoftId || 'L3-R1'})
          </button>
        </div>
      </header>

      {/* Mobile compact mode switcher */}
      <div className="md:hidden fixed top-16 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 p-1 bg-[#FFFFFF]/[0.97] border border-[#181A1F]/12 rounded-lg shadow-sm">
        {(
          [
            ['iso', 'ISO'],
            ['building', 'Tower'],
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
          onClick={() => setShowWardrobe(true)}
          className="px-2.5 py-1 text-xs font-medium rounded-md text-[#4B525E] whitespace-nowrap"
        >
          Wardrobe
        </button>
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

      {/* Main 3D Viewport */}
      <main className="w-full h-full pt-14">
        {appMode === 'iso' ? (
          <IsoRoomViewport
            roomSpec={isoRoom}
            isLoftClaimed={world.claimedLoftsSet.has(isoRoom.id)}
            loadout={world.loadout}
            peersInRoom={world.peersInCurrentRoom}
            mutedIds={world.mutedIds}
            placedFurniture={placedInCurrentRoom}
            cameraView={cameraView}
            isoZoomPreset={isoZoomPreset}
            followCamera={followCamera}
            isTalking={isTalking}
            voiceRange={voiceRange}
            showVoiceRangeHint={showVoiceRangeHint}
            decorateMode={decorateMode}
            placingCatalogId={placingCatalogId}
            placingRotationDeg={placingRotationDeg}
            spawnRequest={isoSpawn}
            walkTargetPortal={walkTargetPortal}
            mobileMoveVec={mobileMoveVec}
            onEnterPortal={handleEnterIsoPortal}
            onNearbyPortalChange={setNearbyIsoPortal}
            onAvatarCoordsChange={(c) => {
              setAvatarCoords({ x: c.x, z: c.z });
              world.updateLocalTransform(c.x, c.z, c.yaw, c.isMoving);
            }}
            onSelectPeer={(peer) => setInspectedPeer(peer)}
            onPlaceFurnitureAt={(x, z) => {
              if (!placingCatalogId) return;
              const ok = world.placeFurnitureInRoom(
                isoRoomId,
                placingCatalogId,
                x,
                z,
                placingRotationDeg,
              );
              if (ok) setPlacingCatalogId(null);
            }}
            onSelectPlacedFurniture={(instanceId) => setSelectedFurnitureId(instanceId)}
          />
        ) : (
          <PromenadeViewport
            viewMode={appMode === 'floor' ? 'floor' : 'building'}
            activeFloor={activeFloor}
            cutawayAbove={cutawayAbove}
            explodedGap={explodedGap}
            claimedLofts={world.claimedLoftsSet}
            selectedLoftId={selectedLoftId}
            elevatorTargets={world.elevatorFloorMap}
            ridingElevatorId={null}
            cameraPreset={cameraPreset}
            walkSpawn={null}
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

      {/* Subtle Room Header Telemetry in ISO mode */}
      {appMode === 'iso' && !showBlueprint && (
        <div className="fixed top-[68px] left-5 z-10 pointer-events-none hidden sm:block">
          <p className="text-[11px] font-mono text-[#68707D]">
            {isoRoom.width}x{isoRoom.depth}u · Occupancy{' '}
            {formatOccupancy00(currentRoomOccupancy, isoRoom.capacity)} ·{' '}
            {world.roomPermissions[isoRoom.id]?.ownerName
              ? `Owner: ${world.roomPermissions[isoRoom.id].ownerName} (${world.roomPermissions[isoRoom.id].accessMode})`
              : 'Public Shell'}
          </p>
          <p className="font-display text-sm font-semibold text-[#181A1F]">
            {isoRoom.title}
          </p>
        </div>
      )}

      {/* Active Furniture Placement / Selection Floating Bar */}
      {appMode === 'iso' && (placingCatalogId || selectedFurnitureObj) && (
        <div className="fixed top-[70px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-3.5 py-2 bg-[#FFFFFF] border border-[#9D7CF4]/50 rounded-xl shadow-md text-xs">
          {placingCatalogId ? (
            <>
              <span className="font-medium text-[#181A1F]">
                Placing {FURNITURE_BY_ID[placingCatalogId]?.name} · Click floor
              </span>
              <button
                type="button"
                onClick={() => setPlacingRotationDeg((d) => (d + 90) % 360)}
                className="flex items-center gap-1 px-2 py-1 bg-[#F4F4EF] rounded cursor-pointer"
              >
                <RotateCw className="w-3 h-3" />
                <span>{placingRotationDeg}° (R)</span>
              </button>
              <button
                type="button"
                onClick={() => setPlacingCatalogId(null)}
                className="p-1 text-[#68707D] hover:text-[#181A1F] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </>
          ) : selectedFurnitureObj ? (
            <>
              <span className="font-medium text-[#181A1F]">
                {FURNITURE_BY_ID[selectedFurnitureObj.catalogId]?.name}
              </span>
              <button
                type="button"
                onClick={() => world.rotatePlacedFurniture(isoRoomId, selectedFurnitureObj.instanceId)}
                className="flex items-center gap-1 px-2 py-1 bg-[#F4F4EF] rounded cursor-pointer"
              >
                <RotateCw className="w-3 h-3" />
                <span>Rotate (R)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  world.removePlacedFurniture(isoRoomId, selectedFurnitureObj.instanceId);
                  setSelectedFurnitureId(null);
                }}
                className="flex items-center gap-1 px-2 py-1 bg-[#FCE8EF] text-[#B63D69] rounded cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>Store</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedFurnitureId(null)}
                className="p-1 text-[#68707D] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </>
          ) : null}
        </div>
      )}

      {/* Achievement & Permission Toasts */}
      {world.toastQueue.length > 0 && (
        <div className="fixed top-[68px] right-4 z-30 flex flex-col gap-1.5 pointer-events-none">
          {world.toastQueue.map((t) => (
            <div
              key={t.id}
              className={`px-3.5 py-2 rounded-xl bg-[#FFFFFF] border shadow-md max-w-xs ${
                t.tone === 'yellow'
                  ? 'border-[#EAB308]'
                  : t.tone === 'pink'
                    ? 'border-[#F28FB1]'
                    : t.tone === 'red'
                      ? 'border-[#E15B7C]'
                      : 'border-[#7ED0F5]'
              }`}
            >
              <p className="text-xs font-semibold text-[#181A1F]">{t.title}</p>
              <p className="text-[11px] text-[#5C6370]">{t.subtitle}</p>
            </div>
          ))}
        </div>
      )}

      {/* Public Chat & Push-to-Talk HUD */}
      {appMode === 'iso' && !showBlueprint && (
        <ChatHud
          roomTitle={isoRoom.title}
          messages={world.currentRoomMessages}
          chatOpen={chatOpen}
          focusNonce={chatFocusNonce}
          isTalking={isTalking}
          voiceRange={voiceRange}
          micLevel={micLevel}
          onToggleChat={() => setChatOpen((o) => !o)}
          onSendChat={(text) => world.sendRoomChat(isoRoomId, text)}
          onStartTalking={startTalking}
          onStopTalking={stopTalking}
          onCycleVoiceRange={cycleVoiceRange}
        />
      )}

      {/* Legacy Tower/Floor Inspector */}
      {appMode !== 'iso' && (
        <SpaceInspector
          target={selectedTarget}
          claimedLofts={world.claimedLoftsSet}
          elevatorTargets={world.elevatorFloorMap}
          isWalkMode={false}
          onClose={() => setSelectedTarget(null)}
          onDispatchElevator={(elId, stop) => world.dispatchElevator(elId, stop)}
          onToggleClaimLoft={(loftId) => world.claimSpecificLoft(loftId)}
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

      {/* Bottom Dock */}
      <ControlDock
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((c) => !c)}
        appMode={appMode}
        activeFloor={activeFloor}
        isoRoom={isoRoom}
        currentRoomOccupancy={currentRoomOccupancy}
        cameraView={cameraView}
        isoZoomPreset={isoZoomPreset}
        followCamera={followCamera}
        decorateMode={decorateMode}
        nearbyIsoPortal={nearbyIsoPortal}
        isCurrentLoftClaimed={world.claimedLoftsSet.has(isoRoom.id)}
        elevatorTargets={world.elevatorFloorMap}
        elevatorTransit={world.elevatorTransit}
        explodedGap={explodedGap}
        cutawayAbove={cutawayAbove}
        claimedCount={world.claimedLoftsSet.size}
        onSelectFloor={handleSelectFloor}
        onCycleCameraView={cycleCameraView}
        onCycleIsoZoomPreset={cycleIsoZoomPreset}
        onToggleFollowCamera={() => setFollowCamera((f) => !f)}
        onToggleDecorateMode={() => {
          setDecorateMode((d) => !d);
          setMenuTab('loft');
          setMenuOpen(true);
        }}
        onOpenMenu={() => setMenuOpen((o) => !o)}
        onWalkToIsoPortal={(portal) =>
          setWalkTargetPortal({ portal, nonce: Date.now() + Math.random() })
        }
        onEnterIsoPortalNow={handleEnterIsoPortal}
        onDispatchIsoElevator={(elId, stop) => world.dispatchElevator(elId, stop)}
        onToggleClaimLoft={(loftId) => world.claimSpecificLoft(loftId)}
        onChangeExplodedGap={setExplodedGap}
        onToggleCutaway={() => setCutawayAbove((c) => !c)}
        onJumpToWing={handleJumpToWing}
        onMobileMove={setMobileMoveVec}
      />

      {/* Peer Inspect Card */}
      {inspectedPeer && (
        <PlayerInspectCard
          peer={inspectedPeer}
          isFriend={world.friends.includes(inspectedPeer.id)}
          isMuted={world.mutedIds.includes(inspectedPeer.id)}
          onToggleFriend={() => world.toggleFriend(inspectedPeer.id)}
          onOpenDm={() => {
            setDmTargetPeerId(inspectedPeer.id);
            setMenuTab('people');
            setMenuOpen(true);
            setInspectedPeer(null);
          }}
          onToggleMute={() => world.toggleMute(inspectedPeer.id)}
          onBlock={() => {
            world.toggleBlock(inspectedPeer.id, inspectedPeer.loadout.displayName);
            setInspectedPeer(null);
          }}
          onReport={(reason) =>
            world.submitReport(inspectedPeer.id, inspectedPeer.loadout.displayName, reason)
          }
          onClose={() => setInspectedPeer(null)}
        />
      )}

      {/* Friendr Slide-Over Menu (M) */}
      {menuOpen && (
        <FriendrMenuDrawer
          activeTab={menuTab}
          onChangeTab={setMenuTab}
          sessionId={world.sessionId}
          loadout={world.loadout}
          progression={world.progression}
          assignedLoftId={world.assignedLoftId}
          currentRoom={isoRoom}
          roomPermissions={world.roomPermissions}
          ownedFurnitureIds={world.ownedFurnitureIds}
          placedInCurrentRoom={placedInCurrentRoom}
          placingCatalogId={placingCatalogId}
          canDecorateCurrentRoom={canDecorateCurrentRoom}
          allPeers={world.allOtherPeers}
          friends={world.friends}
          mutedIds={world.mutedIds}
          directMessages={world.directMessages}
          reports={world.reports}
          dmTargetPeerId={dmTargetPeerId}
          onSelectDmPeer={setDmTargetPeerId}
          onGoToAssignedLoft={handleGoToMyLoft}
          onSetRoomAccessMode={world.setRoomAccessMode}
          onBuyFurniture={world.buyFurnitureItem}
          onStartPlaceFurniture={(cid) => {
            setDecorateMode(Boolean(cid));
            setPlacingCatalogId(cid);
            if (cid) setMenuOpen(false);
          }}
          onRotatePlaced={(instId) => world.rotatePlacedFurniture(isoRoomId, instId)}
          onRemovePlaced={(instId) => world.removePlacedFurniture(isoRoomId, instId)}
          onClearRoom={() => world.clearRoomFurniture(isoRoomId)}
          onClaimDailyStreak={world.claimDailyStreak}
          onToggleVerified={world.toggleVerified}
          onOpenWardrobe={() => {
            setMenuOpen(false);
            setShowWardrobe(true);
          }}
          onSendDm={world.sendDirectMessage}
          onToggleFriend={world.toggleFriend}
          onToggleMute={world.toggleMute}
          onToggleBlock={world.toggleBlock}
          onInspectPeer={(p) => {
            setMenuOpen(false);
            setInspectedPeer(p);
          }}
          onClose={() => setMenuOpen(false)}
        />
      )}

      {/* Wardrobe Fashion-Doll Studio */}
      {showWardrobe && (
        <WardrobeModal
          loadout={world.loadout}
          onUpdateLoadout={world.updateLoadout}
          onClose={() => setShowWardrobe(false)}
        />
      )}

      {/* Synchronized 2D Blueprint Sheet */}
      {showBlueprint && (
        <BlueprintSheet
          activeFloor={appMode === 'iso' ? isoRoom.floorId : activeFloor}
          claimedLofts={world.claimedLoftsSet}
          elevatorTargets={world.elevatorFloorMap}
          walkCoords={appMode === 'iso' && isoRoom.kind === 'concourse' ? avatarCoords : null}
          onSelectFloor={(fid) => handleSelectFloor(fid)}
          onInspectTarget={handleInspectToRoom}
          onClose={() => setShowBlueprint(false)}
        />
      )}
    </div>
  );
}
