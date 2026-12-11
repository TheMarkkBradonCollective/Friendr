import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AvatarLoadout,
  CameraViewMode,
  ContextualInteraction,
  IsoZoomPreset,
  PeerAvatarState,
  PlacedFurnitureItem,
  VoiceRangeMode,
} from '../data/friendrTypes';
import { FURNITURE_BY_ID } from '../data/furnitureCatalog';
import { RoomPortal, RoomShellSpec } from '../data/roomShells';
import {
  FashionDollRig,
  createFashionDollAvatar,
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
  onEnterPortal: (portal: RoomPortal) => void;
  onNearbyPortalChange: (portal: RoomPortal | null) => void;
  onAvatarCoordsChange: (coords: { x: number; z: number; yaw: number; isMoving: boolean; isSitting?: boolean }) => void;
  onSelectPeer: (peer: PeerAvatarState) => void;
  onContextualInteract?: (interaction: ContextualInteraction) => void;
  onStandUp?: () => void;
  onPlaceFurnitureAt: (x: number, z: number) => void;
  onMoveFurnitureAt?: (instanceId: string, x: number, z: number) => void;
  onSelectPlacedFurniture: (instanceId: string) => void;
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
  onEnterPortal,
  onNearbyPortalChange,
  onAvatarCoordsChange,
  onSelectPeer,
  onContextualInteract,
  onStandUp,
  onPlaceFurnitureAt,
  onMoveFurnitureAt,
  onSelectPlacedFurniture,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [peerLabels, setPeerLabels] = useState<PeerLabelOverlay[]>([]);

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
    onEnterPortal,
    onNearbyPortalChange,
    onAvatarCoordsChange,
    onSelectPeer,
    onContextualInteract,
    onStandUp,
    onPlaceFurnitureAt,
    onMoveFurnitureAt,
    onSelectPlacedFurniture,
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
    onEnterPortal,
    onNearbyPortalChange,
    onAvatarCoordsChange,
    onSelectPeer,
    onContextualInteract,
    onStandUp,
    onPlaceFurnitureAt,
    onMoveFurnitureAt,
    onSelectPlacedFurniture,
  };

  const sceneCtlRef = useRef<{
    rebuildRoom: (spec: RoomShellSpec, claimed: boolean, sx: number, sz: number) => void;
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
    scene.background = new THREE.Color(0xf4f3ee);
    scene.fog = new THREE.FogExp2(0xf4f3ee, 0.0012);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const hemiLight = new THREE.HemisphereLight(0xf6f9ff, 0xe3ded1, 0.78);
    hemiLight.position.set(0, 120, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7eb, 1.4);
    keyLight.position.set(95, 145, 85);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 10;
    keyLight.shadow.camera.far = 420;
    const sd = 130;
    keyLight.shadow.camera.left = -sd;
    keyLight.shadow.camera.right = sd;
    keyLight.shadow.camera.top = sd;
    keyLight.shadow.camera.bottom = -sd;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd8ecff, 0.52);
    rimLight.position.set(-100, 75, -95);
    scene.add(rimLight);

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
    orthoControls.minPolarAngle = Math.PI / 6;
    orthoControls.maxPolarAngle = Math.PI / 2.4;
    orthoControls.minZoom = 0.22;
    orthoControls.maxZoom = 4.6;
    orthoControls.enablePan = false;
    orthoControls.target.set(0, 1.5, 0);
    orthoControls.update();

    const perspControls = new OrbitControls(perspCam, renderer.domElement);
    perspControls.enableDamping = !isSoftwareGl;
    perspControls.dampingFactor = 0.08;
    perspControls.minDistance = 4;
    perspControls.maxDistance = 110;
    perspControls.maxPolarAngle = Math.PI / 2.08;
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

    // Peer rigs map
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
      lastNearbyId: null as string | null,
      lastReport: 0,
      lastLabelReport: 0,
      isMoving: false,
      isSitting: false,
    };

    const keys: Record<string, boolean> = {};
    let pointerDownPos = { x: 0, y: 0 };
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);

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
      const incomingIds = new Set(peers.map((p) => p.id));
      for (const [id, entry] of peerRigs.entries()) {
        if (!incomingIds.has(id)) {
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
          rig.group.position.set(p.x, 0, p.z);
          rig.group.rotation.y = p.yaw;
          scene.add(rig.group);
          peerRigs.set(p.id, {
            rig,
            loadoutHash: h,
            targetX: p.x,
            targetZ: p.z,
            targetYaw: p.yaw,
            isMoving: p.isMoving,
            peer: p,
          });
        } else {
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

    function applyCameraMode(view: CameraViewMode, zoomPreset: IsoZoomPreset) {
      if (view === 'isometric') {
        activeCam = orthoCam;
        activeControls = orthoControls;
        orthoControls.enabled = true;
        perspControls.enabled = false;

        if (zoomPreset === 'fit') {
          const isoDiag = activeSpec.width * 0.72 + activeSpec.depth * 0.72;
          orthoCam.zoom = THREE.MathUtils.clamp(62 / Math.max(12, isoDiag), 0.26, 2.2);
          orthoCam.updateProjectionMatrix();
          orthoControls.target.set(0, 1.5, 0);
          orthoCam.position.set(140, 118, 140);
          orthoControls.update();
        } else {
          const maxDim = Math.max(activeSpec.width, activeSpec.depth);
          const minDim = Math.min(activeSpec.width, activeSpec.depth);
          const baseZoom =
            maxDim <= 18 ? 2.05 : maxDim <= 30 ? 1.55 : minDim <= 25 ? 1.35 : 1.15;
          orthoCam.zoom = zoomPreset === 'close' ? Math.min(4.2, baseZoom * 1.45) : baseZoom;
          orthoCam.updateProjectionMatrix();
          orthoControls.target.set(avatarState.x, 1.5, avatarState.z);
          orthoCam.position.set(avatarState.x + 140, 118, avatarState.z + 140);
          orthoControls.update();
        }
      } else if (view === 'third-person') {
        activeCam = perspCam;
        activeControls = perspControls;
        orthoControls.enabled = false;
        perspControls.enabled = true;

        const backX = -Math.sin(avatarState.yaw) * 6.5;
        const backZ = -Math.cos(avatarState.yaw) * 6.5;
        perspControls.target.set(avatarState.x, 1.75, avatarState.z);
        perspCam.position.set(avatarState.x + backX, 4.1, avatarState.z + backZ);
        perspControls.update();
      } else {
        // overhead plan perspective
        activeCam = perspCam;
        activeControls = perspControls;
        orthoControls.enabled = false;
        perspControls.enabled = true;

        const h = THREE.MathUtils.clamp(Math.max(activeSpec.width, activeSpec.depth) * 0.75, 16, 110);
        perspControls.target.set(0, 0, 0);
        perspCam.position.set(0, h, 8);
        perspControls.update();
      }
      requestRender();
    }

    function rebuildRoom(
      spec: RoomShellSpec,
      claimed: boolean,
      sx: number,
      sz: number,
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

      const gridSize = Math.max(spec.width, spec.depth);
      const gridDivs = Math.max(8, Math.round(gridSize));
      placementGrid = new THREE.GridHelper(gridSize, gridDivs, 0x9d7cf4, 0xd8d5e8);
      placementGrid.position.y = 0.025;
      placementGrid.visible = Boolean(propsRef.current.decorateMode && propsRef.current.showPlacementGrid);
      scene.add(placementGrid);

      const hw = Math.max(0.6, spec.width / 2 - 0.85);
      const hd = Math.max(0.6, spec.depth / 2 - 0.85);
      avatarState.x = THREE.MathUtils.clamp(sx, -hw, hw);
      avatarState.z = THREE.MathUtils.clamp(sz, -hd, hd);
      avatarState.destX = null;
      avatarState.destZ = null;
      avatarState.pendingPortal = null;
      avatarState.lastNearbyId = null;
      avatarState.isSitting = false;
      setFashionDollPose(localAvatar, false);
      destRing.visible = false;

      localAvatar.group.position.set(avatarState.x, 0, avatarState.z);
      applyCameraMode(propsRef.current.cameraView, propsRef.current.isoZoomPreset);
      propsRef.current.onNearbyPortalChange(null);
      propsRef.current.onAvatarCoordsChange({
        x: avatarState.x,
        z: avatarState.z,
        yaw: avatarState.yaw,
        isMoving: false,
        isSitting: false,
      });
      requestRender();
    }

    function walkToPortal(portal: RoomPortal) {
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

      avatarState.destX = px;
      avatarState.destZ = pz;
      avatarState.pendingPortal = portal;
      destRing.position.set(px, 0.05, pz);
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
      const speed = activeSpec.width <= 20 ? 8.5 : 17;

      if (Math.abs(keyF) > 0.01 || Math.abs(keyR) > 0.01) {
        avatarState.destX = null;
        avatarState.destZ = null;
        avatarState.pendingPortal = null;
        destRing.visible = false;

        const len = Math.hypot(keyF, keyR);
        const nf = keyF / len;
        const nr = keyR / len;
        vx = (_forward.x * nf + _right.x * nr) * speed;
        vz = (_forward.z * nf + _right.z * nr) * speed;
      } else if (avatarState.destX !== null && avatarState.destZ !== null) {
        const dx = avatarState.destX - avatarState.x;
        const dz = avatarState.destZ - avatarState.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.55) {
          avatarState.x = avatarState.destX;
          avatarState.z = avatarState.destZ;
          avatarState.destX = null;
          avatarState.destZ = null;
          destRing.visible = false;

          if (avatarState.pendingPortal) {
            const portalToEnter = avatarState.pendingPortal;
            avatarState.pendingPortal = null;
            p.onEnterPortal(portalToEnter);
          }
        } else {
          vx = (dx / dist) * speed;
          vz = (dz / dist) * speed;
        }
      }

      if (Math.abs(vx) > 0.01 || Math.abs(vz) > 0.01) {
        if (avatarState.isSitting) {
          avatarState.isSitting = false;
          setFashionDollPose(localAvatar, false);
          p.onStandUp?.();
        }
        avatarState.isMoving = true;
        const hw = Math.max(0.6, activeSpec.width / 2 - 0.85);
        const hd = Math.max(0.6, activeSpec.depth / 2 - 0.85);
        avatarState.x = THREE.MathUtils.clamp(avatarState.x + vx * dt, -hw, hw);
        avatarState.z = THREE.MathUtils.clamp(avatarState.z + vz * dt, -hd, hd);
        localAvatar.group.position.set(avatarState.x, 0, avatarState.z);

        const targetYaw = Math.atan2(vx, vz);
        let diff = targetYaw - avatarState.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        avatarState.yaw += diff * Math.min(1, 14 * dt);
        localAvatar.group.rotation.y = avatarState.yaw;

        localAvatar.walkPhase += dt * 11;
        const swing = Math.sin(localAvatar.walkPhase) * 0.55;
        localAvatar.leftLeg.rotation.x = swing;
        localAvatar.rightLeg.rotation.x = -swing;
        localAvatar.leftArm.rotation.x = -swing * 0.7;
        localAvatar.rightArm.rotation.x = swing * 0.7;

        active = true;
      } else {
        avatarState.isMoving = false;
        if (avatarState.isSitting) {
          setFashionDollPose(localAvatar, true);
        } else {
          localAvatar.leftLeg.rotation.x = THREE.MathUtils.damp(localAvatar.leftLeg.rotation.x, 0, 12, dt);
          localAvatar.rightLeg.rotation.x = THREE.MathUtils.damp(localAvatar.rightLeg.rotation.x, 0, 12, dt);
          localAvatar.leftArm.rotation.x = THREE.MathUtils.damp(localAvatar.leftArm.rotation.x, 0, 12, dt);
          localAvatar.rightArm.rotation.x = THREE.MathUtils.damp(localAvatar.rightArm.rotation.x, 0, 12, dt);
          if (Math.abs(localAvatar.leftLeg.rotation.x) > 0.01) active = true;
        }
      }

      // Smoothly animate peer avatars
      for (const entry of peerRigs.values()) {
        const dx = entry.targetX - entry.rig.group.position.x;
        const dz = entry.targetZ - entry.rig.group.position.z;
        if (Math.abs(dx) > 0.02 || Math.abs(dz) > 0.02) {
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
        if (entry.isMoving || Math.hypot(dx, dz) > 0.15) {
          setFashionDollPose(entry.rig, false);
          entry.rig.walkPhase += dt * 10;
          const s = Math.sin(entry.rig.walkPhase) * 0.5;
          entry.rig.leftLeg.rotation.x = s;
          entry.rig.rightLeg.rotation.x = -s;
          entry.rig.leftArm.rotation.x = -s * 0.65;
          entry.rig.rightArm.rotation.x = s * 0.65;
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

      // Camera follow logic (F toggle or Third-Person camera)
      const shouldFollow =
        (p.followCamera && p.cameraView !== 'overhead' && !(p.cameraView === 'isometric' && p.isoZoomPreset === 'fit')) ||
        p.cameraView === 'third-person';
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

      // Third-person camera wall/floor collision clamping
      if (p.cameraView === 'third-person') {
        const camHw = Math.max(1.5, activeSpec.width / 2 - 0.65);
        const camHd = Math.max(1.5, activeSpec.depth / 2 - 0.65);
        perspCam.position.x = THREE.MathUtils.clamp(perspCam.position.x, -camHw, camHw);
        perspCam.position.z = THREE.MathUtils.clamp(perspCam.position.z, -camHd, camHd);
        perspCam.position.y = Math.max(0.95, perspCam.position.y);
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

      // 1. Placing or moving furniture in Build Mode
      if (p.placingCatalogId || p.movingInstanceId) {
        const floorHits = raycaster.intersectObject(currentShell.floorMesh, false);
        if (floorHits.length > 0) {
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

      // 2. Clicking placed furniture (Build Mode selection OR Contextual Interaction Menu)
      if (placedFurnitureSet && placedFurnitureSet.interactiveMeshes.length > 0) {
        const furnHits = raycaster.intersectObjects(placedFurnitureSet.interactiveMeshes, false);
        if (furnHits.length > 0) {
          const id = furnHits[0].object.userData.furnitureInstanceId as string;
          const item = p.placedFurniture.find((f) => f.instanceId === id);
          if (id && item) {
            if (p.decorateMode) {
              p.onSelectPlacedFurniture(id);
            } else if (p.onContextualInteract) {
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
            return;
          }
        }
      }

      // 3. Clicking another peer avatar to inspect / DM / friend / moderate
      const peerHitMeshes: THREE.Object3D[] = [];
      for (const entry of peerRigs.values()) {
        entry.rig.group.traverse((child) => {
          if (child.userData.peerId) peerHitMeshes.push(child);
        });
      }
      if (peerHitMeshes.length > 0) {
        const peerHits = raycaster.intersectObjects(peerHitMeshes, false);
        if (peerHits.length > 0) {
          const peerId = peerHits[0].object.userData.peerId as string;
          const found = peerRigs.get(peerId)?.peer;
          if (found) {
            p.onSelectPeer(found);
            return;
          }
        }
      }

      // 4. Clicking a door or elevator portal pad
      const portalHits = raycaster.intersectObjects(currentShell.portalMeshes, false);
      if (portalHits.length > 0) {
        const portal = portalHits[0].object.userData.portal as RoomPortal;
        walkToPortal(portal);
        return;
      }

      // 5. Clicking the room floor to walk there
      const floorHits = raycaster.intersectObject(currentShell.floorMesh, false);
      if (floorHits.length > 0) {
        const pt = floorHits[0].point;
        const hw = Math.max(0.6, activeSpec.width / 2 - 0.85);
        const hd = Math.max(0.6, activeSpec.depth / 2 - 0.85);
        const tx = THREE.MathUtils.clamp(pt.x, -hw, hw);
        const tz = THREE.MathUtils.clamp(pt.z, -hd, hd);
        avatarState.destX = tx;
        avatarState.destZ = tz;
        avatarState.pendingPortal = null;
        destRing.position.set(tx, 0.05, tz);
        destRing.visible = true;
        requestRender();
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

  useEffect(() => {
    sceneCtlRef.current?.rebuildRoom(
      roomSpec,
      isLoftClaimed,
      spawnRequest.x,
      spawnRequest.z,
    );
  }, [roomSpec.id, roomSpec.floorId, isLoftClaimed, spawnRequest.nonce]);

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
  }, [isTalking, voiceRange, showVoiceRangeHint]);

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
