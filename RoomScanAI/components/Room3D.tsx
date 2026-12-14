import { Ionicons } from '@expo/vector-icons';
import { ExpoWebGLRenderingContext, GLView } from 'expo-gl';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import * as THREE from 'three';
import { RADII } from '../constants/theme';
import { useRoomContext } from '../context/RoomContext';
import { RoomScan, formatArea, formatLength } from '../types/room';
import { computeRoomOpenings, WallOpening } from '../utils/layout';

export type CameraPreset = 'isometric' | 'top' | 'corner' | 'front';

interface Room3DProps {
  room: RoomScan;
  showDimensions?: boolean;
}

const PRESET_ANGLES: Record<CameraPreset, { theta: number; phi: number; zoom: number }> = {
  isometric: { theta: Math.PI * 0.25, phi: 0.92, zoom: 1.0 },
  top: { theta: 0, phi: 0.14, zoom: 1.05 },
  corner: { theta: Math.PI * 0.72, phi: 1.05, zoom: 0.95 },
  front: { theta: 0, phi: 1.24, zoom: 1.0 },
};

export function Room3D({ room, showDimensions = true }: Room3DProps) {
  const { theme, settings } = useRoomContext();
  const [preset, setPreset] = useState<CameraPreset>('isometric');
  const [glError, setGlError] = useState<string | null>(null);
  const [zoomFactor, setZoomFactor] = useState(1.0);

  const glRef = useRef<ExpoWebGLRenderingContext | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const roomGroupRef = useRef<THREE.Group | null>(null);
  const rafRef = useRef<number | null>(null);

  const orbitState = useRef({
    theta: PRESET_ANGLES.isometric.theta,
    phi: PRESET_ANGLES.isometric.phi,
    zoom: PRESET_ANGLES.isometric.zoom,
    lastPinchDist: null as number | null,
  });

  const buildRoomMeshes = useCallback(
    (scene: THREE.Scene) => {
      if (roomGroupRef.current) {
        scene.remove(roomGroupRef.current);
        roomGroupRef.current.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry.dispose();
            if (Array.isArray(obj.material)) {
              obj.material.forEach((m) => m.dispose());
            } else {
              obj.material.dispose();
            }
          }
        });
      }

      const group = new THREE.Group();
      const L = room.length;
      const W = room.width;
      const H = room.height;
      const wallT = 0.14;

      // Ground grid
      const maxDim = Math.max(L, W);
      const grid = new THREE.GridHelper(maxDim * 2.2, Math.round(maxDim * 2), 0x3b82f6, 0x262d3d);
      grid.position.y = -0.01;
      group.add(grid);

      // Floor slab
      const floorMat = new THREE.MeshStandardMaterial({
        color: 0x1e2533,
        roughness: 0.72,
        metalness: 0.12,
      });
      const floor = new THREE.Mesh(new THREE.BoxGeometry(L, 0.08, W), floorMat);
      floor.position.set(0, -0.04, 0);
      group.add(floor);

      // Floor edge perimeter accent
      const edgeMat = new THREE.MeshBasicMaterial({ color: 0x3b82f6 });
      const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(L + 0.02, 0.085, W + 0.02));
      const edgeLines = new THREE.LineSegments(edgeGeo, edgeMat);
      edgeLines.position.set(0, -0.04, 0);
      group.add(edgeLines);

      const wallMat = new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        roughness: 0.65,
        metalness: 0.05,
        transparent: true,
        opacity: 0.88,
      });
      const doorMat = new THREE.MeshStandardMaterial({
        color: 0x8b5cf6,
        roughness: 0.4,
        metalness: 0.15,
      });
      const windowGlassMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        roughness: 0.12,
        metalness: 0.25,
        transparent: true,
        opacity: 0.5,
      });
      const frameMat = new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.35,
        metalness: 0.6,
      });

      const openings = computeRoomOpenings(L, W, H, room.doors, room.windows);

      const buildWallWithOpenings = (
        side: 'north' | 'south' | 'east' | 'west',
        wallLen: number
      ) => {
        const wallOps = openings
          .filter((o) => o.wall === side)
          .sort((a, b) => a.centerMeters - b.centerMeters);

        const wallGroup = new THREE.Group();
        let cursor = 0;

        const addSolidSegment = (start: number, end: number, yBottom: number, yTop: number) => {
          const segLen = end - start;
          const segH = yTop - yBottom;
          if (segLen <= 0.02 || segH <= 0.02) return;
          const mesh = new THREE.Mesh(
            new THREE.BoxGeometry(segLen, segH, wallT),
            wallMat
          );
          mesh.position.set(start - wallLen / 2 + segLen / 2, yBottom + segH / 2, 0);
          wallGroup.add(mesh);
        };

        wallOps.forEach((op: WallOpening) => {
          const opStart = Math.max(0.05, op.centerMeters - op.widthMeters / 2);
          const opEnd = Math.min(wallLen - 0.05, op.centerMeters + op.widthMeters / 2);
          const opW = opEnd - opStart;
          if (opW <= 0.05) return;

          if (opStart > cursor) {
            addSolidSegment(cursor, opStart, 0, H);
          }

          if (op.sillMeters > 0.01) {
            addSolidSegment(opStart, opEnd, 0, op.sillMeters);
          }

          const opTop = Math.min(H - 0.05, op.sillMeters + op.heightMeters);
          if (opTop < H) {
            addSolidSegment(opStart, opEnd, opTop, H);
          }

          const cx = opStart - wallLen / 2 + opW / 2;
          const cy = op.sillMeters + (opTop - op.sillMeters) / 2;

          if (op.kind === 'door') {
            const doorLeaf = new THREE.Mesh(
              new THREE.BoxGeometry(opW - 0.06, opTop - 0.04, 0.05),
              doorMat
            );
            doorLeaf.position.set(cx, (opTop - 0.04) / 2, 0.03);
            wallGroup.add(doorLeaf);

            const lintel = new THREE.Mesh(
              new THREE.BoxGeometry(opW + 0.04, 0.06, wallT + 0.02),
              frameMat
            );
            lintel.position.set(cx, opTop, 0);
            wallGroup.add(lintel);
          } else {
            const glass = new THREE.Mesh(
              new THREE.BoxGeometry(opW - 0.06, opTop - op.sillMeters - 0.06, 0.03),
              windowGlassMat
            );
            glass.position.set(cx, cy, 0);
            wallGroup.add(glass);

            const sill = new THREE.Mesh(
              new THREE.BoxGeometry(opW + 0.06, 0.05, wallT + 0.04),
              frameMat
            );
            sill.position.set(cx, op.sillMeters, 0);
            wallGroup.add(sill);
          }

          cursor = opEnd;
        });

        if (cursor < wallLen) {
          addSolidSegment(cursor, wallLen, 0, H);
        }

        if (side === 'north') {
          wallGroup.position.set(0, 0, -W / 2);
        } else if (side === 'south') {
          wallGroup.position.set(0, 0, W / 2);
        } else if (side === 'west') {
          wallGroup.rotation.y = Math.PI / 2;
          wallGroup.position.set(-L / 2, 0, 0);
        } else {
          wallGroup.rotation.y = Math.PI / 2;
          wallGroup.position.set(L / 2, 0, 0);
        }

        group.add(wallGroup);
      };

      buildWallWithOpenings('north', L);
      buildWallWithOpenings('south', L);
      buildWallWithOpenings('west', W);
      buildWallWithOpenings('east', W);

      scene.add(group);
      roomGroupRef.current = group;
    },
    [room.length, room.width, room.height, room.doors, room.windows]
  );

  useEffect(() => {
    if (sceneRef.current) {
      buildRoomMeshes(sceneRef.current);
    }
  }, [buildRoomMeshes]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const applyPreset = (next: CameraPreset) => {
    setPreset(next);
    const cfg = PRESET_ANGLES[next];
    orbitState.current.theta = cfg.theta;
    orbitState.current.phi = cfg.phi;
    orbitState.current.zoom = cfg.zoom;
    setZoomFactor(cfg.zoom);
  };

  const adjustZoom = (delta: number) => {
    const next = Math.max(0.55, Math.min(1.8, orbitState.current.zoom + delta));
    orbitState.current.zoom = next;
    setZoomFactor(Number(next.toFixed(2)));
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderMove: (evt, gestureState) => {
          const touches = evt.nativeEvent.touches;
          if (touches && touches.length >= 2) {
            const dx = touches[0].pageX - touches[1].pageX;
            const dy = touches[0].pageY - touches[1].pageY;
            const dist = Math.hypot(dx, dy);
            if (orbitState.current.lastPinchDist !== null) {
              const scaleDelta = (dist - orbitState.current.lastPinchDist) * 0.004;
              const nextZoom = Math.max(0.55, Math.min(1.8, orbitState.current.zoom + scaleDelta));
              orbitState.current.zoom = nextZoom;
              setZoomFactor(Number(nextZoom.toFixed(2)));
            }
            orbitState.current.lastPinchDist = dist;
          } else {
            orbitState.current.lastPinchDist = null;
            orbitState.current.theta -= gestureState.dx * 0.00045;
            orbitState.current.phi = Math.max(
              0.12,
              Math.min(1.45, orbitState.current.phi - gestureState.dy * 0.00045)
            );
          }
        },
        onPanResponderRelease: () => {
          orbitState.current.lastPinchDist = null;
        },
      }),
    []
  );

  const onContextCreate = async (gl: ExpoWebGLRenderingContext) => {
    try {
      glRef.current = gl;
      const shimCanvas = {
        width: gl.drawingBufferWidth,
        height: gl.drawingBufferHeight,
        style: {},
        addEventListener: () => {},
        removeEventListener: () => {},
        clientWidth: gl.drawingBufferWidth,
        clientHeight: gl.drawingBufferHeight,
      } as unknown as HTMLCanvasElement;

      const renderer = new THREE.WebGLRenderer({
        canvas: shimCanvas,
        context: gl as unknown as WebGLRenderingContext,
        antialias: true,
      });
      renderer.setPixelRatio(1);
      renderer.setSize(gl.drawingBufferWidth, gl.drawingBufferHeight);
      renderer.setClearColor(0x0b0e14, 1);
      rendererRef.current = renderer;

      const scene = new THREE.Scene();
      sceneRef.current = scene;

      const camera = new THREE.PerspectiveCamera(
        48,
        gl.drawingBufferWidth / gl.drawingBufferHeight,
        0.1,
        100
      );
      cameraRef.current = camera;

      // 3-point architectural lighting
      const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.85);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.15);
      keyLight.position.set(7, 11, 6);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0x8b5cf6, 0.55);
      rimLight.position.set(-6, 5, -7);
      scene.add(rimLight);

      buildRoomMeshes(scene);

      const renderLoop = () => {
        rafRef.current = requestAnimationFrame(renderLoop);
        const { theta, phi, zoom } = orbitState.current;
        const baseRadius = Math.max(room.length, room.width, room.height) * 1.65;
        const radius = baseRadius / zoom;

        camera.position.set(
          radius * Math.sin(phi) * Math.sin(theta),
          radius * Math.cos(phi) + room.height * 0.25,
          radius * Math.sin(phi) * Math.cos(theta)
        );
        camera.lookAt(0, room.height * 0.35, 0);

        renderer.render(scene, camera);
        gl.endFrameEXP();
      };

      renderLoop();
    } catch (err) {
      setGlError(err instanceof Error ? err.message : 'Unable to initialize 3D WebGL context.');
    }
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}
    >
      <View style={styles.viewport} {...panResponder.panHandlers}>
        {glError ? (
          <View style={styles.errorBox}>
            <Ionicons name="cube-outline" size={32} color={theme.accentPurple} />
            <Text style={[styles.errorTitle, { color: theme.textPrimary }]}>
              3D Renderer Unavailable
            </Text>
            <Text style={[styles.errorSub, { color: theme.textSecondary }]}>
              {glError}
            </Text>
          </View>
        ) : (
          <GLView style={styles.glView} onContextCreate={onContextCreate} />
        )}

        {showDimensions ? (
          <View style={styles.hudOverlay} pointerEvents="none">
            <View style={styles.hudChip}>
              <Text style={styles.hudText}>
                {formatLength(room.length, settings.unit)} × {formatLength(room.width, settings.unit)} × {formatLength(room.height, settings.unit)}
              </Text>
            </View>
            <View style={styles.hudChip}>
              <Text style={[styles.hudText, { color: '#93C5FD' }]}>
                {formatArea(room.area, settings.unit)}
              </Text>
            </View>
          </View>
        ) : null}

        <View style={styles.zoomColumn}>
          <Pressable
            onPress={() => adjustZoom(0.15)}
            style={[styles.zoomBtn, { backgroundColor: 'rgba(17,19,24,0.82)', borderColor: theme.border }]}
          >
            <Ionicons name="add" size={18} color="#F8FAFC" />
          </Pressable>
          <Pressable
            onPress={() => adjustZoom(-0.15)}
            style={[styles.zoomBtn, { backgroundColor: 'rgba(17,19,24,0.82)', borderColor: theme.border }]}
          >
            <Ionicons name="remove" size={18} color="#F8FAFC" />
          </Pressable>
        </View>
      </View>

      <View style={styles.controlsBar}>
        <View style={styles.presetRow}>
          {(['isometric', 'top', 'corner', 'front'] as CameraPreset[]).map((p) => {
            const active = preset === p;
            return (
              <Pressable
                key={p}
                onPress={() => applyPreset(p)}
                style={[
                  styles.presetBtn,
                  {
                    backgroundColor: active ? theme.accentBlue : theme.surfaceElevated,
                    borderColor: active ? theme.accentBlue : theme.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.presetLabel,
                    { color: active ? '#FFFFFF' : theme.textSecondary },
                  ]}
                >
                  {p === 'top' ? 'Top' : p.charAt(0).toUpperCase() + p.slice(1)}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={[styles.gestureHint, { color: theme.textMuted }]}>
          Drag to orbit · Pinch or +/- to zoom ({Math.round(zoomFactor * 100)}%)
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: RADII.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  viewport: {
    height: 330,
    backgroundColor: '#0B0E14',
    position: 'relative',
  },
  glView: {
    flex: 1,
  },
  hudOverlay: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 60,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  hudChip: {
    backgroundColor: 'rgba(17, 19, 24, 0.78)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  hudText: {
    color: '#F8FAFC',
    fontSize: 11,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  zoomColumn: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    gap: 8,
  },
  zoomBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlsBar: {
    padding: 12,
    gap: 8,
  },
  presetRow: {
    flexDirection: 'row',
    gap: 8,
  },
  presetBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  presetLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  gestureHint: {
    fontSize: 11,
    textAlign: 'center',
  },
  errorBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 8,
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  errorSub: {
    fontSize: 12,
    textAlign: 'center',
  },
});
