import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppScreen,
  CameraViewMode,
  ContextualInteraction,
  IsoZoomPreset,
  PeerAvatarState,
  SocialSubView,
  VoiceRangeMode,
  formatOccupancy00,
} from './data/friendrTypes';
import { ELEVATORS } from './data/promenadeSpec';
import { RoomPortal, getRoomShell } from './data/roomShells';
import { useFriendrWorld } from './state/useFriendrWorld';
import { AuthViews } from './components/AuthViews';
import { BuildModeBar } from './components/BuildModeBar';
import { ChatHud } from './components/ChatHud';
import { ContextualInteractionMenu } from './components/ContextualInteractionMenu';
import { ControlDock } from './components/ControlDock';
import { ElevatorPanel } from './components/ElevatorPanel';
import { FriendrLogo } from './components/FriendrLogo';
import { FriendrMenuDrawer, MenuTab } from './components/FriendrMenuDrawer';
import { GameLoadingScreen } from './components/GameLoadingScreen';
import { IsoRoomViewport } from './components/IsoRoomViewport';
import { PlayerInspectCard } from './components/PlayerInspectCard';
import { RoomInfoModal } from './components/RoomInfoModal';
import { SettingsPanel } from './components/SettingsPanel';
import { SocialDashboardApp } from './components/SocialDashboardApp';
import { WardrobeModal } from './components/WardrobeModal';

