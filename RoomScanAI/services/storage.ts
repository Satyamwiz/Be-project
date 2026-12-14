import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AppSettings,
  DEFAULT_SETTINGS,
  RoomScan,
  createRoomScan,
} from '../types/room';

const SCANS_KEY = '@roomscan_ai/scans_v1';
const ACTIVE_ROOM_KEY = '@roomscan_ai/active_room_id_v1';
const SETTINGS_KEY = '@roomscan_ai/settings_v1';

const INITIAL_SAMPLE_SCANS: RoomScan[] = [
  createRoomScan({
    name: 'Living Room Prototype',
    length: 5.2,
    width: 4.0,
    height: 3.0,
    doors: 1,
    windows: 2,
    captureMode: 'simulated-prototype',
    notes: 'Default sample prototype room generated for demonstration.',
  }),
];

export async function loadScans(): Promise<RoomScan[]> {
  try {
    const raw = await AsyncStorage.getItem(SCANS_KEY);
    if (!raw) {
      await AsyncStorage.setItem(SCANS_KEY, JSON.stringify(INITIAL_SAMPLE_SCANS));
      return INITIAL_SAMPLE_SCANS;
    }
    const parsed = JSON.parse(raw) as RoomScan[];
    if (!Array.isArray(parsed)) {
      return INITIAL_SAMPLE_SCANS;
    }
    return parsed;
  } catch (error) {
    console.warn('Failed to load scans from AsyncStorage:', error);
    return INITIAL_SAMPLE_SCANS;
  }
}

export async function saveScans(scans: RoomScan[]): Promise<void> {
  await AsyncStorage.setItem(SCANS_KEY, JSON.stringify(scans));
}

export async function upsertScan(scan: RoomScan): Promise<RoomScan[]> {
  const existing = await loadScans();
  const idx = existing.findIndex((item) => item.id === scan.id);
  const updated =
    idx >= 0
      ? existing.map((item) => (item.id === scan.id ? scan : item))
      : [scan, ...existing];
  await saveScans(updated);
  return updated;
}

export async function deleteScan(id: string): Promise<RoomScan[]> {
  const existing = await loadScans();
  const updated = existing.filter((item) => item.id !== id);
  await saveScans(updated);
  return updated;
}

export async function clearAllScans(): Promise<void> {
  await AsyncStorage.setItem(SCANS_KEY, JSON.stringify([]));
  await AsyncStorage.removeItem(ACTIVE_ROOM_KEY);
}

export async function loadActiveRoomId(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(ACTIVE_ROOM_KEY);
  } catch {
    return null;
  }
}

export async function saveActiveRoomId(id: string | null): Promise<void> {
  if (!id) {
    await AsyncStorage.removeItem(ACTIVE_ROOM_KEY);
    return;
  }
  await AsyncStorage.setItem(ACTIVE_ROOM_KEY, id);
}

export async function loadSettings(): Promise<AppSettings> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
