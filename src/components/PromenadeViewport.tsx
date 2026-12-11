import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ELEVATORS,
  FLOOR_BY_ID,
  FLOOR_HEIGHT,
  FloorId,
} from '../data/promenadeSpec';
import {
  BuiltPromenade,
  RaycastTargetData,
  buildPromenadeBuilding,
} from '../three/buildingBuilder';
import { createPromenadeMaterials } from '../three/materials';
import {
  NearbyTrigger,
  findNearestTrigger,
  getWalkZoneLabel,
  moveWithCollision,
} from '../three/walkNavigation';

export type ViewMode = 'building' | 'floor' | 'walk';

export interface CameraPresetTarget {
  pos: [number, number, number];
  target: [number, number, number];
  nonce: number;
}

export interface WalkSpawnRequest {
  floorId: FloorId;
  x: number;
  z: number;
  yaw: number;
  nonce: number;
}

interface PromenadeViewportProps {
  viewMode: ViewMode;
  activeFloor: FloorId;
  cutawayAbove: boolean;
  explodedGap: number;
  claimedLofts: Set<string>;
  selectedLoftId: string | null;
  elevatorTargets: Record<string, FloorId>;
  ridingElevatorId: string | null;
  cameraPreset: CameraPresetTarget | null;
  walkSpawn: WalkSpawnRequest | null;
  mobileMoveVec: { x: number; z: number };
  onSelectTarget: (target: RaycastTargetData) => void;
  onWalkStatusChange: (zoneLabel: string, trigger: NearbyTrigger | null, coords: { x: number; z: number }) => void;
  onElevatorArrived: (elevatorId: string, floorId: FloorId) => void;
}

// Reusable module-scope math helpers (zero GC in render loop)
const _vec3 = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _mouse = new THREE.Vector2();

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