export default function App() {
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);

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

  // World & Auth State
  const [appScreen, setAppScreen] = useState<AppScreen>('welcome');
  const [socialSubView, setSocialSubView] = useState<SocialSubView>('overview');
  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(false);
  const [showRoomInfo, setShowRoomInfo] = useState<boolean>(false);

  const world = useFriendrWorld(isoRoomId, appScreen === 'game');

  // Restore saved session on first mount if already signed in
  const initSessionCheckedRef = useRef(false);
  useEffect(() => {
    if (initSessionCheckedRef.current) return;
    initSessionCheckedRef.current = true;
    if (world.authSession?.authenticated) {
      setAppScreen('dashboard');
    }
  }, [world.authSession?.authenticated]);

  // Social / Menu / Wardrobe / Chat / Voice / Build UI State
  const [showWardrobe, setShowWardrobe] = useState<boolean>(false);
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [menuTab, setMenuTab] = useState<MenuTab>('profile');
  const [dmTargetPeerId, setDmTargetPeerId] = useState<string | null>(null);
  const [inspectedPeer, setInspectedPeer] = useState<PeerAvatarState | null>(null);
  const [contextualInteraction, setContextualInteraction] =
    useState<ContextualInteraction | null>(null);

  const [chatOpen, setChatOpen] = useState<boolean>(true);
  const [chatFocusNonce, setChatFocusNonce] = useState<number>(0);

  const [isTalking, setIsTalking] = useState<boolean>(false);
  const [selfMuted, setSelfMuted] = useState<boolean>(false);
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
  const [sitTarget, setSitTarget] = useState<{
    x: number;
    z: number;
    yaw: number;
    nonce: number;
  } | null>(null);

  const isoRoom = useMemo(
    () => getRoomShell(isoRoomId, world.elevatorFloorMap),
    [isoRoomId, world.elevatorFloorMap],
  );
  const currentRoomOccupancy = world.getRoomOccupancy(isoRoomId);
  const placedInCurrentRoom = world.roomFurniture[isoRoomId] || [];
  const canDecorateCurrentRoom = world.canPlaceFurnitureInRoom(isoRoomId);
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

  const enterIsoRoom = useCallback(
    (targetRoomId: string, spawnX: number, spawnZ: number) => {
      const check = world.canEnterRoom(targetRoomId);
      if (!check.allowed) {
        world.pushToast('Entry Restricted', check.reason || 'Room access denied.', 'red');
        return;
      }
      setIsoRoomId(targetRoomId);
      setIsoSpawn({ x: spawnX, z: spawnZ, nonce: Date.now() + Math.random() });
      setNearbyIsoPortal(null);
      setWalkTargetPortal(null);
      setPlacingCatalogId(null);
      setMovingInstanceId(null);
      setSelectedFurnitureId(null);
      setContextualInteraction(null);
      setSitTarget(null);
      setShowRoomInfo(false);
    },
    [world],
  );

  const handleEnterIsoPortal = useCallback(
    (portal: RoomPortal) => {
      if (portal.isElevator && portal.elevatorId && !isoRoomId.startsWith('ELEV-')) {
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
      } else if (key === 'm') {
        setMenuOpen((o) => !o);
      } else if (key === 'h') {
        setDockCollapsed((c) => !c);
      } else if (key === 'e' && nearbyIsoPortal) {
        handleEnterIsoPortal(nearbyIsoPortal);
      } else if (e.key === 'Escape') {
        if (contextualInteraction) setContextualInteraction(null);
        else if (movingInstanceId) setMovingInstanceId(null);
        else if (placingCatalogId) setPlacingCatalogId(null);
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
    handleEnterIsoPortal,
    inspectedPeer,
    isTalking,
    isoRoomId,
    menuOpen,
    movingInstanceId,
    nearbyIsoPortal,
    placingCatalogId,
    selectedFurnitureId,
    showRoomInfo,
    showSettingsModal,
    showWardrobe,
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

  const selectedFurnitureObj = placedInCurrentRoom.find(
    (f) => f.instanceId === selectedFurnitureId,
  );

  const renderSettingsModal = () =>
    showSettingsModal ? (
      <SettingsPanel
        mode="modal"
        username={world.loadout.displayName}
        handle={world.loadout.handle}
        email={world.email}
        isGuest={world.isGuest}
        blockedIds={world.blockedIds}
        allPeers={world.allOtherPeers}
        settings={world.settings}
        onUpdateSettings={world.updateSettings}
        onUnblock={world.toggleBlock}
        onSignOut={() => {
          setShowSettingsModal(false);
          setMenuOpen(false);
          world.signOut();
          setAppScreen('welcome');
        }}
        onDeleteAccount={() => {
          setShowSettingsModal(false);
          setMenuOpen(false);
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
          onNavigate={setAppScreen}
          onOpenSettings={() => setShowSettingsModal(true)}
          checkUsernameAvailable={world.checkUsernameAvailable}
          onSignIn={world.signInAccount}
          onCreateAccount={world.createNewAccount}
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
          onUpdateLoadout={world.updateLoadout}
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
          email={world.email}
          loadout={world.loadout}
          bio={world.bio}
          progression={world.progression}
          assignedLoftId={world.assignedLoftId}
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
            world.signOut();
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
            world.signOut();
            setAppScreen('welcome');
          }}
          onDeleteAccount={() => {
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
            const target = pendingEntryRoomId || 'L1';
            if (target !== isoRoomId) {
              enterIsoRoom(target, 0, target.startsWith('L3') || target.startsWith('L4') || target.startsWith('L5') ? 1.5 : -24);
            }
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
      {/* Three-Zone Top Bar Contract */}
      <header className="fixed top-0 left-0 right-0 z-20 h-14 px-4 sm:px-5 flex items-center justify-between gap-4 sm:gap-8 bg-[#FFFFFF]/[0.97] border-b border-[#181A1F]/10">
        {/* Zone 1: Overlapping Pink/Blue Friendr Logo */}
        <button
          type="button"
          onClick={() => {
            setMenuOpen(false);
            setShowWardrobe(false);
          }}
          className="cursor-pointer shrink-0 focus:outline-none"
        >
          <FriendrLogo size="md" />
        </button>

        {/* Zone 2: 4 Game Navigation Links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#525864]">
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              setShowWardrobe(false);
              setSocialSubView('overview');
              setAppScreen('dashboard');
            }}
            className="py-1 border-b-2 border-transparent hover:text-[#181A1F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Dashboard
          </button>
          <button
            type="button"
            onClick={() => setShowWardrobe(true)}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showWardrobe
                ? 'border-[#181A1F] text-[#181A1F]'
                : 'border-transparent hover:text-[#181A1F]'
            }`}
          >
            Wardrobe
          </button>
          <button
            type="button"
            onClick={() => {
              if (!canDecorateCurrentRoom) {
                openMenuTo('loft');
              } else {
                setDecorateMode((d) => !d);
              }
            }}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              decorateMode
                ? 'border-[#9D7CF4] text-[#6242BA]'
                : 'border-transparent hover:text-[#181A1F]'
            }`}
          >
            Build
          </button>
          <button
            type="button"
            onClick={() => openMenuTo('people')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              menuOpen && menuTab === 'people'
                ? 'border-[#181A1F] text-[#181A1F]'
                : 'border-transparent hover:text-[#181A1F]'
            }`}
          >
            People
          </button>
        </nav>

        {/* Zone 3: Player Stats & Primary Loft CTA */}
        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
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
            className="min-h-[38px] px-3.5 sm:px-4 py-1.5 text-xs font-semibold text-white bg-[#181A1F] hover:bg-[#2B303A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            My Loft ({world.assignedLoftId || 'L3-R1'})
          </button>
        </div>
      </header>

      {/* Mobile compact nav */}
      <div className="md:hidden fixed top-16 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 p-1 bg-[#FFFFFF]/[0.97] border border-[#181A1F]/12 rounded-lg shadow-sm">
        <button
          type="button"
          onClick={() => {
            setSocialSubView('overview');
            setAppScreen('dashboard');
          }}
          className="px-2.5 py-1.5 text-xs font-medium rounded-md text-[#4B525E] whitespace-nowrap"
        >
          Dashboard
        </button>
        <button
          type="button"
          onClick={() => setShowWardrobe(true)}
          className="px-2.5 py-1.5 text-xs font-medium rounded-md text-[#4B525E] whitespace-nowrap"
        >
          Wardrobe
        </button>
        <button
          type="button"
          onClick={() =>
            canDecorateCurrentRoom ? setDecorateMode((d) => !d) : openMenuTo('loft')
          }
          className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
            decorateMode ? 'bg-[#6242BA] text-white' : 'text-[#4B525E]'
          }`}
        >
          Build
        </button>
        <button
          type="button"
          onClick={() => openMenuTo('people')}
          className="px-2.5 py-1.5 text-xs font-medium rounded-md text-[#4B525E] whitespace-nowrap"
        >
          People
        </button>
      </div>

      {/* Main 3D Playable World Viewport */}
      <main className="w-full h-full pt-14">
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
          onEnterPortal={handleEnterIsoPortal}
          onNearbyPortalChange={setNearbyIsoPortal}
          onAvatarCoordsChange={(c) =>
            world.updateLocalTransform(c.x, c.z, c.yaw, c.isMoving, Boolean(c.isSitting))
          }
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
            if (ok) setPlacingCatalogId(null);
          }}
          onMoveFurnitureAt={(instanceId, x, z) => {
            world.moveFurnitureInRoom(isoRoomId, instanceId, x, z);
            setMovingInstanceId(null);
          }}
          onSelectPlacedFurniture={(instanceId) => setSelectedFurnitureId(instanceId)}
        />
      </main>

      {/* Clean In-Game Room Location & 00/00 Occupancy Header (click for Room Info) */}
      <button
        type="button"
        onClick={() => setShowRoomInfo(true)}
        className="fixed top-[68px] left-5 z-10 text-left hidden sm:block hover:opacity-80 cursor-pointer"
      >
        <p className="font-display text-sm font-semibold text-[#181A1F]">
          {isoRoom.title}
        </p>
        <p className="text-[11px] font-mono text-[#68707D]">
          {formatOccupancy00(currentRoomOccupancy, isoRoom.capacity)}
          {world.roomPermissions[isoRoom.id]?.ownerName
            ? ` · ${world.roomPermissions[isoRoom.id].ownerName} (${world.roomPermissions[isoRoom.id].accessMode})`
            : ` · ${isoRoom.subtitle}`}
        </p>
      </button>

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
          onRemoveSelected={(instId) => {
            world.removePlacedFurniture(isoRoomId, instId);
            if (selectedFurnitureId === instId) setSelectedFurnitureId(null);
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

      {/* Quick selected furniture indicator when Build Mode is closed */}
      {!decorateMode && selectedFurnitureObj && !contextualInteraction && (
        <div className="fixed top-[70px] left-1/2 -translate-x-1/2 z-20 px-3 py-1.5 bg-[#FFFFFF] border border-[#9D7CF4]/50 rounded-xl shadow-md text-xs flex items-center gap-2">
          <span className="font-medium text-[#181A1F]">Selected piece</span>
          {canDecorateCurrentRoom && (
            <button
              type="button"
              onClick={() => setDecorateMode(true)}
              className="px-2 py-1 bg-[#6242BA] text-white rounded-md cursor-pointer"
            >
              Open Build Mode
            </button>
          )}
          <button
            type="button"
            onClick={() => setSelectedFurnitureId(null)}
            className="text-[#68707D] hover:text-[#181A1F] cursor-pointer"
          >
            Done
          </button>
        </div>
      )}

      {/* Achievement & Room Access Toasts */}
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

      {/* VIEW 22 & 23: Public/Nearby Chat & Proximity Voice HUD */}
      <ChatHud
        roomTitle={isoRoom.title}
        messages={world.currentRoomMessages}
        peersInRoom={world.peersInCurrentRoom}
        mutedIds={world.mutedIds}
        chatOpen={chatOpen}
        focusNonce={chatFocusNonce}
        isTalking={isTalking}
        selfMuted={selfMuted}
        voiceRange={voiceRange}
        micLevel={micLevel}
        onToggleChat={() => setChatOpen((o) => !o)}
        onSendChat={(text, channel) => world.sendRoomChat(isoRoomId, text, channel)}
        onStartTalking={startTalking}
        onStopTalking={stopTalking}
        onToggleSelfMute={() => {
          setSelfMuted((m) => {
            if (!m) stopTalking();
            return !m;
          });
        }}
        onCycleVoiceRange={cycleVoiceRange}
        onOpenVoiceSettings={() => setShowSettingsModal(true)}
        onOpenPrivateMessaging={() => {
          setSocialSubView('messaging');
          setAppScreen('dashboard');
        }}
      />

      {/* Bottom Control Dock (VIEWS 13–18) */}
      <ControlDock
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((c) => !c)}
        isoRoom={isoRoom}
        currentRoomOccupancy={currentRoomOccupancy}
        cameraView={cameraView}
        isoZoomPreset={isoZoomPreset}
        followCamera={followCamera}
        decorateMode={decorateMode}
        nearbyIsoPortal={nearbyIsoPortal}
        elevatorTargets={world.elevatorFloorMap}
        elevatorTransit={world.elevatorTransit}
        onCycleCameraView={cycleCameraView}
        onCycleIsoZoomPreset={cycleIsoZoomPreset}
        onToggleFollowCamera={() => setFollowCamera((f) => !f)}
        onToggleDecorateMode={() => {
          if (!canDecorateCurrentRoom) {
            openMenuTo('loft');
            return;
          }
          setDecorateMode((d) => !d);
        }}
        onOpenRoomInfo={() => setShowRoomInfo(true)}
        onOpenMenu={() => setMenuOpen((o) => !o)}
        onWalkToIsoPortal={(portal) =>
          setWalkTargetPortal({ portal, nonce: Date.now() + Math.random() })
        }
        onEnterIsoPortalNow={handleEnterIsoPortal}
        onDispatchIsoElevator={(elId, stop) => world.dispatchElevator(elId, stop)}
        onMobileMove={setMobileMoveVec}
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
          onToggleBuildMode={() => {
            setMenuOpen(false);
            setDecorateMode((d) => !d);
          }}
          onClose={() => setMenuOpen(false)}
        />
      )}

      {/* In-Game Wardrobe Fashion-Doll Studio */}
      {showWardrobe && (
        <WardrobeModal
          mode="modal"
          loadout={world.loadout}
          onUpdateLoadout={world.updateLoadout}
          onClose={() => setShowWardrobe(false)}
        />
      )}

      {/* In-Game Settings & Privacy Modal (VIEW 11 & 35) */}
      {renderSettingsModal()}
    </div>
  );
}
