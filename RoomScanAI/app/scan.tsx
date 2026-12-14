import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CameraScanner } from '../components/CameraScanner';
import { ScanProgress } from '../components/ScanProgress';
import { RADII, SPACING } from '../constants/theme';
import { useRoomContext } from '../context/RoomContext';
import { SCAN_STAGES } from '../types/room';

export default function ScanScreen() {
  const router = useRouter();
  const { theme, createSampleScanRoom } = useRoomContext();

  const [status, setStatus] = useState<'idle' | 'scanning' | 'paused' | 'completed'>('idle');
  const [stageIndex, setStageIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isFinalizing, setIsFinalizing] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const elapsedMsRef = useRef(0);

  const totalDurationMs = SCAN_STAGES.reduce((acc, s) => acc + s.durationMs, 0);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const finishScan = async () => {
    stopTimer();
    setProgress(1);
    setStageIndex(SCAN_STAGES.length - 1);
    setStatus('completed');
    setIsFinalizing(true);
    try {
      await createSampleScanRoom();
      router.push('/configure-room');
    } finally {
      setIsFinalizing(false);
    }
  };

  const runLoop = () => {
    stopTimer();
    timerRef.current = setInterval(() => {
      elapsedMsRef.current += 100;
      const ratio = Math.min(1, elapsedMsRef.current / totalDurationMs);
      setProgress(ratio);

      let acc = 0;
      let nextIdx = 0;
      for (let i = 0; i < SCAN_STAGES.length; i++) {
        acc += SCAN_STAGES[i].durationMs;
        if (elapsedMsRef.current < acc) {
          nextIdx = i;
          break;
        }
        nextIdx = i;
      }
      setStageIndex(nextIdx);

      if (elapsedMsRef.current >= totalDurationMs) {
        void finishScan();
      }
    }, 100);
  };

  const handleStart = () => {
    if (status === 'idle' || status === 'completed') {
      elapsedMsRef.current = 0;
      setProgress(0);
      setStageIndex(0);
    }
    setStatus('scanning');
    runLoop();
  };

  const handlePause = () => {
    if (status !== 'scanning') return;
    stopTimer();
    setStatus('paused');
  };

  const handleStop = () => {
    stopTimer();
    elapsedMsRef.current = 0;
    setProgress(0);
    setStageIndex(0);
    setStatus('idle');
  };

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <CameraScanner
        isScanning={status === 'scanning'}
        isPaused={status === 'paused'}
        onCameraUnavailable={(msg) => setCameraError(msg)}
      />

      {cameraError ? (
        <View
          style={[
            styles.errorBanner,
            { backgroundColor: theme.surface, borderColor: theme.warning },
          ]}
        >
          <Ionicons name="warning-outline" size={18} color={theme.warning} />
          <Text style={[styles.errorText, { color: theme.textSecondary }]}>
            {cameraError} You can still run the prototype geometry pipeline below.
          </Text>
        </View>
      ) : null}

      {/* Controls */}
      <View style={styles.controlsRow}>
        {status !== 'scanning' ? (
          <Pressable
            onPress={handleStart}
            disabled={isFinalizing}
            style={[styles.ctrlBtn, { backgroundColor: theme.accentBlue }]}
          >
            <Ionicons name="play" size={18} color="#FFFFFF" />
            <Text style={styles.ctrlBtnText}>
              {status === 'paused' ? 'Resume Scan' : 'Start Scan'}
            </Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={handlePause}
            style={[styles.ctrlBtn, { backgroundColor: theme.accentPurple }]}
          >
            <Ionicons name="pause" size={18} color="#FFFFFF" />
            <Text style={styles.ctrlBtnText}>Pause Scan</Text>
          </Pressable>
        )}

        <Pressable
          onPress={handleStop}
          disabled={status === 'idle' || isFinalizing}
          style={[
            styles.ctrlBtn,
            {
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.border,
              borderWidth: 1,
              opacity: status === 'idle' ? 0.5 : 1,
            },
          ]}
        >
          <Ionicons name="stop" size={18} color={theme.danger} />
          <Text style={[styles.ctrlBtnText, { color: theme.textPrimary }]}>Stop Scan</Text>
        </Pressable>
      </View>

      <ScanProgress
        currentStageIndex={stageIndex}
        progress={progress}
        status={status}
      />

      {status === 'completed' ? (
        <Pressable
          onPress={() => router.push('/configure-room')}
          style={[styles.configureBtn, { backgroundColor: theme.success }]}
        >
          <Ionicons name="options-outline" size={18} color="#FFFFFF" />
          <Text style={styles.ctrlBtnText}>Configure Room Dimensions</Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: SPACING.md, gap: SPACING.md, paddingBottom: 32 },
  controlsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  ctrlBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: RADII.md,
  },
  ctrlBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  configureBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: RADII.md,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
});
