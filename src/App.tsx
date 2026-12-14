import React, { useEffect, useMemo, useState } from 'react';
import {
  Box,
  ChevronRight,
  Download,
  FileCode2,
  FileSpreadsheet,
  Home,
  History,
  Image as ImageIcon,
  Map,
  Minus,
  Plus,
  ScanLine,
  Settings as SettingsIcon,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { WebCameraScanner } from './components/WebCameraScanner';
import { WebRoom3D } from './components/WebRoom3D';
import { WebRoomBlueprint } from './components/WebRoomBlueprint';
import {
  downloadCsvMeasurements,
  downloadPngBlueprint,
  downloadSvgBlueprint,
} from './services/export';
import {
  loadWebActiveRoomId,
  loadWebScans,
  loadWebSettings,
  saveWebActiveRoomId,
  saveWebScans,
  saveWebSettings,
} from './services/storage';
import {
  AppRoute,
  AppSettings,
  RoomScan,
  THEMES,
  ThemePreset,
  calculateRoomMetrics,
  createRoomScan,
  formatArea,
  formatLength,
} from './types/room';

export default function App() {
  const [route, setRoute] = useState<AppRoute>('home');
  const [scans, setScans] = useState<RoomScan[]>(() => loadWebScans());
  const [activeRoomId, setActiveRoomId] = useState<string | null>(() => loadWebActiveRoomId());
  const [settings, setSettings] = useState<AppSettings>(() => loadWebSettings());
  const [cameraPerm, setCameraPerm] = useState<'unknown' | 'granted' | 'denied' | 'unavailable'>('unknown');
  const [showDimensions, setShowDimensions] = useState(true);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [exportBusy, setExportBusy] = useState<'png' | 'svg' | 'csv' | null>(null);

  const theme = THEMES[settings.theme] ?? THEMES.charcoal;

  const activeRoom = useMemo(() => {
    if (scans.length === 0) return null;
    return scans.find((s) => s.id === activeRoomId) ?? scans[0];
  }, [scans, activeRoomId]);

  // Configure room draft fields synced with activeRoom
  const [draftName, setDraftName] = useState(activeRoom?.name ?? 'Living Room Prototype');
  const [draftLength, setDraftLength] = useState(String(activeRoom?.length ?? 5.2));
  const [draftWidth, setDraftWidth] = useState(String(activeRoom?.width ?? 4.0));
  const [draftHeight, setDraftHeight] = useState(String(activeRoom?.height ?? 3.0));
  const [draftDoors, setDraftDoors] = useState(activeRoom?.doors ?? 1);
  const [draftWindows, setDraftWindows] = useState(activeRoom?.windows ?? 2);

  useEffect(() => {
    if (!activeRoom) return;
    setDraftName(activeRoom.name);
    setDraftLength(String(activeRoom.length));
    setDraftWidth(String(activeRoom.width));
    setDraftHeight(String(activeRoom.height));
    setDraftDoors(activeRoom.doors);
    setDraftWindows(activeRoom.windows);
  }, [activeRoom?.id]);

  const draftMetrics = useMemo(() => {
    return calculateRoomMetrics(
      parseFloat(draftLength) || 0,
      parseFloat(draftWidth) || 0,
      parseFloat(draftHeight) || 0
    );
  }, [draftLength, draftWidth, draftHeight]);

  const stats = useMemo(() => {
    const total = scans.length;
    const avgArea =
      total > 0 ? scans.reduce((sum, item) => sum + item.area, 0) / total : 0;
    return { total, avgArea, lastRoom: scans[0] ?? null };
  }, [scans]);

  const persistScans = (next: RoomScan[], nextActiveId: string | null) => {
    setScans(next);
    setActiveRoomId(nextActiveId);
    saveWebScans(next);
    saveWebActiveRoomId(nextActiveId);
  };

  const updateSettings = (patch: Partial<AppSettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveWebSettings(next);
  };

  const handleSelectRoom = (id: string, nextRoute?: AppRoute) => {
    setActiveRoomId(id);
    saveWebActiveRoomId(id);
    if (nextRoute) setRoute(nextRoute);
  };

  const handleScanCompleted = () => {
    const created = createRoomScan({
      name: `Room Scan #${scans.length + 1}`,
      length: 5.2,
      width: 4.0,
      height: 3.0,
      doors: 1,
      windows: 2,
      captureMode: 'simulated-prototype',
    });
    persistScans([created, ...scans], created.id);
    setRoute('configure');
  };

  const handleSaveConfiguredRoom = (nextRoute: 'blueprint' | 'model3d') => {
    const target: RoomScan = activeRoom
      ? {
          ...activeRoom,
          name: draftName.trim() || 'Configured Room',
          ...draftMetrics,
          doors: draftDoors,
          windows: draftWindows,
          captureMode: 'manual-edit',
          updatedAt: new Date().toISOString(),
        }
      : createRoomScan({
          name: draftName.trim() || 'Configured Room',
          ...draftMetrics,
          doors: draftDoors,
          windows: draftWindows,
          captureMode: 'manual-edit',
        });

    const exists = scans.some((s) => s.id === target.id);
    const nextScans = exists
      ? scans.map((s) => (s.id === target.id ? target : s))
      : [target, ...scans];

    persistScans(nextScans, target.id);
    setRoute(nextRoute);
  };

  const handleDeleteRoom = (id: string) => {
    const next = scans.filter((s) => s.id !== id);
    const nextActive = activeRoomId === id ? next[0]?.id ?? null : activeRoomId;
    persistScans(next, nextActive);
  };

  const handleClearHistory = () => {
    persistScans([], null);
  };

  const handleExport = async (kind: 'png' | 'svg' | 'csv') => {
    if (!activeRoom) return;
    setExportBusy(kind);
    setExportNotice(null);
    try {
      if (kind === 'png') {
        await downloadPngBlueprint(activeRoom, settings.unit);
        setExportNotice('Downloaded 2D blueprint as PNG.');
      } else if (kind === 'svg') {
        downloadSvgBlueprint(activeRoom, settings.unit);
        setExportNotice('Downloaded 2D blueprint as SVG.');
      } else {
        downloadCsvMeasurements(activeRoom);
        setExportNotice('Downloaded room measurements as CSV.');
      }
    } catch (err) {
      setExportNotice(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setExportBusy(null);
    }
  };

  const navTabs: { id: AppRoute; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'scan', label: 'Scan', icon: ScanLine },
    { id: 'blueprint', label: 'Blueprints', icon: Map },
    { id: 'history', label: 'History', icon: History },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ];

  return (
    <div
      className="min-h-screen pb-20 md:pb-10 transition-colors duration-200"
      style={{ backgroundColor: theme.background, color: theme.textPrimary }}
    >
      {/* Top Bar Contract: Brand wordmark — 5 nav links — 1 primary CTA */}
      <header
        className="sticky top-0 z-30 border-b"
        style={{ backgroundColor: theme.surface, borderColor: theme.border }}
      >
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setRoute('home')}
            className="text-base font-bold tracking-tight whitespace-nowrap shrink-0 text-left"
            style={{ color: theme.textPrimary }}
          >
            RoomScan AI
          </button>

          <nav className="hidden md:flex items-center gap-6" aria-label="Primary Navigation">
            {navTabs.map((tab) => {
              const isActive =
                route === tab.id ||
                (tab.id === 'blueprint' && (route === 'model3d' || route === 'configure'));
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRoute(tab.id)}
                  className="text-sm font-medium whitespace-nowrap shrink-0 transition-colors hover:opacity-100"
                  style={{
                    color: isActive ? theme.accentBlue : theme.textSecondary,
                    borderBottom: isActive ? `2px solid ${theme.accentBlue}` : '2px solid transparent',
                    paddingBlock: '4px',
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setRoute('scan')}
            className="min-h-[40px] rounded-xl px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
            style={{ backgroundColor: theme.accentBlue }}
          >
            Start New Scan
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {route === 'home' && (
          <div className="space-y-6">
            {/* Hero + KPI Split */}
            <div className="grid gap-5 lg:grid-cols-12 items-stretch">
              <section
                className="lg:col-span-7 flex flex-col justify-between rounded-2xl border p-6"
                style={{ backgroundColor: theme.surface, borderColor: theme.border }}
              >
                <div>
                  <p
                    className="text-xs font-semibold tracking-wider"
                    style={{ color: theme.accentBlue }}
                  >
                    Mobile Room Scanning & CAD Workspace
                  </p>
                  <h1
                    className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-balance"
                    style={{ color: theme.textPrimary }}
                  >
                    Capture rooms, refine dimensions, and inspect 2D & 3D architectural models.
                  </h1>
                  <p className="mt-3 max-w-2xl text-sm leading-relaxed" style={{ color: theme.textSecondary }}>
                    Built for Android via React Native & Expo (`RoomScanAI/`), with live interactive 2D SVG blueprints, Three.js 3D models, local persistence, and PNG/SVG/CSV export right here.
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setRoute('scan')}
                    className="flex min-h-[46px] items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap shrink-0"
                    style={{ backgroundColor: theme.accentBlue }}
                  >
                    <ScanLine className="h-4 w-4" />
                    Start New Scan
                  </button>
                  <button
                    type="button"
                    onClick={() => setRoute('blueprint')}
                    className="flex min-h-[46px] items-center gap-2 rounded-xl border px-5 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0"
                    style={{
                      backgroundColor: theme.surfaceElevated,
                      borderColor: theme.border,
                      color: theme.textPrimary,
                    }}
                  >
                    <Map className="h-4 w-4" style={{ color: theme.accentBlue }} />
                    Open 2D Blueprint
                  </button>
                  <button
                    type="button"
                    onClick={() => setRoute('model3d')}
                    className="flex min-h-[46px] items-center gap-2 rounded-xl border px-5 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0"
                    style={{
                      backgroundColor: theme.surfaceElevated,
                      borderColor: theme.border,
                      color: theme.textPrimary,
                    }}
                  >
                    <Box className="h-4 w-4" style={{ color: theme.accentPurple }} />
                    Open 3D Model
                  </button>
                </div>
              </section>

              <section className="lg:col-span-5 grid grid-cols-2 gap-4">
                <div
                  className="rounded-2xl border p-5 flex flex-col justify-between"
                  style={{ backgroundColor: theme.surface, borderColor: theme.border }}
                >
                  <span className="text-xs font-medium" style={{ color: theme.textMuted }}>
                    Total Scans
                  </span>
                  <div className="my-3 text-3xl font-bold font-mono-num" style={{ color: theme.textPrimary }}>
                    {stats.total}
                  </div>
                  <span className="text-xs" style={{ color: theme.textSecondary }}>
                    Stored locally
                  </span>
                </div>

                <div
                  className="rounded-2xl border p-5 flex flex-col justify-between"
                  style={{ backgroundColor: theme.surface, borderColor: theme.border }}
                >
                  <span className="text-xs font-medium" style={{ color: theme.textMuted }}>
                    Average Room Area
                  </span>
                  <div
                    className="my-3 text-2xl sm:text-3xl font-bold font-mono-num"
                    style={{ color: theme.accentBlue }}
                  >
                    {formatArea(stats.avgArea, settings.unit)}
                  </div>
                  <span className="text-xs" style={{ color: theme.textSecondary }}>
                    Across saved scans
                  </span>
                </div>

                <div
                  className="col-span-2 rounded-2xl border p-5"
                  style={{ backgroundColor: theme.surface, borderColor: theme.border }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-medium" style={{ color: theme.textMuted }}>
                      Last Scanned Room
                    </span>
                    {stats.lastRoom && (
                      <button
                        type="button"
                        onClick={() => handleSelectRoom(stats.lastRoom.id, 'configure')}
                        className="text-xs font-semibold hover:underline"
                        style={{ color: theme.accentPurple }}
                      >
                        Edit Dimensions
                      </button>
                    )}
                  </div>

                  {stats.lastRoom ? (
                    <div className="mt-2">
                      <div className="flex items-baseline justify-between gap-2">
                        <h2 className="text-base font-semibold truncate" style={{ color: theme.textPrimary }}>
                          {stats.lastRoom.name}
                        </h2>
                        <span
                          className="text-base font-bold font-mono-num"
                          style={{ color: theme.accentPurple }}
                        >
                          {formatArea(stats.lastRoom.area, settings.unit)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-mono-num" style={{ color: theme.textSecondary }}>
                        {formatLength(stats.lastRoom.length, settings.unit)} × {formatLength(stats.lastRoom.width, settings.unit)} × {formatLength(stats.lastRoom.height, settings.unit)} · {stats.lastRoom.doors} door · {stats.lastRoom.windows} windows
                      </p>
                    </div>
                  ) : (
                    <p className="mt-2 text-sm" style={{ color: theme.textMuted }}>
                      No scans recorded yet. Tap Start New Scan to begin.
                    </p>
                  )}
                </div>
              </section>
            </div>

            {/* Recent Scans + Live Active Preview */}
            <div className="grid gap-5 lg:grid-cols-12">
              <section
                className="lg:col-span-5 rounded-2xl border p-5"
                style={{ backgroundColor: theme.surface, borderColor: theme.border }}
              >
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-semibold" style={{ color: theme.textPrimary }}>
                      Recent Scans
                    </h2>
                    <p className="text-xs" style={{ color: theme.textMuted }}>
                      Select a room to view blueprints or 3D geometry
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRoute('history')}
                    className="text-xs font-semibold"
                    style={{ color: theme.accentBlue }}
                  >
                    View All
                  </button>
                </div>

                {scans.length === 0 ? (
                  <p className="py-6 text-sm" style={{ color: theme.textMuted }}>
                    Scan history is empty.
                  </p>
                ) : (
                  <div className="divide-y" style={{ borderColor: theme.border }}>
                    {scans.slice(0, 5).map((item) => {
                      const selected = activeRoom?.id === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectRoom(item.id, 'blueprint')}
                          className="flex min-h-[56px] w-full items-center justify-between gap-3 py-3 px-2 text-left transition-colors rounded-lg"
                          style={{
                            backgroundColor: selected ? theme.surfaceElevated : 'transparent',
                            borderColor: theme.border,
                          }}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold" style={{ color: theme.textPrimary }}>
                              {item.name}
                            </p>
                            <p className="text-xs font-mono-num" style={{ color: theme.textMuted }}>
                              {formatLength(item.length, settings.unit)} × {formatLength(item.width, settings.unit)} · {item.doors}D / {item.windows}W
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className="text-sm font-bold font-mono-num"
                              style={{ color: theme.accentBlue }}
                            >
                              {formatArea(item.area, settings.unit)}
                            </span>
                            <ChevronRight className="h-4 w-4" style={{ color: theme.textMuted }} />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="lg:col-span-7">
                {activeRoom ? (
                  <WebRoomBlueprint
                    room={activeRoom}
                    theme={theme}
                    unit={settings.unit}
                    showGrid={settings.showBlueprintGrid}
                    showDimensions={showDimensions}
                  />
                ) : null}
              </section>
            </div>
          </div>
        )}

        {route === 'scan' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-bold" style={{ color: theme.textPrimary }}>
                  Camera Room Scanner
                </h1>
                <p className="text-xs" style={{ color: theme.textSecondary }}>
                  Live camera preview with 6-stage simulated geometry pipeline
                </p>
              </div>
              {activeRoom && (
                <button
                  type="button"
                  onClick={() => setRoute('configure')}
                  className="min-h-[42px] rounded-xl border px-4 py-2 text-xs font-semibold"
                  style={{
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                    color: theme.textPrimary,
                  }}
                >
                  Skip to Configure Room
                </button>
              )}
            </div>
            <WebCameraScanner
              theme={theme}
              onScanComplete={handleScanCompleted}
              onPermissionChange={setCameraPerm}
            />
          </div>
        )}

        {route === 'configure' && (
          <div className="mx-auto max-w-3xl space-y-5">
            <div>
              <h1 className="text-xl font-bold" style={{ color: theme.textPrimary }}>
                Configure Room
              </h1>
              <p className="text-xs" style={{ color: theme.textSecondary }}>
                Adjust scanned room dimensions and openings. Area and 2D/3D models recalculate automatically.
              </p>
            </div>

            <div
              className="rounded-2xl border p-5 sm:p-6 space-y-5"
              style={{ backgroundColor: theme.surface, borderColor: theme.border }}
            >
              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: theme.textSecondary }}>
                  Room Name
                </label>
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm font-medium outline-none"
                  style={{
                    backgroundColor: theme.surfaceElevated,
                    borderColor: theme.border,
                    color: theme.textPrimary,
                  }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: theme.textSecondary }}>
                    Length (m)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    max="30"
                    value={draftLength}
                    onChange={(e) => setDraftLength(e.target.value)}
                    className="w-full rounded-xl border px-3.5 py-2.5 text-sm font-mono-num font-semibold outline-none"
                    style={{
                      backgroundColor: theme.surfaceElevated,
                      borderColor: theme.border,
                      color: theme.textPrimary,
                    }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: theme.textSecondary }}>
                    Width (m)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    max="30"
                    value={draftWidth}
                    onChange={(e) => setDraftWidth(e.target.value)}
                    className="w-full rounded-xl border px-3.5 py-2.5 text-sm font-mono-num font-semibold outline-none"
                    style={{
                      backgroundColor: theme.surfaceElevated,
                      borderColor: theme.border,
                      color: theme.textPrimary,
                    }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: theme.textSecondary }}>
                    Height (m)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="1.8"
                    max="10"
                    value={draftHeight}
                    onChange={(e) => setDraftHeight(e.target.value)}
                    className="w-full rounded-xl border px-3.5 py-2.5 text-sm font-mono-num font-semibold outline-none"
                    style={{
                      backgroundColor: theme.surfaceElevated,
                      borderColor: theme.border,
                      color: theme.textPrimary,
                    }}
                  />
                </div>
              </div>

              <div
                className="flex items-center justify-between rounded-xl border p-4"
                style={{
                  backgroundColor: 'rgba(59, 130, 246, 0.12)',
                  borderColor: theme.accentBlue,
                }}
              >
                <div>
                  <p className="text-xs font-medium" style={{ color: theme.textSecondary }}>
                    Calculated Floor Area
                  </p>
                  <p className="text-2xl font-bold font-mono-num" style={{ color: theme.textPrimary }}>
                    {formatArea(draftMetrics.area, settings.unit)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-medium" style={{ color: theme.textSecondary }}>
                    Room Volume
                  </p>
                  <p className="text-2xl font-bold font-mono-num" style={{ color: theme.accentBlue }}>
                    {draftMetrics.volume.toFixed(1)} m³
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div
                  className="flex flex-col items-center rounded-xl border p-4"
                  style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }}
                >
                  <span className="text-xs font-semibold" style={{ color: theme.textSecondary }}>
                    Doors
                  </span>
                  <div className="mt-2.5 flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => setDraftDoors((d) => Math.max(0, d - 1))}
                      aria-label="Decrease doors"
                      className="flex h-10 w-10 items-center justify-center rounded-xl border"
                      style={{ borderColor: theme.border, color: theme.textPrimary }}
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="min-w-[24px] text-center text-lg font-bold font-mono-num">
                      {draftDoors}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDraftDoors((d) => Math.min(8, d + 1))}
                      aria-label="Increase doors"
                      className="flex h-10 w-10 items-center justify-center rounded-xl border"
                      style={{ borderColor: theme.border, color: theme.textPrimary }}
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div
                  className="flex flex-col items-center rounded-xl border p-4"
                  style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }}
                >
                  <span className="text-xs font-semibold" style={{ color: theme.textSecondary }}>
                    Windows
                  </span>
                  <div className="mt-2.5 flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => setDraftWindows((w) => Math.max(0, w - 1))}
                      aria-label="Decrease windows"
                      className="flex h-10 w-10 items-center justify-center rounded-xl border"
                      style={{ borderColor: theme.border, color: theme.textPrimary }}
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="min-w-[24px] text-center text-lg font-bold font-mono-num">
                      {draftWindows}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDraftWindows((w) => Math.min(12, w + 1))}
                      aria-label="Increase windows"
                      className="flex h-10 w-10 items-center justify-center rounded-xl border"
                      style={{ borderColor: theme.border, color: theme.textPrimary }}
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => handleSaveConfiguredRoom('blueprint')}
                  className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white"
                  style={{ backgroundColor: theme.accentBlue }}
                >
                  <Map className="h-4 w-4" />
                  Save & Open 2D Blueprint
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveConfiguredRoom('model3d')}
                  className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white"
                  style={{ backgroundColor: theme.accentPurple }}
                >
                  <Box className="h-4 w-4" />
                  Save & Open 3D Model
                </button>
              </div>
            </div>
          </div>
        )}

        {route === 'blueprint' && (
          <div className="space-y-5">
            {!activeRoom ? (
              <div
                className="rounded-2xl border p-10 text-center"
                style={{ backgroundColor: theme.surface, borderColor: theme.border }}
              >
                <p className="text-base font-semibold">No Room Selected</p>
                <p className="mt-1 text-sm" style={{ color: theme.textSecondary }}>
                  Start a scan to create a room blueprint.
                </p>
                <button
                  type="button"
                  onClick={() => setRoute('scan')}
                  className="mt-4 rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
                  style={{ backgroundColor: theme.accentBlue }}
                >
                  Start New Scan
                </button>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="text-xl font-bold">2D Architectural Blueprint</h1>
                    <p className="text-xs" style={{ color: theme.textSecondary }}>
                      {activeRoom.name} · {formatArea(activeRoom.area, settings.unit)} · {activeRoom.doors} door(s), {activeRoom.windows} window(s)
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateSettings({ showBlueprintGrid: !settings.showBlueprintGrid })
                      }
                      className="min-h-[40px] rounded-xl border px-3.5 py-2 text-xs font-semibold"
                      style={{
                        backgroundColor: settings.showBlueprintGrid
                          ? 'rgba(59,130,246,0.16)'
                          : theme.surface,
                        borderColor: settings.showBlueprintGrid
                          ? theme.accentBlue
                          : theme.border,
                        color: theme.textPrimary,
                      }}
                    >
                      Grid: {settings.showBlueprintGrid ? 'On' : 'Off'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowDimensions((d) => !d)}
                      className="min-h-[40px] rounded-xl border px-3.5 py-2 text-xs font-semibold"
                      style={{
                        backgroundColor: showDimensions ? 'rgba(59,130,246,0.16)' : theme.surface,
                        borderColor: showDimensions ? theme.accentBlue : theme.border,
                        color: theme.textPrimary,
                      }}
                    >
                      Dimensions: {showDimensions ? 'On' : 'Off'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setRoute('configure')}
                      className="flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold"
                      style={{
                        backgroundColor: theme.surface,
                        borderColor: theme.border,
                        color: theme.textPrimary,
                      }}
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      Edit Room
                    </button>
                    <button
                      type="button"
                      onClick={() => setRoute('model3d')}
                      className="flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white"
                      style={{ backgroundColor: theme.accentPurple }}
                    >
                      <Box className="h-3.5 w-3.5" />
                      View 3D Model
                    </button>
                  </div>
                </div>

                <div className="grid gap-5 lg:grid-cols-12">
                  <div className="lg:col-span-8">
                    <WebRoomBlueprint
                      room={activeRoom}
                      theme={theme}
                      unit={settings.unit}
                      showGrid={settings.showBlueprintGrid}
                      showDimensions={showDimensions}
                    />
                  </div>

                  <div className="lg:col-span-4 space-y-4">
                    <div
                      className="rounded-2xl border p-5 space-y-3"
                      style={{ backgroundColor: theme.surface, borderColor: theme.border }}
                    >
                      <h2 className="text-base font-semibold">Room Measurements</h2>
                      <dl className="grid grid-cols-2 gap-3 text-sm">
                        <div>
                          <dt className="text-xs" style={{ color: theme.textMuted }}>Length</dt>
                          <dd className="font-mono-num font-semibold">
                            {formatLength(activeRoom.length, settings.unit)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs" style={{ color: theme.textMuted }}>Width</dt>
                          <dd className="font-mono-num font-semibold">
                            {formatLength(activeRoom.width, settings.unit)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs" style={{ color: theme.textMuted }}>Ceiling Height</dt>
                          <dd className="font-mono-num font-semibold">
                            {formatLength(activeRoom.height, settings.unit)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs" style={{ color: theme.textMuted }}>Floor Area</dt>
                          <dd className="font-mono-num font-bold" style={{ color: theme.accentBlue }}>
                            {formatArea(activeRoom.area, settings.unit)}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <div
                      className="rounded-2xl border p-5 space-y-3"
                      style={{ backgroundColor: theme.surface, borderColor: theme.border }}
                    >
                      <div className="flex items-center gap-2">
                        <Download className="h-4 w-4" style={{ color: theme.accentBlue }} />
                        <h2 className="text-base font-semibold">Export Blueprint & Data</h2>
                      </div>
                      <p className="text-xs" style={{ color: theme.textSecondary }}>
                        Export high-resolution PNG, vector SVG, or CAD measurement CSV. On Android, exports open the native Share Sheet.
                      </p>

                      <div className="grid grid-cols-3 gap-2 pt-1">
                        <button
                          type="button"
                          disabled={exportBusy !== null}
                          onClick={() => void handleExport('png')}
                          className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                          style={{ backgroundColor: theme.accentBlue }}
                        >
                          <ImageIcon className="h-3.5 w-3.5" />
                          {exportBusy === 'png' ? '…' : 'PNG'}
                        </button>
                        <button
                          type="button"
                          disabled={exportBusy !== null}
                          onClick={() => void handleExport('svg')}
                          className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                          style={{ backgroundColor: theme.accentPurple }}
                        >
                          <FileCode2 className="h-3.5 w-3.5" />
                          {exportBusy === 'svg' ? '…' : 'SVG'}
                        </button>
                        <button
                          type="button"
                          disabled={exportBusy !== null}
                          onClick={() => void handleExport('csv')}
                          className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold disabled:opacity-50"
                          style={{
                            backgroundColor: theme.surfaceElevated,
                            borderColor: theme.border,
                            color: theme.textPrimary,
                          }}
                        >
                          <FileSpreadsheet className="h-3.5 w-3.5" />
                          {exportBusy === 'csv' ? '…' : 'CSV'}
                        </button>
                      </div>

                      {exportNotice && (
                        <p className="text-xs font-medium text-emerald-400">{exportNotice}</p>
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {route === 'model3d' && (
          <div className="space-y-5">
            {!activeRoom ? (
              <div
                className="rounded-2xl border p-10 text-center"
                style={{ backgroundColor: theme.surface, borderColor: theme.border }}
              >
                <p className="text-base font-semibold">No 3D Room Available</p>
                <button
                  type="button"
                  onClick={() => setRoute('scan')}
                  className="mt-4 rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
                  style={{ backgroundColor: theme.accentPurple }}
                >
                  Start New Scan
                </button>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="text-xl font-bold">Interactive 3D Room Model</h1>
                    <p className="text-xs font-mono-num" style={{ color: theme.textSecondary }}>
                      {activeRoom.name} · Volume {activeRoom.volume.toFixed(1)} m³ · {activeRoom.doors} door(s), {activeRoom.windows} window(s)
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setRoute('configure')}
                      className="flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold"
                      style={{
                        backgroundColor: theme.surface,
                        borderColor: theme.border,
                        color: theme.textPrimary,
                      }}
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      Edit Dimensions
                    </button>
                    <button
                      type="button"
                      onClick={() => setRoute('blueprint')}
                      className="flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white"
                      style={{ backgroundColor: theme.accentBlue }}
                    >
                      <Map className="h-3.5 w-3.5" />
                      2D Blueprint
                    </button>
                  </div>
                </div>

                <WebRoom3D
                  room={activeRoom}
                  theme={theme}
                  unit={settings.unit}
                  showDimensions={settings.show3DDimensions}
                />
              </>
            )}
          </div>
        )}

        {route === 'history' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-xl font-bold">Scan History</h1>
                <p className="text-xs" style={{ color: theme.textSecondary }}>
                  Saved scans persist locally across reloads
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRoute('scan')}
                className="min-h-[42px] rounded-xl px-4 py-2 text-xs font-semibold text-white"
                style={{ backgroundColor: theme.accentBlue }}
              >
                New Scan
              </button>
            </div>

            {scans.length === 0 ? (
              <div
                className="rounded-2xl border p-10 text-center"
                style={{ backgroundColor: theme.surface, borderColor: theme.border }}
              >
                <p className="text-base font-semibold">No Saved Scans</p>
                <p className="mt-1 text-sm" style={{ color: theme.textSecondary }}>
                  Start a scan to save rooms locally.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {scans.map((scan) => (
                  <article
                    key={scan.id}
                    className="flex flex-col justify-between rounded-2xl border p-5"
                    style={{ backgroundColor: theme.surface, borderColor: theme.border }}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="text-base font-semibold truncate">{scan.name}</h2>
                        <button
                          type="button"
                          aria-label={`Delete ${scan.name}`}
                          onClick={() => handleDeleteRoom(scan.id)}
                          className="p-1.5 rounded-lg hover:bg-white/5"
                          style={{ color: theme.textMuted }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="mt-0.5 text-xs" style={{ color: theme.textMuted }}>
                        {new Date(scan.updatedAt).toLocaleDateString()} ·{' '}
                        {scan.captureMode === 'simulated-prototype' ? 'Prototype Scan' : 'Edited'}
                      </p>

                      <div className="mt-4 flex items-baseline justify-between">
                        <span className="text-xs font-mono-num" style={{ color: theme.textSecondary }}>
                          {formatLength(scan.length, settings.unit)} × {formatLength(scan.width, settings.unit)} × {formatLength(scan.height, settings.unit)}
                        </span>
                        <span
                          className="text-base font-bold font-mono-num"
                          style={{ color: theme.accentBlue }}
                        >
                          {formatArea(scan.area, settings.unit)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs" style={{ color: theme.textMuted }}>
                        {scan.doors} Door{scan.doors === 1 ? '' : 's'} · {scan.windows} Window{scan.windows === 1 ? '' : 's'}
                      </p>
                    </div>

                    <div className="mt-4 flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleSelectRoom(scan.id, 'blueprint')}
                        className="flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold"
                        style={{
                          backgroundColor: 'rgba(59,130,246,0.14)',
                          borderColor: theme.accentBlue,
                          color: theme.textPrimary,
                        }}
                      >
                        <Map className="h-3.5 w-3.5" style={{ color: theme.accentBlue }} />
                        2D Plan
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectRoom(scan.id, 'model3d')}
                        className="flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold"
                        style={{
                          backgroundColor: 'rgba(139,92,246,0.14)',
                          borderColor: theme.accentPurple,
                          color: theme.textPrimary,
                        }}
                      >
                        <Box className="h-3.5 w-3.5" style={{ color: theme.accentPurple }} />
                        3D Model
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectRoom(scan.id, 'configure')}
                        className="flex min-h-[40px] items-center justify-center rounded-xl border px-3 text-xs font-semibold"
                        style={{
                          backgroundColor: theme.surfaceElevated,
                          borderColor: theme.border,
                          color: theme.textPrimary,
                        }}
                      >
                        Edit
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {route === 'settings' && (
          <div className="mx-auto max-w-3xl space-y-5">
            <div>
              <h1 className="text-xl font-bold">Settings</h1>
              <p className="text-xs" style={{ color: theme.textSecondary }}>
                Theme presets, units, camera status, and Android Expo build details
              </p>
            </div>

            <div
              className="rounded-2xl border p-5 space-y-4"
              style={{ backgroundColor: theme.surface, borderColor: theme.border }}
            >
              <h2 className="text-sm font-semibold">Theme Palette</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(['charcoal', 'obsidian', 'blueprint'] as ThemePreset[]).map((key) => {
                  const palette = THEMES[key];
                  const active = settings.theme === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => updateSettings({ theme: key })}
                      className="flex items-center justify-between rounded-xl border p-3.5 text-left"
                      style={{
                        backgroundColor: palette.background,
                        borderColor: active ? theme.accentBlue : theme.border,
                        borderWidth: active ? '2px' : '1px',
                      }}
                    >
                      <span className="text-xs font-semibold" style={{ color: palette.textPrimary }}>
                        {palette.label}
                      </span>
                      <span className="flex gap-1.5">
                        <span className="h-3 w-3 rounded" style={{ backgroundColor: palette.accentBlue }} />
                        <span className="h-3 w-3 rounded" style={{ backgroundColor: palette.accentPurple }} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              className="rounded-2xl border p-5 space-y-4"
              style={{ backgroundColor: theme.surface, borderColor: theme.border }}
            >
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold">Measurement Units</p>
                  <p className="text-xs" style={{ color: theme.textMuted }}>
                    Display dimensions in meters or feet
                  </p>
                </div>
                <div className="flex gap-2">
                  {(['meters', 'feet'] as const).map((u) => {
                    const active = settings.unit === u;
                    return (
                      <button
                        key={u}
                        type="button"
                        onClick={() => updateSettings({ unit: u })}
                        className="min-h-[40px] rounded-xl border px-3.5 py-2 text-xs font-semibold"
                        style={{
                          backgroundColor: active ? theme.accentBlue : theme.surfaceElevated,
                          borderColor: active ? theme.accentBlue : theme.border,
                          color: active ? '#FFFFFF' : theme.textSecondary,
                        }}
                      >
                        {u === 'meters' ? 'm / m²' : 'ft / sq ft'}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t pt-4 flex items-center justify-between" style={{ borderColor: theme.border }}>
                <div>
                  <p className="text-sm font-semibold">Camera Permission Status</p>
                  <p className="text-xs" style={{ color: theme.textMuted }}>
                    {cameraPerm === 'granted'
                      ? 'Camera access granted'
                      : cameraPerm === 'denied'
                      ? 'Camera permission denied in browser'
                      : cameraPerm === 'unavailable'
                      ? 'Camera API unavailable'
                      : 'Open Scan tab to check live camera'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setRoute('scan')}
                  className="min-h-[40px] rounded-xl border px-3.5 py-2 text-xs font-semibold"
                  style={{
                    backgroundColor: theme.surfaceElevated,
                    borderColor: theme.border,
                    color: theme.textPrimary,
                  }}
                >
                  Open Scanner
                </button>
              </div>

              <div className="border-t pt-4 flex items-center justify-between" style={{ borderColor: theme.border }}>
                <div>
                  <p className="text-sm font-semibold">Clear Local Scan History</p>
                  <p className="text-xs" style={{ color: theme.textMuted }}>
                    Remove all {scans.length} saved scan(s) from storage
                  </p>
                </div>
                <button
                  type="button"
                  disabled={scans.length === 0}
                  onClick={handleClearHistory}
                  className="min-h-[40px] rounded-xl border px-4 py-2 text-xs font-semibold text-red-400 disabled:opacity-45"
                  style={{
                    backgroundColor: 'rgba(239,68,68,0.12)',
                    borderColor: '#EF4444',
                  }}
                >
                  Clear History
                </button>
              </div>
            </div>

            <div
              className="rounded-2xl border p-5 space-y-2"
              style={{ backgroundColor: theme.surface, borderColor: theme.border }}
            >
              <h2 className="text-sm font-semibold">Expo React Native Android Source</h2>
              <p className="text-xs leading-relaxed" style={{ color: theme.textSecondary }}>
                The full React Native / Expo SDK 58 Android application is located in <code className="font-mono-num">RoomScanAI/</code> with Expo Router, Expo Camera, React Native SVG, Three.js + Expo GL, Reanimated, AsyncStorage, and native Android PNG/SVG/CSV sharing. Run <code className="font-mono-num">cd RoomScanAI && npx expo start</code> to launch on an Android phone with Expo Go.
              </p>
            </div>
          </div>
        )}
      </main>

      {/* Mobile Bottom Tab Bar (under 15% mobile viewport cap) */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t md:hidden"
        style={{ backgroundColor: theme.surface, borderColor: theme.border }}
        aria-label="Mobile Bottom Navigation"
      >
        {navTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive =
            route === tab.id ||
            (tab.id === 'blueprint' && (route === 'model3d' || route === 'configure'));
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRoute(tab.id)}
              className="flex h-16 flex-col items-center justify-center gap-1"
              style={{ color: isActive ? theme.accentBlue : theme.textMuted }}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[11px] font-semibold">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
