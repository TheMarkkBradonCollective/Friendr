import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bell, CheckCircle2, Coins, DoorOpen, Edit3, Menu, Settings2 } from 'lucide-react';
import {
  AppScreen,
  AvatarEmoteId,
  CameraViewMode,
  ContextualInteraction,
  IsoZoomPreset,
  PeerAvatarState,
  PlayerBuildingRecord,
  SocialSubView,
  VoiceRangeMode,
  formatOccupancy00,
} from './data/friendrTypes';
import { hasBuildingPermission } from './data/buildingEngine';
import { FURNITURE_BY_ID } from './data/furnitureCatalog';
import { ELEVATORS, FloorId } from './data/promenadeSpec';
import { RoomPortal, getRoomShell } from './data/roomShells';
import { useFriendrWorld } from './state/useFriendrWorld';
import { AuthViews } from './components/AuthViews';
import { BuildModeBar } from './components/BuildModeBar';
import { BuildingManagementModal } from './components/BuildingManagementModal';
import { ChatHud } from './components/ChatHud';
import { ContextualInteractionMenu } from './components/ContextualInteractionMenu';
import { ControlDock } from './components/ControlDock';
import { CreateBuildingWizard } from './components/CreateBuildingWizard';
import { DeparturePortalModal, DepartureTab } from './components/DeparturePortalModal';
import { ElevatorPanel } from './components/ElevatorPanel';
import { EmoteMenu } from './components/EmoteMenu';
import { FriendrMenuDrawer, MenuTab } from './components/FriendrMenuDrawer';
import { GameLoadingScreen } from './components/GameLoadingScreen';
import { GiftOfferBanner } from './components/GiftOfferBanner';
import { InventoryHotbar, buildHotbarSlots } from './components/InventoryHotbar';
import { IsoRoomViewport } from './components/IsoRoomViewport';
import { PlayerInspectCard } from './components/PlayerInspectCard';
import { RoomInfoModal } from './components/RoomInfoModal';
import { SettingsPanel } from './components/SettingsPanel';
import { SocialDashboardApp } from './components/SocialDashboardApp';
import { SurvivalMetersHud, hasAnyVisibleSurvivalMeter } from './components/SurvivalMetersHud';
import { UniversalBuildingEditor } from './components/UniversalBuildingEditor';
import { WardrobeModal } from './components/WardrobeModal';

