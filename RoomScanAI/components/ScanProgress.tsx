import { Ionicons } from '@expo/vector-icons';
import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { RADII, SPACING } from '../constants/theme';
import { useRoomContext } from '../context/RoomContext';
import { SCAN_STAGES } from '../types/room';

interface ScanProgressProps {
  currentStageIndex: number;
  progress: number; // 0 to 1
  status: 'idle' | 'scanning' | 'paused' | 'completed';
}

export function ScanProgress({
  currentStageIndex,
  progress,
  status,
}: ScanProgressProps) {
  const { theme } = useRoomContext();
  const animatedWidth = useSharedValue(progress);

  useEffect(() => {
    animatedWidth.value = withTiming(progress, { duration: 220 });
  }, [progress, animatedWidth]);

  const progressBarStyle = useAnimatedStyle(() => ({
    width: `${Math.round(animatedWidth.value * 100)}%`,
  }));

  const currentStage = SCAN_STAGES[Math.min(currentStageIndex, SCAN_STAGES.length - 1)];

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
        },
      ]}
    >
      <View style={styles.topRow}>
        <View style={styles.titleCol}>
          <Text style={[styles.stageTitle, { color: theme.textPrimary }]}>
            {status === 'idle'
              ? 'Ready to capture'
              : status === 'completed'
              ? 'Reconstruction complete'
              : currentStage.title}
          </Text>
          <Text style={[styles.stageDetail, { color: theme.textSecondary }]}>
            {status === 'idle'
              ? 'Tap Start Scan to begin the 6-stage prototype capture pipeline'
              : status === 'paused'
              ? 'Capture paused — resume or stop anytime'
              : status === 'completed'
              ? 'Sample room geometry ready for configuration'
              : currentStage.detail}
          </Text>
        </View>
        <Text style={[styles.percentText, { color: theme.accentBlue }]}>
          {Math.round(progress * 100)}%
        </Text>
      </View>

      <View style={[styles.track, { backgroundColor: theme.surfaceElevated }]}>
        <Animated.View
          style={[
            styles.fill,
            { backgroundColor: status === 'completed' ? theme.success : theme.accentBlue },
            progressBarStyle,
          ]}
        />
      </View>

      <View style={styles.stagesList}>
        {SCAN_STAGES.map((stage, idx) => {
          const isDone = status === 'completed' || idx < currentStageIndex;
          const isActive = status !== 'idle' && status !== 'completed' && idx === currentStageIndex;
          return (
            <View key={stage.key} style={styles.stageRow}>
              <Ionicons
                name={
                  isDone
                    ? 'checkmark-circle'
                    : isActive
                    ? 'radio-button-on'
                    : 'ellipse-outline'
                }
                size={16}
                color={
                  isDone
                    ? theme.success
                    : isActive
                    ? theme.accentPurple
                    : theme.textMuted
                }
              />
              <Text
                style={[
                  styles.stageRowText,
                  {
                    color: isDone
                      ? theme.textPrimary
                      : isActive
                      ? theme.textPrimary
                      : theme.textMuted,
                    fontWeight: isActive ? '600' : '400',
                  },
                ]}
              >
                {stage.stepNumber}. {stage.title}
              </Text>
            </View>
          );
        })}
      </View>

      <View
        style={[
          styles.disclaimerBox,
          { backgroundColor: theme.accentPurpleSoft, borderColor: theme.accentPurple },
        ]}
      >
        <Ionicons name="information-circle-outline" size={16} color={theme.accentPurple} />
        <Text style={[styles.disclaimerText, { color: theme.textSecondary }]}>
          Prototype pipeline: live camera preview captures reference frames while room geometry uses editable sample dimensions (5.2m × 4.0m × 3.0m) rather than metric SLAM/LiDAR depth.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: RADII.lg,
    borderWidth: 1,
    padding: SPACING.md,
    gap: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  titleCol: {
    flex: 1,
  },
  stageTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  stageDetail: {
    fontSize: 12,
    marginTop: 2,
    lineHeight: 17,
  },
  percentText: {
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
  },
  stagesList: {
    gap: 6,
    marginTop: 2,
  },
  stageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stageRowText: {
    fontSize: 13,
  },
  disclaimerBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 10,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  disclaimerText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
  },
});
