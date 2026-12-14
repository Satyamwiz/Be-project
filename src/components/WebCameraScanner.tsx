import React, { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, Info, Pause, Play, Square } from 'lucide-react';
import { SCAN_STAGES, ThemePalette } from '../types/room';

interface WebCameraScannerProps {
  theme: ThemePalette;
  onScanComplete: () => void;
  onPermissionChange: (state: 'unknown' | 'granted' | 'denied' | 'unavailable') => void;
}

export function WebCameraScanner({
  theme,
  onScanComplete,
  onPermissionChange,
}: WebCameraScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const elapsedRef = useRef(0);

  const [cameraState, setCameraState] = useState<'idle' | 'active' | 'denied' | 'unavailable'>('idle');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scanStatus, setScanStatus] = useState<'idle' | 'scanning' | 'paused' | 'completed'>('idle');
  const [stageIndex, setStageIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  const totalDuration = SCAN_STAGES.reduce((acc, s) => acc + s.durationMs, 0);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  const requestCamera = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraState('unavailable');
      setCameraError('Browser camera API is unavailable in this environment.');
      onPermissionChange('unavailable');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraState('active');
      setCameraError(null);
      onPermissionChange('granted');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Camera permission was declined or no camera was detected.';
      setCameraState('denied');
      setCameraError(msg);
      onPermissionChange('denied');
    }
  };

  useEffect(() => {
    void requestCamera();
    return () => {
      stopCamera();
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  const clearTimer = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const startLoop = () => {
    clearTimer();
    timerRef.current = window.setInterval(() => {
      elapsedRef.current += 100;
      const ratio = Math.min(1, elapsedRef.current / totalDuration);
      setProgress(ratio);

      let acc = 0;
      let idx = 0;
      for (let i = 0; i < SCAN_STAGES.length; i++) {
        acc += SCAN_STAGES[i].durationMs;
        if (elapsedRef.current < acc) {
          idx = i;
          break;
        }
        idx = i;
      }
      setStageIndex(idx);

      if (elapsedRef.current >= totalDuration) {
        clearTimer();
        setProgress(1);
        setStageIndex(SCAN_STAGES.length - 1);
        setScanStatus('completed');
        onScanComplete();
      }
    }, 100);
  };

  const handleStart = () => {
    if (scanStatus === 'idle' || scanStatus === 'completed') {
      elapsedRef.current = 0;
      setProgress(0);
      setStageIndex(0);
    }
    setScanStatus('scanning');
    startLoop();
  };

  const handlePause = () => {
    if (scanStatus !== 'scanning') return;
    clearTimer();
    setScanStatus('paused');
  };

  const handleStop = () => {
    clearTimer();
    elapsedRef.current = 0;
    setProgress(0);
    setStageIndex(0);
    setScanStatus('idle');
  };

  const activeStage = SCAN_STAGES[Math.min(stageIndex, SCAN_STAGES.length - 1)];

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <div className="lg:col-span-7 flex flex-col gap-4">
        <div
          className="relative h-[340px] overflow-hidden rounded-2xl border bg-[#0A0C10]"
          style={{ borderColor: theme.border }}
        >
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className={`h-full w-full object-cover ${cameraState === 'active' ? 'opacity-100' : 'opacity-0'}`}
          />

          {cameraState !== 'active' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
              <div
                className="mb-3 flex h-14 w-14 items-center justify-center rounded-full"
                style={{ backgroundColor: 'rgba(59,130,246,0.14)', color: theme.accentBlue }}
              >
                <Camera className="h-7 w-7" />
              </div>
              <p className="text-base font-semibold" style={{ color: theme.textPrimary }}>
                {cameraState === 'idle' ? 'Requesting Camera Access…' : 'Live Camera Feed Unavailable'}
              </p>
              <p className="mt-1 max-w-md text-xs leading-relaxed" style={{ color: theme.textSecondary }}>
                {cameraError ??
                  'Grant camera permission to preview the room. You can still run the prototype scanning pipeline to generate editable sample geometry.'}
              </p>
              <button
                type="button"
                onClick={() => void requestCamera()}
                className="mt-4 min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold text-white"
                style={{ backgroundColor: theme.accentBlue }}
              >
                Retry Camera Access
              </button>
            </div>
          )}

          {/* Scanning Reticle Overlay */}
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-4">
            <div className="flex items-center justify-between rounded-xl bg-black/70 px-3 py-2 text-xs">
              <span className="font-semibold text-white">
                {scanStatus === 'scanning'
                  ? 'Simulated Scan Active'
                  : scanStatus === 'paused'
                  ? 'Scan Paused'
                  : scanStatus === 'completed'
                  ? 'Scan Completed'
                  : cameraState === 'active'
                  ? 'Live Camera Ready'
                  : 'Prototype Mode Ready'}
              </span>
              <span className="font-mono-num text-blue-300">
                {Math.round(progress * 100)}%
              </span>
            </div>

            <div className="relative my-3 flex-1">
              <div
                className="absolute top-0 left-0 h-6 w-6 rounded-tl-md border-t-2 border-l-2"
                style={{ borderColor: theme.accentBlue }}
              />
              <div
                className="absolute top-0 right-0 h-6 w-6 rounded-tr-md border-t-2 border-r-2"
                style={{ borderColor: theme.accentBlue }}
              />
              <div
                className="absolute bottom-0 left-0 h-6 w-6 rounded-bl-md border-b-2 border-l-2"
                style={{ borderColor: theme.accentPurple }}
              />
              <div
                className="absolute bottom-0 right-0 h-6 w-6 rounded-br-md border-r-2 border-b-2"
                style={{ borderColor: theme.accentPurple }}
              />
            </div>

            <div className="rounded-xl bg-black/70 px-3 py-2 text-center text-xs text-slate-300">
              Pan smoothly across walls. Prototype pipeline loads editable 5.2m × 4.0m × 3.0m sample geometry.
            </div>
          </div>
        </div>

        {/* Scan Action Buttons */}
        <div className="flex gap-3">
          {scanStatus !== 'scanning' ? (
            <button
              type="button"
              onClick={handleStart}
              className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-95"
              style={{ backgroundColor: theme.accentBlue }}
            >
              <Play className="h-4 w-4" />
              {scanStatus === 'paused' ? 'Resume Scan' : 'Start Scan'}
            </button>
          ) : (
            <button
              type="button"
              onClick={handlePause}
              className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-95"
              style={{ backgroundColor: theme.accentPurple }}
            >
              <Pause className="h-4 w-4" />
              Pause Scan
            </button>
          )}

          <button
            type="button"
            onClick={handleStop}
            disabled={scanStatus === 'idle'}
            className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-opacity disabled:opacity-45"
            style={{
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.border,
              color: theme.textPrimary,
            }}
          >
            <Square className="h-4 w-4 text-red-400" />
            Stop Scan
          </button>
        </div>
      </div>

      {/* 6-Stage Progress Card */}
      <div
        className="lg:col-span-5 flex flex-col justify-between gap-4 rounded-2xl border p-5"
        style={{ backgroundColor: theme.surface, borderColor: theme.border }}
      >
        <div>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold" style={{ color: theme.textPrimary }}>
                {scanStatus === 'idle'
                  ? 'Ready to Capture'
                  : scanStatus === 'completed'
                  ? 'Reconstruction Complete'
                  : activeStage.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed" style={{ color: theme.textSecondary }}>
                {scanStatus === 'idle'
                  ? 'Start the 6-stage capture sequence to generate an editable room model.'
                  : scanStatus === 'completed'
                  ? 'Sample geometry generated. Proceed to Configure Room.'
                  : activeStage.detail}
              </p>
            </div>
            <span
              className="font-mono-num text-base font-bold"
              style={{ color: theme.accentBlue }}
            >
              {Math.round(progress * 100)}%
            </span>
          </div>

          <div
            className="mt-4 h-2 w-full overflow-hidden rounded-full"
            style={{ backgroundColor: theme.surfaceElevated }}
          >
            <div
              className="h-full rounded-full transition-all duration-150"
              style={{
                width: `${Math.round(progress * 100)}%`,
                backgroundColor: scanStatus === 'completed' ? '#22C55E' : theme.accentBlue,
              }}
            />
          </div>

          <div className="mt-5 space-y-2.5">
            {SCAN_STAGES.map((stage, idx) => {
              const done = scanStatus === 'completed' || idx < stageIndex;
              const active = scanStatus !== 'idle' && scanStatus !== 'completed' && idx === stageIndex;
              return (
                <div key={stage.stepNumber} className="flex items-center gap-2.5 text-sm">
                  <CheckCircle2
                    className="h-4 w-4 shrink-0"
                    style={{
                      color: done
                        ? '#22C55E'
                        : active
                        ? theme.accentPurple
                        : theme.textMuted,
                    }}
                  />
                  <span
                    style={{
                      color: done || active ? theme.textPrimary : theme.textMuted,
                      fontWeight: active ? 600 : 400,
                    }}
                  >
                    {stage.stepNumber}. {stage.title}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div
          className="flex items-start gap-2.5 rounded-xl border p-3 text-xs leading-relaxed"
          style={{
            backgroundColor: 'rgba(139, 92, 246, 0.1)',
            borderColor: theme.accentPurple,
            color: theme.textSecondary,
          }}
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0" style={{ color: theme.accentPurple }} />
          <span>
            Prototype pipeline: ordinary RGB camera video does not measure true metric depth without ARCore Depth / LiDAR. Sample geometry (5.2m × 4.0m × 3.0m) is loaded for instant editing.
          </span>
        </div>
      </div>
    </div>
  );
}
