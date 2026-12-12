import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AvatarEmoteId,
  AvatarLoadout,
  CameraViewMode,
  ContextualInteraction,
  DoorTransitEvent,
  ElevatorTransitState,
  IsoZoomPreset,
  PeerAvatarState,
  PlacedFurnitureItem,
  SurvivalMeters,
  VoiceRangeMode,
} from '../data/friendrTypes';
import { FURNITURE_BY_ID } from '../data/furnitureCatalog';
import { FloorId } from '../data/promenadeSpec';
import { RoomPortal, RoomShellSpec } from '../data/roomShells';
import {
  FashionDollRig,
  applyFashionDollEmote,
  createFashionDollAvatar,
  resetFashionDollEmotePose,
  setFashionDollPose,
  updateFashionDollVoiceVisual,
} from '../three/fashionDollBuilder';
import {
  BuiltFurnitureMesh,
  buildFurnitureGroup,
  buildPlacedFurnitureSet,
} from '../three/furnitureBuilder';
import { createPromenadeMaterials } from '../three/materials';
import { BuiltRoomShell, buildIsoRoomShell } from '../three/roomShellBuilder';

interface IsoRoomViewportProps {
  roomSpec: RoomShellSpec;
  isLoftClaimed: boolean;
  loadout: AvatarLoadout;
  peersInRoom: PeerAvatarState[];
  mutedIds: string[];
  placedFurniture: PlacedFurnitureItem[];
  cameraView: CameraViewMode;
  isoZoomPreset: IsoZoomPreset;
  followCamera: boolean;
  isTalking: boolean;
  voiceRange: VoiceRangeMode;
  showVoiceRangeHint: boolean;
  decorateMode: boolean;
  showPlacementGrid?: boolean;
  placingCatalogId: string | null;
  movingInstanceId?: string | null;
  placingRotationDeg: number;
  sitTarget?: { x: number; z: number; yaw: number; nonce: number } | null;
  spawnRequest: { x: number; z: number; nonce: number };
  walkTargetPortal: { portal: RoomPortal; nonce: number } | null;
  mobileMoveVec: { x: number; z: number };
  elevatorFloorMap: Record<string, FloorId>;
  elevatorTransit: Record<string, ElevatorTransitState>;
  doorTransitEvents?: DoorTransitEvent[];
  activeEmote?: AvatarEmoteId | null;
  emoteStartedAt?: number;
  onCallElevator: (elevatorId: string, floorId: FloorId) => void;
  onEnterPortal: (portal: RoomPortal) => void;
  canEnterPortal?: (portal: RoomPortal) => { allowed: boolean; reason?: string };
  onPortalBlocked?: (portal: RoomPortal, reason: string) => void;
  onDoorTransit?: (event: Omit<DoorTransitEvent, 'peerId' | 'timestamp'>) => void;
  onDoubleTapSelf?: (screenX: number, screenY: number) => void;
  onClearEmote?: () => void;
  onNearbyPortalChange: (portal: RoomPortal | null) => void;
  onAvatarCoordsChange: (coords: { x: number; z: number; yaw: number; isMoving: boolean; isSitting?: boolean }) => void;
  onSelectPeer: (peer: PeerAvatarState) => void;
  onContextualInteract?: (interaction: ContextualInteraction) => void;
  onStandUp?: () => void;
  onPlaceFurnitureAt: (x: number, z: number) => void;
  onMoveFurnitureAt?: (instanceId: string, x: number, z: number) => void;
  onSelectPlacedFurniture: (instanceId: string) => void;
  survivalMeters?: SurvivalMeters;
  onOpenDepartureMenu?: () => void;
}

interface PeerLabelOverlay {
  id: string;
  name: string;
  verified: boolean;
  isTalking: boolean;
  message?: string;
  x: number;
  y: number;
}

const _mouse = new THREE.Vector2();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _proj = new THREE.Vector3();

