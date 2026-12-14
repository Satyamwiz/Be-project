import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import { MeasurementUnit, RoomScan, ThemePalette, formatArea, formatLength } from '../types/room';
import { computeRoomOpenings, WallOpening } from '../utils/layout';

type CameraPreset = 'isometric' | 'top' | 'corner' | 'front';

interface WebRoom3DProps {
  room: RoomScan;
  theme: ThemePalette;
  unit: MeasurementUnit;
  showDimensions: boolean;
}

const PRESET_FACTORS: Record<CameraPreset, { azimuth: number; polar: number; distMult: number }> = {
  isometric: { azimuth: Math.PI * 0.25, polar: 0.96, distMult: 1.58 },
  top: { azimuth: 0, polar: 0.14, distMult: 1.7 },
  corner: { azimuth: Math.PI * 0.72, polar: 1.06, distMult: 1.55 },
  front: { azimuth: 0, polar: 1.24, distMult: 1.58 },
};

function createProceduralFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1c2331';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#283246';
    ctx.lineWidth = 2;
    const step = 64;
    for (let i = 0; i <= 512; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function buildRoomGroup(room: RoomScan, maxAnisotropy: number): THREE.Group {
  const group = new THREE.Group();
  const L = room.length;
  const W = room.width;
  const H = room.height;
  const wallT = 0.14;

  const floorTex = createProceduralFloorTexture(maxAnisotropy);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.72,
    metalness: 0.1,
  });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(L, 0.08, W), floorMat);
  floor.position.set(0, -0.04, 0);
  floor.receiveShadow = true;
  group.add(floor);

  // Baseboard perimeter frame
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x263145,
    roughness: 0.45,
    metalness: 0.35,
  });
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(L + 0.14, 0.06, W + 0.14), plinthMat);
  plinth.position.set(0, -0.05, 0);
  group.add(plinth);

  const gridSize = Math.max(L, W) * 2.2;
  const grid = new THREE.GridHelper(gridSize, Math.max(8, Math.round(gridSize)), 0x3b82f6, 0x232a3a);
  grid.position.y = -0.082;
  group.add(grid);

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xdbe3ee,
    roughness: 0.75,
    metalness: 0.04,
    transparent: true,
    opacity: 0.88,
  });
  const doorMat = new THREE.MeshStandardMaterial({
    color: 0x8b5cf6,
    roughness: 0.42,
    metalness: 0.16,
  });
  const handleMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.18,
    metalness: 0.9,
  });
  const windowGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.42,
    clearcoat: 1.0,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.32,
    metalness: 0.65,
  });

  const openings = computeRoomOpenings(L, W, H, room.doors, room.windows);

  const buildWall = (side: 'north' | 'south' | 'east' | 'west', wallLen: number) => {
    const wallOps = openings
      .filter((o) => o.wall === side)
      .sort((a, b) => a.centerMeters - b.centerMeters);

    const wallGroup = new THREE.Group();
    let cursor = 0;

    const addSeg = (start: number, end: number, yBot: number, yTop: number) => {
      const segLen = end - start;
      const segH = yTop - yBot;
      if (segLen <= 0.02 || segH <= 0.02) return;
      const m = new THREE.Mesh(new THREE.BoxGeometry(segLen, segH, wallT), wallMat);
      m.position.set(start - wallLen / 2 + segLen / 2, yBot + segH / 2, 0);
      m.castShadow = true;
      m.receiveShadow = true;
      wallGroup.add(m);
    };

    wallOps.forEach((op: WallOpening) => {
      const opStart = Math.max(0.05, op.centerMeters - op.widthMeters / 2);
      const opEnd = Math.min(wallLen - 0.05, op.centerMeters + op.widthMeters / 2);
      const opW = opEnd - opStart;
      if (opW <= 0.05) return;

      if (opStart > cursor) addSeg(cursor, opStart, 0, H);
      if (op.sillMeters > 0.01) addSeg(opStart, opEnd, 0, op.sillMeters);
      const opTop = Math.min(H - 0.05, op.sillMeters + op.heightMeters);
      if (opTop < H) addSeg(opStart, opEnd, opTop, H);

      const cx = opStart - wallLen / 2 + opW / 2;
      const cy = op.sillMeters + (opTop - op.sillMeters) / 2;

      if (op.kind === 'door') {
        const doorLeaf = new THREE.Mesh(
          new THREE.BoxGeometry(opW - 0.06, opTop - 0.04, 0.05),
          doorMat
        );
        doorLeaf.position.set(cx, (opTop - 0.04) / 2, 0.03);
        doorLeaf.castShadow = true;
        wallGroup.add(doorLeaf);

        const handle = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 12), handleMat);
        handle.position.set(cx + (opW - 0.14) * 0.35, 1.0, 0.075);
        wallGroup.add(handle);

        const lintel = new THREE.Mesh(
          new THREE.BoxGeometry(opW + 0.06, 0.06, wallT + 0.03),
          frameMat
        );
        lintel.position.set(cx, opTop, 0);
        wallGroup.add(lintel);
      } else {
        const glass = new THREE.Mesh(
          new THREE.BoxGeometry(opW - 0.06, opTop - op.sillMeters - 0.06, 0.025),
          windowGlassMat
        );
        glass.position.set(cx, cy, 0);
        wallGroup.add(glass);

        const sill = new THREE.Mesh(
          new THREE.BoxGeometry(opW + 0.08, 0.05, wallT + 0.05),
          frameMat
        );
        sill.position.set(cx, op.sillMeters, 0);
        wallGroup.add(sill);

        const head = new THREE.Mesh(
          new THREE.BoxGeometry(opW + 0.08, 0.05, wallT + 0.05),
          frameMat
        );
        head.position.set(cx, opTop, 0);
        wallGroup.add(head);
      }

      cursor = opEnd;
    });

    if (cursor < wallLen) addSeg(cursor, wallLen, 0, H);

    if (side === 'north') wallGroup.position.set(0, 0, -W / 2);
    else if (side === 'south') wallGroup.position.set(0, 0, W / 2);
    else if (side === 'west') {
      wallGroup.rotation.y = Math.PI / 2;
      wallGroup.position.set(-L / 2, 0, 0);
    } else {
      wallGroup.rotation.y = Math.PI / 2;
      wallGroup.position.set(L / 2, 0, 0);
    }

    group.add(wallGroup);
  };

  buildWall('north', L);
  buildWall('south', L);
  buildWall('west', W);
  buildWall('east', W);

  return group;
}

