import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoomPortal, RoomShellSpec } from '../data/roomShells';
import { createPromenadeMaterials } from '../three/materials';
import {
  BuiltRoomShell,
  ExplorerAvatarRig,
  buildIsoRoomShell,
  createExplorerAvatar,
} from '../three/roomShellBuilder';

interface IsoRoomViewportProps {
  roomSpec: RoomShellSpec;
  isLoftClaimed: boolean;
  spawnRequest: { x: number; z: number; nonce: number };
  walkTargetPortal: { portal: RoomPortal; nonce: number } | null;
  mobileMoveVec: { x: number; z: number };
  onEnterPortal: (portal: RoomPortal) => void;
  onNearbyPortalChange: (portal: RoomPortal | null) => void;
  onAvatarCoordsChange: (coords: { x: number; z: number }) => void;
}

const _mouse = new THREE.Vector2();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();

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
  spawnRequest,
  walkTargetPortal,
  mobileMoveVec,
  onEnterPortal,
  onNearbyPortalChange,
  onAvatarCoordsChange,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const propsRef = useRef({
    roomSpec,
    isLoftClaimed,
    mobileMoveVec,
    onEnterPortal,
    onNearbyPortalChange,
    onAvatarCoordsChange,
  });
  propsRef.current = {
    roomSpec,
    isLoftClaimed,
    mobileMoveVec,
    onEnterPortal,
    onNearbyPortalChange,
    onAvatarCoordsChange,
  };

  const sceneCtlRef = useRef<{
    rebuildRoom: (spec: RoomShellSpec, claimed: boolean, sx: number, sz: number) => void;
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
    const frustumHalf = 48;
    const camera = new THREE.OrthographicCamera(
      -frustumHalf * aspect,
      frustumHalf * aspect,
      frustumHalf,
      -frustumHalf,
      -350,
      1100,
    );
    camera.position.set(140, 118, 140);
    camera.layers.enable(0);
    camera.layers.enable(1);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minPolarAngle = Math.PI / 6;
    controls.maxPolarAngle = Math.PI / 2.4;
    controls.minZoom = 0.25;
    controls.maxZoom = 3.5;
    controls.enablePan = false;
    controls.target.set(0, 2, 0);
    controls.update();

    const mats = createPromenadeMaterials(
      isSoftwareGl,
      renderer.capabilities.getMaxAnisotropy(),
    );

    const avatar: ExplorerAvatarRig = createExplorerAvatar(mats);
    scene.add(avatar.group);

    // Click-to-walk target ring
    const ringGeo = new THREE.RingGeometry(0.65, 0.95, 28);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x181a1f,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    });
    const destRing = new THREE.Mesh(ringGeo, ringMat);
    destRing.position.y = 0.05;
    destRing.visible = false;
    scene.add(destRing);

    let currentShell: BuiltRoomShell | null = null;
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
    };

    const keys: Record<string, boolean> = {};
    let pointerDownPos = { x: 0, y: 0 };
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);

    function applyCameraFitForRoom(spec: RoomShellSpec, sx: number, sz: number) {
      const maxDim = Math.max(spec.width, spec.depth);
      const zoom =
        maxDim <= 18
          ? 2.35
          : maxDim <= 30
            ? 1.65
            : maxDim <= 95
              ? 0.72
              : 0.54;
      camera.zoom = zoom;
      camera.updateProjectionMatrix();

      controls.target.set(sx, 2, sz);
      camera.position.set(sx + 140, 118, sz + 140);
      controls.update();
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
      activeSpec = spec;
      currentShell = buildIsoRoomShell(spec, mats, claimed);
      scene.add(currentShell.group);

      const hw = Math.max(1, spec.width / 2 - 1.2);
      const hd = Math.max(1, spec.depth / 2 - 1.2);
      avatarState.x = THREE.MathUtils.clamp(sx, -hw, hw);
      avatarState.z = THREE.MathUtils.clamp(sz, -hd, hd);
      avatarState.destX = null;
      avatarState.destZ = null;
      avatarState.pendingPortal = null;
      avatarState.lastNearbyId = null;
      destRing.visible = false;

      avatar.group.position.set(avatarState.x, 0, avatarState.z);
      applyCameraFitForRoom(spec, avatarState.x, avatarState.z);
      propsRef.current.onNearbyPortalChange(null);
      propsRef.current.onAvatarCoordsChange({ x: avatarState.x, z: avatarState.z });
      requestRender();
    }

    function walkToPortal(portal: RoomPortal) {
      const inset = 1.45;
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

      // Keyboard / D-pad relative to camera horizontal direction
      camera.getWorldDirection(_forward);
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
      const speed = activeSpec.width <= 20 ? 10 : 20;

      if (Math.abs(keyF) > 0.01 || Math.abs(keyR) > 0.01) {
        // Manual key input cancels click-to-walk target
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
        const hw = Math.max(0.8, activeSpec.width / 2 - 1.1);
        const hd = Math.max(0.8, activeSpec.depth / 2 - 1.1);
        avatarState.x = THREE.MathUtils.clamp(avatarState.x + vx * dt, -hw, hw);
        avatarState.z = THREE.MathUtils.clamp(avatarState.z + vz * dt, -hd, hd);
        avatar.group.position.set(avatarState.x, 0, avatarState.z);

        const targetYaw = Math.atan2(vx, vz);
        let diff = targetYaw - avatarState.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        avatarState.yaw += diff * Math.min(1, 14 * dt);
        avatar.group.rotation.y = avatarState.yaw;

        // Walking stride animation
        avatar.walkPhase += dt * 11;
        const swing = Math.sin(avatar.walkPhase) * 0.55;
        avatar.leftLeg.rotation.x = swing;
        avatar.rightLeg.rotation.x = -swing;
        avatar.leftArm.rotation.x = -swing * 0.7;
        avatar.rightArm.rotation.x = swing * 0.7;

        active = true;
      } else {
        // Settle limbs smoothly back to idle stance
        avatar.leftLeg.rotation.x = THREE.MathUtils.damp(avatar.leftLeg.rotation.x, 0, 12, dt);
        avatar.rightLeg.rotation.x = THREE.MathUtils.damp(avatar.rightLeg.rotation.x, 0, 12, dt);
        avatar.leftArm.rotation.x = THREE.MathUtils.damp(avatar.leftArm.rotation.x, 0, 12, dt);
        avatar.rightArm.rotation.x = THREE.MathUtils.damp(avatar.rightArm.rotation.x, 0, 12, dt);
        if (Math.abs(avatar.leftLeg.rotation.x) > 0.01) active = true;
      }

      // Smoothly track avatar with ISO camera target (preserving user orbit offset!)
      const targetDx = avatarState.x - controls.target.x;
      const targetDz = avatarState.z - controls.target.z;
      if (Math.abs(targetDx) > 0.02 || Math.abs(targetDz) > 0.02) {
        const stepX = THREE.MathUtils.damp(0, targetDx, 6.5, dt);
        const stepZ = THREE.MathUtils.damp(0, targetDz, 6.5, dt);
        controls.target.x += stepX;
        controls.target.z += stepZ;
        camera.position.x += stepX;
        camera.position.z += stepZ;
        active = true;
      }

      if (controls.update() && !isSoftwareGl) {
        active = true;
      }

      // Nearby portal check
      const now = performance.now();
      if (now - avatarState.lastReport > 90) {
        avatarState.lastReport = now;
        let nearest: RoomPortal | null = null;
        let bestD2 = 22; // ~4.7 units trigger zone
        for (const portal of activeSpec.portals) {
          const inset = 1.45;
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
        p.onAvatarCoordsChange({ x: avatarState.x, z: avatarState.z });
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
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (keepGoing || renderDirty || Object.values(keys).some(Boolean)) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6 || !currentShell) return;

      const rect = renderer.domElement.getBoundingClientRect();
      _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_mouse, camera);

      // 1. Did user click a door / elevator portal pad?
      const portalHits = raycaster.intersectObjects(currentShell.portalMeshes, false);
      if (portalHits.length > 0) {
        const portal = portalHits[0].object.userData.portal as RoomPortal;
        walkToPortal(portal);
        return;
      }

      // 2. Did user click the room floor to walk there (Highrise ISO click-to-move)?
      const floorHits = raycaster.intersectObject(currentShell.floorMesh, false);
      if (floorHits.length > 0) {
        const pt = floorHits[0].point;
        const hw = Math.max(0.8, activeSpec.width / 2 - 1.1);
        const hd = Math.max(0.8, activeSpec.depth / 2 - 1.1);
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
      camera.left = -frustumHalf * a;
      camera.right = frustumHalf * a;
      camera.top = frustumHalf;
      camera.bottom = -frustumHalf;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };

    controls.addEventListener('change', requestRender);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', onResize);

    sceneCtlRef.current = {
      rebuildRoom,
      walkToPortal,
      requestRender,
    };

    // Initial build
    rebuildRoom(
      propsRef.current.roomSpec,
      propsRef.current.isLoftClaimed,
      spawnRequest.x,
      spawnRequest.z,
    );

    return () => {
      isDisposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      controls.removeEventListener('change', requestRender);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onRestored);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      if (currentShell) currentShell.dispose();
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
      <div ref={mountRef} className="w-full h-full cursor-pointer" />
      {contextLost && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#F4F3EE] text-[#181A1F] p-8 text-center">
          <p className="font-display text-lg font-semibold">WebGL Context Paused</p>
          <p className="mt-2 text-sm text-[#5A606B] max-w-md">
            Your graphics context was temporarily suspended. Reload or switch to the Blueprint Sheet to inspect The Promenade.
          </p>
        </div>
      )}
    </div>
  );
};