export default function App() {

  // Room & Camera State
  const [isoRoomId, setIsoRoomId] = useState<string>('L1');
  const [pendingEntryRoomId, setPendingEntryRoomId] = useState<string>('L1');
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
  const [mobileMoveVec, setMobileMoveVec] = useState<{ x: number; z: number }>({ x: 0, z: 0 });

  // World & Auth State (VIEW 01 Welcome Screen is always the first landing page on load)
  const [appScreen, setAppScreen] = useState<AppScreen>('welcome');
  const [upgradingGuest, setUpgradingGuest] = useState<boolean>(false);
  const [socialSubView, setSocialSubView] = useState<SocialSubView>('overview');
  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(false);
  const [showRoomInfo, setShowRoomInfo] = useState<boolean>(false);

  const world = useFriendrWorld(isoRoomId, appScreen === 'game');

  // Social / Menu / Wardrobe / Chat / Voice / Build UI State
  const [showWardrobe, setShowWardrobe] = useState<boolean>(false);
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [menuTab, setMenuTab] = useState<MenuTab>('profile');
  const [dmTargetPeerId, setDmTargetPeerId] = useState<string | null>(null);
  const [inspectedPeer, setInspectedPeer] = useState<PeerAvatarState | null>(null);
  const [contextualInteraction, setContextualInteraction] =
    useState<ContextualInteraction | null>(null);

  const [chatOpen, setChatOpen] = useState<boolean>(false);
  const [chatFocusNonce, setChatFocusNonce] = useState<number>(0);

  const [isTalking, setIsTalking] = useState<boolean>(false);
  const [selfMuted, setSelfMuted] = useState<boolean>(false);
  const [listenMuted, setListenMuted] = useState<boolean>(false);
  const [voiceRange, setVoiceRange] = useState<VoiceRangeMode>(
    world.settings.voice.defaultRange || 'normal',
  );
  const [showVoiceRangeHint, setShowVoiceRangeHint] = useState<boolean>(false);
  const [micLevel, setMicLevel] = useState<number>(0);

  const [decorateMode, setDecorateMode] = useState<boolean>(false);
  const [showPlacementGrid, setShowPlacementGrid] = useState<boolean>(true);
  const [placingCatalogId, setPlacingCatalogId] = useState<string | null>(null);
  const [movingInstanceId, setMovingInstanceId] = useState<string | null>(null);
  const [placingRotationDeg, setPlacingRotationDeg] = useState<number>(0);
  const [selectedFurnitureId, setSelectedFurnitureId] = useState<string | null>(null);
  const [selectedHotbarSlot, setSelectedHotbarSlot] = useState<number | null>(null);
  const [openHotbarPopupSlot, setOpenHotbarPopupSlot] = useState<number | null>(null);
  const [showDepartureModal, setShowDepartureModal] = useState<boolean>(false);
  const [departureInitialTab, setDepartureInitialTab] = useState<DepartureTab>('public');
  const [showCreateBuildingWizard, setShowCreateBuildingWizard] = useState<boolean>(false);
  const [buildingEditorOpen, setBuildingEditorOpen] = useState<boolean>(false);
  const [managingBuildingId, setManagingBuildingId] = useState<string | null>(null);
  const [sitTarget, setSitTarget] = useState<{
    x: number;
    z: number;
    yaw: number;
    nonce: number;
  } | null>(null);
  const [activeEmote, setActiveEmote] = useState<AvatarEmoteId | null>(null);
  const [emoteStartedAt, setEmoteStartedAt] = useState<number>(0);
  const [emoteMenuPos, setEmoteMenuPos] = useState<{ x: number; y: number } | null>(null);
  const localPosRef = useRef<{ x: number; z: number }>({ x: 0, z: -30 });

  const isoRoom = useMemo(
    () => getRoomShell(isoRoomId, world.elevatorFloorMap, world.playerBuildings),
    [isoRoomId, world.elevatorFloorMap, world.playerBuildings],
  );
  const currentRoomOccupancy = world.getRoomOccupancy(isoRoomId);
  const placedInCurrentRoom = world.roomFurniture[isoRoomId] || [];
  const canDecorateCurrentRoom = world.canPlaceFurnitureInRoom(isoRoomId);
  const hasVisibleMeters = hasAnyVisibleSurvivalMeter(world.survivalMeters);
  const currentElevatorSpec = useMemo(
    () =>
      isoRoom.kind === 'elevator'
        ? ELEVATORS.find((e) => `ELEV-${e.id}` === isoRoom.id) || null
        : null,
    [isoRoom.id, isoRoom.kind],
  );

  useEffect(() => {
    world.updateLocalVoice(isTalking && !selfMuted, voiceRange);
  }, [isTalking, selfMuted, voiceRange, world.updateLocalVoice]);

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
    if (!world.activeRoomCommRights.canSpeak) {
      world.pushToast(
        'Speaking Restricted',
        world.activeRoomCommRights.voiceReason || 'Speaking is restricted in this room.',
        'pink',
      );
      return;
    }
    if (selfMuted) {
      world.pushToast('Microphone Muted', 'Unmute yourself in Voice HUD to speak.', 'pink');
      return;
    }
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
      // Fallback when mic permission is unavailable
    }
    setMicLevel(0.62);
  }, [selfMuted, world]);

  useEffect(() => () => stopTalking(), [stopTalking]);

  // Immediately stop mic if room host revokes or temporary speaking right expires
  useEffect(() => {
    if (isTalking && !world.activeRoomCommRights.canSpeak) {
      stopTalking();
    }
  }, [isTalking, stopTalking, world.activeRoomCommRights.canSpeak]);

  const enterIsoRoom = useCallback(
    (targetRoomId: string, spawnX: number, spawnZ: number) => {
      const check = world.canEnterRoom(targetRoomId);
      if (!check.allowed) {
        world.pushToast('Entry Restricted', check.reason || 'Room access denied.', 'red');
        return;
      }
      setIsoRoomId(targetRoomId);
      setIsoSpawn({ x: spawnX, z: spawnZ, nonce: Date.now() + Math.random() });
      world.savePlayerLocation(targetRoomId, spawnX, spawnZ);
      setNearbyIsoPortal(null);
      setWalkTargetPortal(null);
      setPlacingCatalogId(null);
      setMovingInstanceId(null);
      setSelectedFurnitureId(null);
      setOpenHotbarPopupSlot(null);
      setContextualInteraction(null);
      setEmoteMenuPos(null);
      setActiveEmote(null);
      world.updateLocalEmote(null, 0);
      setSitTarget(null);
      setShowRoomInfo(false);
      if (!targetRoomId.startsWith('BLDG-')) {
        setBuildingEditorOpen(false);
      }
    },
    [world],
  );

  // Safe evacuation back to Main Lobby (L1) when an owner takes a LIVE building offline or deletes it
  useEffect(() => {
    const sig = world.evacuationSignal;
    if (!sig) return;
    if (world.activePlayerBuilding && world.activePlayerBuilding.id === sig.buildingId) {
      setBuildingEditorOpen(false);
      setDecorateMode(false);
      setIsoRoomId('L1');
      setIsoSpawn({ x: 0, z: -32, nonce: Date.now() + Math.random() });
      world.savePlayerLocation('L1', 0, -32);
      world.pushToast('Returned to Main Lobby', sig.reason, 'blue');
    }
    world.clearEvacuationSignal();
  }, [world]);

  const handleVisitPlayerBuilding = useCallback(
    (building: PlayerBuildingRecord) => {
      const mainSpace = building.spaces[0];
      if (!mainSpace) return;
      const check = world.canEnterRoom(mainSpace.id);
      if (!check.allowed) {
        world.pushToast('Cannot Enter Building', check.reason || 'Access restricted.', 'red');
        return;
      }
      world.recordBuildingVisit(building.id);
      enterIsoRoom(mainSpace.id, 0, Math.max(-mainSpace.depth / 2 + 2.2, mainSpace.depth / 2 - 2.6));
    },
    [enterIsoRoom, world],
  );

  const handleEditPlayerBuilding = useCallback(
    (building: PlayerBuildingRecord, forceOfflineFirst: boolean) => {
      if (forceOfflineFirst && building.status === 'LIVE') {
        const ok = world.takeBuildingOfflineForEditing(building.id, 'BUILDING');
        if (!ok) return;
      }
      const mainSpace = building.spaces[0];
      if (!mainSpace) return;
      enterIsoRoom(mainSpace.id, 0, 0);
      setBuildingEditorOpen(true);
    },
    [enterIsoRoom, world],
  );

  const handleCallElevator = useCallback(
    (elevatorId: string, floorId: FloorId) => {
      const currentLiftFloor = world.elevatorFloorMap[elevatorId] || 'LL';
      const tr = world.elevatorTransit[elevatorId];
      if (tr?.isMoving) {
        world.pushToast(
          `Lift ${elevatorId} En Route`,
          `Currently passing ${currentLiftFloor} on the way to ${tr.targetFloorId || floorId}.`,
          'blue',
        );
        return;
      }
      if (currentLiftFloor === floorId) {
        if (!tr?.doorsOpen) {
          world.openElevatorDoors(elevatorId);
        }
        return;
      }
      world.dispatchElevator(elevatorId, floorId);
      world.pushToast(
        `Calling Lift ${elevatorId}`,
        `Dispatched from ${currentLiftFloor} to ${floorId}. Double-tap once doors open.`,
        'pink',
      );
    },
    [world],
  );

  const handleEnterIsoPortal = useCallback(
    (portal: RoomPortal) => {
      if (portal.isElevator && portal.elevatorId) {
        const tr = world.elevatorTransit[portal.elevatorId];
        if (isoRoomId.startsWith('ELEV-')) {
          if (tr?.isMoving) {
            world.pushToast(
              `Lift ${portal.elevatorId} Moving`,
              'Wait until the elevator arrives and the doors open.',
              'blue',
            );
            return;
          }
          if (!tr?.doorsOpen) {
            world.openElevatorDoors(portal.elevatorId);
            return;
          }
        } else {
          const liftFloor = world.elevatorFloorMap[portal.elevatorId] || 'LL';
          const isHereAndOpen =
            liftFloor === isoRoom.floorId && !tr?.isMoving && Boolean(tr?.doorsOpen);
          if (!isHereAndOpen) {
            handleCallElevator(portal.elevatorId, isoRoom.floorId);
            return;
          }
        }
      }
      enterIsoRoom(portal.targetRoomId, portal.spawnX, portal.spawnZ);
    },
    [enterIsoRoom, handleCallElevator, isoRoom.floorId, isoRoomId, world],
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

  const hotbarSlots = useMemo(
    () => buildHotbarSlots(world.ownedFurnitureIds),
    [world.ownedFurnitureIds],
  );

  const findNearestPeerInRoom = useCallback((): PeerAvatarState | null => {
    const blocked = new Set(world.blockedIds);
    const lp = localPosRef.current;
    let best: PeerAvatarState | null = null;
    let bestD2 = Infinity;
    for (const peer of world.peersInCurrentRoom) {
      if (blocked.has(peer.id)) continue;
      const d2 = (peer.x - lp.x) ** 2 + (peer.z - lp.z) ** 2;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = peer;
      }
    }
    return best;
  }, [world.blockedIds, world.peersInCurrentRoom]);

  const nearestPeerForPopup =
    openHotbarPopupSlot !== null ? findNearestPeerInRoom() : null;

  const handleTapHotbarSlot = useCallback(
    (slotIndex: number, catalogId: string | null) => {
      if (!catalogId) {
        setOpenHotbarPopupSlot(null);
        setPlacingCatalogId(null);
        setMovingInstanceId(null);
        setSelectedHotbarSlot((prev) => (prev === slotIndex ? null : slotIndex));
        return;
      }

      setSelectedHotbarSlot(slotIndex);
      setOpenHotbarPopupSlot((prev) => (prev === slotIndex ? null : slotIndex));
    },
    [],
  );

  const handleUseHotbarItem = useCallback(
    (slotIndex: number, catalogId: string) => {
      const item = FURNITURE_BY_ID[catalogId];
      setOpenHotbarPopupSlot(null);
      if (item?.consumable) {
        world.useConsumableItem(catalogId);
        setPlacingCatalogId(null);
        setMovingInstanceId(null);
        setSelectedHotbarSlot(null);
        return;
      }
      if (canDecorateCurrentRoom) {
        setMovingInstanceId(null);
        if (placingCatalogId === catalogId) {
          setPlacingCatalogId(null);
          setSelectedHotbarSlot(null);
        } else {
          setPlacingCatalogId(catalogId);
          setSelectedHotbarSlot(slotIndex);
          if (item) {
            world.pushToast(
              `Placing ${item.name}`,
              'Tap anywhere on the floor to place it.',
              'blue',
            );
          }
        }
      } else {
        setPlacingCatalogId(null);
        setMovingInstanceId(null);
        setSelectedHotbarSlot(slotIndex);
        if (item) {
          world.pushToast(
            `Using ${item.name}`,
            'Equipped in hand · Visit your loft to place it.',
            'blue',
          );
        }
      }
    },
    [canDecorateCurrentRoom, placingCatalogId, world],
  );

  const handleGiveHotbarItem = useCallback(
    (_slotIndex: number, catalogId: string) => {
      setOpenHotbarPopupSlot(null);
      const nearest = findNearestPeerInRoom();
      if (!nearest) {
        world.pushToast(
          'No Player Nearby',
          'Walk near another player in this room to give them an item.',
          'blue',
        );
        return;
      }
      const ok = world.giveFurnitureItem(catalogId, nearest);
      if (ok && placingCatalogId === catalogId) {
        setPlacingCatalogId(null);
        setSelectedHotbarSlot(null);
      }
    },
    [findNearestPeerInRoom, placingCatalogId, world],
  );

  // Desktop Controls: T (PTT), C (Chat), R (Voice Range / Rotate furniture), Z (Zoom), F (Follow), V (View), M (Menu), E (Enter)
  useEffect(() => {
    if (appScreen !== 'game') return;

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
      } else if (key >= '1' && key <= '6') {
        const slotIdx = Number(key) - 1;
        const slot = hotbarSlots[slotIdx];
        handleTapHotbarSlot(slotIdx, slot ? slot.catalogId : null);
      } else if (key === 'm') {
        setMenuOpen((o) => !o);
      } else if (key === 'e') {
        if (nearbyIsoPortal) {
          if (nearbyIsoPortal.isDepartureGateway) {
            setDepartureInitialTab('public');
            setShowDepartureModal(true);
          } else if (!nearbyIsoPortal.isElevator) {
            setWalkTargetPortal({ portal: nearbyIsoPortal, nonce: Date.now() });
          } else {
            handleEnterIsoPortal(nearbyIsoPortal);
          }
        } else if (sitTarget) {
          setSitTarget(null);
        } else {
          // Desktop E also interacts with the nearest chair/furniture object within reach
          const lp = localPosRef.current;
          let bestItem = null as (typeof placedInCurrentRoom)[number] | null;
          let bestD2 = 3.2 * 3.2;
          for (const item of placedInCurrentRoom) {
            const d2 = (item.x - lp.x) ** 2 + (item.z - lp.z) ** 2;
            if (d2 < bestD2) {
              bestD2 = d2;
              bestItem = item;
            }
          }
          if (bestItem) {
            const cat = FURNITURE_BY_ID[bestItem.catalogId];
            if (cat?.category === 'Seating') {
              setSitTarget({
                x: bestItem.x,
                z: bestItem.z,
                yaw: ((bestItem.rotationDeg || 0) * Math.PI) / 180,
                nonce: Date.now(),
              });
            } else {
              world.pushToast(cat?.name || 'Object', 'Interacted with object in room.', 'blue');
            }
          } else {
            // Desktop E opens/toggles self Emote Menu when not near a door or furniture item
            setEmoteMenuPos((prev) =>
              prev
                ? null
                : {
                    x: Math.round(window.innerWidth * 0.5),
                    y: Math.round(window.innerHeight * 0.45),
                  },
            );
          }
        }
      } else if (e.key === 'Escape') {
        if (openHotbarPopupSlot !== null) setOpenHotbarPopupSlot(null);
        else if (showCreateBuildingWizard) setShowCreateBuildingWizard(false);
        else if (managingBuildingId) setManagingBuildingId(null);
        else if (showDepartureModal) setShowDepartureModal(false);
        else if (buildingEditorOpen) setBuildingEditorOpen(false);
        else if (emoteMenuPos) setEmoteMenuPos(null);
        else if (contextualInteraction) setContextualInteraction(null);
        else if (movingInstanceId) setMovingInstanceId(null);
        else if (placingCatalogId) {
          setPlacingCatalogId(null);
          setSelectedHotbarSlot(null);
        }
        else if (showSettingsModal) setShowSettingsModal(false);
        else if (showRoomInfo) setShowRoomInfo(false);
        else if (showWardrobe) setShowWardrobe(false);
        else if (menuOpen) setMenuOpen(false);
        else if (inspectedPeer) setInspectedPeer(null);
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
    appScreen,
    canDecorateCurrentRoom,
    contextualInteraction,
    cycleCameraView,
    cycleIsoZoomPreset,
    cycleVoiceRange,
    emoteMenuPos,
    handleEnterIsoPortal,
    handleTapHotbarSlot,
    hotbarSlots,
    inspectedPeer,
    isTalking,
    isoRoomId,
    menuOpen,
    movingInstanceId,
    nearbyIsoPortal,
    openHotbarPopupSlot,
    placedInCurrentRoom,
    placingCatalogId,
    selectedFurnitureId,
    showRoomInfo,
    showSettingsModal,
    showWardrobe,
    sitTarget,
    startTalking,
    stopTalking,
    world,
  ]);

  const handleGoToMyLoft = () => {
    const loftId = world.assignedLoftId || world.ensureAssignedLoft();
    if (!loftId) return;
    setMenuOpen(false);
    enterIsoRoom(loftId, 0, 1.5);
  };

  const openMenuTo = (tab: MenuTab) => {
    setMenuTab(tab);
    setMenuOpen(true);
  };

  const launchWorldToRoom = useCallback(
    (targetRoomId?: string) => {
      const nextId = targetRoomId || isoRoomId || 'L1';
      setPendingEntryRoomId(nextId);
      setAppScreen('loading');
    },
    [isoRoomId],
  );

  const renderSettingsModal = () =>
    showSettingsModal ? (
      <SettingsPanel
        mode="modal"
        username={world.loadout.displayName}
        handle={world.loadout.handle}
        email={world.email}
        isGuest={world.isGuest}
        ageTier={world.ageTier}
        blockedIds={world.blockedIds}
        allPeers={world.allOtherPeers}
        settings={world.settings}
        onUpdateSettings={world.updateSettings}
        onUnblock={world.toggleBlock}
        onSignOut={() => {
          setShowSettingsModal(false);
          setMenuOpen(false);
          setUpgradingGuest(false);
          world.signOut();
          setAppScreen('welcome');
        }}
        onDeleteAccount={() => {
          setShowSettingsModal(false);
          setMenuOpen(false);
          setUpgradingGuest(false);
          world.requestAccountDeletion();
          setAppScreen('welcome');
        }}
        onClose={() => setShowSettingsModal(false)}
      />
    ) : null;

  // VIEWS 01–04: Welcome, Sign In, Create Account, Guest Access
  if (
    appScreen === 'welcome' ||
    appScreen === 'signin' ||
    appScreen === 'signup' ||
    appScreen === 'guest'
  ) {
    return (
      <div className="h-screen w-screen overflow-y-auto overflow-x-hidden bg-[#FFFFFF]">
        <AuthViews
          screen={appScreen}
          isUpgradingGuest={upgradingGuest}
          onCancelUpgrade={() => {
            setUpgradingGuest(false);
            setAppScreen('dashboard');
          }}
          onNavigate={(next) => {
            if (next !== 'signup') setUpgradingGuest(false);
            setAppScreen(next);
          }}
          onOpenSettings={() => setShowSettingsModal(true)}
          checkUsernameAvailable={world.checkUsernameAvailable}
          onSignIn={world.signInAccount}
          onCreateAccount={(params) => {
            if (upgradingGuest) {
              const res = world.upgradeGuestToAccount(params);
              if (res.ok) setUpgradingGuest(false);
              return res;
            }
            return world.createNewAccount(params);
          }}
          onEnterAsGuest={world.enterAsGuest}
        />
        {renderSettingsModal()}
      </div>
    );
  }

  // VIEW 05: Full-screen Character Creation
  if (appScreen === 'character-create') {
    return (
      <div className="h-screen w-screen overflow-hidden bg-[#FFFFFF]">
        <WardrobeModal
          mode="page"
          loadout={world.loadout}
          savedOutfits={world.savedOutfits}
          onUpdateLoadout={world.updateLoadout}
          onSaveOutfit={world.saveCurrentOutfit}
          onApplySavedOutfit={world.applySavedOutfit}
          onDeleteSavedOutfit={world.deleteSavedOutfit}
          onClose={() => setAppScreen('dashboard')}
        />
      </div>
    );
  }

  // VIEW 06–11 & 25–35: Main Social Dashboard Application
  if (appScreen === 'dashboard') {
    return (
      <div className="h-screen w-screen overflow-y-auto overflow-x-hidden bg-[#FAFAF7]">
        <SocialDashboardApp
          subView={socialSubView}
          onChangeSubView={setSocialSubView}
          sessionId={world.sessionId}
          isGuest={world.isGuest}
          ageTier={world.ageTier}
          email={world.email}
          loadout={world.loadout}
          bio={world.bio}
          progression={world.progression}
          assignedLoftId={world.assignedLoftId}
          freeRoomsCount={world.freeRoomsCount}
          lobbyQueuePosition={world.lobbyQueuePosition}
          ownedFurnitureIds={world.ownedFurnitureIds}
          friends={world.friends}
          friendRequests={world.friendRequests}
          blockedIds={world.blockedIds}
          mutedIds={world.mutedIds}
          directMessages={world.directMessages}
          notifications={world.notifications}
          unreadNotificationCount={world.unreadNotificationCount}
          transactions={world.transactions}
          activityLogs={world.activityLogs}
          reports={world.reports}
          settings={world.settings}
          allPeers={world.allOtherPeers}
          searchablePlayers={world.searchablePlayers}
          onEnterWorld={(roomId) => launchWorldToRoom(roomId)}
          onOpenCharacterEdit={() => setAppScreen('character-create')}
          onUpgradeAccount={() => {
            setUpgradingGuest(true);
            setAppScreen('signup');
          }}
          onUpdateBio={world.updateBio}
          onClaimDailyStreak={world.claimDailyStreak}
          onToggleVerified={world.toggleVerified}
          onBuyFurniture={world.buyFurnitureItem}
          onSendDm={world.sendDirectMessage}
          onSendFriendRequest={world.sendFriendRequest}
          onRespondFriendRequest={world.respondFriendRequest}
          onToggleFriend={world.toggleFriend}
          onToggleMute={world.toggleMute}
          onToggleBlock={world.toggleBlock}
          onSubmitReport={world.submitReport}
          onMarkNotificationRead={world.markNotificationRead}
          onMarkAllNotificationsRead={world.markAllNotificationsRead}
          onUpdateSettings={world.updateSettings}
          onSignOut={() => {
            setUpgradingGuest(false);
            world.signOut();
            setAppScreen('welcome');
          }}
          onDeleteAccount={() => {
            setUpgradingGuest(false);
            world.requestAccountDeletion();
            setAppScreen('welcome');
          }}
        />
      </div>
    );
  }

  // VIEW 12: Game Loading Screen
  if (appScreen === 'loading') {
    return (
      <div className="h-screen w-screen overflow-y-auto overflow-x-hidden bg-[#FFFFFF]">
        <GameLoadingScreen
          username={world.loadout.displayName}
          assignedLoftId={world.assignedLoftId}
          onComplete={() => {
            const resolved = world.resolveEntryLocation(pendingEntryRoomId);
            enterIsoRoom(resolved.roomId, resolved.x, resolved.z);
            setAppScreen('game');
          }}
        />
      </div>
    );
  }

  // VIEWS 13–24 & 32: Live 3D Friendr Promenade World
  return (
    <div
      className={`relative w-screen h-screen overflow-hidden bg-[#F4F3EE] select-none ${
        world.settings.accessibility.largerText ? 'text-[15px]' : ''
      }`}
    >
      {/* Main 3D Playable World Viewport — Full-Bleed */}
      <main className="w-full h-full">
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
          isTalking={isTalking && !selfMuted}
          voiceRange={voiceRange}
          showVoiceRangeHint={showVoiceRangeHint}
          decorateMode={decorateMode}
          showPlacementGrid={showPlacementGrid}
          placingCatalogId={placingCatalogId}
          movingInstanceId={movingInstanceId}
          placingRotationDeg={placingRotationDeg}
          sitTarget={sitTarget}
          spawnRequest={isoSpawn}
          walkTargetPortal={walkTargetPortal}
          mobileMoveVec={mobileMoveVec}
          elevatorFloorMap={world.elevatorFloorMap}
          elevatorTransit={world.elevatorTransit}
          doorTransitEvents={world.doorTransitEvents}
          activeEmote={activeEmote}
          emoteStartedAt={emoteStartedAt}
          onCallElevator={handleCallElevator}
          onEnterPortal={handleEnterIsoPortal}
          canEnterPortal={(portal) => world.canEnterRoom(portal.targetRoomId)}
          onPortalBlocked={(portal, reason) => world.pushToast(portal.label, reason, 'red')}
          onDoorTransit={world.notifyDoorTransit}
          onDoubleTapSelf={(x, y) => {
            setContextualInteraction(null);
            setEmoteMenuPos({ x, y });
          }}
          onClearEmote={() => {
            setActiveEmote(null);
            world.updateLocalEmote(null, 0);
          }}
          onNearbyPortalChange={setNearbyIsoPortal}
          onAvatarCoordsChange={(c) => {
            localPosRef.current = { x: c.x, z: c.z };
            world.updateLocalTransform(c.x, c.z, c.yaw, c.isMoving, Boolean(c.isSitting));
            if (!c.isMoving) {
              world.savePlayerLocation(isoRoomId, c.x, c.z);
            }
          }}
          onSelectPeer={(peer) => setInspectedPeer(peer)}
          onContextualInteract={(interaction) => {
            if (interaction.kind === 'furniture' && interaction.furnitureInstanceId) {
              setSelectedFurnitureId(interaction.furnitureInstanceId);
            }
            setContextualInteraction(interaction);
          }}
          onStandUp={() => setSitTarget(null)}
          onPlaceFurnitureAt={(x, z) => {
            if (!placingCatalogId) return;
            const ok = world.placeFurnitureInRoom(
              isoRoomId,
              placingCatalogId,
              x,
              z,
              placingRotationDeg,
            );
            if (ok) {
              setPlacingCatalogId(null);
              setSelectedHotbarSlot(null);
            }
          }}
          onMoveFurnitureAt={(instanceId, x, z) => {
            world.moveFurnitureInRoom(isoRoomId, instanceId, x, z);
            setMovingInstanceId(null);
          }}
          onSelectPlacedFurniture={(instanceId) => setSelectedFurnitureId(instanceId)}
          survivalMeters={world.survivalMeters}
          onOpenDepartureMenu={() => {
            setDepartureInitialTab('public');
            setShowDepartureModal(true);
          }}
        />
      </main>

      {/* VIEW 13 Top-Left Minimal HUD: Player Identity + Room Occupancy (00/00) */}
      <div className="fixed top-3 left-3 z-20 flex items-center gap-1 p-1 bg-[#FFFFFF]/[0.96] border border-[#181A1F]/12 rounded-xl shadow-sm max-w-[calc(100vw-196px)] sm:max-w-[440px]">
        <button
          type="button"
          onClick={() => openMenuTo('profile')}
          title="Player Profile"
          className="min-h-[34px] flex items-center gap-2 px-2 rounded-lg hover:bg-[#F4F4EF] transition-colors min-w-0 cursor-pointer"
        >
          <span
            className="w-6 h-6 rounded-full border border-[#181A1F]/15 flex items-center justify-center font-display text-[10px] font-bold text-[#181A1F] shrink-0"
            style={{ backgroundColor: world.loadout.accentColor || '#F28FB1' }}
          >
            {world.loadout.displayName.slice(0, 2).toUpperCase()}
          </span>
          <span className="text-xs font-semibold text-[#181A1F] truncate max-w-[84px] sm:max-w-[120px]">
            {world.loadout.displayName}
          </span>
          {world.progression.verified && (
            <CheckCircle2 className="w-3.5 h-3.5 text-[#2BA866] shrink-0" />
          )}
        </button>

        <span className="w-px h-5 bg-[#181A1F]/10 shrink-0" aria-hidden="true" />

        <button
          type="button"
          onClick={() => setShowRoomInfo(true)}
          title="Room Info & Occupancy"
          className="min-h-[34px] flex items-center gap-1.5 px-2 rounded-lg hover:bg-[#F4F4EF] transition-colors min-w-0 cursor-pointer"
        >
          <span className="hidden sm:inline text-xs font-medium text-[#525864] truncate max-w-[150px]">
            {isoRoom.title}
          </span>
          <span className="text-xs font-mono font-semibold text-[#6242BA] tabular-nums whitespace-nowrap shrink-0">
            {formatOccupancy00(currentRoomOccupancy, isoRoom.capacity)}
          </span>
        </button>
      </div>

      {/* VIEW 13 Top-Right Minimal HUD: Currency + Notifications + Menu (M) */}
      <div className="fixed top-3 right-3 z-20 flex items-center gap-1 p-1 bg-[#FFFFFF]/[0.96] border border-[#181A1F]/12 rounded-xl shadow-sm">
        <button
          type="button"
          onClick={() => {
            setSocialSubView('wallet');
            setAppScreen('dashboard');
          }}
          title="Currency Wallet"
          className="min-h-[34px] flex items-center gap-2 px-2 rounded-lg hover:bg-[#F4F4EF] text-xs font-mono tabular-nums whitespace-nowrap cursor-pointer"
        >
          <span className="font-semibold text-[#6242BA]">
            {world.progression.yuanzi.toLocaleString()} YZ
          </span>
          <span className="hidden sm:inline text-[#181A1F]/20" aria-hidden="true">
            ·
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 font-semibold text-[#8A6700]">
            <Coins className="w-3.5 h-3.5 text-[#EAB308]" />
            {world.progression.tongbao.toLocaleString()}
          </span>
        </button>

        <span className="w-px h-5 bg-[#181A1F]/10 shrink-0" aria-hidden="true" />

        <button
          type="button"
          onClick={() => {
            setSocialSubView('notifications');
            setAppScreen('dashboard');
          }}
          aria-label="Notifications"
          title="Notifications"
          className="relative min-h-[34px] px-2 rounded-lg text-[#525864] hover:bg-[#F4F4EF] hover:text-[#181A1F] flex items-center justify-center cursor-pointer"
        >
          <Bell className="w-4 h-4" />
          {world.unreadNotificationCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#F28FB1] text-[#181A1F] text-[10px] font-bold flex items-center justify-center">
              {world.unreadNotificationCount > 9 ? '9+' : world.unreadNotificationCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          title="Menu (M)"
          className="min-h-[34px] px-2.5 sm:px-3 text-xs font-semibold text-white bg-[#181A1F] hover:bg-[#2B303A] rounded-lg flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Menu className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Menu</span>
          <span className="hidden md:inline font-mono text-[10px] text-white/70">M</span>
        </button>
      </div>

      {/* In-Building Quick Controls Bar (Player-Created Buildings) */}
      {world.activePlayerBuilding && world.activeBuildingSpace && (
        <div className="fixed top-16 left-3 z-20 flex flex-wrap items-center gap-1.5 p-1 bg-[#FFFFFF]/[0.96] border border-[#181A1F]/12 rounded-xl shadow-sm">
          <span
            className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase ${
              world.activePlayerBuilding.status === 'LIVE'
                ? 'bg-emerald-500/15 text-emerald-700'
                : 'bg-amber-500/15 text-amber-800'
            }`}
          >
            {world.activePlayerBuilding.status}
          </span>

          {(hasBuildingPermission(world.activePlayerBuilding, world.sessionId, 'structuralEditing') ||
            hasBuildingPermission(world.activePlayerBuilding, world.sessionId, 'furnitureEditing')) && (
            <button
              type="button"
              onClick={() => {
                if (world.activePlayerBuilding?.status === 'LIVE') {
                  setManagingBuildingId(world.activePlayerBuilding.id);
                  world.pushToast(
                    'Take Offline to Edit',
                    'Take the building offline in Overview before modifying walls or furniture.',
                    'blue',
                  );
                } else {
                  setBuildingEditorOpen((o) => !o);
                }
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                buildingEditorOpen
                  ? 'bg-[#181A1F] text-white'
                  : 'bg-[#FAF9F7] text-[#181A1F] hover:bg-[#EFECE6]'
              }`}
            >
              <Edit3 className="w-3 h-3" />
              {buildingEditorOpen ? 'Hide Editor' : 'Edit Building'}
            </button>
          )}

          {(hasBuildingPermission(world.activePlayerBuilding, world.sessionId, 'buildingSettings') ||
            hasBuildingPermission(world.activePlayerBuilding, world.sessionId, 'memberManagement') ||
            hasBuildingPermission(world.activePlayerBuilding, world.sessionId, 'communicationManagement')) && (
            <button
              type="button"
              onClick={() => setManagingBuildingId(world.activePlayerBuilding!.id)}
              className="px-2.5 py-1 rounded-lg bg-[#FAF9F7] hover:bg-[#EFECE6] text-[#181A1F] text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Settings2 className="w-3 h-3" />
              Manage
            </button>
          )}

          <button
            type="button"
            onClick={() => enterIsoRoom('L1', 0, -32)}
            className="px-2.5 py-1 rounded-lg bg-[#FFF3F8] hover:bg-[#FFE5EF] text-[#B63D69] text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
          >
            <DoorOpen className="w-3 h-3" />
            Main Lobby
          </button>
        </div>
      )}

      {/* VIEW 19: Dedicated Build Mode Bar */}
      {decorateMode && (
        <BuildModeBar
          roomTitle={isoRoom.title}
          canDecorate={canDecorateCurrentRoom}
          yuanzi={world.progression.yuanzi}
          tongbao={world.progression.tongbao}
          ownedFurnitureIds={world.ownedFurnitureIds}
          placedItems={placedInCurrentRoom}
          placingCatalogId={placingCatalogId}
          movingInstanceId={movingInstanceId}
          selectedInstanceId={selectedFurnitureId}
          activeTemplate={world.savedRoomTemplate}
          showGrid={showPlacementGrid}
          canUndo={world.canUndoFurniture}
          canRedo={world.canRedoFurniture}
          onToggleGrid={() => setShowPlacementGrid((g) => !g)}
          onUndo={() => world.undoFurniture(isoRoomId)}
          onRedo={() => world.redoFurniture(isoRoomId)}
          onBuyItem={world.buyFurnitureItem}
          onStartPlace={(cid) => {
            setMovingInstanceId(null);
            setPlacingCatalogId(cid);
          }}
          onStartMove={(instId) => {
            setPlacingCatalogId(null);
            setMovingInstanceId(instId);
          }}
          onRotateSelected={(instId) => world.rotatePlacedFurniture(isoRoomId, instId)}
          onRecolorSelected={(instId, hex) => world.recolorPlacedFurniture(isoRoomId, instId, hex)}
          onResizeSelected={(instId, scale) => world.resizePlacedFurniture(isoRoomId, instId, scale)}
          onDuplicateSelected={(instId) => {
            const nextId = world.duplicatePlacedFurniture(isoRoomId, instId);
            if (nextId) setSelectedFurnitureId(nextId);
          }}
          onRemoveSelected={(instId) => {
            world.removePlacedFurniture(isoRoomId, instId);
            if (selectedFurnitureId === instId) setSelectedFurnitureId(null);
          }}
          onApplyTemplate={(tplId) => {
            world.applyRoomTemplate(isoRoomId, tplId);
            setSelectedFurnitureId(null);
          }}
          onSaveAndExit={() => {
            setPlacingCatalogId(null);
            setMovingInstanceId(null);
            setSelectedFurnitureId(null);
            setDecorateMode(false);
            world.pushToast('Room Layout Saved', `Saved customization in ${isoRoom.title}.`, 'pink');
          }}
        />
      )}

      {/* Universal Player Building Editor (Walls, Doors, Connected Spaces, Versions, GO LIVE) */}
      {buildingEditorOpen && world.activePlayerBuilding && world.activeBuildingSpace && !decorateMode && (
        <UniversalBuildingEditor
          open={buildingEditorOpen}
          sessionId={world.sessionId}
          building={world.activePlayerBuilding}
          activeSpace={world.activeBuildingSpace}
          avatarCoords={localPosRef.current}
          roomFurniture={world.roomFurniture}
          decorateMode={decorateMode}
          onToggleDecorateMode={() => setDecorateMode((d) => !d)}
          onAddWallOrColumn={(seg) =>
            world.addWallOrColumnToSpace(
              world.activePlayerBuilding!.id,
              world.activeBuildingSpace!.id,
              seg,
            )
          }
          onRemoveWall={(wallId) =>
            world.removeWallFromSpace(
              world.activePlayerBuilding!.id,
              world.activeBuildingSpace!.id,
              wallId,
            )
          }
          onUpdateSpaceStyle={(patch) =>
            world.updateSpaceStyle(
              world.activePlayerBuilding!.id,
              world.activeBuildingSpace!.id,
              patch,
            )
          }
          onAddConnectedSpace={(params) =>
            world.addConnectedSpaceToBuilding({
              buildingId: world.activePlayerBuilding!.id,
              sourceSpaceId: world.activeBuildingSpace!.id,
              ...params,
            })
          }
          onRemoveConnectedSpace={(spaceId) => {
            const bldg = world.activePlayerBuilding!;
            if (spaceId === isoRoomId && bldg.spaces[0]) {
              enterIsoRoom(bldg.spaces[0].id, 0, 0);
            }
            world.removeConnectedSpaceFromBuilding(bldg.id, spaceId);
          }}
          onJumpToSpace={(spaceId) => enterIsoRoom(spaceId, 0, 0)}
          onSaveDraft={() => world.saveBuildingDraft(world.activePlayerBuilding!.id)}
          onRestoreVersion={(verId) =>
            world.restoreBuildingVersion(world.activePlayerBuilding!.id, verId)
          }
          onPublishLive={() => {
            const ok = world.publishBuildingLive(world.activePlayerBuilding!.id);
            if (ok) {
              setBuildingEditorOpen(false);
              setDecorateMode(false);
            }
          }}
          onClose={() => setBuildingEditorOpen(false)}
        />
      )}

      {/* VIEW 21: Shared Elevator Car Interior Panel */}
      {currentElevatorSpec && !decorateMode && (
        <ElevatorPanel
          elevator={currentElevatorSpec}
          currentFloor={isoRoom.floorId}
          occupancy={currentRoomOccupancy}
          transit={world.elevatorTransit[currentElevatorSpec.id]}
          exitPortal={isoRoom.portals[0]}
          onSelectFloor={(stop) => world.dispatchElevator(currentElevatorSpec.id, stop)}
          onStepOut={(portal) => handleEnterIsoPortal(portal)}
        />
      )}

      {/* Self Double-Tap Emote Menu */}
      {emoteMenuPos && (
        <EmoteMenu
          screenX={emoteMenuPos.x}
          screenY={emoteMenuPos.y}
          activeEmote={activeEmote}
          isSitting={Boolean(sitTarget)}
          onSelectEmote={(emote) => {
            const started = Date.now();
            setActiveEmote(emote);
            setEmoteStartedAt(started);
            world.updateLocalEmote(emote, started);
          }}
          onStopEmote={() => {
            setActiveEmote(null);
            world.updateLocalEmote(null, 0);
          }}
          onStandUp={() => setSitTarget(null)}
          onClose={() => setEmoteMenuPos(null)}
        />
      )}

      {/* VIEW 16: Contextual Interaction Menu */}
      {contextualInteraction && (() => {
        const ctxPortal = contextualInteraction.portalId
          ? isoRoom.portals.find((p) => p.id === contextualInteraction.portalId)
          : undefined;
        const ctxFurn = contextualInteraction.furnitureInstanceId
          ? placedInCurrentRoom.find((f) => f.instanceId === contextualInteraction.furnitureInstanceId)
          : undefined;
        const ctxPeer = contextualInteraction.peerId
          ? world.peersInCurrentRoom.find((p) => p.id === contextualInteraction.peerId)
          : undefined;

        return (
          <ContextualInteractionMenu
            interaction={contextualInteraction}
            isSitting={Boolean(sitTarget)}
            canDecorate={canDecorateCurrentRoom}
            onEnterDoor={ctxPortal ? () => handleEnterIsoPortal(ctxPortal) : undefined}
            onSit={() => {
              setSitTarget({
                x: contextualInteraction.x,
                z: contextualInteraction.z,
                yaw: ((ctxFurn?.rotationDeg || 0) * Math.PI) / 180,
                nonce: Date.now(),
              });
              setContextualInteraction(null);
            }}
            onStand={() => {
              setSitTarget(null);
              setContextualInteraction(null);
            }}
            onUseObject={() => {
              world.pushToast(
                contextualInteraction.title,
                'Interacted with object in room.',
                'blue',
              );
              setContextualInteraction(null);
            }}
            onStartMoveFurniture={() => {
              if (contextualInteraction.furnitureInstanceId) {
                setDecorateMode(true);
                setPlacingCatalogId(null);
                setMovingInstanceId(contextualInteraction.furnitureInstanceId);
              }
              setContextualInteraction(null);
            }}
            onRotateFurniture={() => {
              if (contextualInteraction.furnitureInstanceId) {
                world.rotatePlacedFurniture(isoRoomId, contextualInteraction.furnitureInstanceId);
              }
              setContextualInteraction(null);
            }}
            onRemoveFurniture={() => {
              if (contextualInteraction.furnitureInstanceId) {
                world.removePlacedFurniture(isoRoomId, contextualInteraction.furnitureInstanceId);
                if (selectedFurnitureId === contextualInteraction.furnitureInstanceId) {
                  setSelectedFurnitureId(null);
                }
              }
              setContextualInteraction(null);
            }}
            onOpenRoomInfo={() => {
              setContextualInteraction(null);
              setShowRoomInfo(true);
            }}
            onInspectPeer={
              ctxPeer
                ? () => {
                    setInspectedPeer(ctxPeer);
                    setContextualInteraction(null);
                  }
                : undefined
            }
            onClose={() => setContextualInteraction(null)}
          />
        );
      })()}

      {/* Achievement & Room Access Toasts */}
      {world.toastQueue.length > 0 && (
        <div className="fixed top-16 right-3 z-30 flex flex-col gap-1.5 pointer-events-none">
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

      {/* Incoming Gift Acceptance Banner */}
      <GiftOfferBanner
        offers={world.incomingGiftOffers}
        onRespond={world.respondToGiftOffer}
      />

      {/* Survival Meters (Hunger / Thirst / Intoxication + 70+ Edge Blur) */}
      <SurvivalMetersHud meters={world.survivalMeters} />

      {/* VIEW 22 & 23: Minimal Chat & Proximity Voice HUD (Bottom-Left) */}
      <ChatHud
        roomTitle={isoRoom.title}
        messages={world.currentRoomMessages}
        peersInRoom={world.peersInCurrentRoom}
        mutedIds={world.mutedIds}
        chatOpen={chatOpen}
        focusNonce={chatFocusNonce}
        isTalking={isTalking}
        selfMuted={selfMuted}
        listenMuted={listenMuted}
        voiceRange={voiceRange}
        micLevel={micLevel}
        roomCommRights={world.activeRoomCommRights}
        hasVisibleMeters={hasVisibleMeters}
        onToggleChat={() => setChatOpen((o) => !o)}
        onSendChat={(text, channel) => {
          if (!world.activeRoomCommRights.canSendText) {
            world.pushToast(
              'Text Restricted',
              world.activeRoomCommRights.textReason || 'Text chat is restricted in this room.',
              'pink',
            );
            return;
          }
          world.sendRoomChat(isoRoomId, text, channel);
        }}
        onStartTalking={startTalking}
        onStopTalking={stopTalking}
        onToggleSelfMute={() => {
          setSelfMuted((m) => {
            if (!m) stopTalking();
            return !m;
          });
        }}
        onToggleListenMute={() => setListenMuted((l) => !l)}
        onRequestToSpeak={
          world.activePlayerBuilding && world.activeBuildingSpace
            ? () =>
                world.requestToSpeakInRoom(
                  world.activePlayerBuilding!.id,
                  world.activeBuildingSpace!.id,
                )
            : undefined
        }
        onCycleVoiceRange={cycleVoiceRange}
        onOpenPrivateMessaging={() => {
          setSocialSubView('messaging');
          setAppScreen('dashboard');
        }}
      />

      {/* VIEW 13–15: Minimal Camera Controls (Z/F/V) & Contextual Prompt (E) */}
      <ControlDock
        cameraView={cameraView}
        isoZoomPreset={isoZoomPreset}
        followCamera={followCamera}
        nearbyIsoPortal={nearbyIsoPortal}
        currentFloorId={isoRoom.floorId}
        elevatorFloorMap={world.elevatorFloorMap}
        elevatorTransit={world.elevatorTransit}
        isElevatorRoom={Boolean(currentElevatorSpec)}
        isSitting={Boolean(sitTarget)}
        chatOpen={chatOpen}
        decorateMode={decorateMode}
        hasVisibleMeters={hasVisibleMeters}
        joystickDisabled={
          openHotbarPopupSlot !== null ||
          menuOpen ||
          Boolean(emoteMenuPos) ||
          Boolean(contextualInteraction) ||
          showRoomInfo ||
          showWardrobe ||
          showSettingsModal ||
          Boolean(inspectedPeer) ||
          showDepartureModal ||
          showCreateBuildingWizard ||
          Boolean(managingBuildingId) ||
          buildingEditorOpen ||
          world.incomingGiftOffers.length > 0
        }
        onMobileMoveChange={setMobileMoveVec}
        onCycleCameraView={cycleCameraView}
        onCycleIsoZoomPreset={cycleIsoZoomPreset}
        onToggleFollowCamera={() => setFollowCamera((f) => !f)}
        onEnterIsoPortalNow={(portal) => {
          if (portal.isDepartureGateway) {
            setDepartureInitialTab('public');
            setShowDepartureModal(true);
          } else if (!portal.isElevator) {
            setWalkTargetPortal({ portal, nonce: Date.now() });
          } else {
            handleEnterIsoPortal(portal);
          }
        }}
        onStandUp={() => setSitTarget(null)}
      />

      {/* Bottom 6-Slot Inventory Hotbar with Use / Give Popup */}
      <InventoryHotbar
        ownedFurnitureIds={world.ownedFurnitureIds}
        selectedSlotIndex={selectedHotbarSlot}
        openPopupSlotIndex={openHotbarPopupSlot}
        placingCatalogId={placingCatalogId}
        canDecorate={canDecorateCurrentRoom}
        nearestPeerName={nearestPeerForPopup?.loadout.displayName || null}
        onTapSlot={handleTapHotbarSlot}
        onUseItem={handleUseHotbarItem}
        onGiveItem={handleGiveHotbarItem}
        onClosePopup={() => setOpenHotbarPopupSlot(null)}
      />

      {/* VIEW 24: Peer Inspect Card */}
      {inspectedPeer && (
        <PlayerInspectCard
          peer={inspectedPeer}
          isFriend={world.friends.includes(inspectedPeer.id)}
          isMuted={world.mutedIds.includes(inspectedPeer.id)}
          onToggleFriend={() => world.toggleFriend(inspectedPeer.id)}
          onOpenDm={() => {
            setDmTargetPeerId(inspectedPeer.id);
            openMenuTo('people');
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

      {/* VIEW 20 & 32: Room Info & Venue Detail Modal */}
      {showRoomInfo && (
        <RoomInfoModal
          room={isoRoom}
          occupancy={currentRoomOccupancy}
          permission={world.roomPermissions[isoRoom.id]}
          freeRoomsCount={world.freeRoomsCount}
          occupiedRoomsCount={world.occupiedRoomsCount}
          isOwner={
            world.assignedLoftId === isoRoom.id ||
            world.roomPermissions[isoRoom.id]?.ownerId === world.sessionId
          }
          isGuest={world.isGuest}
          onSetAccessMode={world.setRoomAccessMode}
          onSelectPortal={(portal) => {
            setShowRoomInfo(false);
            handleEnterIsoPortal(portal);
          }}
          onClose={() => setShowRoomInfo(false)}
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
          dmTargetPeerId={dmTargetPeerId}
          unreadNotificationCount={world.unreadNotificationCount}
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
          onOpenDashboard={(sub) => {
            setMenuOpen(false);
            setSocialSubView(sub || 'overview');
            setAppScreen('dashboard');
          }}
          onOpenSettings={() => {
            setMenuOpen(false);
            setShowSettingsModal(true);
          }}
          onOpenRoomInfo={() => {
            setMenuOpen(false);
            setShowRoomInfo(true);
          }}
          onOpenLocations={() => {
            setMenuOpen(false);
            setDepartureInitialTab('public');
            setShowDepartureModal(true);
          }}
          onToggleBuildMode={() => {
            setMenuOpen(false);
            setDecorateMode((d) => !d);
          }}
          onClose={() => setMenuOpen(false)}
        />
      )}

      {/* Main Front Doors Departure Menu (Public / Private / My Locations / Create) */}
      <DeparturePortalModal
        open={showDepartureModal}
        initialTab={departureInitialTab}
        sessionId={world.sessionId}
        buildings={world.playerBuildings}
        getBuildingOccupancy={world.getBuildingOccupancy}
        onClose={() => setShowDepartureModal(false)}
        onVisitBuilding={handleVisitPlayerBuilding}
        onEditBuilding={handleEditPlayerBuilding}
        onManageBuilding={(bldgId) => setManagingBuildingId(bldgId)}
        onPublishBuildingLive={world.publishBuildingLive}
        onTakeBuildingOffline={(bldgId) => world.takeBuildingOfflineForEditing(bldgId, 'OFFLINE')}
        onRequestPrivateAccess={world.requestPrivateBuildingAccess}
        onOpenCreateWizard={() => setShowCreateBuildingWizard(true)}
      />

      {/* 5-Step Create a Building Wizard (Section 36 & Section 37) */}
      <CreateBuildingWizard
        open={showCreateBuildingWizard}
        onClose={() => setShowCreateBuildingWizard(false)}
        onCreate={(params) => {
          const created = world.createBuilding(params);
          if (created.spaces[0]) {
            enterIsoRoom(created.spaces[0].id, 0, 0);
            setBuildingEditorOpen(true);
          }
        }}
      />

      {/* Building Management, Permissions & Room Voice/Text Moderation Modal */}
      <BuildingManagementModal
        open={Boolean(managingBuildingId && world.playerBuildings[managingBuildingId])}
        sessionId={world.sessionId}
        building={managingBuildingId ? world.playerBuildings[managingBuildingId] || null : null}
        roomFurniture={world.roomFurniture}
        allOtherPeers={world.allOtherPeers}
        searchablePlayers={world.searchablePlayers}
        getRoomOccupancy={world.getRoomOccupancy}
        getBuildingOccupancy={world.getBuildingOccupancy}
        onClose={() => setManagingBuildingId(null)}
        onPublishLive={world.publishBuildingLive}
        onTakeOffline={world.takeBuildingOfflineForEditing}
        onSetVisibility={world.setBuildingVisibility}
        onUpdateMeta={world.updateBuildingMeta}
        onRestoreVersion={world.restoreBuildingVersion}
        onUpdateSpaceCapacity={world.updateSpaceCapacity}
        onRemoveConnectedSpace={(bldgId, spaceId) => {
          const b = world.playerBuildings[bldgId];
          if (spaceId === isoRoomId && b?.spaces[0]) {
            enterIsoRoom(b.spaces[0].id, 0, 0);
          }
          world.removeConnectedSpaceFromBuilding(bldgId, spaceId);
        }}
        onJumpToSpace={(spaceId) => enterIsoRoom(spaceId, 0, 0)}
        onUpdateSpaceComm={world.updateSpaceCommSettings}
        onGrantTempSpeaking={world.grantTempSpeakingRight}
        onRevokeTempSpeaking={world.revokeTempSpeakingRight}
        onSendAnnouncement={world.sendRoomAnnouncement}
        onInviteOrUpdateMember={world.inviteOrUpdateBuildingMember}
        onRemoveMember={world.removeBuildingMember}
        onToggleMemberPermission={world.toggleBuildingMemberPermission}
        onToggleCommModerator={world.toggleBuildingCommModerator}
        onRespondAccessRequest={world.respondBuildingAccessRequest}
        onTransferOwnership={world.transferBuildingOwnership}
        onDeleteBuilding={(bldgId) => {
          if (world.activePlayerBuilding?.id === bldgId) {
            setBuildingEditorOpen(false);
            setDecorateMode(false);
            enterIsoRoom('L1', 0, -32);
          }
          world.deletePlayerBuilding(bldgId);
          setManagingBuildingId(null);
        }}
      />

      {/* In-Game Wardrobe Fashion-Doll Studio */}
      {showWardrobe && (
        <WardrobeModal
          mode="modal"
          loadout={world.loadout}
          savedOutfits={world.savedOutfits}
          onUpdateLoadout={world.updateLoadout}
          onSaveOutfit={world.saveCurrentOutfit}
          onApplySavedOutfit={world.applySavedOutfit}
          onDeleteSavedOutfit={world.deleteSavedOutfit}
          onClose={() => setShowWardrobe(false)}
        />
      )}

      {/* In-Game Settings & Privacy Modal (VIEW 11 & 35) */}
      {renderSettingsModal()}
    </div>
  );
}