export function WebRoom3D({ room, theme, unit, showDimensions }: WebRoom3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [preset, setPreset] = useState<CameraPreset>('isometric');
  const [contextError, setContextError] = useState<string | null>(null);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const roomGroupRef = useRef<THREE.Group | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);
  const maxAnisoRef = useRef<number>(1);
  const transitionTargetRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  const roomRef = useRef(room);
  roomRef.current = room;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch (err) {
      setContextError(err instanceof Error ? err.message : 'WebGL is unavailable in this browser.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    maxAnisoRef.current = renderer.capabilities.getMaxAnisotropy();

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 420;
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0e14);
    scene.fog = new THREE.FogExp2(0x0b0e14, 0.026);
    sceneRef.current = scene;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    const initialR = Math.max(roomRef.current.length, roomRef.current.width, roomRef.current.height) * 1.58;
    camera.position.set(initialR * 0.65, initialR * 0.62, initialR * 0.65);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 2.4;
    controls.maxDistance = 26;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.target.set(0, roomRef.current.height * 0.35, 0);
    controls.update();
    controlsRef.current = controls;

    // 3-point lighting rig
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.3);
    keyLight.position.set(7, 11, 6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -10;
    keyLight.shadow.camera.right = 10;
    keyLight.shadow.camera.top = 10;
    keyLight.shadow.camera.bottom = -10;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x8b5cf6, 0.55);
    rimLight.position.set(-7, 5, -7);
    scene.add(rimLight);

    const initialGroup = buildRoomGroup(roomRef.current, maxAnisoRef.current);
    scene.add(initialGroup);
    roomGroupRef.current = initialGroup;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const requestRender = () => {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        renderDirty = false;
        const now = performance.now();
        const delta = Math.min(0.1, (now - lastTime) / 1000);
        lastTime = now;

        let keepAnimating = false;
        if (transitionTargetRef.current) {
          const { pos, target } = transitionTargetRef.current;
          const k = 1 - Math.exp(-8 * delta);
          camera.position.lerp(pos, k);
          controls.target.lerp(target, k);
          if (camera.position.distanceTo(pos) < 0.03) {
            camera.position.copy(pos);
            controls.target.copy(target);
            transitionTargetRef.current = null;
          } else {
            keepAnimating = true;
          }
        }

        const damped = controls.update();
        if (damped) keepAnimating = true;

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || keepAnimating) {
            requestRender();
          }
        };

        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    requestRenderRef.current = requestRender;

    const handleControlStart = () => {
      transitionTargetRef.current = null;
    };
    const handleControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', handleControlStart);
    controls.addEventListener('change', handleControlChange);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextError('3D WebGL context was lost. Try resetting the view.');
    };
    const onContextRestored = () => {
      setContextError(null);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    requestRender();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', handleControlStart);
      controls.removeEventListener('change', handleControlChange);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      renderer.dispose();
      requestRenderRef.current = null;
    };
  }, []);

  // Rebuild room geometry when dimensions or openings change
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (roomGroupRef.current) {
      scene.remove(roomGroupRef.current);
      roomGroupRef.current.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
    }
    const nextGroup = buildRoomGroup(room, maxAnisoRef.current);
    scene.add(nextGroup);
    roomGroupRef.current = nextGroup;
    requestRenderRef.current?.();
  }, [room.length, room.width, room.height, room.doors, room.windows]);

  const applyPreset = (nextPreset: CameraPreset) => {
    setPreset(nextPreset);
    const cfg = PRESET_FACTORS[nextPreset];
    const radius = Math.max(room.length, room.width, room.height) * cfg.distMult;
    const target = new THREE.Vector3(0, room.height * 0.35, 0);
    const pos = new THREE.Vector3(
      radius * Math.sin(cfg.polar) * Math.sin(cfg.azimuth),
      radius * Math.cos(cfg.polar) + room.height * 0.25,
      radius * Math.sin(cfg.polar) * Math.cos(cfg.azimuth)
    );
    transitionTargetRef.current = { pos, target };
    requestRenderRef.current?.();
  };

  const adjustZoom = (factor: number) => {
    const cam = cameraRef.current;
    const ctrls = controlsRef.current;
    if (!cam || !ctrls) return;
    const offset = cam.position.clone().sub(ctrls.target);
    const nextLen = THREE.MathUtils.clamp(offset.length() * factor, 2.4, 24);
    offset.setLength(nextLen);
    transitionTargetRef.current = {
      pos: ctrls.target.clone().add(offset),
      target: ctrls.target.clone(),
    };
    requestRenderRef.current?.();
  };

  return (
    <div
      className="overflow-hidden rounded-2xl border"
      style={{ backgroundColor: theme.surface, borderColor: theme.border }}
    >
      <div className="relative h-[420px] w-full bg-[#0B0E14]">
        {contextError ? (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center">
            <p className="text-base font-semibold" style={{ color: theme.textPrimary }}>
              3D Viewport Unavailable
            </p>
            <p className="mt-1 text-xs" style={{ color: theme.textSecondary }}>
              {contextError}
            </p>
          </div>
        ) : (
          <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />
        )}

        {showDimensions && (
          <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap gap-2">
            <div
              className="rounded-lg border px-2.5 py-1 text-xs font-mono-num"
              style={{
                backgroundColor: 'rgba(17, 19, 24, 0.85)',
                borderColor: theme.border,
                color: theme.textPrimary,
              }}
            >
              {formatLength(room.length, unit)} × {formatLength(room.width, unit)} × {formatLength(room.height, unit)}
            </div>
            <div
              className="rounded-lg border px-2.5 py-1 text-xs font-mono-num"
              style={{
                backgroundColor: 'rgba(17, 19, 24, 0.85)',
                borderColor: theme.border,
                color: '#93C5FD',
              }}
            >
              {formatArea(room.area, unit)}
            </div>
          </div>
        )}

        <div className="absolute right-3 bottom-3 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => adjustZoom(0.84)}
            aria-label="Zoom in 3D view"
            className="flex h-10 w-10 items-center justify-center rounded-xl border transition-colors hover:opacity-90"
            style={{
              backgroundColor: 'rgba(17, 19, 24, 0.88)',
              borderColor: theme.border,
              color: '#F8FAFC',
            }}
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => adjustZoom(1.18)}
            aria-label="Zoom out 3D view"
            className="flex h-10 w-10 items-center justify-center rounded-xl border transition-colors hover:opacity-90"
            style={{
              backgroundColor: 'rgba(17, 19, 24, 0.88)',
              borderColor: theme.border,
              color: '#F8FAFC',
            }}
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => applyPreset('isometric')}
            aria-label="Reset camera view"
            className="flex h-10 w-10 items-center justify-center rounded-xl border transition-colors hover:opacity-90"
            style={{
              backgroundColor: 'rgba(17, 19, 24, 0.88)',
              borderColor: theme.border,
              color: '#F8FAFC',
            }}
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5">
        <div className="flex flex-1 flex-wrap gap-2">
          {(['isometric', 'top', 'corner', 'front'] as CameraPreset[]).map((p) => {
            const active = preset === p;
            return (
              <button
                key={p}
                type="button"
                onClick={() => applyPreset(p)}
                className="min-h-[40px] flex-1 rounded-xl border px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors"
                style={{
                  backgroundColor: active ? theme.accentBlue : theme.surfaceElevated,
                  borderColor: active ? theme.accentBlue : theme.border,
                  color: active ? '#FFFFFF' : theme.textSecondary,
                }}
              >
                {p === 'top' ? 'Top View' : p.charAt(0).toUpperCase() + p.slice(1)}
              </button>
            );
          })}
        </div>
        <span className="text-xs" style={{ color: theme.textMuted }}>
          Drag to orbit · Scroll to zoom
        </span>
      </div>
    </div>
  );
}