export const PromenadeViewport: React.FC<PromenadeViewportProps> = ({
  viewMode,
  activeFloor,
  cutawayAbove,
  explodedGap,
  claimedLofts,
  selectedLoftId,
  elevatorTargets,
  ridingElevatorId,
  cameraPreset,
  walkSpawn,
  mobileMoveVec,
  onSelectTarget,
  onWalkStatusChange,
  onElevatorArrived,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Latest props stored in refs so WebGL scene never tears down on UI updates
  const propsRef = useRef({
    viewMode,
    activeFloor,
    cutawayAbove,
    explodedGap,
    claimedLofts,
    selectedLoftId,
    elevatorTargets,
    ridingElevatorId,
    mobileMoveVec,
    onSelectTarget,
    onWalkStatusChange,
    onElevatorArrived,
  });
  propsRef.current = {
    viewMode,
    activeFloor,
    cutawayAbove,
    explodedGap,
    claimedLofts,
    selectedLoftId,
    elevatorTargets,
    ridingElevatorId,
    mobileMoveVec,
    onSelectTarget,
    onWalkStatusChange,
    onElevatorArrived,
  };

  const sceneCtlRef = useRef<{
    built: BuiltPromenade;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    requestRender: () => void;
    setCameraGoal: (pos: [number, number, number], target: [number, number, number]) => void;
    setWalkPose: (floorId: FloorId, x: number, z: number, yaw: number) => void;
    syncPropsNow: () => void;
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
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf7f7f4);
    scene.fog = new THREE.FogExp2(0xf7f7f4, 0.00095);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // 3-point warm/cool architectural daylight rig
    const hemiLight = new THREE.HemisphereLight(0xf3f8ff, 0xe4dfd3, 0.72);
    hemiLight.position.set(0, 180, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff6e9, 1.45);
    keyLight.position.set(160, 240, 140);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 20;
    keyLight.shadow.camera.far = 680;
    const d = 260;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xdbeeff, 0.55);
    rimLight.position.set(-180, 120, -160);
    scene.add(rimLight);

    const camera = new THREE.PerspectiveCamera(
      46,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.4,
      1800,
    );
    camera.position.set(210, 138, 225);
    camera.layers.enable(0);
    camera.layers.enable(1);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI / 2 - 0.02;
    controls.minDistance = 12;
    controls.maxDistance = 680;
    controls.target.set(0, 42, -8);
    controls.update();

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const mats = createPromenadeMaterials(isSoftwareGl, maxAnisotropy);
    const built = buildPromenadeBuilding(mats);
    scene.add(built.root);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Dynamic animation state
    let currentExploded = propsRef.current.explodedGap;
    let cameraGoalPos: THREE.Vector3 | null = null;
    let cameraGoalTarget: THREE.Vector3 | null = null;

    // First-person walk state
    const walkState = {
      floorId: 'L1' as FloorId,
      x: 0,
      z: -32, // Just inside L1 12-wide front doors
      yaw: 0, // Looking South (+Z) into lobby
      pitch: -0.04,
      lastReportTime: 0,
    };

    const keys: Record<string, boolean> = {};
    let isDraggingLook = false;
    let pointerDownPos = { x: 0, y: 0 };
    let lastPointerPos = { x: 0, y: 0 };

    // Raycaster (layer 1 targets only)
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);

    controls.addEventListener('start', () => {
      cameraGoalPos = null;
      cameraGoalTarget = null;
    });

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

    function stepSimulation(delta: number): boolean {
      const dt = Math.min(delta, 0.05);
      let needsAnotherFrame = false;
      const p = propsRef.current;

      // 1. Smoothly damp exploded elevation gap
      if (Math.abs(currentExploded - p.explodedGap) > 0.01) {
        currentExploded = THREE.MathUtils.damp(currentExploded, p.explodedGap, 7, dt);
        built.updateExplodedView(currentExploded);
        needsAnotherFrame = true;
      } else if (currentExploded !== p.explodedGap) {
        currentExploded = p.explodedGap;
        built.updateExplodedView(currentExploded);
      }

      // 2. Smoothly animate all 10 elevator cars + sliding doors
      for (const elSpec of ELEVATORS) {
        const rig = built.elevatorCars[elSpec.id];
        if (!rig) continue;
        const targetFloorId = p.elevatorTargets[elSpec.id] || elSpec.stops[0];
        const targetIdx = FLOOR_BY_ID[targetFloorId].index;
        rig.targetFloorIndex = targetIdx;
        const targetY = targetIdx * (FLOOR_HEIGHT + currentExploded);

        const distY = Math.abs(rig.currentY - targetY);
        if (distY > 0.03) {
          // Close doors while traveling
          rig.targetDoorOpen = 0;
          rig.currentY = THREE.MathUtils.damp(rig.currentY, targetY, 3.6, dt);
          rig.group.position.y = rig.currentY;
          needsAnotherFrame = true;
        } else {
          if (rig.currentY !== targetY) {
            rig.currentY = targetY;
            rig.group.position.y = rig.currentY;
            if (p.ridingElevatorId === elSpec.id) {
              p.onElevatorArrived(elSpec.id, targetFloorId);
            }
          }
          rig.targetDoorOpen = 1;
        }

        if (Math.abs(rig.doorOpenAmount - rig.targetDoorOpen) > 0.01) {
          rig.doorOpenAmount = THREE.MathUtils.damp(rig.doorOpenAmount, rig.targetDoorOpen, 7, dt);
          const slideOffset = rig.doorOpenAmount * 1.85;
          rig.leftDoor.position.x = -1.0 - slideOffset;
          rig.rightDoor.position.x = 1.0 + slideOffset;
          needsAnotherFrame = true;
        }
      }

      // 3. Camera behavior: Walk mode vs Orbit presets
      if (p.viewMode === 'walk') {
        controls.enabled = false;
        const speed = 22 * dt; // ~10.4 m/s smooth architectural stroll
        const sinY = Math.sin(walkState.yaw);
        const cosY = Math.cos(walkState.yaw);
        // Forward when yaw=0 is +Z (South into L1 lobby from North front doors)
        _forward.set(sinY, 0, cosY);
        _right.set(-cosY, 0, sinY);

        let moveF = 0;
        let moveR = 0;
        if (keys['KeyW'] || keys['ArrowUp']) moveF += 1;
        if (keys['KeyS'] || keys['ArrowDown']) moveF -= 1;
        if (keys['KeyD'] || keys['ArrowRight']) moveR += 1;
        if (keys['KeyA'] || keys['ArrowLeft']) moveR -= 1;

        moveF += p.mobileMoveVec.z;
        moveR += p.mobileMoveVec.x;

        if (Math.abs(moveF) > 0.01 || Math.abs(moveR) > 0.01) {
          const dx = (_forward.x * moveF + _right.x * moveR) * speed;
          const dz = (_forward.z * moveF + _right.z * moveR) * speed;
          const moved = moveWithCollision(
            walkState.floorId,
            walkState.x,
            walkState.z,
            walkState.x + dx,
            walkState.z + dz,
          );
          walkState.x = moved.x;
          walkState.z = moved.z;
          needsAnotherFrame = true;
        }

        // If riding an elevator, snap eye Y to car's live currentY
        const ridingRig = p.ridingElevatorId ? built.elevatorCars[p.ridingElevatorId] : null;
        const baseY = ridingRig
          ? ridingRig.currentY
          : FLOOR_BY_ID[walkState.floorId].index * (FLOOR_HEIGHT + currentExploded);

        camera.position.set(walkState.x, baseY + 1.95, walkState.z);
        _vec3.set(
          walkState.x + Math.sin(walkState.yaw) * Math.cos(walkState.pitch) * 10,
          baseY + 1.95 + Math.sin(walkState.pitch) * 10,
          walkState.z + Math.cos(walkState.yaw) * Math.cos(walkState.pitch) * 10,
        );
        camera.lookAt(_vec3);

        const now = performance.now();
        if (now - walkState.lastReportTime > 120) {
          walkState.lastReportTime = now;
          const zone = getWalkZoneLabel(walkState.floorId, walkState.x, walkState.z);
          const trigger = findNearestTrigger(
            walkState.floorId,
            walkState.x,
            walkState.z,
            p.claimedLofts,
          );
          p.onWalkStatusChange(zone, trigger, { x: walkState.x, z: walkState.z });
        }

        if (p.ridingElevatorId) {
          needsAnotherFrame = true;
        }
      } else {
        controls.enabled = true;
        if (cameraGoalPos && cameraGoalTarget) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, cameraGoalPos.x, 5.5, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, cameraGoalPos.y, 5.5, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, cameraGoalPos.z, 5.5, dt);

          controls.target.x = THREE.MathUtils.damp(controls.target.x, cameraGoalTarget.x, 5.5, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, cameraGoalTarget.y, 5.5, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, cameraGoalTarget.z, 5.5, dt);

          if (
            camera.position.distanceTo(cameraGoalPos) < 0.25 &&
            controls.target.distanceTo(cameraGoalTarget) < 0.25
          ) {
            camera.position.copy(cameraGoalPos);
            controls.target.copy(cameraGoalTarget);
            cameraGoalPos = null;
            cameraGoalTarget = null;
          } else {
            needsAnotherFrame = true;
          }
        }
        const damped = controls.update();
        if (damped && !isSoftwareGl) {
          needsAnotherFrame = true;
        }
      }

      return needsAnotherFrame;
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
        const active = stepSimulation(delta);
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (active || renderDirty || Object.values(keys).some(Boolean)) {
            requestRender();
          }
        };
        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    }

    // Event Listeners
    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      lastPointerPos = { x: e.clientX, y: e.clientY };
      if (propsRef.current.viewMode === 'walk') {
        isDraggingLook = true;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (propsRef.current.viewMode === 'walk' && isDraggingLook) {
        const dx = e.clientX - lastPointerPos.x;
        const dy = e.clientY - lastPointerPos.y;
        lastPointerPos = { x: e.clientX, y: e.clientY };
        walkState.yaw -= dx * 0.0045;
        walkState.pitch = THREE.MathUtils.clamp(walkState.pitch - dy * 0.0035, -0.75, 0.75);
        requestRender();
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      isDraggingLook = false;
      const moveDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moveDist < 6) {
        // Click pick in 3D
        const rect = renderer.domElement.getBoundingClientRect();
        _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(_mouse, camera);
        const hits = raycaster.intersectObjects(built.raycastTargets, true);
        if (hits.length > 0) {
          let obj: THREE.Object3D | null = hits[0].object;
          while (obj && !obj.userData.target) {
            obj = obj.parent;
          }
          if (obj && obj.userData.target) {
            propsRef.current.onSelectTarget(obj.userData.target as RaycastTargetData);
          }
        }
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      keys[e.code] = true;
      if (propsRef.current.viewMode === 'walk') {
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
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };

    controls.addEventListener('change', requestRender);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', onResize);

    sceneCtlRef.current = {
      built,
      camera,
      controls,
      requestRender,
      setCameraGoal: (pos, target) => {
        cameraGoalPos = new THREE.Vector3(...pos);
        cameraGoalTarget = new THREE.Vector3(...target);
        requestRender();
      },
      setWalkPose: (floorId, x, z, yaw) => {
        walkState.floorId = floorId;
        walkState.x = x;
        walkState.z = z;
        walkState.yaw = yaw;
        walkState.pitch = -0.04;
        const zone = getWalkZoneLabel(floorId, x, z);
        const trigger = findNearestTrigger(floorId, x, z, propsRef.current.claimedLofts);
        propsRef.current.onWalkStatusChange(zone, trigger, { x, z });
        requestRender();
      },
      syncPropsNow: () => {
        const p = propsRef.current;
        built.updateLoftVisuals(p.claimedLofts, p.selectedLoftId);
        built.updateFloorVisibility(
          p.viewMode === 'building' ? null : p.activeFloor,
          p.viewMode === 'building' ? false : p.cutawayAbove,
        );
        requestRender();
      },
    };

    // Initial sync & render
    built.updateLoftVisuals(propsRef.current.claimedLofts, propsRef.current.selectedLoftId);
    requestRender();

    return () => {
      isDisposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      controls.removeEventListener('change', requestRender);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      built.dispose();
      mats.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneCtlRef.current = null;
    };
  }, []);

  // Synchronize React prop updates to the Three.js scene without rebuilding WebGL
  useEffect(() => {
    sceneCtlRef.current?.syncPropsNow();
  }, [viewMode, activeFloor, cutawayAbove, explodedGap, claimedLofts, selectedLoftId, elevatorTargets, ridingElevatorId]);

  useEffect(() => {
    if (cameraPreset && sceneCtlRef.current) {
      sceneCtlRef.current.setCameraGoal(cameraPreset.pos, cameraPreset.target);
    }
  }, [cameraPreset]);

  useEffect(() => {
    if (walkSpawn && sceneCtlRef.current) {
      sceneCtlRef.current.setWalkPose(walkSpawn.floorId, walkSpawn.x, walkSpawn.z, walkSpawn.yaw);
    }
  }, [walkSpawn]);

  useEffect(() => {
    if (viewMode === 'walk' && (mobileMoveVec.x !== 0 || mobileMoveVec.z !== 0)) {
      sceneCtlRef.current?.requestRender();
    }
  }, [viewMode, mobileMoveVec]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#F7F7F4]">
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      {contextLost && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#F7F7F4] text-[#181A1F] p-8 text-center">
          <p className="font-display text-lg font-semibold">WebGL Context Paused</p>
          <p className="mt-2 text-sm text-[#5A606B] max-w-md">
            Your graphics context was temporarily suspended. Reload or switch to the 2D Blueprint Sheet to continue inspecting The Promenade.
          </p>
        </div>
      )}
    </div>
  );
};