function hashLoadout(l: AvatarLoadout): string {
  return `${l.skinTone}|${l.hairStyle}|${l.hairColor}|${l.outfitStyle}|${l.topColor}|${l.bottomColor}|${l.accentColor}|${l.shoeStyle}|${l.shoeColor}|${l.accessory}`;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const IsoRoomViewport: React.FC<IsoRoomViewportProps> = ({
  roomSpec,
  isLoftClaimed,
  loadout,
  peersInRoom,
  mutedIds,
  placedFurniture,
  cameraView,
  isoZoomPreset,
  followCamera,
  isTalking,
  voiceRange,
  showVoiceRangeHint,
  decorateMode,
  showPlacementGrid = true,
  placingCatalogId,
  movingInstanceId = null,
  placingRotationDeg,
  sitTarget = null,
  spawnRequest,
  walkTargetPortal,
  mobileMoveVec,
  elevatorFloorMap,
  elevatorTransit,
  doorTransitEvents = [],
  activeEmote = null,
  emoteStartedAt = 0,
  onCallElevator,
  onEnterPortal,
  canEnterPortal,
  onPortalBlocked,
  onDoorTransit,
  onDoubleTapSelf,
  onClearEmote,
  onNearbyPortalChange,
  onAvatarCoordsChange,
  onSelectPeer,
  onContextualInteract,
  onStandUp,
  onPlaceFurnitureAt,
  onMoveFurnitureAt,
  onSelectPlacedFurniture,
  survivalMeters,
  onOpenDepartureMenu,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [peerLabels, setPeerLabels] = useState<PeerLabelOverlay[]>([]);
  const [blockedTapRipple, setBlockedTapRipple] = useState<{
    x: number;
    y: number;
    id: number;
  } | null>(null);
  const blockedRippleTimerRef = useRef<number | null>(null);

  const propsRef = useRef({
    roomSpec,
    isLoftClaimed,
    loadout,
    peersInRoom,
    mutedIds,
    placedFurniture,
    cameraView,
    isoZoomPreset,
    followCamera,
    isTalking,
    voiceRange,
    showVoiceRangeHint,
    decorateMode,
    showPlacementGrid,
    placingCatalogId,
    movingInstanceId,
    placingRotationDeg,
    sitTarget,
    mobileMoveVec,
    elevatorFloorMap,
    elevatorTransit,
    doorTransitEvents,
    activeEmote,
    emoteStartedAt,
    onCallElevator,
    onEnterPortal,
    canEnterPortal,
    onPortalBlocked,
    onDoorTransit,
    onDoubleTapSelf,
    onClearEmote,
    onNearbyPortalChange,
    onAvatarCoordsChange,
    onSelectPeer,
    onContextualInteract,
    onStandUp,
    onPlaceFurnitureAt,
    onMoveFurnitureAt,
    onSelectPlacedFurniture,
    survivalMeters,
    onOpenDepartureMenu,
  });
  propsRef.current = {
    roomSpec,
    isLoftClaimed,
    loadout,
    peersInRoom,
    mutedIds,
    placedFurniture,
    cameraView,
    isoZoomPreset,
    followCamera,
    isTalking,
    voiceRange,
    showVoiceRangeHint,
    decorateMode,
    showPlacementGrid,
    placingCatalogId,
    movingInstanceId,
    placingRotationDeg,
    sitTarget,
    mobileMoveVec,
    elevatorFloorMap,
    elevatorTransit,
    doorTransitEvents,
    activeEmote,
    emoteStartedAt,
    onCallElevator,
    onEnterPortal,
    canEnterPortal,
    onPortalBlocked,
    onDoorTransit,
    onDoubleTapSelf,
    onClearEmote,
    onNearbyPortalChange,
    onAvatarCoordsChange,
    onSelectPeer,
    onContextualInteract,
    onStandUp,
    onPlaceFurnitureAt,
    onMoveFurnitureAt,
    onSelectPlacedFurniture,
    survivalMeters,
    onOpenDepartureMenu,
  };

  const sceneCtlRef = useRef<{
    rebuildRoom: (spec: RoomShellSpec, claimed: boolean, sx: number, sz: number, preserveAvatarPos?: boolean) => void;
    updateActiveSpecPortals: (spec: RoomShellSpec) => void;
    rebuildLocalAvatar: (l: AvatarLoadout) => void;
    syncPeers: (peers: PeerAvatarState[], muted: string[]) => void;
    syncFurniture: (items: PlacedFurnitureItem[]) => void;
    syncGhostFurniture: (catalogId: string | null, rotDeg: number) => void;
    syncPlacementGrid: (visible: boolean) => void;
    applySitPose: (target: { x: number; z: number; yaw: number } | null) => void;
    applyCameraMode: (view: CameraViewMode, zoomPreset: IsoZoomPreset) => void;
    walkToPortal: (portal: RoomPortal) => void;
    requestRender: () => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onLost);
    renderer.domElement.addEventListener('webglcontextrestored', onRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf4f2ed);
    scene.fog = new THREE.FogExp2(0xf4f2ed, 0.0011);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.72;
    pmrem.dispose();

    const hemiLight = new THREE.HemisphereLight(0xf8fbff, 0xe4ddd0, 0.8);
    hemiLight.position.set(0, 120, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff6e8, 1.44);
    keyLight.position.set(95, 145, 85);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 6;
    keyLight.shadow.camera.far = 420;
    const sd = 85;
    keyLight.shadow.camera.left = -sd;
    keyLight.shadow.camera.right = sd;
    keyLight.shadow.camera.top = sd;
    keyLight.shadow.camera.bottom = -sd;
    keyLight.shadow.bias = -0.00035;
    keyLight.shadow.normalBias = 0.025;
    keyLight.shadow.radius = 2.4;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xdcecff, 0.5);
    rimLight.position.set(-100, 82, -95);
    scene.add(rimLight);

    // Lightweight architectural cove & overhead fill lights (no shadow maps)
    const coveFillA = new THREE.PointLight(0xffefd8, 0.75, 45, 1.5);
    coveFillA.position.set(0, 6.2, -12);
    scene.add(coveFillA);

    const coveFillB = new THREE.PointLight(0xfff4e4, 0.6, 45, 1.5);
    coveFillB.position.set(-12, 6.2, 0);
    scene.add(coveFillB);

    const aspect = container.clientWidth / Math.max(1, container.clientHeight);
    const frustumHalf = 36;
    const orthoCam = new THREE.OrthographicCamera(
      -frustumHalf * aspect,
      frustumHalf * aspect,
      frustumHalf,
      -frustumHalf,
      -350,
      1100,
    );
    orthoCam.position.set(140, 118, 140);
    orthoCam.layers.enable(0);
    orthoCam.layers.enable(1);

    const perspCam = new THREE.PerspectiveCamera(48, aspect, 0.3, 600);
    perspCam.position.set(0, 7, 10);
    perspCam.layers.enable(0);
    perspCam.layers.enable(1);

    const orthoControls = new OrbitControls(orthoCam, renderer.domElement);
    orthoControls.enableDamping = !isSoftwareGl;
    orthoControls.dampingFactor = 0.08;
    orthoControls.minPolarAngle = 0.08;
    orthoControls.maxPolarAngle = Math.PI * 0.56;
    orthoControls.minZoom = 0.65;
    orthoControls.maxZoom = 7.5;
    orthoControls.enablePan = true;
    orthoControls.screenSpacePanning = false;
    orthoControls.target.set(0, 1.45, 0);
    orthoControls.update();

    const perspControls = new OrbitControls(perspCam, renderer.domElement);
    perspControls.enableDamping = !isSoftwareGl;
    perspControls.dampingFactor = 0.08;
    perspControls.minDistance = 2.0;
    perspControls.maxDistance = 22;
    perspControls.minPolarAngle = 0.08;
    perspControls.maxPolarAngle = Math.PI * 0.68;
    perspControls.enablePan = true;
    perspControls.screenSpacePanning = false;
    perspControls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_ROTATE,
    };
    perspControls.enabled = false;

    let activeCam: THREE.Camera = orthoCam;
    let activeControls: OrbitControls = orthoControls;

    const mats = createPromenadeMaterials(
      isSoftwareGl,
      renderer.capabilities.getMaxAnisotropy(),
    );

    let localAvatar: FashionDollRig = createFashionDollAvatar(propsRef.current.loadout, mats, {
      isLocal: true,
    });
    scene.add(localAvatar.group);

    // Click-to-walk target ring
    const ringGeo = new THREE.RingGeometry(0.55, 0.8, 28);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf28fb1,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    });
    const destRing = new THREE.Mesh(ringGeo, ringMat);
    destRing.position.y = 0.05;
    destRing.visible = false;
    scene.add(destRing);

    // Peer rigs map (supports smooth door walk-in and walk-out visibility for other players)
    const peerRigs = new Map<
      string,
      {
        rig: FashionDollRig;
        loadoutHash: string;
        targetX: number;
        targetZ: number;
        targetYaw: number;
        isMoving: boolean;
        peer: PeerAvatarState;
        departingPortal: RoomPortal | null;
        departingUntil: number;
        enteringDoorId: string | null;
        enteringUntil: number;
      }
    >();

    // Furniture groups
    let placedFurnitureSet: {
      group: THREE.Group;
      interactiveMeshes: THREE.Object3D[];
      dispose: () => void;
    } | null = null;
    let ghostMesh: BuiltFurnitureMesh | null = null;
    let ghostCatalogId: string | null = null;
    let ghostPos = { x: 0, z: 0 };

    let currentShell: BuiltRoomShell | null = null;
    let placementGrid: THREE.GridHelper | null = null;
    let activeSpec = propsRef.current.roomSpec;

    const avatarState = {
      x: spawnRequest.x,
      z: spawnRequest.z,
      yaw: 0,
      destX: null as number | null,
      destZ: null as number | null,
      pendingPortal: null as RoomPortal | null,
      transitingPortal: null as RoomPortal | null,
      enteringDoorId: null as string | null,
      lastNearbyId: null as string | null,
      lastReport: 0,
      lastLabelReport: 0,
      isMoving: false,
      isSitting: false,
    };

    const keys: Record<string, boolean> = {};
    let pointerDownPos = { x: 0, y: 0 };
    let lastTap: {
      kind: 'portal' | 'furniture' | 'peer' | 'self';
      targetId: string;
      time: number;
      x: number;
      y: number;
    } | null = null;
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);

    function getPortalPoint(portal: RoomPortal, inset: number) {
      return {
        x:
          portal.wall === 'west'
            ? portal.x + inset
            : portal.wall === 'east'
              ? portal.x - inset
              : portal.x,
        z:
          portal.wall === 'north'
            ? portal.z + inset
            : portal.wall === 'south'
              ? portal.z - inset
              : portal.z,
      };
    }

    function getPortalThroughPoint(portal: RoomPortal) {
      return getPortalPoint(portal, -0.2);
    }

    function getPortalInwardYaw(portal: RoomPortal): number {
      if (portal.wall === 'north') return 0;
      if (portal.wall === 'south') return Math.PI;
      if (portal.wall === 'west') return Math.PI / 2;
      return -Math.PI / 2;
    }

    function getPortalOutwardYaw(portal: RoomPortal): number {
      if (portal.wall === 'north') return Math.PI;
      if (portal.wall === 'south') return 0;
      if (portal.wall === 'west') return -Math.PI / 2;
      return Math.PI / 2;
    }

    function findNearestSwingPortal(
      spec: RoomShellSpec,
      px: number,
      pz: number,
      maxDist: number,
    ): RoomPortal | null {
      let best: RoomPortal | null = null;
      let bestD2 = maxDist * maxDist;
      for (const pt of spec.portals) {
        if (pt.isElevator) continue;
        const d2 = (px - pt.x) ** 2 + (pz - pt.z) ** 2;
        if (d2 < bestD2) {
          bestD2 = d2;
          best = pt;
        }
      }
      return best;
    }

    function rebuildLocalAvatar(nextLoadout: AvatarLoadout) {
      scene.remove(localAvatar.group);
      localAvatar.dispose();
      localAvatar = createFashionDollAvatar(nextLoadout, mats, { isLocal: true });
      localAvatar.group.position.set(avatarState.x, 0, avatarState.z);
      localAvatar.group.rotation.y = avatarState.yaw;
      scene.add(localAvatar.group);
      requestRender();
    }

    function syncPeers(peers: PeerAvatarState[], muted: string[]) {
      const now = performance.now();
      const recentEvents = propsRef.current.doorTransitEvents || [];
      const incomingIds = new Set(peers.map((p) => p.id));

      for (const [id, entry] of peerRigs.entries()) {
        if (!incomingIds.has(id)) {
          if (entry.departingPortal) continue;
          // Check if peer just exited through a regular door in this room so others watch them walk through
          const exitEv = recentEvents.find(
            (ev) =>
              ev.peerId === id &&
              ev.roomId === activeSpec.id &&
              ev.phase === 'exiting' &&
              Date.now() - ev.timestamp < 3000,
          );
          const exitPortal = exitEv
            ? activeSpec.portals.find((pt) => pt.id === exitEv.portalId && !pt.isElevator) || null
            : findNearestSwingPortal(
                activeSpec,
                entry.rig.group.position.x,
                entry.rig.group.position.z,
                3.6,
              );

          if (exitPortal) {
            const thru = getPortalThroughPoint(exitPortal);
            entry.departingPortal = exitPortal;
            entry.departingUntil = now + 950;
            entry.targetX = thru.x;
            entry.targetZ = thru.z;
            entry.targetYaw = getPortalOutwardYaw(exitPortal);
            entry.isMoving = true;
            continue;
          }

          scene.remove(entry.rig.group);
          entry.rig.dispose();
          peerRigs.delete(id);
        }
      }

      for (const p of peers) {
        const h = hashLoadout(p.loadout);
        const existing = peerRigs.get(p.id);
        if (!existing || existing.loadoutHash !== h) {
          if (existing) {
            scene.remove(existing.rig.group);
            existing.rig.dispose();
          }
          const rig = createFashionDollAvatar(p.loadout, mats, {
            isLocal: false,
            peerId: p.id,
          });

          // If this is a newly arriving peer entering through a regular door, start them inside the doorway walking in
          let startX = p.x;
          let startZ = p.z;
          let startYaw = p.yaw;
          let enteringDoorId: string | null = null;
          let enteringUntil = 0;

          if (!existing) {
            const enterEv = recentEvents.find(
              (ev) =>
                ev.peerId === p.id &&
                ev.roomId === activeSpec.id &&
                ev.phase === 'entering' &&
                Date.now() - ev.timestamp < 3000,
            );
            const inPortal = enterEv
              ? activeSpec.portals.find((pt) => pt.id === enterEv.portalId && !pt.isElevator) || null
              : findNearestSwingPortal(activeSpec, p.x, p.z, 3.8);
            if (inPortal) {
              const doorPt = getPortalPoint(inPortal, -0.22);
              startX = doorPt.x;
              startZ = doorPt.z;
              startYaw = getPortalInwardYaw(inPortal);
              enteringDoorId = inPortal.id;
              enteringUntil = now + 1050;
            }
          }

          rig.group.position.set(startX, 0, startZ);
          rig.group.rotation.y = startYaw;
          scene.add(rig.group);
          peerRigs.set(p.id, {
            rig,
            loadoutHash: h,
            targetX: p.x,
            targetZ: p.z,
            targetYaw: p.yaw,
            isMoving: p.isMoving || Boolean(enteringDoorId),
            peer: p,
            departingPortal: null,
            departingUntil: 0,
            enteringDoorId,
            enteringUntil,
          });
        } else {
          existing.departingPortal = null;
          existing.departingUntil = 0;
          existing.targetX = p.x;
          existing.targetZ = p.z;
          existing.targetYaw = p.yaw;
          existing.isMoving = p.isMoving;
          existing.peer = p;
          const isMuted = muted.includes(p.id);
          updateFashionDollVoiceVisual(
            existing.rig,
            p.isTalking && !isMuted,
            p.voiceRange,
            false,
          );
        }
      }
      requestRender();
    }

    function syncFurniture(items: PlacedFurnitureItem[]) {
      if (placedFurnitureSet) {
        scene.remove(placedFurnitureSet.group);
        placedFurnitureSet.dispose();
        placedFurnitureSet = null;
      }
      if (items.length > 0) {
        placedFurnitureSet = buildPlacedFurnitureSet(items, mats);
        scene.add(placedFurnitureSet.group);
      }
      requestRender();
    }

    function syncGhostFurniture(catalogId: string | null, rotDeg: number) {
      if (catalogId !== ghostCatalogId) {
        if (ghostMesh) {
          scene.remove(ghostMesh.group);
          ghostMesh.dispose();
          ghostMesh = null;
        }
        ghostCatalogId = catalogId;
        if (catalogId) {
          ghostMesh = buildFurnitureGroup(catalogId, mats, { isGhost: true });
          ghostMesh.group.position.set(ghostPos.x, 0, ghostPos.z);
          scene.add(ghostMesh.group);
        }
      }
      if (ghostMesh) {
        ghostMesh.group.rotation.y = (rotDeg * Math.PI) / 180;
      }
      requestRender();
    }

    function syncPlacementGrid(visible: boolean) {
      if (placementGrid) {
        placementGrid.visible = visible;
      }
      requestRender();
    }

    function applySitPose(target: { x: number; z: number; yaw: number } | null) {
      if (target) {
        avatarState.isSitting = true;
        avatarState.destX = null;
        avatarState.destZ = null;
        avatarState.pendingPortal = null;
        destRing.visible = false;
        avatarState.x = target.x;
        avatarState.z = target.z;
        avatarState.yaw = target.yaw;
        localAvatar.group.position.set(target.x, 0, target.z);
        localAvatar.group.rotation.y = target.yaw;
        setFashionDollPose(localAvatar, true);
      } else {
        avatarState.isSitting = false;
        setFashionDollPose(localAvatar, false);
      }
      requestRender();
    }

    const wallAlpha = { north: 1, south: 1, west: 1, east: 1 };
    const cornerAlpha = { nw: 1, ne: 1, sw: 1, se: 1 };

    function updateDynamicWallCutaway(dt = 0.016, immediate = false): boolean {
      if (!currentShell) return false;
      const view = propsRef.current.cameraView;

      let hideNorth = false;
      let hideSouth = false;
      let hideWest = false;
      let hideEast = false;

      if (view === 'third-person') {
        // Inside third-person view all 4 walls enclose the player; fade only if camera pushes right against a wall
        const hw = activeSpec.width / 2;
        const hd = activeSpec.depth / 2;
        hideNorth = perspCam.position.z < -hd + 0.35;
        hideSouth = perspCam.position.z > hd - 0.35;
        hideWest = perspCam.position.x < -hw + 0.35;
        hideEast = perspCam.position.x > hw - 0.35;
      } else {
        const dx = activeCam.position.x - activeControls.target.x;
        const dy = activeCam.position.y - activeControls.target.y;
        const dz = activeCam.position.z - activeControls.target.z;
        const horizLen = Math.hypot(dx, dz);

        // Straight-down overhead plan keeps all 4 full walls visible framing the space
        const isSteepTopDown = view === 'overhead' && dy > horizLen * 2.1;
        if (!isSteepTopDown && horizLen > 0.01) {
          const nx = dx / horizLen;
          const nz = dz / horizLen;
          const threshold = 0.22;

          if (activeSpec.kind === 'roof') {
            // Keep open glass East/West roof balustrades visible; fade tall North/South lift bulkheads when viewing from behind
            hideSouth = nz > threshold;
            hideNorth = nz < -threshold;
          } else {
            hideSouth = nz > threshold;
            hideNorth = nz < -threshold;
            hideEast = nx > threshold;
            hideWest = nx < -threshold;
          }
        }
      }

      const wallTargets = {
        north: hideNorth ? 0 : 1,
        south: hideSouth ? 0 : 1,
        west: hideWest ? 0 : 1,
        east: hideEast ? 0 : 1,
      };
      const cornerTargets = {
        nw: !hideNorth || !hideWest ? 1 : 0,
        ne: !hideNorth || !hideEast ? 1 : 0,
        sw: !hideSouth || !hideWest ? 1 : 0,
        se: !hideSouth || !hideEast ? 1 : 0,
      };

      let animating = false;
      const dampRate = 14;
      (['north', 'south', 'west', 'east'] as const).forEach((side) => {
        const target = wallTargets[side];
        if (immediate) {
          wallAlpha[side] = target;
        } else if (Math.abs(wallAlpha[side] - target) > 0.008) {
          wallAlpha[side] = THREE.MathUtils.damp(wallAlpha[side], target, dampRate, dt);
          if (Math.abs(wallAlpha[side] - target) <= 0.008) {
            wallAlpha[side] = target;
          } else {
            animating = true;
          }
        }
        currentShell?.setWallOpacity(side, wallAlpha[side]);
      });

      (['nw', 'ne', 'sw', 'se'] as const).forEach((corner) => {
        const target = cornerTargets[corner];
        if (immediate) {
          cornerAlpha[corner] = target;
        } else if (Math.abs(cornerAlpha[corner] - target) > 0.008) {
          cornerAlpha[corner] = THREE.MathUtils.damp(cornerAlpha[corner], target, dampRate, dt);
          if (Math.abs(cornerAlpha[corner] - target) <= 0.008) {
            cornerAlpha[corner] = target;
          } else {
            animating = true;
          }
        }
        currentShell?.setCornerOpacity(corner, cornerAlpha[corner]);
      });

      return animating;
    }

    function applyCameraMode(view: CameraViewMode, zoomPreset: IsoZoomPreset) {
      const isoDiag = activeSpec.width * 0.72 + activeSpec.depth * 0.72;
      const dynamicMinZoom = THREE.MathUtils.clamp(82 / Math.max(18, isoDiag), 0.65, 1.85);
      orthoControls.minZoom = dynamicMinZoom;

      if (view === 'isometric') {
        activeCam = orthoCam;
        activeControls = orthoControls;
        orthoControls.enabled = true;
        perspControls.enabled = false;

        if (zoomPreset === 'fit') {
          orthoCam.zoom = Math.max(
            dynamicMinZoom,
            THREE.MathUtils.clamp(92 / Math.max(18, isoDiag), 0.68, 2.1),
          );
          orthoCam.updateProjectionMatrix();
          orthoControls.target.set(0, 1.45, 0);
          orthoCam.position.set(140, 118, 140);
          orthoControls.update();
        } else {
          const maxDim = Math.max(activeSpec.width, activeSpec.depth);
          const minDim = Math.min(activeSpec.width, activeSpec.depth);
          const baseZoom = Math.max(
            dynamicMinZoom * 1.15,
            maxDim <= 18 ? 2.2 : maxDim <= 30 ? 1.65 : minDim <= 25 ? 1.4 : 1.2,
          );
          orthoCam.zoom = zoomPreset === 'close' ? Math.min(6.0, baseZoom * 1.65) : baseZoom;
          orthoCam.updateProjectionMatrix();
          orthoControls.target.set(avatarState.x, 1.45, avatarState.z);
          orthoCam.position.set(avatarState.x + 140, 118, avatarState.z + 140);
          orthoControls.update();
        }
      } else if (view === 'third-person') {
        avatarState.destX = null;
        avatarState.destZ = null;
        avatarState.pendingPortal = null;
        destRing.visible = false;
        activeCam = perspCam;
        activeControls = perspControls;
        orthoControls.enabled = false;
        perspControls.enabled = true;
        perspControls.minDistance = 2.0;
        perspControls.maxDistance = THREE.MathUtils.clamp(
          Math.min(activeSpec.width, activeSpec.depth) * 0.65,
          7,
          22,
        );

        const backX = -Math.sin(avatarState.yaw) * 6.0;
        const backZ = -Math.cos(avatarState.yaw) * 6.0;
        perspControls.target.set(avatarState.x, 1.55, avatarState.z);
        perspCam.position.set(avatarState.x + backX, 3.6, avatarState.z + backZ);
        perspControls.update();
      } else {
        // overhead plan perspective
        activeCam = perspCam;
        activeControls = perspControls;
        orthoControls.enabled = false;
        perspControls.enabled = true;
        perspControls.minDistance = 6.0;
        perspControls.maxDistance = THREE.MathUtils.clamp(
          Math.max(activeSpec.width, activeSpec.depth) * 0.92,
          16,
          68,
        );

        const h = THREE.MathUtils.clamp(
          Math.max(activeSpec.width, activeSpec.depth) * 0.62,
          14,
          58,
        );
        perspControls.target.set(0, 0, 0);
        perspCam.position.set(0, h, 8);
        perspControls.update();
      }
      updateDynamicWallCutaway(0, true);
      requestRender();
    }

    function rebuildRoom(
      spec: RoomShellSpec,
      claimed: boolean,
      sx: number,
      sz: number,
      preserveAvatarPos = false,
    ) {
      if (currentShell) {
        scene.remove(currentShell.group);
        currentShell.dispose();
      }
      if (placementGrid) {
        scene.remove(placementGrid);
        placementGrid.dispose();
        placementGrid = null;
      }
      activeSpec = spec;
      currentShell = buildIsoRoomShell(spec, mats, claimed);
      scene.add(currentShell.group);

      // Calibrate shadow frustum & architectural lighting atmosphere per room scale/kind
      const maxDim = Math.max(spec.width, spec.depth);
      const shadowSpan = Math.max(11, maxDim * 0.66);
      const lightDist = Math.max(30, shadowSpan * 1.45);
      keyLight.position.set(lightDist * 0.72, lightDist * 1.15, lightDist * 0.64);
      keyLight.shadow.camera.left = -shadowSpan;
      keyLight.shadow.camera.right = shadowSpan;
      keyLight.shadow.camera.top = shadowSpan;
      keyLight.shadow.camera.bottom = -shadowSpan;
      keyLight.shadow.camera.near = Math.max(4, lightDist * 0.15);
      keyLight.shadow.camera.far = lightDist * 3.4;
      keyLight.shadow.camera.updateProjectionMatrix();

      if (spec.kind === 'roof') {
        const skyColor = 0xeef3f8;
        scene.background = new THREE.Color(skyColor);
        scene.fog = new THREE.FogExp2(skyColor, 0.00065);
        hemiLight.intensity = 0.88;
        keyLight.intensity = 1.62;
        rimLight.intensity = 0.56;
        coveFillA.intensity = 0;
        coveFillB.intensity = 0;
        renderer.toneMappingExposure = 1.05;
      } else if (spec.kind === 'elevator') {
        const bg = 0xf1efe9;
        scene.background = new THREE.Color(bg);
        scene.fog = new THREE.FogExp2(bg, 0.001);
        hemiLight.intensity = 0.72;
        keyLight.intensity = 1.15;
        rimLight.intensity = 0.42;
        coveFillA.color.setHex(0xf6f9ff);
        coveFillA.intensity = isSoftwareGl ? 0.55 : 1.05;
        coveFillA.distance = 18;
        coveFillA.position.set(0, 3.7, -0.6);
        coveFillB.color.setHex(0xffeed6);
        coveFillB.intensity = isSoftwareGl ? 0.35 : 0.65;
        coveFillB.distance = 14;
        coveFillB.position.set(-2.5, 2.8, 0);
        renderer.toneMappingExposure = 1.06;
      } else if (spec.kind === 'loft') {
        const bg = 0xf5f2ec;
        scene.background = new THREE.Color(bg);
        scene.fog = new THREE.FogExp2(bg, 0.001);
        hemiLight.intensity = 0.78;
        keyLight.intensity = 1.38;
        rimLight.intensity = 0.48;
        coveFillA.color.setHex(0xffefd8);
        coveFillA.intensity = isSoftwareGl ? 0.45 : 0.85;
        coveFillA.distance = 22;
        coveFillA.position.set(0, 4.1, -spec.depth * 0.22);
        coveFillB.color.setHex(0xfff4e6);
        coveFillB.intensity = isSoftwareGl ? 0.3 : 0.55;
        coveFillB.distance = 20;
        coveFillB.position.set(-spec.width * 0.22, 4.0, 0.5);
        renderer.toneMappingExposure = 1.04;
      } else if (spec.kind === 'shop') {
        const bg = 0xf6f5f1;
        scene.background = new THREE.Color(bg);
        scene.fog = new THREE.FogExp2(bg, 0.001);
        hemiLight.intensity = 0.82;
        keyLight.intensity = 1.48;
        rimLight.intensity = 0.52;
        coveFillA.color.setHex(0xfff5e8);
        coveFillA.intensity = isSoftwareGl ? 0.5 : 0.95;
        coveFillA.distance = 26;
        coveFillA.position.set(0, 4.2, -spec.depth * 0.2);
        coveFillB.color.setHex(0xf4f8ff);
        coveFillB.intensity = isSoftwareGl ? 0.35 : 0.6;
        coveFillB.distance = 24;
        coveFillB.position.set(-spec.width * 0.24, 4.1, 0);
        renderer.toneMappingExposure = 1.05;
      } else if (spec.kind === 'player-building') {
        const mood = spec.customLightingMood || 'daylight';
        if (mood === 'club') {
          const bg = 0x161424;
          scene.background = new THREE.Color(bg);
          scene.fog = new THREE.FogExp2(bg, 0.0014);
          hemiLight.intensity = 0.45;
          keyLight.intensity = 0.85;
          rimLight.intensity = 0.72;
          coveFillA.color.setHex(0xf28fb1);
          coveFillA.intensity = isSoftwareGl ? 0.8 : 1.5;
          coveFillA.distance = Math.max(32, maxDim * 1.1);
          coveFillA.position.set(-spec.width * 0.25, 4.5, -spec.depth * 0.22);
          coveFillB.color.setHex(0x9d7cf4);
          coveFillB.intensity = isSoftwareGl ? 0.75 : 1.4;
          coveFillB.distance = Math.max(32, maxDim * 1.1);
          coveFillB.position.set(spec.width * 0.25, 4.5, spec.depth * 0.22);
          renderer.toneMappingExposure = 1.02;
        } else if (mood === 'evening') {
          const bg = 0xe8e5ef;
          scene.background = new THREE.Color(bg);
          scene.fog = new THREE.FogExp2(bg, 0.0011);
          hemiLight.intensity = 0.62;
          keyLight.intensity = 1.05;
          rimLight.intensity = 0.56;
          coveFillA.color.setHex(0xffd9b3);
          coveFillA.intensity = isSoftwareGl ? 0.55 : 1.1;
          coveFillA.distance = Math.max(32, maxDim);
          coveFillA.position.set(0, 4.8, -spec.depth * 0.2);
          coveFillB.color.setHex(0xd8d0ff);
          coveFillB.intensity = isSoftwareGl ? 0.4 : 0.75;
          coveFillB.distance = Math.max(28, maxDim * 0.9);
          coveFillB.position.set(-spec.width * 0.22, 4.5, 0.5);
          renderer.toneMappingExposure = 1.02;
        } else if (mood === 'warm') {
          const bg = 0xf7f1e7;
          scene.background = new THREE.Color(bg);
          scene.fog = new THREE.FogExp2(bg, 0.00095);
          hemiLight.intensity = 0.82;
          keyLight.intensity = 1.42;
          rimLight.intensity = 0.48;
          coveFillA.color.setHex(0xffe6c2);
          coveFillA.intensity = isSoftwareGl ? 0.55 : 1.05;
          coveFillA.distance = Math.max(32, maxDim);
          coveFillA.position.set(0, 5.2, -spec.depth * 0.2);
          coveFillB.color.setHex(0xfff1dc);
          coveFillB.intensity = isSoftwareGl ? 0.4 : 0.72;
          coveFillB.distance = Math.max(28, maxDim * 0.9);
          coveFillB.position.set(-spec.width * 0.22, 4.8, 0.4);
          renderer.toneMappingExposure = 1.05;
        } else {
          const bg = 0xf5f4f0;
          scene.background = new THREE.Color(bg);
          scene.fog = new THREE.FogExp2(bg, 0.0009);
          hemiLight.intensity = 0.84;
          keyLight.intensity = 1.48;
          rimLight.intensity = 0.52;
          coveFillA.color.setHex(0xfff6ea);
          coveFillA.intensity = isSoftwareGl ? 0.5 : 0.95;
          coveFillA.distance = Math.max(36, maxDim);
          coveFillA.position.set(0, 5.4, -spec.depth * 0.22);
          coveFillB.color.setHex(0xf4f8ff);
          coveFillB.intensity = isSoftwareGl ? 0.35 : 0.65;
          coveFillB.distance = Math.max(32, maxDim * 0.9);
          coveFillB.position.set(-spec.width * 0.24, 5.0, 0);
          renderer.toneMappingExposure = 1.05;
        }
      } else {
        // Grand Concourses, Wings & Back Halls
        const bg = 0xf4f2ed;
        scene.background = new THREE.Color(bg);
        scene.fog = new THREE.FogExp2(bg, 0.00095);
        hemiLight.intensity = 0.8;
        keyLight.intensity = 1.44;
        rimLight.intensity = 0.5;
        coveFillA.color.setHex(0xfff1dc);
        coveFillA.intensity = isSoftwareGl ? 0.6 : 1.25;
        coveFillA.distance = Math.max(48, maxDim * 0.95);
        coveFillA.position.set(0, 6.4, -spec.depth * 0.28);
        coveFillB.color.setHex(0xfff4e4);
        coveFillB.intensity = isSoftwareGl ? 0.45 : 0.95;
        coveFillB.distance = Math.max(44, maxDim * 0.85);
        coveFillB.position.set(-spec.width * 0.28, 6.4, 0);
        renderer.toneMappingExposure = 1.05;
      }

      const gridSize = Math.max(spec.width, spec.depth);
      const gridDivs = Math.max(8, Math.round(gridSize));
      placementGrid = new THREE.GridHelper(gridSize, gridDivs, 0x9d7cf4, 0xd8d5e8);
      placementGrid.position.y = 0.025;
      placementGrid.visible = Boolean(propsRef.current.decorateMode && propsRef.current.showPlacementGrid);
      scene.add(placementGrid);

      const hw = Math.max(0.6, spec.width / 2 - 0.85);
      const hd = Math.max(0.6, spec.depth / 2 - 0.85);
      const clampedSx = THREE.MathUtils.clamp(preserveAvatarPos ? avatarState.x : sx, -hw, hw);
      const clampedSz = THREE.MathUtils.clamp(preserveAvatarPos ? avatarState.z : sz, -hd, hd);

      if (preserveAvatarPos) {
        avatarState.x = clampedSx;
        avatarState.z = clampedSz;
        localAvatar.group.position.set(avatarState.x, 0, avatarState.z);
        updateDynamicWallCutaway(0, true);
        requestRender();
        return;
      }

      // Clear any departing peer animations from the previous room
      for (const [id, entry] of peerRigs.entries()) {
        if (entry.departingPortal) {
          scene.remove(entry.rig.group);
          entry.rig.dispose();
          peerRigs.delete(id);
        }
      }

      // If spawning next to a regular door, walk smoothly IN through the open doorway (visible to others too!)
      const entryDoor =
        spec.kind !== 'elevator' && spec.kind !== 'roof'
          ? findNearestSwingPortal(spec, clampedSx, clampedSz, 4.2)
          : null;

      avatarState.pendingPortal = null;
      avatarState.transitingPortal = null;
      avatarState.lastNearbyId = null;
      avatarState.isSitting = false;
      setFashionDollPose(localAvatar, false);
      destRing.visible = false;

      if (entryDoor) {
        const startDoorPt = getPortalPoint(entryDoor, -0.22);
        const clearPt = getPortalPoint(entryDoor, 2.25);
        const destX =
          entryDoor.wall === 'west'
            ? Math.max(clampedSx, Math.min(hw, clearPt.x))
            : entryDoor.wall === 'east'
              ? Math.min(clampedSx, Math.max(-hw, clearPt.x))
              : clampedSx;
        const destZ =
          entryDoor.wall === 'north'
            ? Math.max(clampedSz, Math.min(hd, clearPt.z))
            : entryDoor.wall === 'south'
              ? Math.min(clampedSz, Math.max(-hd, clearPt.z))
              : clampedSz;

        avatarState.x = startDoorPt.x;
        avatarState.z = startDoorPt.z;
        avatarState.yaw = getPortalInwardYaw(entryDoor);
        avatarState.destX = destX;
        avatarState.destZ = destZ;
        avatarState.enteringDoorId = entryDoor.id;
        propsRef.current.onDoorTransit?.({
          roomId: spec.id,
          portalId: entryDoor.id,
          phase: 'entering',
          wall: entryDoor.wall,
          doorX: entryDoor.x,
          doorZ: entryDoor.z,
        });
      } else {
        avatarState.x = clampedSx;
        avatarState.z = clampedSz;
        avatarState.destX = null;
        avatarState.destZ = null;
        avatarState.enteringDoorId = null;
      }

      localAvatar.group.position.set(avatarState.x, 0, avatarState.z);
      localAvatar.group.rotation.y = avatarState.yaw;
      syncElevatorDoors(0, true);
      // Do NOT snap swing doors open — let entry door push inward smoothly with the player walking in!
      applyCameraMode(propsRef.current.cameraView, propsRef.current.isoZoomPreset);
      propsRef.current.onNearbyPortalChange(null);
      propsRef.current.onAvatarCoordsChange({
        x: avatarState.x,
        z: avatarState.z,
        yaw: avatarState.yaw,
        isMoving: Boolean(entryDoor),
        isSitting: false,
      });
      requestRender();
    }

    function isElevatorOpenHere(elevatorId: string): boolean {
      const p = propsRef.current;
      const tr = p.elevatorTransit[elevatorId];
      if (activeSpec.kind === 'elevator') {
        return !tr?.isMoving && Boolean(tr?.doorsOpen);
      }
      const liftFloor = p.elevatorFloorMap[elevatorId] || 'LL';
      return liftFloor === activeSpec.floorId && !tr?.isMoving && Boolean(tr?.doorsOpen);
    }

    function syncElevatorDoors(dt: number, immediate = false): boolean {
      if (!currentShell || currentShell.elevatorDoors.length === 0) return false;
      const p = propsRef.current;
      let animating = false;
      for (const rig of currentShell.elevatorDoors) {
        const openHere = isElevatorOpenHere(rig.elevatorId);
        const target = openHere ? 1 : 0;
        const tr = p.elevatorTransit[rig.elevatorId];
        if (immediate) {
          rig.openAmount = target;
        } else if (Math.abs(rig.openAmount - target) > 0.004) {
          rig.openAmount = THREE.MathUtils.damp(rig.openAmount, target, 7.5, dt);
          if (Math.abs(rig.openAmount - target) <= 0.004) {
            rig.openAmount = target;
          } else {
            animating = true;
          }
        }
        rig.leftLeaf.position.x = rig.closedLeftX - rig.openSlideDist * rig.openAmount;
        rig.rightLeaf.position.x = rig.closedRightX + rig.openSlideDist * rig.openAmount;

        if (openHere) {
          rig.displayMat.color.setHex(0x6ee7b7);
          rig.displayMat.emissive.setHex(0x1ea36b);
          rig.displayMat.emissiveIntensity = 0.9;
        } else if (tr?.isMoving) {
          rig.displayMat.color.setHex(0xf494b8);
          rig.displayMat.emissive.setHex(0xd95689);
          rig.displayMat.emissiveIntensity = 0.95;
        } else {
          rig.displayMat.color.setHex(0x607a94);
          rig.displayMat.emissive.setHex(0x284159);
          rig.displayMat.emissiveIntensity = 0.4;
        }
      }
      return animating;
    }

    function syncSwingDoors(dt: number, immediate = false): boolean {
      if (!currentShell || currentShell.swingDoors.length === 0) return false;
      const nowPerf = performance.now();
      const nowEpoch = Date.now();
      const openDoorIds = new Set<string>();

      // Local player actively walking through or entering a door
      if (avatarState.transitingPortal && !avatarState.transitingPortal.isElevator) {
        openDoorIds.add(avatarState.transitingPortal.id);
      }
      if (avatarState.pendingPortal && !avatarState.pendingPortal.isElevator) {
        const pt = avatarState.pendingPortal;
        if (Math.hypot(avatarState.x - pt.x, avatarState.z - pt.z) < 2.05) {
          openDoorIds.add(pt.id);
        }
      }
      if (avatarState.enteringDoorId) {
        openDoorIds.add(avatarState.enteringDoorId);
      }

      // Remote peers walking in or out through doors
      for (const entry of peerRigs.values()) {
        if (entry.departingPortal) {
          openDoorIds.add(entry.departingPortal.id);
        }
        if (entry.enteringDoorId && nowPerf < entry.enteringUntil) {
          openDoorIds.add(entry.enteringDoorId);
        }
      }

      // Recent remote door transit broadcasts for this room
      const events = propsRef.current.doorTransitEvents || [];
      for (const ev of events) {
        if (ev.roomId === activeSpec.id && nowEpoch - ev.timestamp < 1150) {
          openDoorIds.add(ev.portalId);
        }
      }

      let animating = false;
      for (const rig of currentShell.swingDoors) {
        const target = openDoorIds.has(rig.portalId) ? 1 : 0;
        if (immediate) {
          rig.openAmount = target;
        } else if (Math.abs(rig.openAmount - target) > 0.004) {
          // Brisk push-open ahead of walking avatar, smooth architectural door-closer behind them
          const speed = target > rig.openAmount ? 11.5 : 4.6;
          rig.openAmount = THREE.MathUtils.damp(rig.openAmount, target, speed, dt);
          if (Math.abs(rig.openAmount - target) <= 0.004) {
            rig.openAmount = target;
          } else {
            animating = true;
          }
        }
        for (const leaf of rig.leaves) {
          leaf.pivot.rotation.y = leaf.openRotationY * rig.openAmount;
        }
      }
      return animating;
    }

    function updateActiveSpecPortals(nextSpec: RoomShellSpec) {
      activeSpec = nextSpec;
      if (currentShell) {
        for (const obj of currentShell.portalMeshes) {
          const oldPortal = obj.userData.portal as RoomPortal | undefined;
          if (!oldPortal) continue;
          const updated = nextSpec.portals.find((np) => np.id === oldPortal.id);
          if (updated) {
            obj.userData.portal = updated;
          }
        }
      }
      requestRender();
    }

    function walkToPortal(portal: RoomPortal) {
      if (!portal.isElevator && propsRef.current.canEnterPortal) {
        const access = propsRef.current.canEnterPortal(portal);
        if (!access.allowed) {
          avatarState.pendingPortal = null;
          avatarState.transitingPortal = null;
          propsRef.current.onPortalBlocked?.(portal, access.reason || 'This door is locked.');
          requestRender();
          return;
        }
      }
      const pt = getPortalPoint(portal, 1.15);
      avatarState.destX = pt.x;
      avatarState.destZ = pt.z;
      avatarState.pendingPortal = portal;
      avatarState.transitingPortal = null;
      avatarState.enteringDoorId = null;
      destRing.position.set(pt.x, 0.05, pt.z);
      destRing.visible = true;
      requestRender();
    }

    const clock = new THREE.Clock();
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let isDisposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (isDisposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function step(delta: number): boolean {
      const dt = Math.min(delta, 0.05);
      let active = false;
      const p = propsRef.current;

      // Update local talking/voice range ring
      updateFashionDollVoiceVisual(
        localAvatar,
        p.isTalking,
        p.voiceRange,
        p.showVoiceRangeHint,
      );

      activeCam.getWorldDirection(_forward);
      _forward.y = 0;
      if (_forward.lengthSq() < 0.001) _forward.set(-1, 0, -1);
      _forward.normalize();
      _right.set(-_forward.z, 0, _forward.x).normalize();

      let keyF = 0;
      let keyR = 0;
      if (keys['KeyW'] || keys['ArrowUp']) keyF += 1;
      if (keys['KeyS'] || keys['ArrowDown']) keyF -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) keyR += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) keyR -= 1;

      keyF += p.mobileMoveVec.z;
      keyR += p.mobileMoveVec.x;

      let vx = 0;
      let vz = 0;
      const meters = p.survivalMeters;
      const minNeed = meters ? Math.min(meters.hunger, meters.thirst) : 100;
      const intox = meters ? meters.intox : 0;
      const needSpeedMult = minNeed <= 0 ? 0.5 : minNeed < 25 ? 0.75 : 1;
      const wantsSprint = Boolean(keys['ShiftLeft'] || keys['ShiftRight']);
      const sprintMult = wantsSprint && intox < 100 ? 1.32 : 1;
      const speed = (activeSpec.width <= 20 ? 8.5 : 17) * needSpeedMult * sprintMult;

      if (Math.abs(keyF) > 0.01 || Math.abs(keyR) > 0.01) {
        avatarState.destX = null;
        avatarState.destZ = null;
        avatarState.pendingPortal = null;
        avatarState.transitingPortal = null;
        avatarState.enteringDoorId = null;
        destRing.visible = false;

        const len = Math.hypot(keyF, keyR);
        const mag = Math.min(1, len);
        const nf = keyF / len;
        const nr = keyR / len;
        const moveSpeed =
          (p.cameraView === 'third-person'
            ? (activeSpec.width <= 20 ? 7.2 : 12.5) * mag * needSpeedMult * sprintMult
            : speed * mag);
        vx = (_forward.x * nf + _right.x * nr) * moveSpeed;
        vz = (_forward.z * nf + _right.z * nr) * moveSpeed;
        // Intoxication movement sway (>0)
        if (intox > 0) {
          const swayTime = performance.now() * 0.0042;
          const swayAmp = (intox / 100) * 0.32;
          const swayVal = Math.sin(swayTime) * swayAmp;
          vx += _right.x * swayVal * moveSpeed;
          vz += _right.z * swayVal * moveSpeed;
        }
      } else if (avatarState.transitingPortal) {
        const portal = avatarState.transitingPortal;
        const thru = getPortalThroughPoint(portal);
        const dx = thru.x - avatarState.x;
        const dz = thru.z - avatarState.z;
        const dist = Math.hypot(dx, dz);
        const doorRig = currentShell?.swingDoors.find((d) => d.portalId === portal.id);
        const doorOpenEnough = !doorRig || doorRig.openAmount >= 0.48;

        if (dist < 0.28 && doorOpenEnough) {
          avatarState.transitingPortal = null;
          avatarState.destX = null;
          avatarState.destZ = null;
          p.onEnterPortal(portal);
        } else if (dist >= 0.28) {
          const transitSpeed = Math.min(speed, 7.5);
          vx = (dx / dist) * transitSpeed;
          vz = (dz / dist) * transitSpeed;
        } else {
          // Wait briefly for door leaf to swing open before completing transition
          active = true;
        }
      } else if (avatarState.destX !== null && avatarState.destZ !== null) {
        const dx = avatarState.destX - avatarState.x;
        const dz = avatarState.destZ - avatarState.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.55) {
          avatarState.x = avatarState.destX;
          avatarState.z = avatarState.destZ;
          avatarState.destX = null;
          avatarState.destZ = null;
          avatarState.enteringDoorId = null;
          destRing.visible = false;

          if (avatarState.pendingPortal) {
            const portalToEnter = avatarState.pendingPortal;
            avatarState.pendingPortal = null;
            if (portalToEnter.isElevator) {
              p.onEnterPortal(portalToEnter);
            } else {
              // Step visibly THROUGH the open doorway frame before transitioning rooms
              avatarState.transitingPortal = portalToEnter;
              p.onDoorTransit?.({
                roomId: activeSpec.id,
                portalId: portalToEnter.id,
                phase: 'exiting',
                wall: portalToEnter.wall,
                doorX: portalToEnter.x,
                doorZ: portalToEnter.z,
              });
              active = true;
            }
          }
        } else {
          if (avatarState.enteringDoorId) {
            const entryRig = currentShell?.swingDoors.find(
              (d) => d.portalId === avatarState.enteringDoorId,
            );
            // Let door begin pushing inward just ahead of avatar so they push the leaf instead of clipping through
            if (entryRig && entryRig.openAmount < 0.24) {
              active = true;
            } else {
              const walkSpeed = Math.min(speed, 6.2);
              vx = (dx / dist) * walkSpeed;
              vz = (dz / dist) * walkSpeed;
            }
          } else {
            vx = (dx / dist) * speed;
            vz = (dz / dist) * speed;
          }
        }
      }

      if (Math.abs(vx) > 0.01 || Math.abs(vz) > 0.01) {
        if (avatarState.isSitting) {
          avatarState.isSitting = false;
          setFashionDollPose(localAvatar, false);
          p.onStandUp?.();
        }
        if (p.activeEmote) {
          resetFashionDollEmotePose(localAvatar);
          p.onClearEmote?.();
        }
        avatarState.isMoving = true;
        const hw = Math.max(0.6, activeSpec.width / 2 - 0.85);
        const hd = Math.max(0.6, activeSpec.depth / 2 - 0.85);
        const nextX = avatarState.x + vx * dt;
        const nextZ = avatarState.z + vz * dt;
        if (avatarState.transitingPortal || avatarState.enteringDoorId) {
          // Allow walking right through the doorway opening without wall clamp clipping them back
          avatarState.x = THREE.MathUtils.clamp(nextX, -activeSpec.width / 2 - 0.4, activeSpec.width / 2 + 0.4);
          avatarState.z = THREE.MathUtils.clamp(nextZ, -activeSpec.depth / 2 - 0.4, activeSpec.depth / 2 + 0.4);
        } else {
          avatarState.x = THREE.MathUtils.clamp(nextX, -hw, hw);
          avatarState.z = THREE.MathUtils.clamp(nextZ, -hd, hd);
        }
        localAvatar.group.position.set(avatarState.x, 0, avatarState.z);

        const targetYaw = Math.atan2(vx, vz);
        let diff = targetYaw - avatarState.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        avatarState.yaw += diff * Math.min(1, 14 * dt);
        localAvatar.group.rotation.y = avatarState.yaw;

        resetFashionDollEmotePose(localAvatar);
        localAvatar.walkPhase += dt * 11;
        const swing = Math.sin(localAvatar.walkPhase) * 0.55;
        localAvatar.leftLeg.rotation.x = swing;
        localAvatar.rightLeg.rotation.x = -swing;
        localAvatar.leftArm.rotation.x = -swing * 0.7;

        // Subtle forward hand-push animation while pushing a door inward
        const pushingDoorId = avatarState.enteringDoorId || avatarState.transitingPortal?.id;
        const pushingRig = pushingDoorId
          ? currentShell?.swingDoors.find((d) => d.portalId === pushingDoorId)
          : null;
        if (pushingRig && pushingRig.openAmount < 0.88) {
          localAvatar.rightArm.rotation.x = -1.12;
        } else {
          localAvatar.rightArm.rotation.x = swing * 0.7;
        }

        active = true;
      } else {
        avatarState.isMoving = false;
        if (p.activeEmote) {
          const elapsed = Math.max(0, (Date.now() - (p.emoteStartedAt || Date.now())) / 1000);
          const timedDuration = p.activeEmote === 'dance' ? Infinity : p.activeEmote === 'bow' ? 2.3 : 3.2;
          if (elapsed > timedDuration) {
            resetFashionDollEmotePose(localAvatar);
            p.onClearEmote?.();
          } else {
            applyFashionDollEmote(localAvatar, p.activeEmote, elapsed, avatarState.isSitting);
            active = true;
          }
        } else if (avatarState.isSitting) {
          setFashionDollPose(localAvatar, true);
        } else {
          resetFashionDollEmotePose(localAvatar);
          localAvatar.bodyRoot.position.y = 0;
          localAvatar.leftLeg.rotation.x = THREE.MathUtils.damp(localAvatar.leftLeg.rotation.x, 0, 12, dt);
          localAvatar.rightLeg.rotation.x = THREE.MathUtils.damp(localAvatar.rightLeg.rotation.x, 0, 12, dt);
          localAvatar.leftArm.rotation.x = THREE.MathUtils.damp(localAvatar.leftArm.rotation.x, 0, 12, dt);
          localAvatar.rightArm.rotation.x = THREE.MathUtils.damp(localAvatar.rightArm.rotation.x, 0, 12, dt);
          if (Math.abs(localAvatar.leftLeg.rotation.x) > 0.01) active = true;
        }
      }

      // Smoothly animate peer avatars (including visible walk-out / walk-in through doors & emotes!)
      const nowPerf = performance.now();
      const finishedDepartIds: string[] = [];
      for (const [peerId, entry] of peerRigs.entries()) {
        if (entry.enteringDoorId && nowPerf > entry.enteringUntil) {
          entry.enteringDoorId = null;
        }

        const dx = entry.targetX - entry.rig.group.position.x;
        const dz = entry.targetZ - entry.rig.group.position.z;
        const dist = Math.hypot(dx, dz);

        if (entry.departingPortal) {
          if (dist < 0.25 || nowPerf > entry.departingUntil) {
            finishedDepartIds.push(peerId);
            continue;
          }
          const departSpeed = 7.5;
          const stepDist = Math.min(dist, departSpeed * dt);
          entry.rig.group.position.x += (dx / dist) * stepDist;
          entry.rig.group.position.z += (dz / dist) * stepDist;
          active = true;
        } else if (Math.abs(dx) > 0.02 || Math.abs(dz) > 0.02) {
          entry.rig.group.position.x += THREE.MathUtils.damp(0, dx, 8, dt);
          entry.rig.group.position.z += THREE.MathUtils.damp(0, dz, 8, dt);
          active = true;
        }

        let dyaw = entry.targetYaw - entry.rig.group.rotation.y;
        while (dyaw > Math.PI) dyaw -= Math.PI * 2;
        while (dyaw < -Math.PI) dyaw += Math.PI * 2;
        if (Math.abs(dyaw) > 0.01) {
          entry.rig.group.rotation.y += dyaw * Math.min(1, 10 * dt);
          active = true;
        }
        if (entry.departingPortal || entry.isMoving || dist > 0.15) {
          setFashionDollPose(entry.rig, false);
          entry.rig.walkPhase += dt * 10;
          const s = Math.sin(entry.rig.walkPhase) * 0.5;
          entry.rig.leftLeg.rotation.x = s;
          entry.rig.rightLeg.rotation.x = -s;
          entry.rig.leftArm.rotation.x = -s * 0.65;
          entry.rig.rightArm.rotation.x = s * 0.65;
          active = true;
        } else if (entry.peer.activeEmote) {
          const elapsed = Math.max(0, (Date.now() - (entry.peer.emoteStartedAt || Date.now())) / 1000);
          applyFashionDollEmote(entry.rig, entry.peer.activeEmote, elapsed, Boolean(entry.peer.isSitting));
          active = true;
        } else if (entry.peer.isSitting) {
          setFashionDollPose(entry.rig, true);
        } else {
          setFashionDollPose(entry.rig, false);
          entry.rig.leftLeg.rotation.x = THREE.MathUtils.damp(entry.rig.leftLeg.rotation.x, 0, 10, dt);
          entry.rig.rightLeg.rotation.x = THREE.MathUtils.damp(entry.rig.rightLeg.rotation.x, 0, 10, dt);
          entry.rig.leftArm.rotation.x = THREE.MathUtils.damp(entry.rig.leftArm.rotation.x, 0, 10, dt);
          entry.rig.rightArm.rotation.x = THREE.MathUtils.damp(entry.rig.rightArm.rotation.x, 0, 10, dt);
        }
      }
      for (const peerId of finishedDepartIds) {
        const entry = peerRigs.get(peerId);
        if (entry) {
          scene.remove(entry.rig.group);
          entry.rig.dispose();
          peerRigs.delete(peerId);
          active = true;
        }
      }

      // Camera follow logic (F toggle — disabling Follow unlocks free pan around room/characters)
      const shouldFollow =
        p.followCamera &&
        p.cameraView !== 'overhead' &&
        !(p.cameraView === 'isometric' && p.isoZoomPreset === 'fit');
      activeControls.enablePan = !shouldFollow;

      if (shouldFollow) {
        const targetDx = avatarState.x - activeControls.target.x;
        const targetDz = avatarState.z - activeControls.target.z;
        if (Math.abs(targetDx) > 0.02 || Math.abs(targetDz) > 0.02) {
          const stepX = THREE.MathUtils.damp(0, targetDx, 6.5, dt);
          const stepZ = THREE.MathUtils.damp(0, targetDz, 6.5, dt);
          activeControls.target.x += stepX;
          activeControls.target.z += stepZ;
          activeCam.position.x += stepX;
          activeCam.position.z += stepZ;
          active = true;
        }
      }

      if (activeControls.update() && !isSoftwareGl) {
        active = true;
      }

      // Third-person camera wall/floor collision clamping (allows low-angle upward pitch cleanly)
      if (p.cameraView === 'third-person') {
        const camHw = Math.max(1.5, activeSpec.width / 2 - 0.65);
        const camHd = Math.max(1.5, activeSpec.depth / 2 - 0.65);
        perspCam.position.x = THREE.MathUtils.clamp(perspCam.position.x, -camHw, camHw);
        perspCam.position.z = THREE.MathUtils.clamp(perspCam.position.z, -camHd, camHd);
        perspCam.position.y = Math.max(0.35, perspCam.position.y);
      }

      // Max intoxication (100) camera sway
      if (intox >= 100) {
        const tSway = performance.now() * 0.0016;
        activeCam.rotation.z += Math.sin(tSway) * 0.048;
        active = true;
      }

      // Dynamically fade only walls obstructing the current viewing angle
      if (updateDynamicWallCutaway(dt, false)) {
        active = true;
      }

      // Smoothly animate brushed-steel elevator doors & regular swing doors
      if (syncElevatorDoors(dt, false)) {
        active = true;
      }
      if (syncSwingDoors(dt, false)) {
        active = true;
      }

      const now = performance.now();
      if (now - avatarState.lastReport > 90) {
        avatarState.lastReport = now;
        let nearest: RoomPortal | null = null;
        let bestD2 = 16;
        for (const portal of activeSpec.portals) {
          const inset = 1.15;
          const px =
            portal.wall === 'west'
              ? portal.x + inset
              : portal.wall === 'east'
                ? portal.x - inset
                : portal.x;
          const pz =
            portal.wall === 'north'
              ? portal.z + inset
              : portal.wall === 'south'
                ? portal.z - inset
                : portal.z;
          const d2 = (avatarState.x - px) ** 2 + (avatarState.z - pz) ** 2;
          if (d2 < bestD2) {
            bestD2 = d2;
            nearest = portal;
          }
        }
        const nextId = nearest ? nearest.id : null;
        if (nextId !== avatarState.lastNearbyId) {
          avatarState.lastNearbyId = nextId;
          p.onNearbyPortalChange(nearest);
        }
        p.onAvatarCoordsChange({
          x: avatarState.x,
          z: avatarState.z,
          yaw: avatarState.yaw,
          isMoving: avatarState.isMoving,
          isSitting: avatarState.isSitting,
        });
      }

      // Project peer head labels cleanly onto 2D viewport
      const el = mountRef.current;
      if (el && now - avatarState.lastLabelReport > 110) {
        avatarState.lastLabelReport = now;
        const w = el.clientWidth;
        const h = el.clientHeight;
        const labels: PeerLabelOverlay[] = [];
        for (const entry of peerRigs.values()) {
          _proj.set(
            entry.rig.group.position.x,
            2.45,
            entry.rig.group.position.z,
          );
          _proj.project(activeCam);
          if (_proj.z < 1) {
            const sx = (_proj.x * 0.5 + 0.5) * w;
            const sy = (-_proj.y * 0.5 + 0.5) * h;
            if (sx > 24 && sx < w - 24 && sy > 24 && sy < h - 24) {
              const recentMsg =
                entry.peer.lastMessage &&
                entry.peer.lastMessageAt &&
                Date.now() - entry.peer.lastMessageAt < 5000
                  ? entry.peer.lastMessage
                  : undefined;
              labels.push({
                id: entry.peer.id,
                name: entry.peer.loadout.displayName,
                verified: entry.peer.verified,
                isTalking: entry.peer.isTalking && !p.mutedIds.includes(entry.peer.id),
                message: recentMsg,
                x: sx,
                y: sy,
              });
            }
          }
        }
        setPeerLabels(labels);
      }

      return active;
    }

    function requestRender() {
      if (isDisposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (isDisposed) return;
        renderDirty = false;
        const delta = clock.getDelta();
        const keepGoing = step(delta);
        renderer.render(scene, activeCam);
        const done = () => {
          renderBusy = false;
          if (keepGoing || renderDirty || Object.values(keys).some(Boolean) || peerRigs.size > 0) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    const onPointerMove = (e: PointerEvent) => {
      if (!ghostMesh || !currentShell) return;
      const rect = renderer.domElement.getBoundingClientRect();
      _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_mouse, activeCam);
      const hits = raycaster.intersectObject(currentShell.floorMesh, false);
      if (hits.length > 0) {
        const pt = hits[0].point;
        const hw = Math.max(0.8, activeSpec.width / 2 - 1.1);
        const hd = Math.max(0.8, activeSpec.depth / 2 - 1.1);
        ghostPos = {
          x: Math.round(THREE.MathUtils.clamp(pt.x, -hw, hw) * 2) / 2,
          z: Math.round(THREE.MathUtils.clamp(pt.z, -hd, hd) * 2) / 2,
        };
        ghostMesh.group.position.set(ghostPos.x, 0, ghostPos.z);
        requestRender();
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6 || !currentShell) return;

      const rect = renderer.domElement.getBoundingClientRect();
      _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_mouse, activeCam);

      const p = propsRef.current;

      const isTreeVisible = (obj: THREE.Object3D): boolean => {
        let cur: THREE.Object3D | null = obj;
        while (cur) {
          if (!cur.visible) return false;
          cur = cur.parent;
        }
        return true;
      };

      // Compute closest visible solid wall/corner occluder along the click ray so nothing behind a wall can be clicked
      const portalSet = new Set<THREE.Object3D>(currentShell.portalMeshes);
      const solidWallOccluders: THREE.Object3D[] = [];
      const activeWallGroups: THREE.Group[] = [];
      if (wallAlpha.north > 0.55) activeWallGroups.push(currentShell.walls.north);
      if (wallAlpha.south > 0.55) activeWallGroups.push(currentShell.walls.south);
      if (wallAlpha.west > 0.55) activeWallGroups.push(currentShell.walls.west);
      if (wallAlpha.east > 0.55) activeWallGroups.push(currentShell.walls.east);
      if (cornerAlpha.nw > 0.55) activeWallGroups.push(currentShell.corners.nw);
      if (cornerAlpha.ne > 0.55) activeWallGroups.push(currentShell.corners.ne);
      if (cornerAlpha.sw > 0.55) activeWallGroups.push(currentShell.corners.sw);
      if (cornerAlpha.se > 0.55) activeWallGroups.push(currentShell.corners.se);

      for (const grp of activeWallGroups) {
        if (!grp.visible) continue;
        grp.traverse((child) => {
          if (!(child instanceof THREE.Mesh) || !child.visible) return;
          if (portalSet.has(child)) return;
          const mat = child.material;
          if (!Array.isArray(mat) && (mat as THREE.MeshStandardMaterial).opacity < 0.55) return;
          solidWallOccluders.push(child);
        });
      }
      const wallOccludeHits =
        solidWallOccluders.length > 0
          ? raycaster.intersectObjects(solidWallOccluders, false)
          : [];
      const wallBlockDist =
        wallOccludeHits.length > 0 ? wallOccludeHits[0].distance : Infinity;

      const triggerBlockedRipple = () => {
        const rx = e.clientX - rect.left;
        const ry = e.clientY - rect.top;
        setBlockedTapRipple({ x: rx, y: ry, id: Date.now() });
        if (blockedRippleTimerRef.current !== null) {
          window.clearTimeout(blockedRippleTimerRef.current);
        }
        blockedRippleTimerRef.current = window.setTimeout(() => {
          setBlockedTapRipple(null);
          blockedRippleTimerRef.current = null;
        }, 380);
      };

      // 1. Placing or moving furniture in Build Mode
      if (p.placingCatalogId || p.movingInstanceId) {
        const floorHits = raycaster.intersectObject(currentShell.floorMesh, false);
        if (floorHits.length > 0 && floorHits[0].distance <= wallBlockDist + 0.05) {
          const pt = floorHits[0].point;
          const hw = Math.max(0.8, activeSpec.width / 2 - 1.1);
          const hd = Math.max(0.8, activeSpec.depth / 2 - 1.1);
          const tx = Math.round(THREE.MathUtils.clamp(pt.x, -hw, hw) * 2) / 2;
          const tz = Math.round(THREE.MathUtils.clamp(pt.z, -hd, hd) * 2) / 2;
          if (p.movingInstanceId && p.onMoveFurnitureAt) {
            p.onMoveFurnitureAt(p.movingInstanceId, tx, tz);
          } else {
            p.onPlaceFurnitureAt(tx, tz);
          }
        }
        return;
      }

      const checkDoubleTap = (
        kind: 'portal' | 'furniture' | 'peer' | 'self',
        targetId: string,
      ): boolean => {
        const now = performance.now();
        const isDouble =
          lastTap !== null &&
          lastTap.kind === kind &&
          lastTap.targetId === targetId &&
          now - lastTap.time <= 420 &&
          Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) <= 48;
        if (isDouble) {
          lastTap = null;
          return true;
        }
        lastTap = { kind, targetId, time: now, x: e.clientX, y: e.clientY };
        return false;
      };

      const walkToPoint = (tx: number, tz: number) => {
        const hw = Math.max(0.6, activeSpec.width / 2 - 0.85);
        const hd = Math.max(0.6, activeSpec.depth / 2 - 0.85);
        const cx = THREE.MathUtils.clamp(tx, -hw, hw);
        const cz = THREE.MathUtils.clamp(tz, -hd, hd);
        avatarState.destX = cx;
        avatarState.destZ = cz;
        avatarState.pendingPortal = null;
        avatarState.transitingPortal = null;
        avatarState.enteringDoorId = null;
        destRing.position.set(cx, 0.05, cz);
        destRing.visible = true;
        requestRender();
      };

      const isThirdPerson = p.cameraView === 'third-person';

      // 1b. Clicking own avatar: double-tap opens Emote Menu (only if visible and not behind a wall)
      const selfHitMeshes: THREE.Object3D[] = [];
      localAvatar.group.traverse((child) => {
        if (child.userData.isLocalAvatar && isTreeVisible(child)) selfHitMeshes.push(child);
      });
      if (selfHitMeshes.length > 0 && !p.decorateMode) {
        const selfHits = raycaster.intersectObjects(selfHitMeshes, false);
        if (selfHits.length > 0 && selfHits[0].distance <= wallBlockDist + 0.05) {
          if (checkDoubleTap('self', 'local')) {
            p.onDoubleTapSelf?.(e.clientX, e.clientY);
          }
          return;
        }
      }

      // 2. Clicking placed furniture: single-tap walks over (ISO/TOP only), double-tap interacts (Build Mode selects on single-tap)
      if (placedFurnitureSet && placedFurnitureSet.interactiveMeshes.length > 0) {
        const visibleFurn = placedFurnitureSet.interactiveMeshes.filter(isTreeVisible);
        const furnHits = raycaster.intersectObjects(visibleFurn, false);
        if (furnHits.length > 0 && furnHits[0].distance <= wallBlockDist + 0.05) {
          const id = furnHits[0].object.userData.furnitureInstanceId as string;
          const item = p.placedFurniture.find((f) => f.instanceId === id);
          if (id && item) {
            if (p.decorateMode) {
              lastTap = null;
              p.onSelectPlacedFurniture(id);
            } else if (checkDoubleTap('furniture', id)) {
              if (p.onContextualInteract) {
                const cat = FURNITURE_BY_ID[item.catalogId];
                p.onContextualInteract({
                  id: `furn_${id}`,
                  kind: 'furniture',
                  title: cat?.name || 'Furniture',
                  subtitle: cat?.category || 'Object',
                  x: item.x,
                  z: item.z,
                  screenX: e.clientX,
                  screenY: e.clientY,
                  furnitureInstanceId: id,
                  furnitureCatalogId: item.catalogId,
                });
              }
            } else if (!isThirdPerson) {
              walkToPoint(item.x, item.z);
            }
            return;
          }
        }
      }

      // 3. Clicking another peer avatar: single-tap walks over (ISO/TOP only), double-tap inspects
      const peerHitMeshes: THREE.Object3D[] = [];
      for (const entry of peerRigs.values()) {
        if (!entry.rig.group.visible || entry.departingPortal) continue;
        entry.rig.group.traverse((child) => {
          if (child.userData.peerId && isTreeVisible(child)) peerHitMeshes.push(child);
        });
      }
      if (peerHitMeshes.length > 0) {
        const peerHits = raycaster.intersectObjects(peerHitMeshes, false);
        if (peerHits.length > 0 && peerHits[0].distance <= wallBlockDist + 0.05) {
          const peerId = peerHits[0].object.userData.peerId as string;
          const entry = peerRigs.get(peerId);
          if (entry) {
            if (checkDoubleTap('peer', peerId)) {
              p.onSelectPeer(entry.peer);
            } else if (!isThirdPerson) {
              walkToPoint(entry.rig.group.position.x, entry.rig.group.position.z);
            }
            return;
          }
        }
      }

      // 4. Clicking a visible doorway or elevator (must be in view, facing camera, and unobstructed)
      //    Single-tap walks up (ISO/TOP only); Double-tap enters/exits/calls!
      const isPortalFacingCamera = (portal: RoomPortal): boolean => {
        const cp = activeCam.position;
        if (portal.wall === 'north') return cp.z > -activeSpec.depth / 2 + 0.05;
        if (portal.wall === 'south') return cp.z < activeSpec.depth / 2 - 0.05;
        if (portal.wall === 'west') return cp.x > -activeSpec.width / 2 + 0.05;
        if (portal.wall === 'east') return cp.x < activeSpec.width / 2 - 0.05;
        return true;
      };
      const visiblePortalTargets = currentShell.portalMeshes.filter((obj) => {
        if (!isTreeVisible(obj)) return false;
        const portal = obj.userData.portal as RoomPortal | undefined;
        if (!portal) return false;
        if (wallAlpha[portal.wall] <= 0.55) return false;
        return isPortalFacingCamera(portal);
      });
      const portalHits = raycaster.intersectObjects(visiblePortalTargets, false);
      if (portalHits.length > 0 && portalHits[0].distance <= wallBlockDist + 0.05) {
        const portal = portalHits[0].object.userData.portal as RoomPortal;
        const isDouble = checkDoubleTap('portal', portal.id);

        if (!isDouble) {
          // Single tap: walk right up in front of the door/elevator in ISO/TOP (joystick moves in 3RD)
          if (!isThirdPerson) {
            const standPt = getPortalPoint(portal, portal.isElevator ? 1.45 : 1.35);
            walkToPoint(standPt.x, standPt.z);
          }
          return;
        }

        // Double tap: interact!
        if (portal.isDepartureGateway) {
          p.onOpenDepartureMenu?.();
        } else if (portal.isElevator && portal.elevatorId) {
          if (isElevatorOpenHere(portal.elevatorId)) {
            // Elevator is on this floor & doors are open -> walk in / exit
            walkToPortal(portal);
          } else {
            // Outside: calls lift (or reopens closed doors if already on this floor).
            // Inside elevator with auto-closed doors: reopens doors so player can exit.
            p.onCallElevator(portal.elevatorId, activeSpec.floorId);
            if (!isThirdPerson) {
              const waitPt = getPortalPoint(portal, 1.45);
              walkToPoint(waitPt.x, waitPt.z);
            }
          }
        } else {
          // Regular door: permission-gated inside walkToPortal before door swings open
          walkToPortal(portal);
        }
        return;
      }

      // 5. Clicking the room floor to walk there (ISO & TOP only — Third-Person uses joystick/WASD)
      if (!isThirdPerson) {
        const floorHits = raycaster.intersectObject(currentShell.floorMesh, false);
        if (floorHits.length > 0 && floorHits[0].distance <= wallBlockDist + 0.05) {
          lastTap = null;
          const pt = floorHits[0].point;
          walkToPoint(pt.x, pt.z);
          return;
        }
      }

      // 6. Tap hit an occluding visible wall without reaching a valid visible target -> brief muted feedback
      if (!isThirdPerson && wallOccludeHits.length > 0) {
        lastTap = null;
        triggerBlockedRipple();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      keys[e.code] = true;
      if (
        e.code === 'KeyW' ||
        e.code === 'KeyA' ||
        e.code === 'KeyS' ||
        e.code === 'KeyD' ||
        e.code.startsWith('Arrow')
      ) {
        requestRender();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      const a = w / h;
      orthoCam.left = -frustumHalf * a;
      orthoCam.right = frustumHalf * a;
      orthoCam.top = frustumHalf;
      orthoCam.bottom = -frustumHalf;
      orthoCam.updateProjectionMatrix();

      perspCam.aspect = a;
      perspCam.updateProjectionMatrix();

      renderer.setSize(w, h);
      requestRender();
    };

    orthoControls.addEventListener('change', requestRender);
    perspControls.addEventListener('change', requestRender);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', onResize);

    sceneCtlRef.current = {
      rebuildRoom,
      updateActiveSpecPortals,
      rebuildLocalAvatar,
      syncPeers,
      syncFurniture,
      syncGhostFurniture,
      syncPlacementGrid,
      applySitPose,
      applyCameraMode,
      walkToPortal,
      requestRender,
    };

    rebuildRoom(
      propsRef.current.roomSpec,
      propsRef.current.isLoftClaimed,
      spawnRequest.x,
      spawnRequest.z,
    );
    syncPeers(propsRef.current.peersInRoom, propsRef.current.mutedIds);
    syncFurniture(propsRef.current.placedFurniture);

    return () => {
      isDisposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      if (blockedRippleTimerRef.current !== null) {
        window.clearTimeout(blockedRippleTimerRef.current);
        blockedRippleTimerRef.current = null;
      }
      orthoControls.removeEventListener('change', requestRender);
      perspControls.removeEventListener('change', requestRender);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onRestored);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      orthoControls.dispose();
      perspControls.dispose();
      if (currentShell) currentShell.dispose();
      if (placementGrid) placementGrid.dispose();
      if (placedFurnitureSet) placedFurnitureSet.dispose();
      if (ghostMesh) ghostMesh.dispose();
      localAvatar.dispose();
      for (const entry of peerRigs.values()) {
        entry.rig.dispose();
      }
      peerRigs.clear();
      ringGeo.dispose();
      ringMat.dispose();
      mats.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneCtlRef.current = null;
    };
  }, []);

  const prevRoomIdRef = useRef<string>(roomSpec.id);
  const roomStructureKey = `${roomSpec.width}|${roomSpec.depth}|${roomSpec.customFloorColor || ''}|${roomSpec.customWallColor || ''}|${roomSpec.customLightingMood || ''}|${(roomSpec.customWalls || []).map((w) => `${w.id}:${w.x}:${w.z}:${w.length}:${w.rotationDeg}:${w.color}`).join(',')}|${roomSpec.portals.map((p) => p.id).join(',')}`;

  useEffect(() => {
    const isSameRoom = prevRoomIdRef.current === roomSpec.id;
    prevRoomIdRef.current = roomSpec.id;
    sceneCtlRef.current?.rebuildRoom(
      roomSpec,
      isLoftClaimed,
      spawnRequest.x,
      spawnRequest.z,
      false,
    );
    void isSameRoom;
  }, [roomSpec.id, isLoftClaimed, spawnRequest.nonce]);

  useEffect(() => {
    if (roomSpec.kind !== 'player-building') return;
    sceneCtlRef.current?.rebuildRoom(
      roomSpec,
      isLoftClaimed,
      spawnRequest.x,
      spawnRequest.z,
      true,
    );
  }, [roomStructureKey]);

  useEffect(() => {
    sceneCtlRef.current?.updateActiveSpecPortals(roomSpec);
  }, [roomSpec]);

  useEffect(() => {
    sceneCtlRef.current?.requestRender();
  }, [elevatorFloorMap, elevatorTransit, doorTransitEvents, survivalMeters?.intox]);

  const loadoutHash = hashLoadout(loadout);
  useEffect(() => {
    sceneCtlRef.current?.rebuildLocalAvatar(loadout);
  }, [loadoutHash]);

  useEffect(() => {
    sceneCtlRef.current?.syncPeers(peersInRoom, mutedIds);
  }, [peersInRoom, mutedIds]);

  useEffect(() => {
    sceneCtlRef.current?.syncFurniture(placedFurniture);
  }, [placedFurniture, roomSpec.id]);

  useEffect(() => {
    const movingCat = movingInstanceId
      ? placedFurniture.find((f) => f.instanceId === movingInstanceId)
      : null;
    const activeCat = placingCatalogId || movingCat?.catalogId || null;
    const activeRot = movingCat ? movingCat.rotationDeg : placingRotationDeg;
    sceneCtlRef.current?.syncGhostFurniture(activeCat, activeRot);
  }, [placingCatalogId, movingInstanceId, placingRotationDeg, placedFurniture]);

  useEffect(() => {
    sceneCtlRef.current?.syncPlacementGrid(Boolean(decorateMode && showPlacementGrid));
  }, [decorateMode, showPlacementGrid]);

  useEffect(() => {
    sceneCtlRef.current?.applySitPose(sitTarget ? { x: sitTarget.x, z: sitTarget.z, yaw: sitTarget.yaw } : null);
  }, [sitTarget]);

  useEffect(() => {
    sceneCtlRef.current?.applyCameraMode(cameraView, isoZoomPreset);
  }, [cameraView, isoZoomPreset]);

  useEffect(() => {
    sceneCtlRef.current?.requestRender();
  }, [isTalking, voiceRange, showVoiceRangeHint, activeEmote, emoteStartedAt]);

  useEffect(() => {
    if (walkTargetPortal && sceneCtlRef.current) {
      sceneCtlRef.current.walkToPortal(walkTargetPortal.portal);
    }
  }, [walkTargetPortal]);

  useEffect(() => {
    if (mobileMoveVec.x !== 0 || mobileMoveVec.z !== 0) {
      sceneCtlRef.current?.requestRender();
    }
  }, [mobileMoveVec]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#F4F3EE]">
      <div
        ref={mountRef}
        className={`w-full h-full ${placingCatalogId ? 'cursor-crosshair' : 'cursor-pointer'}`}
      />

      {/* Projected Peer Nameplates & Speech Bubbles */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {peerLabels.map((lbl) => (
          <div
            key={lbl.id}
            style={{ transform: `translate3d(${lbl.x}px, ${lbl.y}px, 0) translate(-50%, -100%)` }}
            className="absolute top-0 left-0 flex flex-col items-center gap-1"
          >
            {lbl.message && (
              <div className="max-w-[180px] px-2.5 py-1 text-[11px] leading-snug text-[#181A1F] bg-[#FFFFFF]/[0.96] border border-[#F28FB1]/50 rounded-lg shadow-sm text-center">
                {lbl.message}
              </div>
            )}
            <div className="flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-[#181A1F] bg-[#FFFFFF]/[0.94] border border-[#181A1F]/12 rounded-md shadow-xs whitespace-nowrap">
              {lbl.isTalking && (
                <span className="w-2 h-2 rounded-full bg-[#9D7CF4]" aria-label="Speaking" />
              )}
              <span>{lbl.name}</span>
              {lbl.verified && (
                <span className="text-[10px] font-bold text-[#2BA866]" title="Verified">
                  ✓
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Subtle brief feedback ring when tapping an occluded/non-interactive visible wall */}
      {blockedTapRipple && (
        <div
          key={blockedTapRipple.id}
          style={{
            transform: `translate3d(${blockedTapRipple.x}px, ${blockedTapRipple.y}px, 0) translate(-50%, -50%)`,
          }}
          className="pointer-events-none absolute top-0 left-0 w-7 h-7 rounded-full border border-[#181A1F]/35 bg-[#181A1F]/8 animate-ping"
        />
      )}

      {contextLost && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#F4F3EE] text-[#181A1F] p-8 text-center">
          <p className="font-display text-lg font-semibold">WebGL Context Paused</p>
          <p className="mt-2 text-sm text-[#5A606B] max-w-md">
            Your graphics context was temporarily suspended. Reload to continue in The Promenade.
          </p>
        </div>
      )}
    </div>
  );
};
