import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { THEMES, ThemePalette } from '../constants/theme';
import {
  clearAllScans,
  deleteScan,
  loadActiveRoomId,
  loadScans,
  loadSettings,
  saveActiveRoomId,
  saveSettings,
  upsertScan,
} from '../services/storage';
import {
  AppSettings,
  DEFAULT_SETTINGS,
  RoomScan,
  calculateRoomMetrics,
  createRoomScan,
} from '../types/room';

interface RoomContextValue {
  scans: RoomScan[];
  activeRoom: RoomScan | null;
  settings: AppSettings;
  theme: ThemePalette;
  isLoading: boolean;
  selectRoom: (id: string) => Promise<void>;
  saveRoom: (room: RoomScan) => Promise<RoomScan>;
  updateActiveRoomDimensions: (patch: {
    name?: string;
    length?: number;
    width?: number;
    height?: number;
    doors?: number;
    windows?: number;
  }) => Promise<RoomScan | null>;
  createSampleScanRoom: (name?: string) => Promise<RoomScan>;
  removeScan: (id: string) => Promise<void>;
  clearHistory: () => Promise<void>;
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
}

const RoomContext = createContext<RoomContextValue | undefined>(undefined);

export function RoomProvider({ children }: { children: React.ReactNode }) {
  const [scans, setScans] = useState<RoomScan[]>([]);
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [loadedScans, loadedActiveId, loadedSettings] = await Promise.all([
          loadScans(),
          loadActiveRoomId(),
          loadSettings(),
        ]);
        if (!mounted) return;
        setScans(loadedScans);
        setSettings(loadedSettings);
        const matched =
          loadedScans.find((s) => s.id === loadedActiveId) ?? loadedScans[0] ?? null;
        setActiveRoomId(matched ? matched.id : null);
      } finally {
        if (mounted) setIsLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const activeRoom = useMemo(() => {
    if (scans.length === 0) return null;
    return scans.find((s) => s.id === activeRoomId) ?? scans[0];
  }, [scans, activeRoomId]);

  const theme = useMemo(() => THEMES[settings.theme] ?? THEMES.charcoal, [settings.theme]);

  const selectRoom = useCallback(async (id: string) => {
    setActiveRoomId(id);
    await saveActiveRoomId(id);
  }, []);

  const saveRoom = useCallback(async (room: RoomScan) => {
    const metrics = calculateRoomMetrics(room.length, room.width, room.height);
    const normalized: RoomScan = {
      ...room,
      ...metrics,
      doors: Math.max(0, Math.min(8, Math.round(room.doors))),
      windows: Math.max(0, Math.min(12, Math.round(room.windows))),
      updatedAt: new Date().toISOString(),
    };
    const nextScans = await upsertScan(normalized);
    setScans(nextScans);
    setActiveRoomId(normalized.id);
    await saveActiveRoomId(normalized.id);
    return normalized;
  }, []);

  const updateActiveRoomDimensions = useCallback(
    async (patch: {
      name?: string;
      length?: number;
      width?: number;
      height?: number;
      doors?: number;
      windows?: number;
    }) => {
      if (!activeRoom) return null;
      const merged: RoomScan = {
        ...activeRoom,
        ...patch,
        captureMode: 'manual-edit',
      };
      return saveRoom(merged);
    },
    [activeRoom, saveRoom]
  );

  const createSampleScanRoom = useCallback(
    async (name?: string) => {
      const scanIndex = scans.length + 1;
      const room = createRoomScan({
        name: name ?? `Room Scan #${scanIndex}`,
        length: 5.2,
        width: 4.0,
        height: 3.0,
        doors: 1,
        windows: 2,
        captureMode: 'simulated-prototype',
      });
      return saveRoom(room);
    },
    [scans.length, saveRoom]
  );

  const removeScan = useCallback(
    async (id: string) => {
      const next = await deleteScan(id);
      setScans(next);
      if (activeRoomId === id) {
        const fallbackId = next[0]?.id ?? null;
        setActiveRoomId(fallbackId);
        await saveActiveRoomId(fallbackId);
      }
    },
    [activeRoomId]
  );

  const clearHistory = useCallback(async () => {
    await clearAllScans();
    setScans([]);
    setActiveRoomId(null);
  }, []);

  const updateSettings = useCallback(
    async (patch: Partial<AppSettings>) => {
      const next = { ...settings, ...patch };
      setSettings(next);
      await saveSettings(next);
    },
    [settings]
  );

  const value = useMemo(
    () => ({
      scans,
      activeRoom,
      settings,
      theme,
      isLoading,
      selectRoom,
      saveRoom,
      updateActiveRoomDimensions,
      createSampleScanRoom,
      removeScan,
      clearHistory,
      updateSettings,
    }),
    [
      scans,
      activeRoom,
      settings,
      theme,
      isLoading,
      selectRoom,
      saveRoom,
      updateActiveRoomDimensions,
      createSampleScanRoom,
      removeScan,
      clearHistory,
      updateSettings,
    ]
  );

  return <RoomContext.Provider value={value}>{children}</RoomContext.Provider>;
}

export function useRoomContext(): RoomContextValue {
  const ctx = useContext(RoomContext);
  if (!ctx) {
    throw new Error('useRoomContext must be used inside RoomProvider');
  }
  return ctx;
}
