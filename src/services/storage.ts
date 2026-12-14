import { AppSettings, DEFAULT_SETTINGS, RoomScan, createRoomScan } from '../types/room';

const SCANS_KEY = 'roomscan_ai_scans_v1';
const ACTIVE_KEY = 'roomscan_ai_active_v1';
const SETTINGS_KEY = 'roomscan_ai_settings_v1';

const DEFAULT_SAMPLE: RoomScan[] = [
  createRoomScan({
    name: 'Living Room Prototype',
    length: 5.2,
    width: 4.0,
    height: 3.0,
    doors: 1,
    windows: 2,
    captureMode: 'simulated-prototype',
  }),
];

export function loadWebScans(): RoomScan[] {
  try {
    const raw = localStorage.getItem(SCANS_KEY);
    if (!raw) {
      localStorage.setItem(SCANS_KEY, JSON.stringify(DEFAULT_SAMPLE));
      return DEFAULT_SAMPLE;
    }
    const parsed = JSON.parse(raw) as RoomScan[];
    return Array.isArray(parsed) ? parsed : DEFAULT_SAMPLE;
  } catch {
    return DEFAULT_SAMPLE;
  }
}

export function saveWebScans(scans: RoomScan[]): void {
  try {
    localStorage.setItem(SCANS_KEY, JSON.stringify(scans));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadWebActiveRoomId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_KEY);
  } catch {
    return null;
  }
}

export function saveWebActiveRoomId(id: string | null): void {
  try {
    if (!id) localStorage.removeItem(ACTIVE_KEY);
    else localStorage.setItem(ACTIVE_KEY, id);
  } catch {
    // Ignore
  }
}

export function loadWebSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveWebSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}
